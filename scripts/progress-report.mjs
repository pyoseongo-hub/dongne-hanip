// 📊 진행률 보고 — 어디를 얼마나 채웠나 (2026-08-07 사용자 요청: "진행상황 퍼센트 그래프로
//    매일 보고해 오후 1시 / 도별 대도시별 서울은 구별").
//
// 세는 법 — **동(법정동) 기준**이다. 곳 수가 아니라 동으로 세는 이유:
//   곳 수는 상권이 조밀한 곳에서 저절로 커진다(강남 1,003 vs 도봉 6). 그걸로는
//   "얼마나 남았나"를 알 수 없다. **일은 동 단위로 돈다** — 동 하나에 검색 262회.
//   그래서 남은 일의 크기를 정직하게 보여 주는 건 동 비율이다.
//
//   · 분모 = 그 지역의 **도시형 법정동**(이름이 동·가로 끝나는 것). 출처 data/법정동-전체.json
//     (읍·면·리는 뺀다. 전국 19,979개 중 16,343개가 읍면리인데 거기까지 격자로 훑으면
//      200일을 쓰고 대부분 빈 칸을 확인하는 데 쓴다 — docs/전국-확장-계획.md §2)
//   · 분자 = **가게가 한 곳이라도 등록된 동**. REGION_TREE에 칸이 있어야 셀 수 있다.
//
// ⚠️ 칸(REGION_TREE)이 없는 시·군은 0%로 나온다. 그게 맞다 —
//    서울도 법정동 467개를 등록하기 전엔 "빈 동네 0"으로 보였다(칸이 없어서).
//
// 실행:
//   node scripts/progress-report.mjs            전체
//   node scripts/progress-report.mjs --sido 서울특별시   한 시·도의 시·군·구만
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SEED_RESTAURANTS } from "../server/seed.js";
import { REGION_TREE } from "./lib/app-consts.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DONG_FILE = path.join(__dirname, "..", "data", "법정동-전체.json");

const args = process.argv.slice(2);
const ONLY_SIDO = args.includes("--sido") ? args[args.indexOf("--sido") + 1] : null;

// ── 분모: 도시형 법정동 수 ──────────────────────────────────────────────
const rows = fs.readFileSync(DONG_FILE, "utf8").trim().split("\n").map((l) => JSON.parse(l));
const isUrban = (r) => /(동|가)$/.test(r.umd);
const sidoTotal = {};   // 시·도 → 도시형 동 수
const gunguTotal = {};  // "시·도 시군구" → 도시형 동 수
for (const r of rows) {
  if (!isUrban(r)) continue;
  sidoTotal[r.sido] = (sidoTotal[r.sido] || 0) + 1;
  const k = `${r.sido} ${r.sigungu}`;
  gunguTotal[k] = (gunguTotal[k] || 0) + 1;
}

// ── 분자: 가게가 있는 동 ────────────────────────────────────────────────
const placesByDong = {};
for (const r of SEED_RESTAURANTS) placesByDong[r.region] = (placesByDong[r.region] || 0) + 1;

// REGION_TREE의 시·도 이름(짧은 이름)을 법정동 자료의 정식 이름에 맞춘다.
const SIDO_FULL = {
  서울: "서울특별시", 부산: "부산광역시", 대구: "대구광역시", 인천: "인천광역시",
  광주: "광주광역시", 대전: "대전광역시", 울산: "울산광역시", 세종: "세종특별자치시",
  경기: "경기도", 강원: "강원특별자치도", 충북: "충청북도", 충남: "충청남도",
  전북: "전북특별자치도", 전남: "전라남도", 경북: "경상북도", 경남: "경상남도",
  제주: "제주특별자치도",
};

const sidoDone = {};                 // 시·도 → 채운 동 수
const sidoPlaces = {};               // 시·도 → 곳 수
const districts = [];                // {sido, name, done, total, places}
for (const prov of REGION_TREE) {
  const sido = SIDO_FULL[prov.name] || prov.name;
  for (const d of prov.districts || []) {
    const done = (d.dongs || []).filter((g) => placesByDong[g]).length;
    const places = (d.dongs || []).reduce((a, g) => a + (placesByDong[g] || 0), 0);
    sidoDone[sido] = (sidoDone[sido] || 0) + done;
    sidoPlaces[sido] = (sidoPlaces[sido] || 0) + places;
    const total = Math.max(gunguTotal[`${sido} ${d.name}`] ?? 0, (d.dongs || []).length);
    districts.push({ sido, name: d.name, done, total, places });
  }
}

