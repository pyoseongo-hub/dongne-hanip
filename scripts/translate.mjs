// 🌐 가게 소개글 자동 번역 (2026-07-26 신설).
//
// 문제: 앱은 12개 언어인데 **가게 소개글만 한국어·영어 두 가지뿐**이었다.
//      일본어를 골라도 소개글은 영어로 나와서, 앱이 "店舗の説明は英語表示です"라고
//      사과 문구까지 띄우고 있었다. 사용자가 화면을 짚어 지적한 부분이다.
//
// 규모: 1,328곳 × 약 98,000자(한국어 원문). 손으로는 불가능하다.
//
// 왜 DeepL인가:
//   · **무료 한도가 월 50만 자** — 우리가 필요한 건 ja+zh 합쳐 약 20만 자라 전부 공짜다.
//   · 한국어→일본어 번역 품질이 가장 좋은 축이다(어순이 비슷해 직역이 잘 맞는다).
//   · 중국어는 간체(ZH)만 지원하는데, 앱도 zh·zhTW가 summaryZh 한 칸을 같이 쓰므로 문제없다.
//     (public/app.jsx의 loc() 참고 — zh와 zhTW 모두 "Zh" 접미사를 본다)
//
// 준비물: GitHub Secrets에 DEEPL_API_KEY. 발급은 deepl.com/pro-api 무료 플랜.
//
// 실행:
//   보기만  : DEEPL_API_KEY=... node scripts/translate.mjs
//   실제 반영: DEEPL_API_KEY=... node scripts/translate.mjs --apply
//   일부만  : node scripts/translate.mjs --apply --limit 100
//   한 언어만: node scripts/translate.mjs --apply --lang ja
//
// ⚠️ 기계 번역이다. 짧은 소개문이라 품질이 괜찮은 편이지만 완벽하지 않다.
//    이미 손으로 써 둔 번역(summaryJa 등)은 **덮어쓰지 않는다.**
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SEED_RESTAURANTS } from "../server/seed.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SEED_FILE = path.join(__dirname, "..", "server", "seed.js");

const args = process.argv.slice(2);
const APPLY = args.includes("--apply");
const LIMIT = args.includes("--limit") ? Number(args[args.indexOf("--limit") + 1]) : Infinity;
const ONLY = args.includes("--lang") ? args[args.indexOf("--lang") + 1] : null;

const KEY = process.env.DEEPL_API_KEY;
if (!KEY) {
  console.error("❌ DEEPL_API_KEY가 없습니다. deepl.com/pro-api 무료 플랜에서 발급받아 넣어 주세요.");
  console.error("   무료 한도 월 50만 자 — 이 작업(약 20만 자)은 전부 무료 범위입니다.");
  process.exit(1);
}
// 무료 키는 ':fx'로 끝난다. 유료 키면 도메인이 다르다.
const API = KEY.endsWith(":fx") ? "https://api-free.deepl.com/v2/translate" : "https://api.deepl.com/v2/translate";

