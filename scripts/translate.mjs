// 🌐 가게 소개글 자동 번역 — **구글 번역** (2026-07-28 엔진 교체).
//
// 문제: 앱은 12개 언어인데 **가게 소개글만 한국어·영어 두 가지뿐**이었다.
//      일본어를 골라도 소개글은 영어로 나와서, 앱이 "店舗の説明は英語表示です"라고
//      사과 문구까지 띄우고 있었다. 사용자가 화면을 짚어 지적한 부분이다.
//
// 🔁 **왜 DeepL에서 구글로 바꿨나** (2026-07-28 사용자 결정).
//   DeepL 키는 **평생 100만 자**짜리였다(계정 화면에 `Lifetime subscription usage`).
//   한도가 `곳 수 × 언어 수`로 닳는데, 곳 수가 늘수록 가능한 언어가 반비례로 줄었다:
//     · 1,534곳 → 9개 언어 · 3,253곳 → 4.2개 · 8,904곳(서울까지) → **1.6개**
//   즉 도시를 넓히면 12개 언어는 물리적으로 불가능했다. 그래서 규칙이
//   "커버리지를 다 채운 뒤에 딱 한 번 돌린다"였다 — 되돌릴 수 없으니까.
//
//   구글은 **매달 50만 자가 무료**고 달마다 초기화된다. 그래서 제약 자체가 사라진다:
//     · **도시를 채울 때마다 그 도시만 번역하면 된다.** 순서를 고민할 필요가 없다.
//     · 언어도 나중에 얼마든지 더할 수 있다 — 다음 달 한도로 채우면 된다.
//   ⚠️ DeepL 키는 **그대로 남겨 둔다.** 평생 한도를 아직 한 자도 안 썼다.
//      나중에 품질 비교나 특정 언어 보정이 필요하면 그때 쓰면 된다.
//
// 준비물: GitHub Secrets에 **GOOGLE_TRANSLATE_API_KEY**
//   Google Cloud Console → API 및 서비스 → 사용 설정 → "Cloud Translation API"
//   → 사용자 인증 정보 → API 키 만들기. (결제 계정 연결이 필요하지만 월 50만 자는 무료다)
//
// 실행:
//   보기만  : GOOGLE_TRANSLATE_API_KEY=... node scripts/translate.mjs
//   실제 반영: GOOGLE_TRANSLATE_API_KEY=... node scripts/translate.mjs --apply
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
// 동네 이름 표기는 앱의 REGION_LABELS를 그대로 쓴다 — 화면과 같은 값이어야 한다.
import { REGION_LABELS } from "./lib/app-consts.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SEED_FILE = path.join(__dirname, "..", "server", "seed.js");