// ── 그리기 ──────────────────────────────────────────────────────────────
const BAR = 24;
function bar(pct) {
  // ⚠️ 반드시 0~24로 가둔다. REGION_TREE의 동 수가 법정동 자료의 '도시형' 수보다 많을 수 있어
  //    (종로구 90 vs 86 — REGION_TREE에는 무악동처럼 도시형 잣대에 안 걸리는 이름도 있다)
  //    100%를 넘는 값이 나온다. 안 가두면 repeat(-2)로 그 자리에서 터진다.
  const on = Math.max(0, Math.min(BAR, Math.round((pct / 100) * BAR)));
  return "█".repeat(on) + "░".repeat(BAR - on);
}
function line(label, done, total, places, width = 12) {
  const pct = total ? Math.min(100, (done / total) * 100) : 0;
  return `${label.padEnd(width)} ${bar(pct)} ${pct.toFixed(0).padStart(3)}%  ${String(done).padStart(3)}/${String(total).padStart(4)}동` +
    (places != null ? `  ${places.toLocaleString().padStart(6)}곳` : "");
}

const totalDongs = Object.values(sidoTotal).reduce((a, b) => a + b, 0);
const totalDone = Object.values(sidoDone).reduce((a, b) => a + b, 0);

if (ONLY_SIDO) {
  const full = SIDO_FULL[ONLY_SIDO] || ONLY_SIDO;
  console.log(`📊 ${full} — 시·군·구별\n`);
  const list = districts.filter((d) => d.sido === full).sort((a, b) => (b.done / b.total) - (a.done / a.total));
  for (const d of list) console.log(line(d.name, d.done, d.total, d.places, 10));
  console.log("");
  console.log(line("합계", sidoDone[full] || 0, sidoTotal[full] || 0, sidoPlaces[full] || 0, 10));
} else {
  console.log(`📊 전국 진행률 — ${new Date().toISOString().slice(0, 10)}\n`);
  console.log(line("🇰🇷 전국", totalDone, totalDongs, SEED_RESTAURANTS.length, 12));
  console.log("");
  console.log("── 시·도별 ──────────────────────────────────────────────");
  const sidos = Object.keys(sidoTotal).sort((a, b) => ((sidoDone[b] || 0) / sidoTotal[b]) - ((sidoDone[a] || 0) / sidoTotal[a]));
  for (const s of sidos) console.log(line(s, sidoDone[s] || 0, sidoTotal[s], sidoPlaces[s] || 0, 12));

  console.log("\n── 서울 25개 구 ─────────────────────────────────────────");
  const seoul = districts.filter((d) => d.sido === "서울특별시").sort((a, b) => (b.done / b.total) - (a.done / a.total));
  for (const d of seoul) console.log(line(d.name, d.done, d.total, d.places, 10));

  const others = districts.filter((d) => d.sido !== "서울특별시").sort((a, b) => (b.done / b.total) - (a.done / a.total));
  if (others.length) {
    console.log("\n── 그 밖에 손댄 시·군 ───────────────────────────────────");
    // ⚠️ 시·도를 함께 적는다 — '남구'는 부산에도 대구에도 광주에도 울산에도 있다.
    const SHORT = { 서울특별시: "서울", 부산광역시: "부산", 대구광역시: "대구", 인천광역시: "인천",
      광주광역시: "광주", 대전광역시: "대전", 울산광역시: "울산", 세종특별자치시: "세종",
      경기도: "경기", 강원특별자치도: "강원", 충청북도: "충북", 충청남도: "충남",
      전북특별자치도: "전북", 전라남도: "전남", 경상북도: "경북", 경상남도: "경남",
      제주특별자치도: "제주" };
    for (const d of others) console.log(line(`${SHORT[d.sido] || d.sido} ${d.name}`, d.done, d.total, d.places, 12));
  }

  const untouched = sidos.filter((s) => !sidoDone[s]);
  if (untouched.length) {
    console.log(`\n⬜ 아직 칸도 안 만든 시·도 ${untouched.length}곳: ${untouched.join(" · ")}`);
    console.log(`   (새 도시는 add-city-dongs.mjs로 법정동을 먼저 등록해야 빈 곳이 보인다)`);
  }
}
