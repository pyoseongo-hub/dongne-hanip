#!/usr/bin/env node
/**
 * 음식 종류를 새 언어로 번역한다 — **값 단위로**, 곳 단위가 아니라.
 *
 * 왜 따로 만들었나 (2026-09-18)
 * ─────────────────────────────
 * scripts/translate.mjs 는 **곳마다 한 번씩** 번역을 보낸다. 소개글은 곳마다 다르니
 * 그게 맞지만, **음식 종류는 207,312곳이 1,104가지를 나눠 쓴다.** 그대로 돌리면
 * 「카페」를 **37,076번** 따로 보낸다.
 *
 *   곳마다 보내면   3,919,582자 = 무료 한도(월 50만 자)의 **7.8배** — 한 언어도 못 끝낸다
 *   값만 보내면        31,141자 = 무료 한도의 **6.2%**  — 7개 언어 다 해도 43.6%
 *                     ↑ 126배 차이다
 *
 * 또 하나 — translate.mjs 는 곳마다 `src.indexOf("id: …")` 로 94MB 파일을 다시 훑는다.
 * 소개글 3,149칸에서는 괜찮았지만 20만 곳이면 **데이터 × 데이터**가 된다
 * (감사가 8분 → 74분이 됐던 것과 같은 꼴). 그래서 **번역과 적용을 갈랐다** —
 * 이 스크립트는 **사전 파일만 만들고**, seed.js 는 apply-cuisine-lang.mjs 가 한 번에 훑어 쓴다.
 *
 * 🈯 **영어에서 번역한다** (기본값 --source en)
 *   한국어에서 한자로 갈 때 구글이 크게 틀렸다 — 부대찌개 → 「バッグチゲ」(부대를 負袋=자루로 읽음).
 *   영어 칸은 이미 **로마자 고유명사 + 괄호 설명** 꼴이라 그 함정이 없다:
 *     `Budae-jjigae (army stew)` → 베트남어 → `Budae-jjigae (món hầm quân đội)`
 *   게다가 괄호 **앞의 고유명사에는 번역 금지 표시**를 씌운다(notranslate).
 *   그래서 「음식 이름은 발음 그대로」(CLAUDE.md 🍚)가 저절로 지켜진다.
 *
 * 📦 결과물: data/cuisine-i18n-<lang>.json  = { "한국어 음식 종류": "번역" }
 *   손으로 적은 data/cuisine-i18n-추가.json 과 **같은 모양**이라 다루기 쉽다.
 *
 * 쓰는 법:
 *   node scripts/translate-cuisine.mjs --lang vi              # 맛보기(10개만 보여 준다)
 *   node scripts/translate-cuisine.mjs --lang vi --apply      # 전부 번역해 사전 파일로 저장
 *   node scripts/translate-cuisine.mjs --lang vi --limit 100  # 나눠서
 */
import fs from "fs";
import path from "path";
import { SEED_RESTAURANTS } from "../server/seed.js";

const args = process.argv.slice(2);
const APPLY = args.includes("--apply");
const val = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const LANG = String(val("--lang", "") || "").trim();
const SOURCE = String(val("--source", "en"));
const LIMIT = args.includes("--limit") ? Number(val("--limit")) : Infinity;

// 앱이 쓰는 칸 이름. server/index.js 의 SUMMARY_SUFFIX 와 같아야 한다.
const SUFFIX = { ja: "Ja", zh: "Zh", zhTW: "ZhTW", es: "Es", fr: "Fr", de: "De", vi: "Vi", th: "Th", ru: "Ru", id: "Id" };
// 구글에 보낼 언어 코드(우리 코드와 다른 것만 적는다).
const GOOGLE = { zh: "zh-CN", zhTW: "zh-TW" };

if (!SUFFIX[LANG]) {
  console.error(`❌ --lang 을 정하세요. 쓸 수 있는 값: ${Object.keys(SUFFIX).join(", ")}`);
  process.exit(1);
}
const KEY = (process.env.GOOGLE_TRANSLATE_API_KEY || "").trim();
if (!KEY) {
  console.error("❌ GOOGLE_TRANSLATE_API_KEY 가 없습니다.");
  console.error("   GitHub Actions 에서 돌리거나, 로컬이면 키를 넣고 다시 실행하세요.");
  process.exit(1);
}
const API = "https://translation.googleapis.com/language/translate/v2";
const OUT_FILE = path.join(process.cwd(), `data/cuisine-i18n-${LANG}.json`);
const FIELD = `cuisine${SUFFIX[LANG]}`;
const CJK_OR_KO = /[가-힯぀-ゟ゠-ヿ]/;

const NOTRANSLATE = (s) => `<span class="notranslate">${s}</span>`;
const UNESCAPE = (s) => String(s)
  .replace(/<[^>]*>/g, "")
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
  .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&")
  .replace(/\s+([.,;:!?)\]}»」』）］｝。、，．！？])/g, "$1")
  .trim();

/**
 * 「Budae-jjigae (army stew)」에서 **괄호 앞**에 번역 금지 표시를 씌운다.
 * 그 자리가 한국 음식 이름의 로마자 표기이기 때문이다.
 * ⚠️ 괄호가 없으면(Cafe·Bakery·Western) 그냥 둔다 — 그건 번역돼야 하는 일반 명사다.
 */
