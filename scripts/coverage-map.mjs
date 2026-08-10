// 🗺️ 커버리지 지도 — "무엇이 빠졌는지"를 사람이 아니라 기계가 먼저 말한다.
//
// 왜 만들었나 (2026-07-26, 사용자 지적):
//   "내가 의정부 사람이라 부족분을 수정할 수 있었지만 다른 지역은 불가능하다."
//
//   지금까지 빠진 걸 찾아낸 방법은 **사용자가 눈으로 보고 말해 주는 것**뿐이었다.
//   그런데 이 세션에서 드러난 두 구멍은 **숫자만 세어 봤으면 즉시 보였다**:
//     · 의정부에 삼겹살은 39곳인데 **부대찌개는 4곳** — 부대찌개가 태어난 도시인데.
//     · 자일동·산곡동·낙양동은 **0곳** — "인구가 적어서"라고 넘겼지만 실제로는 노포가 있었다.
//   그 계산을 사람이 안 하고 있었을 뿐이다. 이 스크립트가 그걸 대신한다.
//
// 무엇을 보여주나:
//   ① 동네별 곳 수 — 0곳·1~2곳인 동네(=아직 안 본 동네)를 먼저 올린다
//   ② 장르별 곳 수 — 그 도시의 대표 메뉴가 비어 있으면 바로 보인다
//   ③ 동네 × 장르 격자에서 **비어 있는 칸** — 다음에 검색할 조합이 곧 이 목록이다
//   ④ 등급 분포 — 블랙만 잔뜩이면 발굴은 했지만 검증을 안 한 상태다
//
// 실행: node scripts/coverage-map.mjs --city 의정부시
//       node scripts/coverage-map.mjs                 (전국 시·군 요약)
//       node scripts/coverage-map.mjs --city 의정부시 --grid   (동네×장르 격자까지)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SEED_RESTAURANTS } from "../server/seed.js";
import { REGION_TREE, GENRE_RE, GENRE_KEYS, genresOf, cityDongs } from "./lib/app-consts.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const args = process.argv.slice(2);
const CITY = args.includes("--city") ? args[args.indexOf("--city") + 1] : null;
// 🌏 중구·서구·남구는 여러 시·도에 있다 — 시·도를 안 주면 맨 앞(서울)이 잡힌다(2026-08-10).
const SIDO = args.includes("--sido") ? args[args.indexOf("--sido") + 1] : null;
const GRID = args.includes("--grid");

const all = SEED_RESTAURANTS.filter(Boolean);
const byRegion = new Map();
for (const r of all) {
  if (!byRegion.has(r.region)) byRegion.set(r.region, []);
  byRegion.get(r.region).push(r);
}

// ── 전국 요약 모드: 시·군별로 몇 곳인지, 빈 동네가 몇 개인지 ────────────────────
if (!CITY) {
  console.log("\n🗺️ 전국 커버리지 요약 — 시·군별 (빈 동네가 많은 곳부터)\n");
  const rows = [];
  for (const p of REGION_TREE) {
    for (const d of p.districts || []) {
      const dongs = d.dongs || [];
      const counts = dongs.map((x) => (byRegion.get(x) || []).length);
      const total = counts.reduce((a, b) => a + b, 0);
      const empty = counts.filter((c) => c === 0).length;
      const thin = counts.filter((c) => c > 0 && c <= 2).length;
      rows.push({ city: d.name, total, dongs: dongs.length, empty, thin });
    }
  }
  // 🚨 이 지도의 가장 중요한 한계 — **빈 동네는 REGION_TREE에 그 동네가 등록돼 있을 때만 보인다.**
  //    법정동을 전부 등록한 곳은 의정부시(13)·수원시(56)·서울 25개 구(467)뿐이고, 나머지는 맛집이 있는 동네만 넣었다.
  //    그래서 "빈동네 0"이 "다 채웠다"는 뜻이 아니다 — **셀 수 있는 칸 자체가 없다는 뜻**이다.
  //    새 도시를 시작할 때 **법정동 전체를 REGION_TREE에 먼저 넣어야** 구멍이 보인다.
  //    이게 밀가마(자일동)를 놓친 것과 같은 구조의 문제다: 볼 자리를 안 만들면 안 보인다.
  const UNMAPPED = 4; // 동네 수가 이보다 적으면 법정동을 다 등록하지 않은 것으로 본다
  rows.sort((a, b) => b.empty - a.empty || b.thin - a.thin || b.total - a.total);
  console.log("  빈동네 얇음 총곳수  동네수  시·군");
  for (const r of rows.slice(0, 30)) {
    const mark = r.empty ? "❗" : r.dongs < UNMAPPED ? "🕳️ " : r.thin ? "·" : "✅";
    console.log(
      `  ${String(r.empty).padStart(5)} ${String(r.thin).padStart(4)} ${String(r.total).padStart(6)}  ${String(r.dongs).padStart(5)}   ${mark} ${r.city}`
    );
  }
  const unmapped = rows.filter((r) => r.dongs < UNMAPPED);
  console.log(`\n  (전체 ${rows.length}개 시·군 중 상위 30개. '빈동네'는 등록이 0곳인 동네 수)`);
  console.log(`\n  🚨 **"빈동네 0"이 "다 채웠다"는 뜻이 아니다.**`);
  console.log(`     빈 동네는 REGION_TREE에 그 동네가 있을 때만 보인다. 지금 법정동을 전부`);
  console.log(`     등록한 도시는 **의정부시(13)·수원시(56)·서울 25개 구(467)뿐**이고, 나머지는 맛집이 있는 동네만 넣었다.`);
  console.log(`     → 동네가 ${UNMAPPED}개 미만인 시·군 **${unmapped.length}곳(🕳️ 표시)** 은 셀 칸 자체가 없다.`);
  console.log(`     새 도시를 시작하면 **법정동 전체를 REGION_TREE에 먼저 넣을 것.** 그래야 구멍이 보인다.`);
  console.log(`\n  한 도시를 파려면: node scripts/coverage-map.mjs --city <시·군 이름> --grid\n`);
  process.exit(0);
}