// 번역할 칸: [읽을 칸, 쓸 칸, DeepL 언어코드]
const TARGETS = [
  { field: "summary", out: "summaryJa", lang: "JA" },
  { field: "summary", out: "summaryZh", lang: "ZH" },
].filter((t) => !ONLY || t.out.toLowerCase().endsWith(ONLY.toLowerCase()));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// DeepL은 한 번에 여러 문장을 받는다. 50개씩 묶어 보내면 호출 수가 줄어 안정적이다.
async function translateBatch(texts, targetLang) {
  const body = new URLSearchParams();
  for (const t of texts) body.append("text", t);
  body.append("source_lang", "KO");
  body.append("target_lang", targetLang);
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(API, {
      method: "POST",
      headers: { Authorization: `DeepL-Auth-Key ${KEY}`, "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
    if (res.ok) return (await res.json()).translations.map((t) => t.text);
    // 429(너무 잦음)·456(한도 초과)·5xx는 잠깐 쉬었다 다시. 그 외는 바로 중단.
    const txt = await res.text();
    if (res.status === 456) throw new Error(`DeepL 무료 한도를 다 썼습니다 (월 50만 자). 다음 달에 이어서 하거나 유료로 올리세요.`);
    if (attempt >= 3 || (res.status !== 429 && res.status < 500)) throw new Error(`DeepL 오류 HTTP ${res.status}: ${txt.slice(0, 200)}`);
    console.error(`  [재시도 ${attempt}/2] HTTP ${res.status}`);
    await sleep(attempt * 2000);
  }
}

// 이미 번역이 있는 곳은 건드리지 않는다 — 손으로 쓴 문장을 기계 번역이 덮으면 손해다.
const jobs = [];
for (const r of SEED_RESTAURANTS) {
  if (!r) continue;
  for (const t of TARGETS) {
    if (r[t.field] && !r[t.out]) jobs.push({ id: r.id, name: r.name, text: r[t.field], out: t.out, lang: t.lang });
  }
}
const picked = jobs.slice(0, LIMIT === Infinity ? jobs.length : LIMIT);
const chars = picked.reduce((s, j) => s + j.text.length, 0);

console.log(`번역할 칸 ${jobs.length}개 중 이번에 ${picked.length}개`);
console.log(`글자 수 ${chars.toLocaleString()}자 (DeepL 무료 한도는 월 500,000자)\n`);
if (!picked.length) { console.log("번역할 게 없습니다."); process.exit(0); }

if (!APPLY) {
  console.log("맛보기 3개만 번역해 봅니다 —\n");
  for (const lang of [...new Set(picked.map((j) => j.lang))]) {
    const sample = picked.filter((j) => j.lang === lang).slice(0, 3);
    if (!sample.length) continue;
    const out = await translateBatch(sample.map((s) => s.text), lang);
    sample.forEach((s, i) => {
      console.log(`[${lang}] ${s.name}`);
      console.log(`   원문: ${s.text.slice(0, 70)}${s.text.length > 70 ? "…" : ""}`);
      console.log(`   번역: ${out[i].slice(0, 70)}${out[i].length > 70 ? "…" : ""}\n`);
    });
  }
  console.log("(보기만 했습니다. 실제로 넣으려면 --apply 를 붙이세요.)");
  process.exit(0);
}

// --apply: 50개씩 묶어 번역한 뒤 seed.js에 써 넣는다.
const results = [];
for (let i = 0; i < picked.length; i += 50) {
  const batch = picked.slice(i, i + 50);
  const byLang = {};
  for (const b of batch) (byLang[b.lang] = byLang[b.lang] || []).push(b);
  for (const [lang, items] of Object.entries(byLang)) {
    const out = await translateBatch(items.map((x) => x.text), lang);
    items.forEach((x, k) => results.push({ ...x, translated: out[k] }));
  }
  console.log(`  ${Math.min(i + 50, picked.length)} / ${picked.length}`);
  await sleep(300); // DeepL에 부담을 주지 않으려는 짧은 간격
}

// seed.js는 손으로 쓴 자바스크립트 파일이라 통째로 다시 쓰지 않고,
// 각 항목의 summaryEn 뒤에 새 칸을 끼워 넣는다. 못 찾으면 건너뛰고 알린다.
let src = fs.readFileSync(SEED_FILE, "utf8");
let done = 0, missed = [];
for (const r of results) {
  const esc = (s) => s.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  // 이 id 항목의 범위를 잡고 그 안에서만 바꾼다 (다른 항목을 건드리지 않게)
  const start = src.indexOf(`id: ${r.id},`);
  if (start < 0) { missed.push(r); continue; }
  const end = src.indexOf("\n  {", start + 1);
  const chunk = src.slice(start, end < 0 ? undefined : end);
  // summaryEn 줄 뒤에 붙인다. summaryEn이 없으면 summary 줄 뒤에.
  const m = chunk.match(/(\n\s*)summary(En)?: "(?:[^"\\]|\\.)*",/g);
  if (!m) { missed.push(r); continue; }
  const anchor = m[m.length - 1];
  const indent = (anchor.match(/^\n(\s*)/) || [, "    "])[1];
  const line = `\n${indent}${r.out}: "${esc(r.translated)}",`;
  const newChunk = chunk.replace(anchor, anchor + line);
  src = src.slice(0, start) + newChunk + (end < 0 ? "" : src.slice(end));
  done++;
}
fs.writeFileSync(SEED_FILE, src);
console.log(`\n✅ seed.js에 ${done}칸 넣었습니다.`);
if (missed.length) console.log(`⚠️ ${missed.length}칸은 자리를 못 찾아 건너뛰었습니다: ${missed.slice(0, 5).map((x) => x.name).join(", ")}`);
console.log("   node -e \"import('./server/seed.js')\" 로 문법을 확인한 뒤 커밋하세요.");
