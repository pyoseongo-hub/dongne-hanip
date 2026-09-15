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

// REGION_TREE의 시·도를 법정동 자료의 정식 이름에 맞춘다.
//
// ⚠️ **이름이 아니라 열쇠(key)로 잇는다.** 이름으로 이었다가 틀렸다:
//    REGION_TREE는 `강원도`·`전라북도`·`제주도`인데 법정동 자료(행정표준코드)는
//    **`강원특별자치도`·`전북특별자치도`·`제주특별자치도`**다. 이름이 안 맞으니
//    그 셋이 **0%로 찍혔다** — 실제로는 강원 8동·전북 8동·제주 13동을 채운 상태였다.
//    (특별자치도 개편으로 이름이 바뀐 곳들이다. 앞으로 또 바뀔 수 있으니 열쇠로 잇는다)
const SIDO_BY_KEY = {
  seoul: "서울특별시", busan: "부산광역시", daegu: "대구광역시", incheon: "인천광역시",
  gwangju: "광주광역시", daejeon: "대전광역시", ulsan: "울산광역시", sejong: "세종특별자치시",
  gyeonggi: "경기도", gangwon: "강원특별자치도", chungbuk: "충청북도", chungnam: "충청남도",
  jeonbuk: "전북특별자치도", jeonnam: "전라남도", gyeongbuk: "경상북도", gyeongnam: "경상남도",
  jeju: "제주특별자치도",
};