// ── 도시 모드 ────────────────────────────────────────────────────────────────
const dongs = cityDongs(CITY, SIDO);
if (!dongs.length) {
  console.error(`❌ REGION_TREE에 "${CITY}"라는 시·군이 없습니다.`);
  console.error("   쓸 수 있는 이름은 node scripts/coverage-map.mjs 로 확인하세요.");
  process.exit(1);
}
const dongSet = new Set(dongs);
const scope = all.filter((r) => dongSet.has(r.region));

console.log(`\n🗺️ ${CITY} 커버리지 — 총 ${scope.length}곳 / 법정동 ${dongs.length}개\n`);

// ① 동네별
console.log("① 동네별 — 적은 곳부터 (여기가 다음 회차 목표다)");
const dongRows = dongs.map((d) => ({ d, n: (byRegion.get(d) || []).length }));
dongRows.sort((a, b) => a.n - b.n);
for (const { d, n } of dongRows) {
  const mark = n === 0 ? "❗ 비었음" : n <= 2 ? "·  얇음 " : "✅       ";
  console.log(`   ${mark} ${String(n).padStart(3)}곳  ${d}`);
}

// ② 장르별
console.log("\n② 장르별 — 적은 곳부터");
// ⚠️ category로 거르지 않는다 — 앱의 byCategory()도 장르 탭에서는 category를 안 본다.
//    (처음엔 category==="food"만 셌다가 카페 10곳이 든 coffee가 0곳으로 나왔다. 앱과 달라지면
//     이 지도는 거짓말을 한다. **항상 app.jsx와 같은 방식으로 세야 한다.**)
const genreRows = GENRE_KEYS.map((k) => ({
  k,
  n: scope.filter((r) => GENRE_RE[k].test(`${r.cuisine || ""} ${r.name || ""}`)).length,
}));
genreRows.sort((a, b) => a.n - b.n);
const zero = genreRows.filter((g) => !g.n).map((g) => g.k);
const some = genreRows.filter((g) => g.n);
console.log(`   ❗ 0곳인 장르 (${zero.length}개): ${zero.join(" ") || "없음"}`);
for (const { k, n } of some) console.log(`   ${n <= 2 ? "· " : "✅"} ${String(n).padStart(3)}곳  ${k}`);

// ③ 등급 분포 — 블랙이 많으면 발굴만 하고 검증을 안 한 상태다
console.log("\n③ 등급 분포");
const g = { red: 0, green: 0, black: 0, 없음: 0 };
scope.forEach((r) => { g[r.grade] === undefined ? g["없음"]++ : g[r.grade]++; });
// ⚠️ 2026-07-26 고침: 예전에는 seed의 `fallback.blogCount`를 봤는데 **그건 낡은 자리**다.
//    regrade는 실측치를 `server/blog-data.json`에 쓴다. 그래서 의정부 131곳을 다 재고도
//    "실측 완료 2곳"이라고 거짓 보고를 했다 — 감사 W3가 같은 이유로 틀렸던 것과 같은 사고다.
//    검사는 **진짜 저장소**를 봐야 한다.
let measuredIds = new Set();
try {
  const raw = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "server", "blog-data.json"), "utf8"));
  measuredIds = new Set(Object.keys(raw.byId || raw).map(Number));
} catch { /* 파일이 없으면 전부 미측정으로 본다 */ }
const measured = scope.filter((r) => measuredIds.has(r.id)).length;
console.log(`   🔴 ${g.red}  🟢 ${g.green}  ⬛ ${g.black}  (등급 없음 ${g["없음"]})`);
console.log(
  measured >= scope.length
    ? `   블로그 실측 완료 ${measured}곳 / ${scope.length}곳 — 전부 실제로 센 값이다`
    : `   블로그 실측 완료 ${measured}곳 / ${scope.length}곳 — 나머지는 추정값이다`,
);
if (measured < scope.length)
  console.log(`   → node scripts/regrade.mjs --city ${CITY.replace(/시$|군$/, "")} 로 확정할 것`);

// ④ 동네 × 장르 격자 — 다음에 검색할 조합 목록
if (GRID) {
  console.log("\n④ 동네 × 장르 — 비어 있는 칸 (곧 다음 검색어 목록이다)");
  console.log("   ※ 모든 칸을 채울 필요는 없다. 그 동네에 그 장르가 실제로 없을 수도 있다.");
  console.log("   ※ 다만 **시 전체에 그 장르가 있는데 이 동네만 0**이면 확인해 볼 값이 있다.\n");
  const cityHasGenre = new Set(some.map((x) => x.k));
  for (const d of dongs) {
    const rs = byRegion.get(d) || [];
    const have = new Set(rs.flatMap(genresOf));
    const missing = [...cityHasGenre].filter((k) => !have.has(k));
    if (!missing.length) continue;
    console.log(`   ${d} (${rs.length}곳) — 없는 장르: ${missing.join(" ")}`);
  }
}

console.log("\n다음 단계 — 빠진 걸 실제로 찾으려면:");
console.log(`   node scripts/discover-local.mjs --city ${CITY}   (네이버 지역검색으로 후보 긁기)\n`);
