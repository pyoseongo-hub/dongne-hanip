// 🌐 가게 소개글 자동 번역 (2026-07-26 신설).
//
// 문제: 앱은 12개 언어인데 **가게 소개글만 한국어·영어 두 가지뿐**이었다.
//      일본어를 골라도 소개글은 영어로 나와서, 앱이 "店舗の説明は英語表示です"라고
//      사과 문구까지 띄우고 있었다. 사용자가 화면을 짚어 지적한 부분이다.
//
// 규모: 1,328곳 × 약 99,600자(한국어 원문). 손으로는 불가능하다.
//   한국어(원문)·영어(기존)를 뺀 **10개 언어를 다 채우면 약 996,000자.**
//
// 왜 DeepL인가:
//   · **무료 한도가 월 50만 자.** 나눠서 돌리면 **약 2개월에 무료로 완성**된다.
//   · 한국어→일본어 번역 품질이 가장 좋은 축이다(어순이 비슷해 직역이 잘 맞는다).
//
// ⚠️ 무료 플랜의 구멍: **태국어·베트남어는 DeepL Pro 전용**이라 무료로는 안 된다.
//    나머지 8개(일·중간체·중번체·스페인·프랑스·독일·러시아·인도네시아)는 무료로 다 된다.
//    태국어·베트남어(약 20만 자)는 Google 번역으로 약 5,800원이면 채울 수 있다.
//
// 준비물: GitHub Secrets에 DEEPL_API_KEY. 발급은 deepl.com/pro-api 무료 플랜.
//
// 실행:
//   보기만  : DEEPL_API_KEY=... node scripts/translate.mjs
//   실제 반영: DEEPL_API_KEY=... node scripts/translate.mjs --apply
//   일부만  : node scripts/translate.mjs --apply --limit 100
//   한 언어만: node scripts/translate.mjs --apply --lang ja
//     (쓸 수 있는 값: ja zh zhtw es fr de ru id vi th)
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

// ⚠️ **반드시 trim한다** (2026-07-26에 이걸로 막혔다).
//    시크릿에 붙여 넣을 때 줄바꿈이나 공백이 한 칸 따라 들어오면 아래 `endsWith(":fx")`가
//    거짓이 되어 **무료 키를 유료 주소로 보낸다.** DeepL은 그때 403을 준다 —
//    "키가 없다"도 아니고 "한도 초과"도 아니라서 원인이 안 보인다.
//    키 자체가 멀쩡해도 이 한 칸 때문에 하루를 날릴 수 있다.
const KEY = (process.env.DEEPL_API_KEY || "").trim();
if (!KEY) {
  console.error("❌ DEEPL_API_KEY가 없습니다. deepl.com/pro-api 무료 플랜에서 발급받아 넣어 주세요.");
  console.error("   무료 한도 월 50만 자 — 이 작업(약 20만 자)은 전부 무료 범위입니다.");
  process.exit(1);
}
// 무료 키는 ':fx'로 끝난다. 유료 키면 도메인이 다르다.
// 🔁 다만 **추측이 틀렸을 때 403만 남고 이유가 안 보인다.** 그래서 둘 다 준비해 두고,
//    403이 오면 나머지 주소로 한 번 더 시도한다 (2026-07-26에 403으로 막혀 본 뒤 추가).
const FREE_API = "https://api-free.deepl.com/v2/translate";
const PRO_API = "https://api.deepl.com/v2/translate";
let API = KEY.endsWith(":fx") ? FREE_API : PRO_API;
const OTHER_API = API === FREE_API ? PRO_API : FREE_API;
let triedOther = false;