const args = process.argv.slice(2);
const APPLY = args.includes("--apply");
const LIMIT = args.includes("--limit") ? Number(args[args.indexOf("--limit") + 1]) : Infinity;
const ONLY = args.includes("--lang") ? args[args.indexOf("--lang") + 1] : null;
// --all : 6개 언어 밖의 나머지도 함께 번역한다 (기본은 6개 언어만)
const ALL_LANGS = args.includes("--all");
// 🏷️ **무엇을 번역할까** (2026-09-16 신설). 예전에는 소개글(summary)만 됐다.
//   · summary — 소개글 (예전과 같음, 기본값)
//   · cuisine — 업종 ("감자탕" → カムジャタン). 손님이 목록에서 제일 먼저 읽는 줄이다.
//   🚨 **가게 이름(name)은 일부러 넣지 않았다.** 아래 '동네 이름' 경고와 같은 위험이다 —
//      구글은 한자 고유명사를 **뜻으로 풀어 버린다**(영화동 → 「映画館」). 가게 이름도
//      고유명사라 같은 사고가 난다. 이름은 지금처럼 로마자(nameEn)로 두는 편이 안전하고,
//      손님이 가게에서 그대로 말할 수도 있다(CLAUDE.md "한국 음식 이름은 그대로 쓴다"와 같은 결).
//
// 🧪 **기계 번역·기계 변환 둘 다 안 된다 — 2026-09-16에 실제로 재 봤다.**
//   사용자가 "고유명사는 발음대로 쓰는 거 아니냐"고 물어서 두 가지를 다 시험했다.
//   ① 구글 번역기 — **뜻으로 추측한다.** 맛보기에 이렇게 나왔다:
//        부대찌개 → ja「バッグチゲ」   ← '부대(負袋)=자루'로 읽었다. 정답은 プデチゲ
//                  zh「武大治盖」    ← 엉터리 한자 음역. 정답은 部队锅
//   ② 한글→가타카나 규칙 변환기(직접 만들어 봤다) — **사람 번역 108개로 채점해 10.2%.**
//      두 가지를 기계가 모르기 때문이다:
//        · **외래어** — 「카페」는 프랑스어 café다. 일본어엔 이미 カフェ가 있는데
//          소리대로 옮기면 「カペ」라는 없는 말이 된다. 베이커리·디저트·베이글도 같다.
//        · **소리 변화** — 「떡갈비」는 [떡깔비]로 소리 난다. 사람은 トッカルビ 라고 쓰는데
//          글자대로 옮기면 トクガルビ 다. 닭강정·족발도 같다.
//   → **되는 것은 하나뿐이다: 사람이 확인해 둔 값을 같은 업종에 물려주는 것.**
//     seed 안에 손으로 넣은 업종 번역이 488가지 있고, 그것만으로 골드·레드·그린의
//     40.5%(1,473곳)가 채워진다. 나머지는 영어로 두는 편이 낫다 —
//     CLAUDE.md "빈 칸이 틀린 정보보다 낫다".
const FIELD = args.includes("--field") ? args[args.indexOf("--field") + 1] : "summary";
if (!["summary", "cuisine"].includes(FIELD)) {
  console.error(`❌ --field 는 summary 또는 cuisine 입니다 (받은 값: ${FIELD})`);
  process.exit(1);
}
// 🎯 등급으로 좁힌다 — 손님이 실제로 보는 곳부터 채우려고. 예: --grade gold,red,green
const GRADES = args.includes("--grade")
  ? new Set(args[args.indexOf("--grade") + 1].split(",").map((x) => x.trim()).filter(Boolean))
  : null;

// ⚠️ **반드시 trim한다.** 시크릿에 붙여 넣을 때 줄바꿈이 한 칸 따라 들어오면
//    구글이 400 "API key not valid"를 주는데, 키 자체는 멀쩡해 보여서 원인이 안 보인다.
const KEY = (process.env.GOOGLE_TRANSLATE_API_KEY || "").trim();
if (!KEY) {
  console.error("❌ GOOGLE_TRANSLATE_API_KEY가 없습니다.");
  console.error("   Google Cloud Console → Cloud Translation API 사용 설정 → API 키 만들기");
  console.error("   무료 한도 월 50만 자 — 6개 언어 기준 한 달에 약 578곳을 채울 수 있습니다.");
  process.exit(1);
}
const API = "https://translation.googleapis.com/language/translate/v2";

// 🗣️ **지금 채우는 언어는 6개** (사용자 결정 2026-07-28: "언어 6개").
//
//   ko(원문) · en(이미 손으로 써 뒀다) · **ja · zh · zhTW · vi** ← 기계 번역이 필요한 건 4개뿐.
//   방한객 비중이 큰 순서다 — 중국·일본·대만(홍콩 포함)이 압도적이고 베트남이 빠르게 는다.
//
//   ⚠️ 나머지 6개(es·fr·de·ru·id·th)는 **나중에 달마다 무료 한도로 채운다**
//      (사용자 결정: "추가 언어는 나중에 계속 업데이트"). `--all`로 함께 돌릴 수 있다.
//      번역이 없는 언어는 앱이 영어로 대신 보여 준다 — 화면이 깨지지 않는다.
const CORE = ["ja", "zh", "zhtw", "vi"];
const ALL_TARGETS = [
  { code: "ja",   out: "summaryJa",   lang: "ja" },
  { code: "zh",   out: "summaryZh",   lang: "zh-CN" },
  { code: "zhtw", out: "summaryZhTW", lang: "zh-TW" },
  { code: "vi",   out: "summaryVi",   lang: "vi" },
  { code: "th",   out: "summaryTh",   lang: "th" },
  { code: "es",   out: "summaryEs",   lang: "es" },
  { code: "fr",   out: "summaryFr",   lang: "fr" },
  { code: "de",   out: "summaryDe",   lang: "de" },
  { code: "ru",   out: "summaryRu",   lang: "ru" },
  { code: "id",   out: "summaryId",   lang: "id" },
];
const TARGETS = ALL_TARGETS
  .filter((t) => (ONLY ? t.code === ONLY.toLowerCase() : ALL_LANGS || CORE.includes(t.code)))
  // out 이름은 ALL_TARGETS 에 summaryJa 꼴로 적혀 있다 — 접미사만 떼어 field 에 붙인다.
  .map((t) => ({ ...t, field: FIELD, out: FIELD + t.out.replace(/^summary/, "") }));