const sidoDone = {};                 // 시·도 → 채운 동 수
const sidoPlaces = {};               // 시·도 → 곳 수
const districts = [];                // {sido, name, done, total, places}
for (const prov of REGION_TREE) {
  const sido = SIDO_BY_KEY[prov.key] || prov.name;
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
  const full = SIDO_BY_KEY[ONLY_SIDO] || Object.values(SIDO_BY_KEY).find((v) => v.startsWith(ONLY_SIDO)) || ONLY_SIDO;
  console.log(`📊 ${full} — 시·군·구별\n`);
  const list = districts.filter((d) => d.sido === full).sort((a, b) => (b.done / b.total) - (a.done / a.total));
  for (const d of list) console.log(line(d.name, d.done, d.total, d.places, 10));
  console.log("");
  console.log(line("합계", sidoDone[full] || 0, sidoTotal[full] || 0, sidoPlaces[full] || 0, 10));
} else {
  // 📅 **어제와 나란히 놓는다** (2026-08-13 사용자 요청:
  //    "어제거 같이 오늘옆에 / 어제 파란그래프 오늘 빨간 그래프 / 비교할수 있게").
  //
  //    그러려면 **어제 숫자가 남아 있어야 한다.** 지금까지는 매번 새로 세기만 하고
  //    버렸다 — 그래서 날마다 기록을 파일에 쌓는다(날짜가 열쇠라 같은 날 두 번 돌려도 안 겹친다).
  //    · 🟦 어제 · 🟥 오늘. 터미널 색은 이 화면에서 안 살아나므로 **네모 문자**로 칠한다.
  //    · 막대는 12칸으로 줄였다 — 두 줄을 겹쳐 놓아야 하고, 사장님이 휴대폰으로 보신다.
  const HIST = path.join(__dirname, "..", "data", "progress-history.json");
  let hist = {};
  try { hist = JSON.parse(fs.readFileSync(HIST, "utf8")); } catch { /* 처음이면 빈 값 */ }
  const today = new Date().toISOString().slice(0, 10);
  const past = Object.keys(hist).filter((d) => d < today).sort();
  const prevKey = past[past.length - 1] || null;
  const prev = prevKey ? hist[prevKey] : null;

  // 🎨 **한 줄에 겹쳐 그린다** (사용자 제안: "어제 그래프 위에 반투명 붉은색으로 덮어").
  //    두 줄로 나란히 놓는 것보다 한 줄이 훨씬 빨리 읽힌다 — **오늘 늘어난 만큼만 빨갛다.**
  //      ⬛ 어제까지 채운 것   🟥 오늘 늘어난 것   ⬜ 아직 빈 것
  //    ⚠️ 셋 다 **그림문자**로 통일한다. 네모(⬛)와 점(·)을 섞으면 글자 너비가 달라
  //       줄마다 끝이 어긋나서 오히려 못 읽는다.
  const BAR2 = 12;
  function overlay(pct, wasPct) {
    const now = Math.max(0, Math.min(BAR2, Math.round((pct / 100) * BAR2)));
    const was = Math.max(0, Math.min(now, Math.round((wasPct / 100) * BAR2)));
    return "⬛".repeat(was) + "🟥".repeat(now - was) + "⬜".repeat(BAR2 - now);
  }
  function pair(label, done, total, places, prevRow, width = 12) {
    const pct = total ? Math.min(100, (done / total) * 100) : 0;
    const wasPct = prevRow && prevRow.total ? Math.min(100, (prevRow.done / prevRow.total) * 100) : 0;
    const dd = prevRow ? done - prevRow.done : 0;
    const dp = prevRow ? places - prevRow.places : 0;
    console.log(
      `${label.padEnd(width)} ${overlay(pct, wasPct)} ${pct.toFixed(0).padStart(3)}%` +
      `  ${String(done).padStart(4)}/${String(total).padStart(4)}동 ${places.toLocaleString().padStart(6)}곳` +
      // ⚠️ 부호를 손으로 붙이지 않는다 — "+-31동"처럼 찍힌 적이 있다(로컬이 옛 상태로
      //    돌아가 어제보다 줄어 보였을 때). 줄면 ▼로 적어 **눈에 띄게** 한다.
      (dd || dp
        ? (dd >= 0 && dp >= 0
            ? `  🟥 +${dd}동 +${dp.toLocaleString()}곳`
            : `  ▼ ${dd}동 ${dp.toLocaleString()}곳  ← 줄었다. 확인할 것`)
        : "")
    );
  }

  console.log(`📊 전국 진행률 — ${today}` + (prevKey ? `   ⬛ ${prevKey}까지 · 🟥 오늘 늘어난 것` : "   (첫 기록 — 어제 것이 없습니다)") + "\n");
  pair("🇰🇷 전국", totalDone, totalDongs, SEED_RESTAURANTS.length, prev && prev.전국);
  console.log("");
  console.log("── 시·도별 ──────────────────────────────────────────────");
  const sidos = Object.keys(sidoTotal).sort((a, b) => ((sidoDone[b] || 0) / sidoTotal[b]) - ((sidoDone[a] || 0) / sidoTotal[a]));
  for (const s of sidos) pair(s, sidoDone[s] || 0, sidoTotal[s], sidoPlaces[s] || 0, prev && prev[s]);

  // 오늘 것을 남긴다 — 내일 이 자리가 🟦가 된다.
  hist[today] = { 전국: { done: totalDone, total: totalDongs, places: SEED_RESTAURANTS.length } };
  for (const s of sidos) hist[today][s] = { done: sidoDone[s] || 0, total: sidoTotal[s], places: sidoPlaces[s] || 0 };
  // 오래된 기록은 30일까지만 둔다 — 비교에 쓰는 건 바로 전날뿐이다.
  for (const k of Object.keys(hist).sort().slice(0, -30)) delete hist[k];
  fs.mkdirSync(path.dirname(HIST), { recursive: true });
  fs.writeFileSync(HIST, JSON.stringify(hist, null, 2) + "\n");

  console.log("\n── 서울 25개 구 ─────────────────────────────────────────");
  const seoul = districts.filter((d) => d.sido === "서울특별시").sort((a, b) => (b.done / b.total) - (a.done / a.total));
  for (const d of seoul) console.log(line(d.name, d.done, d.total, d.places, 10));

  // 🏙️ **'대도시별'만 보여 준다** (사용자 요청: "도별 대도시별 서울은 구별").
  //    동이 10개도 안 되는 군까지 다 적으면 150줄이 넘어가 한눈에 안 들어온다.
  //    (군 지역은 대부분 읍·면이라 도시형 동이 1~2개뿐 — 1곳만 넣어도 100%로 찍혀 오해를 부른다)
  const BIG = 10;   // 도시형 동 10개 이상이면 '도시'로 본다
  const MAX_ROWS = 20;
  const all = districts.filter((d) => d.sido !== "서울특별시");
  const others = all.filter((d) => d.total >= BIG && d.done > 0)
    .sort((a, b) => (b.done / b.total) - (a.done / a.total)).slice(0, MAX_ROWS);
  const smallDone = all.filter((d) => d.total < BIG && d.done > 0);
  if (others.length) {
    console.log("\n── 그 밖에 손댄 대도시 (동 10개 이상) ───────────────────");
    // ⚠️ 시·도를 함께 적는다 — '남구'는 부산에도 대구에도 광주에도 울산에도 있다.
    const SHORT = { 서울특별시: "서울", 부산광역시: "부산", 대구광역시: "대구", 인천광역시: "인천",
      광주광역시: "광주", 대전광역시: "대전", 울산광역시: "울산", 세종특별자치시: "세종",
      경기도: "경기", 강원특별자치도: "강원", 충청북도: "충북", 충청남도: "충남",
      전북특별자치도: "전북", 전라남도: "전남", 경상북도: "경북", 경상남도: "경남",
      제주특별자치도: "제주" };
    for (const d of others) console.log(line(`${SHORT[d.sido] || d.sido} ${d.name}`, d.done, d.total, d.places, 12));
    const hidden = all.filter((d) => d.total >= BIG && d.done > 0).length - others.length;
    if (hidden > 0) console.log(`   … 그리고 ${hidden}곳 더 (--sido 로 시·도별로 보세요)`);
    if (smallDone.length) {
      const p = smallDone.reduce((a, d) => a + d.places, 0);
      console.log(`   ＋ 읍·면 위주 군 지역 ${smallDone.length}곳에 ${p.toLocaleString()}곳 (동이 1~2개뿐이라 따로 안 적는다)`);
    }
  }

  // ⏳ **남은 시간·돈** (2026-08-13 사용자 요청: "보고할때 남은 예상 시간도 알려줘").
  //
  //   짐작이 아니라 **실측**으로 센다. 지금 쓰는 값은 부산에서 잰 것이다:
  //     · 발굴 시간 — 부산 서구(26동) 160분 + 영도구(22동) 130분 = 48동에 290분 → **동당 6분**
  //     · 네이버   — 발굴 검색 `동당 262회`(격자 크기에서 나온 수)
  //                  발굴 블로그 `동당 후보 9.7곳 × 2회` ≈ 20회
  //                  regrade    `동당 새 곳 11.2곳 × 2회` ≈ 22회   → 합쳐 **동당 약 304회**
  //     · 하루 가용 네이버 21,000회 (25,000에서 예약분 4,000을 뺀 것)
  //
  //   ⚠️ 이 값들은 **부산 기준**이다. 도(道) 지역은 동네가 성기어 후보가 적을 수 있다 —
  //      시·도가 바뀌면 다시 재서 이 숫자를 고칠 것. 안 고치면 남은 날짜가 조용히 틀어진다.
  // 🕐 **시간대가 3배를 가른다** (2026-08-13 실측. 예상 못 한 발견이다).
  //    같은 22동짜리 구인데 걸린 시간이 이렇게 갈렸다:
  //      영도구 22동 · 142.7분 (동당 6.5분) — 12:49 UTC 시작 = 한국 밤 9시
  //      강서구 22동 ·  40.7분 (동당 1.9분) — 15:21 UTC 시작 = 한국 밤 12시
  //      금정구 13동 ·  29.7분 (동당 2.3분) — 같은 시각
  //    후보 수는 강서(689)가 영도(305)보다 **많은데도** 3.5배 빨랐다 —
  //    곳 수 때문이 아니라 **네이버가 한가한 시각이라서**다.
  //    → 15:05 UTC 예약(한국 자정)은 우연히 가장 좋은 자리에 있다. 옮기지 말 것.
  //    ⚠️ 병렬로 둘을 돌려도 **값은 둘 다 낸다.** 그래서 여기 쓰는 값은 '벽시계'가 아니라
  //       **러너가 청구한 분**이다: (29.7 + 40.7) ÷ 35동 = 2.0분.
  // 🟡 **카카오 전환(2026-08-17) 뒤의 계산식** — 검색이 카카오(무료 10만/일)로 옮겨 가
  //    네이버는 블로그 측정(비프랜차이즈 후보 × 2회)만 쓴다. 인천 하루 실측(2026-08-18):
  //    68동에 블로그 약 16,000회 = **동당 약 235회**(도심 기준. 군 지역은 훨씬 적다).
  //    러너 분은 카카오가 페이지를 3배 훑어 동당 약 4분으로 늘었다(인천 실측 평균).
  const MIN_PER_DONG = 4;          // 러너 청구 분 (인천 카카오 실측)
  const CALLS_PER_DONG = 180;      // 네이버 블로그 (도심 235 · 군 ~80의 가중 평균 어림)
  const DAILY_CALLS = 21000;
  const RATE = 0.008;              // GitHub Actions $/분

  // 🐛 **2026-09-15 고침 — 여기서 음수가 나오고 있었다.**
  //    `전체 동 − 끝낸 동` 으로 셌는데, **끝낸 쪽이 전체보다 크다.**
  //    REGION_TREE 의 칸이 공식 법정동보다 많기 때문이다 —
  //      · 동네를 못 읽은 것이 떨어지는 **임시 칸**("하동"·"창원" 같은 것)
  //      · 이름이 겹쳐 괄호를 붙인 칸("성산면(경상남도)")
  //    그래서 4,467 − 3,626 = **−841동**, "약 −7일", "$−27" 이 찍혔다.
  //    사용자가 2026-09-15에 "두시 보고는 내용이 없나"로 짚었다.
  //
  //    ✅ 제대로 세는 법: **아직 다 못 채운 시·군의 '남은 동'만** 더한다.
  //       칸이 넘치는 시·군은 남은 것이 없으니 0으로 친다(음수로 빼지 않는다).
  //       칸 비율은 위 막대에만 쓴다 — 부풀려 보이는 것은 각주로 밝힌다.
  //    ⚠️ **두 가지를 갈라 보여 준다.** 섞으면 남은 날이 두 배로 부풀어 보인다:
  //      ① 아직 **한 번도 안 훑은 시·군**의 동 — 이게 진짜 남은 일이다
  //      ② 훑었는데 가게가 안 잡힌 동 — 더 돌아도 안 나온다. 일이 아니다
  //    가르는 잣대는 next-district 가 쓰는 `data/seoul-progress.json`(회차 기록) 하나다.
  //    잣대가 둘이면 반쪽 적용이 생긴다.
  let sweptProgress = {};
  try {
    sweptProgress = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "seoul-progress.json"), "utf8"));
  } catch { /* 없으면 전부 '안 훑음'으로 본다 — 많게 잡는 쪽이 안전하다 */ }
  //    ⚠️ 열쇠는 **두 모양**이다 — 서울 25개 구는 `"강남구"` 처럼 이름만,
  //       그 밖은 `"gyeongnam:하동군"` 처럼 `시도:시군` 이다(2026-09-15에 `|` 로 잘못 찾아 22개만 잡혔다).
  const roundsOfName = (name) => {
    let n = sweptProgress[name]?.rounds || 0;
    for (const [k, v] of Object.entries(sweptProgress)) if (k.endsWith(":" + name)) n += v.rounds || 0;
    return n;
  };
  const swept = (d) => roundsOfName(d.name) > 0;

  const gap = (d) => Math.max(0, d.total - d.done);
  const leftDongs = districts.filter((d) => !swept(d)).reduce((s, d) => s + gap(d), 0);
  const emptyAfterSweep = districts.filter(swept).reduce((s, d) => s + gap(d), 0);

  const days = Math.ceil((leftDongs * CALLS_PER_DONG) / DAILY_CALLS);
  const cost = leftDongs * MIN_PER_DONG * RATE;
  const done = new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);

  console.log(`\n⏳ 남은 일 — 동 ${leftDongs.toLocaleString()}개`);
  console.log(`   병목은 네이버 블로그 측정이다(발굴 검색은 카카오 무료): 동당 약 ${CALLS_PER_DONG}회 × ${leftDongs.toLocaleString()}동 ÷ 하루 ${DAILY_CALLS.toLocaleString()}회`);
  console.log(`   → **약 ${days}일** (쉬는 날 없이 매일 한도를 다 쓸 때. ${done}쯤)`);
  console.log(`   → Actions 값 **약 $${cost.toFixed(0)}** (동당 ${MIN_PER_DONG}분 × $${RATE})`);
  console.log(`   ⚠️ 인천(2026-08-18 카카오 첫날)에서 잰 값이다. 시·도가 바뀌면 다시 잰다.`);
  console.log(`   ℹ️ 이미 훑었는데 가게가 안 잡힌 동이 따로 ${emptyAfterSweep.toLocaleString()}개 있다 — 더 돌아도 안 나오므로 위 계산에서 뺐다.`);

  const untouched = sidos.filter((s) => !sidoDone[s]);
  if (untouched.length) {
    console.log(`\n⬜ 아직 칸도 안 만든 시·도 ${untouched.length}곳: ${untouched.join(" · ")}`);
    console.log(`   (새 도시는 add-city-dongs.mjs로 법정동을 먼저 등록해야 빈 곳이 보인다)`);
  }
}