// 번역할 칸 — 앱이 지원하는 12개 언어 전부.
// (한국어는 원문, 영어는 이미 손으로 써 둬서 뺀다)
//
// ⚠️ **태국어(TH)·베트남어(VI)는 DeepL 무료 플랜에서 안 된다.** Pro 전용이다.
//    무료로 돌리면 이 둘만 실패하고 나머지는 정상 진행된다 — 실패해도 멈추지 않게 해 뒀다.
//    이 둘은 나중에 Google 번역(100만 자당 $20 → 두 언어 합쳐 약 5,600원)으로 채우면 된다.
const ALL_TARGETS = [
  { code: "ja",   out: "summaryJa",   lang: "JA",      free: true },
  { code: "zh",   out: "summaryZh",   lang: "ZH",      free: true },
  { code: "zhtw", out: "summaryZhTW", lang: "ZH-HANT", free: true },
  { code: "es",   out: "summaryEs",   lang: "ES",      free: true },
  { code: "fr",   out: "summaryFr",   lang: "FR",      free: true },
  { code: "de",   out: "summaryDe",   lang: "DE",      free: true },
  { code: "ru",   out: "summaryRu",   lang: "RU",      free: true },
  { code: "id",   out: "summaryId",   lang: "ID",      free: true },
  { code: "vi",   out: "summaryVi",   lang: "VI",      free: false },
  { code: "th",   out: "summaryTh",   lang: "TH",      free: false },
];
const TARGETS = ALL_TARGETS
  .filter((t) => !ONLY || t.code === ONLY.toLowerCase())
  .map((t) => ({ field: "summary", ...t }));
if (!TARGETS.length) {
  console.error(`❌ --lang 값이 잘못됐습니다. 쓸 수 있는 값: ${ALL_TARGETS.map((t) => t.code).join(", ")}`);
  process.exit(1);
}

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
    // 403 = "이 주소에서는 그 키를 안 받는다". 무료/유료 주소를 잘못 골랐을 때 이게 온다.
    // 키 종류를 ':fx'로 짐작하는 것이라 틀릴 수 있으니, 나머지 주소로 딱 한 번 더 해 본다.
    if (res.status === 403 && !triedOther) {
      triedOther = true;
      console.error(`  [주소 바꿔 재시도] ${API} → ${OTHER_API}`);
      API = OTHER_API;
      continue;
    }
    if (res.status === 403) {
      throw new Error(
        "DeepL이 키를 받지 않습니다 (HTTP 403). 무료·유료 주소 둘 다 거절했습니다.\n" +
        "   확인할 것: ① 시크릿 값에 공백·줄바꿈이 섞이지 않았는지 ② DeepL 계정에서 키가 살아 있는지\n" +
        "   ③ 붙여 넣은 것이 'Authentication Key'인지 (계정 비밀번호나 다른 토큰이 아닌지)"
      );
    }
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
    let out;
    try { out = await translateBatch(sample.map((s) => s.text), lang); }
    catch (e) {
      console.log(`[${lang}] ⚠️ 사용할 수 없습니다 — ${e.message.slice(0, 120)}`);
      if (["TH", "VI"].includes(lang)) console.log(`     ${lang}는 DeepL 무료 플랜에서 안 됩니다 (Pro 전용).\n`);
      continue;
    }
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
const blocked = new Set(); // 무료 플랜에서 막힌 언어를 기억해 두 번 시도하지 않는다
for (let i = 0; i < picked.length; i += 50) {
  const batch = picked.slice(i, i + 50);
  const byLang = {};
  for (const b of batch) (byLang[b.lang] = byLang[b.lang] || []).push(b);
  for (const [lang, items] of Object.entries(byLang)) {
    // 한 언어가 막혀도(무료 플랜의 TH·VI) 나머지 언어는 계속 진행한다
    if (blocked.has(lang)) continue;
    try {
      const out = await translateBatch(items.map((x) => x.text), lang);
      items.forEach((x, k) => results.push({ ...x, translated: out[k] }));
    } catch (e) {
      blocked.add(lang);
      console.error(`  ⚠️ ${lang}는 건너뜁니다 — ${e.message.slice(0, 120)}`);
      if (["TH", "VI"].includes(lang)) console.error(`     (${lang}는 DeepL 무료 플랜에서 안 됩니다. Pro 전용입니다.)`);
    }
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
