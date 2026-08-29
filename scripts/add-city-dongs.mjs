// 🏙️ 새 도시의 법정동을 REGION_TREE에 통째로 등록한다 (`docs/새-도시-시작하기.md` 1단계).
//
// 왜 만들었나 (2026-07-28, 서울을 열며):
//   1단계는 **건너뛰면 나머지가 전부 헛도는** 단계다. 그런데 지금까지는 손으로 적었다 —
//   의정부 13개, 수원 56개까지는 됐지만 **서울은 467개**다. 손으로 467개를 적으면
//   반드시 몇 개는 빠지고, 빠진 것은 아무도 못 찾는다(자일동 밀가마가 그렇게 묻혔다).
//   남은 도시가 180곳이 넘으므로 이건 사람이 할 일이 아니라 기계가 할 일이다.
//
// 근거 자료: `data/법정동-전체.json` — 행정표준코드관리시스템의 법정동 코드다.
//   **이미 손으로 확인해 둔 두 도시로 검증했다**: 의정부 13개·수원 56개가 글자 하나까지
//   똑같이 나왔다(자일동·산곡동·낙양동, 매산로1~3가·팔달로1~3가 포함).
//
// 이 스크립트가 지키는 것:
//   ① **기존 열쇠(region 값)를 절대 건드리지 않는다.** 이미 등록된 가게가 화면에서 사라진다.
//   ② 이름이 겹치면 괄호를 붙인다 — 다른 시·군과 겹치면 `(서울)`,
//      같은 시 안에서 겹치면 `(마포)`처럼 구 이름으로. 열쇠가 겹치면 두 동네가 섞인다.
//   ③ `REGION_LABELS.en`을 같이 채운다. 없으면 `regionLabel()`이 **한글을 그대로 흘린다.**
//
// 실행:
//   node scripts/add-city-dongs.mjs --sido 서울특별시 --city-key seoul          (맛보기)
//   node scripts/add-city-dongs.mjs --sido 서울특별시 --city-key seoul --apply  (실제 반영)
//
// ⚠️ 고친 뒤엔 반드시 `node scripts/compile-frontend.mjs`.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { REGION_TREE } from "./lib/app-consts.mjs";
import { romanizeDong } from "./lib/romanize.mjs";
import { SEED_RESTAURANTS } from "../server/seed.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_JSX = path.join(__dirname, "..", "public", "app.jsx");
const BJD = path.join(__dirname, "..", "data", "법정동-전체.json");

const args = process.argv.slice(2);
const argOf = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : null);
const SIDO = argOf("--sido");
const CITY_KEY = argOf("--city-key");
const CITY_SUFFIX = argOf("--suffix"); // 괄호에 넣을 짧은 이름 (없으면 REGION_TREE의 name)
const APPLY = args.includes("--apply");

if (!SIDO || !CITY_KEY) {
  console.error("사용법: node scripts/add-city-dongs.mjs --sido 서울특별시 --city-key seoul [--apply]");
  process.exit(1);
}

const city = REGION_TREE.find((p) => p.key === CITY_KEY);
if (!city) { console.error(`REGION_TREE에 key="${CITY_KEY}"가 없습니다.`); process.exit(1); }
const SUFFIX = CITY_SUFFIX || city.name;

// ── 법정동 자료 읽기 ─────────────────────────────────────────────────────────
const rows = fs.readFileSync(BJD, "utf8").trim().split("\n").map((l) => JSON.parse(l))
  .filter((r) => r.sido === SIDO && r.level === "읍면동");
if (!rows.length) { console.error(`${SIDO}의 법정동을 찾지 못했습니다.`); process.exit(1); }

// 🏙️ 수원시·성남시처럼 안에 구가 있는 시는 법정동 자료의 sigungu가 "수원시 장안구"
//    식으로 구까지 붙어 나온다. 그런데 REGION_TREE는 그런 시를 (수원시가 그렇듯) **구를
//    가르지 않고 시 하나로 합쳐** 등록해 왔다 — 화면에서 "수원시 전체"로 고르게 하기
//    위해서다. sigungu가 이미 등록된 구 이름으로 시작하면("수원시 장안구".startsWith
//    ("수원시 ")) 그 구 밑으로 합친다. 여주시 대신면처럼 면 단위가 딸려 나오는 경우도
//    같은 방식으로 걸린다.
function groupNameFor(sigungu) {
  const hit = city.districts.find((d) => sigungu === d.name || sigungu.startsWith(`${d.name} `));
  return hit ? hit.name : sigungu;
}
const byGu = new Map();
for (const r of rows) {
  const g = groupNameFor(r.sigungu);
  if (!byGu.has(g)) byGu.set(g, []);
  byGu.get(g).push(r.umd);
}

// 이 시·도 안에서 이름이 겹치는 법정동 (예: 신사동 = 은평구·강남구)
const nameCount = new Map();
for (const r of rows) nameCount.set(r.umd, (nameCount.get(r.umd) || 0) + 1);