function protectProperNoun(en) {
  const m = /^([^()]+?)\s*\(([^)]*)\)\s*$/.exec(en);
  if (!m) return en;
  const head = m[1].trim();
  // 머리말이 일반 영어 단어면(모두 소문자거나 아주 짧으면) 굳이 지키지 않는다.
  if (!/[A-Z]/.test(head) || head.length < 3) return en;
  return `${NOTRANSLATE(head)} (${m[2]})`;
}

/** 이미 제대로 번역된 곳인지 — 영어 복사본은 '아직 안 된 것'으로 본다. */
const doneAlready = (r) => {
  const v = r[FIELD];
  if (!v) return false;
  return !r.cuisineEn || v !== r.cuisineEn;
};

// ── 값 모으기 (여기가 이 스크립트의 요점이다) ──────────────────────────────
const need = new Map();   // 한국어 cuisine → { en, places }
for (const r of SEED_RESTAURANTS) {
  if (!r || !r.cuisine || !r.cuisineEn) continue;
  if (doneAlready(r)) continue;
  const cur = need.get(r.cuisine);
  if (cur) { cur.places++; continue; }
  need.set(r.cuisine, { en: r.cuisineEn, places: 1 });
}
const all = [...need].sort((a, b) => b[1].places - a[1].places);
const picked = all.slice(0, LIMIT === Infinity ? all.length : LIMIT);
const chars = picked.reduce((s, [, v]) => s + [...protectProperNoun(v.en)].length, 0);
const covered = picked.reduce((s, [, v]) => s + v.places, 0);

console.log(`언어: ${LANG} (칸 이름 ${FIELD}) · 원문: ${SOURCE}`);
console.log(`아직 번역이 없는 종류 ${all.length}가지 중 이번에 ${picked.length}가지`);
console.log(`덮는 곳 수 ${covered.toLocaleString()}곳`);
console.log(`보낼 글자 ${chars.toLocaleString()}자 — 구글 무료 한도는 월 500,000자 (${(chars / 5000).toFixed(1)}%)`);
if (chars > 500000) {
  const over = chars - 500000;
  console.log(`⚠️ 한도를 ${over.toLocaleString()}자 넘습니다 — 넘은 만큼만 약 $${(over / 1e6 * 20).toFixed(2)}`);
}
console.log("");
if (!picked.length) { console.log("번역할 게 없습니다."); process.exit(0); }

async function translateBatch(texts) {
  const body = new URLSearchParams();
  for (const t of texts) body.append("q", t);
  body.append("source", SOURCE);
  body.append("target", GOOGLE[LANG] || LANG);
  body.append("format", "html");   // notranslate 를 쓰려면 html 이어야 한다
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(`${API}?key=${encodeURIComponent(KEY)}`, {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body,
    });
    if (res.ok) return (await res.json()).data.translations.map((t) => UNESCAPE(t.translatedText));
    const txt = await res.text();
    if (res.status === 403 && /quota|rateLimit/i.test(txt)) {
      throw new Error("구글 번역 한도를 다 썼습니다 (월 50만 자). 다음 달에 이어서 하세요.");
    }
    if (attempt >= 4) throw new Error(`구글 번역 실패 ${res.status} — ${txt.slice(0, 200)}`);
    await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
  }
}

if (!APPLY) {
  console.log("맛보기 — 곳 수가 많은 10가지만 번역해 봅니다:\n");
  const sample = picked.slice(0, 10);
  const out = await translateBatch(sample.map(([, v]) => protectProperNoun(v.en)));
  sample.forEach(([ko, v], i) => {
    console.log(`  ${ko}  (${v.places.toLocaleString()}곳)`);
    console.log(`    영어 : ${v.en}`);
    console.log(`    ${LANG} : ${out[i]}\n`);
  });
  console.log("(보기만 했습니다. 실제로 사전을 만들려면 --apply 를 붙이세요.)");
  process.exit(0);
}

// ── 전부 번역 ──────────────────────────────────────────────────────────────
const dict = fs.existsSync(OUT_FILE) ? JSON.parse(fs.readFileSync(OUT_FILE, "utf8")) : {};
for (let i = 0; i < picked.length; i += 50) {
  const batch = picked.slice(i, i + 50);
  const out = await translateBatch(batch.map(([, v]) => protectProperNoun(v.en)));
  batch.forEach(([ko], k) => { if (out[k]) dict[ko] = out[k]; });
  console.log(`  ${Math.min(i + 50, picked.length)} / ${picked.length}`);
  await new Promise((r) => setTimeout(r, 200));
}

// 🚨 번역기가 원문을 그대로 돌려준 것은 **번역이 아니다** — 빼고 센다.
let same = 0;
for (const [ko, v] of picked) if (dict[ko] === v.en) { delete dict[ko]; same++; }
// 🚨 한글·가나가 섞여 나오면 뭔가 잘못된 것이다(유럽어·태국어에 있을 리 없다).
if (!["ja", "zh", "zhTW"].includes(LANG)) {
  let bad = 0;
  for (const ko of Object.keys(dict)) if (CJK_OR_KO.test(dict[ko])) { delete dict[ko]; bad++; }
  if (bad) console.log(`⚠️ 한글·가나가 섞여 나온 ${bad}가지를 뺐습니다.`);
}
fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
fs.writeFileSync(OUT_FILE, JSON.stringify(dict, null, 1) + "\n");
console.log(`\n✅ ${OUT_FILE} 에 ${Object.keys(dict).length}가지를 넣었습니다.`);
if (same) console.log(`   (영어 그대로 돌아온 ${same}가지는 뺐습니다 — 번역이 아닙니다)`);
console.log(`   다음: node scripts/apply-cuisine-lang.mjs --lang ${LANG}`);