if (!TARGETS.length) {
  console.error(`❌ --lang 값이 잘못됐습니다. 쓸 수 있는 값: ${ALL_TARGETS.map((t) => t.code).join(", ")}`);
  process.exit(1);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 🚨 **동네 이름은 번역기에 맡기지 않는다** (2026-07-30 신설. 실제로 크게 데였다).
//
//   구글은 한자 지명을 **뜻으로 풀어 버린다.** 수원·서울 곳들을 훑어보니 절반쯤이 틀렸다:
//     · 영화동  → 「映画館」(영화관!)      · 구운동  → 「運動」(운동!)
//     · 파장동  → 「波長洞」(파장)         · 중동    → 「中東」(중동 지역!)
//     · 권선동  → ja「巻線洞」 zh「观善洞」  (진짜는 勸善洞 — 둘 다 틀리고 서로 다르다)
//     · 정자동  → 「ョンジャドン」          (카타카나가 깨졌다. チ가 빠졌다)
//   맞은 것도 있지만(新堂洞·松竹洞·長安洞) **어느 쪽이 맞는지 우리가 확인할 방법이 없다.**
//   법정동 한자 자료가 없고 이 환경은 웹 조회가 막혀 있다.
//   → CLAUDE.md "확인 못 한 것은 넣지 않는다. 빈 칸이 틀린 정보보다 낫다."
//
//   그래서 동 이름 자리는 **우리가 확인해 둔 표기로 못박고** 번역기가 건드리지 못하게
//   `format=html` + `<span class="notranslate">`로 감싼다(구글이 정한 방식이다).
//   못박을 값은 app.jsx의 REGION_LABELS에서 가져온다 — 화면에 뜨는 바로 그 값이다:
//     ① `ja`/`zh` 칸이 있으면 그 **검증된 한자** (손으로 확인해 둔 340개 동네 — 延南洞·望遠洞)
//     ② 없으면 **로마자** (824개 전부 있다. 수원 56개·서울 신규 467개가 여기 해당)
//   ⚠️ ②가 이상해 보이지 않는다 — 그 동네들은 앱의 동네 칩도 **이미 로마자**로 뜬다
//      (REGION_LABELS에 ja/zh 칸 자체가 없다). 화면과 오히려 일치한다.
const NOTRANSLATE = (s) => `<span class="notranslate">${s}</span>`;
const UNESCAPE = (s) => String(s)
  .replace(/<[^>]*>/g, "")
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
  .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&") // &amp;는 **맨 끝**에 — 먼저 풀면 &amp;lt;가 <가 된다
  // 태그를 걷어내면 빈칸이 남는다. 베트남어에서 "ở Imok-dong ." 처럼 마침표 앞이 떴다.
  .replace(/\s+([.,;:!?)\]}»」』）］｝。、，．！？])/g, "$1")
  .replace(/([(\[{«「『（［｛])\s+/g, "$1")
  .replace(/[ \t]{2,}/g, " ")
  .trim();

/**
 * 소개글의 동 이름을 **확인된 표기**로 바꾸고 번역 금지 표시를 씌운다.
 *
 * 무엇으로 바꾸나 — 좋은 것부터:
 *   ① 그 언어의 검증된 한자 (REGION_LABELS.ja/zh — 손으로 확인해 둔 340개 동네)
 *      → 일본어 화면에 「延南洞」처럼 제대로 나온다. 로마자보다 훨씬 자연스럽다.
 *   ② 없으면 로마자 (REGION_LABELS.en — 824개 전부 있다)
 *      → 수원 56개·서울 신규 467개가 여기 해당한다. 한자를 모르니 추측하지 않는다.
 * 둘 다 없으면 손대지 않는다.
 */
function protectRegion(text, koRegion, code) {
  const ko = String(koRegion || "").replace(/\(.*?\)/g, "").trim();
  if (!ko || ko.length < 2 || !text.includes(ko)) return text;
  const label = regionLabelFor(koRegion, code);
  if (!label) return text;
  return text.split(ko).join(NOTRANSLATE(label));
}

/** 그 언어에서 이 동네를 뭐라고 적을지 — 검증된 한자가 있으면 그것, 없으면 로마자. */
export function regionLabelFor(koRegion, code) {
  const bare = (s) => String(s || "").replace(/\(.*?\)/g, "").trim();
  const key = { ja: "ja", zh: "zh", zhtw: "zhTW" }[String(code).toLowerCase()];
  const table = key ? REGION_LABELS[key] : null;
  return bare((table && table[koRegion]) || REGION_LABELS.en[koRegion] || "");
}

// 구글은 한 번에 여러 문장을 받는다(q를 여러 개). 50개씩 묶어 호출 수를 줄인다.
async function translateBatch(texts, targetLang) {
  const body = new URLSearchParams();
  for (const t of texts) body.append("q", t);
  body.append("source", "ko");
  body.append("target", targetLang);
  // ⚠️ text가 아니라 html이다 — notranslate를 쓰려면 html이어야 한다.
  //    대신 돌아온 값에 &amp;·&#39; 같은 것이 섞이므로 UNESCAPE로 반드시 풀어야 한다.
  body.append("format", "html");
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(`${API}?key=${encodeURIComponent(KEY)}`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
    if (res.ok) return (await res.json()).data.translations.map((t) => UNESCAPE(t.translatedText));
    const txt = await res.text();
    // 403 + userRateLimitExceeded / quotaExceeded → 한도. 그 외 403은 키 문제다.
    if (res.status === 403 && /quota|rateLimit/i.test(txt)) {
      throw new Error("구글 번역 한도를 다 썼습니다 (월 50만 자). 다음 달에 이어서 하거나 결제 한도를 올리세요.");
    }
    if (res.status === 400 || res.status === 403) {
      throw new Error(
        `구글이 키를 받지 않습니다 (HTTP ${res.status}).\n` +
        "   확인할 것: ① 시크릿 값에 공백·줄바꿈이 섞이지 않았는지 ② Cloud Translation API가 사용 설정됐는지\n" +
        `   ③ 키에 API 제한이 걸려 있지 않은지\n   응답: ${txt.slice(0, 200)}`
      );
    }
    if (attempt >= 3 || (res.status !== 429 && res.status < 500)) {
      throw new Error(`구글 번역 오류 HTTP ${res.status}: ${txt.slice(0, 200)}`);
    }
    console.error(`  [재시도 ${attempt}/2] HTTP ${res.status}`);
    await sleep(attempt * 2000);
  }
}

// 이미 번역이 있는 곳은 건드리지 않는다 — 손으로 쓴 문장을 기계 번역이 덮으면 손해다.
//
// 🚨 **'칸이 있다'와 '번역돼 있다'는 다르다** (2026-09-16에 세어 보고 알았다).
//    `cuisineJa`·`cuisineZh` 는 206,591곳에 **있지만 99.5%가 영어를 그대로 복사한 것**이다 —
//    등록 스크립트(register-candidates)가 영어를 세 칸에 똑같이 넣기 때문이다.
//    `!r[t.out]` 만 보면 그 20만 곳을 전부 '이미 번역됨'으로 넘겨 버린다.
//    → 영어 칸과 **같으면 아직 번역 안 된 것**으로 본다.
const doneAlready = (r, t) => {
  const v = r[t.out];
  if (!v) return false;
  const en = r[t.field + "En"];
  return !en || v !== en;          // 영어와 같으면 복사본이다 — 아직 안 된 것
};
const jobs = [];
for (const r of SEED_RESTAURANTS) {
  if (!r) continue;
  if (GRADES && !GRADES.has(r.grade)) continue;
  // 보낼 문장은 동 이름을 **그 언어의 확인된 표기**로 바꾸고 번역 금지 표시를 씌운 것이다.
  for (const t of TARGETS) {
    if (r[t.field] && !doneAlready(r, t)) {
      jobs.push({ id: r.id, name: r.name, text: protectRegion(r[t.field], r.region, t.code), out: t.out, lang: t.lang });
    }
  }
}
const picked = jobs.slice(0, LIMIT === Infinity ? jobs.length : LIMIT);
const chars = picked.reduce((s, j) => s + j.text.length, 0);

console.log(`언어: ${TARGETS.map((t) => t.code).join(", ")}${ALL_LANGS ? " (--all)" : " (기본 6개 언어 구성)"}`);
console.log(`번역할 칸 ${jobs.length}개 중 이번에 ${picked.length}개`);
console.log(`글자 수 ${chars.toLocaleString()}자 — 구글 무료 한도는 **월 500,000자**`);
if (chars > 500000) {
  // ⚠️ 요금은 **넘은 만큼만** 붙는다. 처음엔 총량 전체에 요금을 매겨 $12라고 찍었는데
  //    실제로는 $2였다 — 겁먹고 쪼개 돌릴 뻔했다. 숫자를 틀리게 보여 주면 판단이 틀어진다.
  const over = chars - 500000;
  console.log(`⚠️ 무료 한도(월 50만 자)를 ${over.toLocaleString()}자 넘습니다.`);
  console.log(`   넘은 만큼만 요금이 붙습니다 — 100만 자당 $20 → 약 $${(over / 1e6 * 20).toFixed(2)}`);
  console.log(`   공짜로만 하려면 --limit 으로 쪼개 돌리고 나머지는 다음 달에 이어서 하세요.`);
}
console.log("");
if (!picked.length) { console.log("번역할 게 없습니다."); process.exit(0); }

if (!APPLY) {
  console.log("맛보기 3개만 번역해 봅니다 —\n");
  for (const lang of [...new Set(picked.map((j) => j.lang))]) {
    const sample = picked.filter((j) => j.lang === lang).slice(0, 3);
    if (!sample.length) continue;
    let out;
    try { out = await translateBatch(sample.map((s) => s.text), lang); }
    catch (e) { console.log(`[${lang}] ⚠️ 사용할 수 없습니다 — ${e.message.slice(0, 160)}\n`); continue; }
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
const blocked = new Set();
for (let i = 0; i < picked.length; i += 50) {
  const batch = picked.slice(i, i + 50);
  const byLang = {};
  for (const b of batch) (byLang[b.lang] = byLang[b.lang] || []).push(b);
  for (const [lang, items] of Object.entries(byLang)) {
    if (blocked.has(lang)) continue;
    try {
      const out = await translateBatch(items.map((x) => x.text), lang);
      items.forEach((x, k) => results.push({ ...x, translated: out[k] }));
    } catch (e) {
      blocked.add(lang);
      console.error(`  ⚠️ ${lang}는 건너뜁니다 — ${e.message.slice(0, 160)}`);
    }
  }
  console.log(`  ${Math.min(i + 50, picked.length)} / ${picked.length}`);
  await sleep(200);
}

// seed.js는 손으로 쓴 자바스크립트 파일이라 통째로 다시 쓰지 않고,
// 각 항목의 summaryEn 뒤에 새 칸을 끼워 넣는다. 못 찾으면 건너뛰고 알린다.
let src = fs.readFileSync(SEED_FILE, "utf8");
let done = 0, missed = [];
for (const r of results) {
  const esc = (s) => s.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  const start = src.indexOf(`id: ${r.id},`);
  if (start < 0) { missed.push(r); continue; }
  const end = src.indexOf("\n  {", start + 1);
  const chunk = src.slice(start, end < 0 ? undefined : end);
  // 🚨 **가게의 소개글 줄만 골라야 한다** (2026-07-28에 여기서 데었다).
  //
  //   예전 항목들은 **메뉴 하나하나에도 summary/summaryEn이 있다.** 그런데 처음 코드는
  //   "마지막 summary 줄 뒤에 붙인다"라서, 가게 소개글 번역이 **맨 끝 메뉴 항목 안에**
  //   들어갔다. 537칸이 그렇게 박혔다 —
  //     소문난성수감자탕의 가게 소개 일본어가 '뼈해장국' 메뉴 설명 자리에 들어가 있었다.
  //   화면에는 메뉴 설명으로 뜨니 **문법도 안 깨지고 감사에도 안 걸린다.** 되돌려서 고쳤다.
  //
  //   가르는 법은 **들여쓰기**다. 가게 칸은 4칸, 메뉴 안의 칸은 8칸 이상이다.
  //   그중 마지막 것(=summaryEn이 있으면 그 뒤)에 붙인다.
  const all = [...chunk.matchAll(/\n( +)summary(En)?: "(?:[^"\\]|\\.)*",/g)];
  const own = all.filter((x) => x[1].length <= 4); // 가게 자신의 칸만
  if (!own.length) { missed.push(r); continue; }
  const anchor = own[own.length - 1][0];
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