// ── 지금 쓰이고 있는 열쇠들 ──────────────────────────────────────────────────
const baseOf = (k) => String(k).replace(/\s*[(（][^)）]*[)）]\s*$/, "");
const keysEverywhere = new Set(REGION_TREE.flatMap((p) => p.districts.flatMap((d) => d.dongs)));
const keysOutsideCity = new Set(
  REGION_TREE.filter((p) => p.key !== CITY_KEY).flatMap((p) => p.districts.flatMap((d) => d.dongs))
);
const seedCount = new Map();
for (const r of SEED_RESTAURANTS) seedCount.set(r.region, (seedCount.get(r.region) || 0) + 1);

// ── 각 구마다 무엇을 더할지 정한다 ───────────────────────────────────────────
const plan = [];   // { gu, added: [key], skipped: [{umd, why}] }
const allNewKeys = [];
for (const [gu, umds] of byGu) {
  // 🏛️ 세종시처럼 "구" 층이 없는 특별자치시는 법정동 자료의 sigungu가 빈 문자열이다.
  //    이때 REGION_TREE에 구 하나만 있으면(예: "세종시") 이름이 달라도 그 구에 매칭한다 —
  //    구가 없다는 사실 자체가 도시 전체가 구 하나라는 뜻이라 다른 도시와 혼동될 일이 없다.
  const district = gu === "" && city.districts.length === 1
    ? city.districts[0]
    : city.districts.find((d) => d.name === gu);
  if (!district) { plan.push({ gu, missing: true, added: [], skipped: [] }); continue; }
  const haveBases = new Set(district.dongs.map(baseOf));
  const added = [], skipped = [];
  for (const umd of umds) {
    if (haveBases.has(umd)) { skipped.push({ umd, why: "이미 등록됨" }); continue; }
    let key = umd;
    if (nameCount.get(umd) > 1) key = `${umd}(${gu.replace(/[구군시]$/, "")})`;  // 시 안에서 겹침
    else if (keysOutsideCity.has(umd)) key = `${umd}(${SUFFIX})`;                // 다른 시·군과 겹침
    if (keysEverywhere.has(key)) { skipped.push({ umd, why: `열쇠 ${key} 이미 사용 중` }); continue; }
    keysEverywhere.add(key);
    haveBases.add(umd);
    added.push(key);
    allNewKeys.push(key);
  }
  plan.push({ gu, added, skipped, district });
}

// ── 보고 ────────────────────────────────────────────────────────────────────
console.log(`\n🏙️ ${SIDO} → REGION_TREE "${CITY_KEY}" (${APPLY ? "실제 반영" : "맛보기 — 파일을 고치지 않습니다"})\n`);
let totalAdd = 0;
for (const p of plan) {
  if (p.missing) { console.log(`  ❌ ${p.gu} — REGION_TREE에 이 구가 없습니다. 먼저 districts에 추가하세요.`); continue; }
  totalAdd += p.added.length;
  const before = p.district.dongs.length;
  console.log(`  ${String(p.added.length).padStart(3)}개 추가  ${p.gu.padEnd(7)} (${before} → ${before + p.added.length}동)`);
}
console.log(`\n  합계 ${totalAdd}개 추가 · 건너뜀 ${plan.reduce((a, p) => a + p.skipped.length, 0)}개`);

const renamed = allNewKeys.filter((k) => k !== baseOf(k));
if (renamed.length) {
  console.log(`\n  🏷️ 이름이 겹쳐 괄호를 붙인 곳 ${renamed.length}개:`);
  for (const k of renamed) console.log(`     ${k}   ← 기존 "${baseOf(k)}"에 ${seedCount.get(baseOf(k)) || 0}곳이 등록돼 있음`);
}
const skippedReal = plan.flatMap((p) => (p.skipped || []).filter((s) => s.why !== "이미 등록됨"));
if (skippedReal.length) {
  console.log(`\n  ⚠️ 넣지 못한 것 ${skippedReal.length}개:`);
  for (const s of skippedReal) console.log(`     ${s.umd} — ${s.why}`);
}

if (!APPLY) {
  console.log(`\n  → 확인했으면 --apply 를 붙여 다시 실행하세요.\n`);
  process.exit(0);
}

// ── app.jsx 고치기 ──────────────────────────────────────────────────────────
let src = fs.readFileSync(APP_JSX, "utf8");

// 🚨 **고칠 자리를 그 시·도 블록 안으로 가둔다** (2026-08-10에 당했다).
//    구 이름만으로 찾으면 파일에서 **맨 처음 걸린 것**을 고친다 —
//    부산을 넣었더니 부산 중구 대신 **서울 중구**의 dongs가 통째로 부산 것으로 덮였다.
//    (중구·서구·동구·남구·북구·강서구… 는 여러 시·도에 다 있다. 서울은 맨 앞이라 안 걸렸던 것뿐)
//    감사 ❌B3가 2,208건으로 잡아 줬다 — 서울 중구 83개 동이 통째로 사라진 것이었다.
const provAt = src.search(new RegExp(`\\{ key: "${CITY_KEY}", name:`));
if (provAt < 0) { console.error(`❌ REGION_TREE에서 key "${CITY_KEY}"를 찾지 못했습니다.`); process.exit(1); }
const nextAt = (() => {
  const m = /\n  \{ key: "[a-z]+", name:/.exec(src.slice(provAt + 10));
  return m ? provAt + 10 + m.index : src.indexOf("\n];", provAt);
})();
const head = src.slice(0, provAt);
let block = src.slice(provAt, nextAt);
const tail = src.slice(nextAt);

// ① 각 구의 dongs 배열을 다시 쓴다 (기존 순서는 그대로 두고 뒤에 붙인다)
for (const p of plan) {
  if (p.missing || !p.added.length) continue;
  const merged = [...p.district.dongs, ...p.added];
  // ⚠️ 세종시처럼 gu(법정동 자료의 sigungu)가 빈 문자열이면 실제 district.name("세종시")으로 찾는다.
  const re = new RegExp(`(\\{ name: "${p.district.name}",[^\\n]*?dongs: )\\[[^\\]]*\\]`);
  if (!re.test(block)) { console.error(`❌ ${p.district.name}의 dongs 배열을 app.jsx에서 찾지 못했습니다.`); process.exit(1); }
  // 길어지므로 여러 줄로 접어 적는다
  const lines = [];
  let cur = "";
  for (const d of merged) {
    const piece = `"${d}", `;
    if (cur.length + piece.length > 104) { lines.push(cur.trimEnd()); cur = ""; }
    cur += piece;
  }
  if (cur.trim()) lines.push(cur.trimEnd().replace(/,$/, ""));
  const body = lines.length > 1
    ? `[\n        ${lines.join("\n        ")}\n      ]`
    : `[${merged.map((d) => `"${d}"`).join(", ")}]`;
  block = block.replace(re, `$1${body}`);
}
src = head + block + tail;

// ✅ **되돌아가서 확인한다** — 다른 시·도의 동이 하나라도 줄면 그 자리에서 멈춘다.
//    (위 사고는 "성공" 메시지를 띄우고 넘어갔다. 감사까지 가기 전에 여기서 잡는다)
{
  const dongSet = (text) => {
    const i = text.indexOf("const REGION_TREE");
    const j = text.indexOf("\nconst ", i + 10);
    const s = new Set();
    for (const m of text.slice(i, j).matchAll(/dongs:\s*\[([^\]]*)\]/g))
      for (const q of m[1].matchAll(/"([^"]+)"/g)) s.add(q[1]);
    return s;
  };
  const was = dongSet(fs.readFileSync(APP_JSX, "utf8"));
  const gone = [...was].filter((d) => !dongSet(src).has(d));
  if (gone.length) {
    console.error(`\n❌ 동 ${gone.length}개가 사라집니다 — 반영하지 않았습니다: ${gone.slice(0, 10).join(" ")}…`);
    process.exit(1);
  }
}

// ② REGION_LABELS.en 채우기 — 없으면 화면에 한글이 그대로 샌다
// ⚠️ 앞에 경계를 둔다. 없으면 짧은 이름이 긴 이름 **안에서** 걸린다 —
//    2026-07-28에 "화동"이 "방화동:"에 걸려 초동·화동·계동·대신동·능동 5개가 표기 없이 넘어갔다.
const needLabel = allNewKeys.filter(
  (k) => !new RegExp(`(?<![\\w가-힣])["']?${k.replace(/[()]/g, "\\$&")}["']?\\s*:`).test(src)
);
if (needLabel.length) {
  const anchor = src.indexOf("const REGION_LABELS = {");
  const enAt = src.indexOf("en: {", anchor);
  if (enAt < 0) { console.error("❌ REGION_LABELS.en을 찾지 못했습니다."); process.exit(1); }
  const insertAt = enAt + "en: {".length;
  const entries = needLabel.map((k) => `"${k}": "${romanizeDong(k)}"`);
  const wrapped = [];
  let cur = "";
  for (const e of entries) {
    const piece = e + ", ";
    if (cur.length + piece.length > 100) { wrapped.push(cur.trimEnd()); cur = ""; }
    cur += piece;
  }
  if (cur.trim()) wrapped.push(cur.trimEnd());
  src = src.slice(0, insertAt)
    + `\n    // ── ${SIDO} 법정동 (${new Date().toISOString().slice(0, 10)}, scripts/add-city-dongs.mjs) ──\n    `
    + wrapped.join("\n    ") + "\n   "
    + src.slice(insertAt);
  console.log(`\n  🔤 REGION_LABELS.en에 ${needLabel.length}개 표기 추가`);
}

fs.writeFileSync(APP_JSX, src);
console.log(`\n  ✅ public/app.jsx 반영 완료. 이제 \`node scripts/compile-frontend.mjs\`를 돌리세요.\n`);
