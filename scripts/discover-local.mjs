// 🔎 후보 발굴 — 내가 "무엇을 검색할지 떠올리는 것"에 기대지 않는다.
//
// 왜 만들었나 (2026-07-26, 사용자 지적):
//   "기본적 검색 서치가 안 되는 것 같다. 내가 언급해야 찾아지고 수정되는 문제를
//    이제는 자체적으로 해결해야 한다."
//
// 진짜 원인을 짚어 보면 이렇다. 지금까지 발굴은 **내가 웹 검색어를 떠올려서** 했다.
//   그래서 놓친 것들이 전부 "떠올리지 못한 조합"이었다:
//     · 밀가마(자일동 30년 노포) — "의정부 칼국수"로만 검색해 **시 외곽을 안 봤다**
//     · 별미순대국 — 이름은 찾았는데 **동네를 몰라서 버렸다**
//     · 부대찌개 4곳 / 삼겹살 39곳 — **어느 메뉴를 안 했는지 세어 보지 않았다**
//   사람 기억에 의존하는 구조라 도시를 넓히면 반드시 무너진다.
//
// 이 스크립트가 바꾸는 것 — 검색을 **격자로 만들어 빠짐없이 돌린다**:
//   `법정동 13개 × 메뉴 N개` 조합을 전부 네이버 지역검색에 넣는다.
//   의정부라면 13 × 25 = 325번. 지역검색 한도는 하루 25,000번이라 부담이 없다.
//   👉 "의정부 칼국수"가 아니라 **"의정부시 자일동 칼국수"**까지 자동으로 돌아간다.
//
// 그리고 지역검색은 **지번 주소를 같이 준다.** 그래서:
//   ① 동네를 사람이 추측하지 않는다 — 주소에서 뽑는다 (별미순대국 사고 차단)
//   ② 같은 상호가 다른 도시에 있어도 안 섞인다 (제일식당 진주/용인 사고 차단)
//   ③ 앱 칩 목록(REGION_TREE)에 있는 동네인지 바로 확인한다 ("의정부동" 사고 차단)
//
// ⚠️ 이 스크립트는 **후보만 뽑는다. seed.js를 건드리지 않는다.**
//   등록 여부는 여전히 사람이 판단한다 — 지역검색은 "있다/어디다"만 알려 주고
//   "맛있나·근거가 두 곳 이상인가"는 말해 주지 않기 때문이다.
//   결과를 blogCount로 정렬해 주니, 위에서부터 웹 검색으로 2차 확인하면 된다.
//
// 실행:
//   NAVER_CLIENT_ID=... NAVER_CLIENT_SECRET=... node scripts/discover-local.mjs --city 의정부시
//   옵션: --menus 부대찌개,칼국수   (기본은 아래 MENUS 전체)
//         --blog                    (후보마다 블로그 언급 수까지 재서 정렬 — 느리다)
//         --out data/candidates.json
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SEED_RESTAURANTS } from "../server/seed.js";
import { searchLocal, searchBlog, naverConfigured } from "../server/naver.js";
import { cityDongs, VALID_REGIONS, genresOf } from "./lib/app-consts.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const args = process.argv.slice(2);
const val = (flag) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : null);
const CITY = val("--city");
const WITH_BLOG = args.includes("--blog");
const OUT = val("--out") || path.join(__dirname, "..", "data", `candidates-${CITY || "all"}.json`);
// ⏱️ **시간 예산** (2026-07-27 신설. 수원에서 데었다).
//   수원을 검색어 125개 × 정렬 2가지로 돌렸더니 **네 시간을 넘겼다.** 후보 파일은 맨 끝에
//   한 번 쓰이므로, GitHub Actions의 6시간 한도에 걸리면 **그때까지 긁은 것이 통째로 날아간다.**
//   게다가 지역검색 하루 한도(25,000)를 이미 절반 넘게 쓴 뒤라 다시 돌릴 수도 없었다.
//   → 예산을 넘기면 **거기까지 긁은 것을 저장하고 정상 종료한다.** 절반이라도 남는 게 낫다.
//   남은 동네는 다음 회차에 채운다(이미 등록된 곳은 건너뛰므로 헛돌지 않는다).
const MAX_MINUTES = Number(val("--max-minutes")) || 240;
const startedAt = Date.now();
const overBudget = () => (Date.now() - startedAt) / 60000 >= MAX_MINUTES;

if (!CITY) {
  console.error("❌ --city 를 주세요. 예: node scripts/discover-local.mjs --city 의정부시");
  process.exit(1);
}
if (!naverConfigured()) {
  console.error("❌ NAVER_CLIENT_ID / NAVER_CLIENT_SECRET 이 없습니다.");
  console.error("   GitHub Actions에서는 Secrets에 들어 있습니다 — 'Discover local' 워크플로를 쓰세요.");
  process.exit(1);
}

// 찾아볼 메뉴 — 앱의 장르 탭과 한국 외식업의 실제 갈래를 섞었다.
// ⚠️ 여기에 없는 메뉴는 영원히 안 찾아진다. **도시를 새로 시작할 때 이 목록을 먼저 손볼 것.**
//    지역 특산이 있으면 반드시 추가한다 (의정부=부대찌개, 춘천=닭갈비, 전주=비빔밥).
//
// 🕳️ **2026-07-27 수원에서 드러난 구멍.** 이 목록이 앱의 장르 탭보다 좁았다.
//    수원 476곳을 채우고도 샐러드·멕시칸·죽이 **0곳**이었는데, 가게가 없어서가 아니라
//    **검색어에 그 낱말이 없어서** 한 번도 안 찾아본 것이었다. 커버리지 지도는
//    "빈 장르 3개"라고 정직하게 짚어 줬지만, 원인은 지도 밖(이 목록)에 있었다.
//    → 아랫줄에 장르 탭 22개를 전부 덮는 낱말을 채워 뒀다. 도시를 새로 시작할 때
//      **coverage-map의 '장르별' 표와 이 목록을 나란히 놓고** 빠진 게 없는지 볼 것.
const MENUS = (val("--menus") || [
  "부대찌개", "순대국", "삼겹살", "돼지갈비", "한우", "곱창", "닭갈비", "치킨", "통닭",
  "냉면", "칼국수", "국수", "만두", "중국집", "짬뽕", "분식", "떡볶이", "김밥",
  "족발", "보쌈", "돈까스", "초밥", "회", "매운탕", "백숙", "카페", "빵집", "떡집",
  "감자탕", "해장국", "쌈밥", "정육식당", "전통찻집",
  // ↓ 여기부터 2026-07-27 추가 (장르 탭에 있는데 검색어에는 없던 것들)
  "샐러드", "포케",                       // salad
  "타코", "부리토",                       // mexican
  "죽",                                  // juk
  "피자", "수제버거", "샌드위치", "베이글", // pizza · burger · sandwich
  "도넛", "붕어빵", "호떡",                // bakery · snack
  "짜장면", "탕수육",                     // jungsik (중국집·짬뽕만으로는 얇았다)
  "도시락",                              // dosirak
  "쌀국수", "마라탕", "카레",              // asian
  "물회", "장어",                        // hoe · gui
  "삼계탕", "국밥", "곰탕",               // tang (백숙·해장국만으로는 얇았다)
  // ↓ 2026-07-27 3차 추가 — **큰 도시는 낱말이 굵으면 5개 안에 안 들어온다.**
  //   네이버 지역검색은 한 번에 **5곳까지만** 준다(display 최대 5). 그래서 '한식'처럼
  //   굵은 낱말로는 그 동네 한식집 수백 곳 중 5곳만 보고 끝난다. 낱말을 잘게 쪼개는 것이
  //   곧 커버리지다 — 수원(인구 119만)에서 685곳이 나온 뒤에도 여전히 얇았던 이유다.
  "김치찌개", "된장찌개", "청국장", "제육볶음", "두루치기", "닭볶음탕", "찜닭", "닭발",
  "아구찜", "코다리", "조개구이", "대창", "막창", "양갈비", "소곱창", "차돌박이", "우삼겹",
  "갈비탕", "설렁탕", "육개장", "추어탕", "매생이", "굴", "전복", "낙지", "쭈꾸미", "오리",
  "흑염소", "보리밥", "콩국수", "메밀", "막국수", "비빔밥", "돌솥밥", "백반", "한정식",
  "오마카세", "라멘", "우동", "텐동", "덮밥", "규동", "이자카야", "야끼토리",
  "파스타", "스테이크", "브런치", "와인바", "펍", "수제맥주",
  "마카롱", "케이크", "타르트", "크로플", "와플", "팥빙수", "아이스크림", "로스터리",
  "탕후루", "꽈배기", "핫도그", "닭강정", "치즈", "샤브샤브", "훠궈", "양꼬치",
  // ↓ 2026-07-28 4차 추가 — **서울 종로구를 열며 드러난 구멍.**
  //   종로의 대표 먹거리가 목록에 통째로 없었다: 광장시장 빈대떡·육회, 동대문 닭한마리,
  //   종로 생선구이 골목, 삼청동 수제비(앱에 이미 등록된 곳인데 검색어엔 없었다).
  //   전부 **한 도시 특산이 아니라 전국에 있는 갈래**라 기본 목록에 넣는다 —
  //   지금까지 어느 도시에서도 한 번도 안 찾아본 낱말들이다.
  "빈대떡", "육회", "닭한마리", "생선구이", "수제비", "모둠전",
  "포장마차", "노포", "맛집",             // ← '맛집'은 메뉴가 아니라 그 동네 대표를 훑는 용도
].join(",")).split(",").map((s) => s.trim()).filter(Boolean);

let dongs = cityDongs(CITY);
if (!dongs.length) {
  console.error(`❌ REGION_TREE에 "${CITY}"가 없습니다. node scripts/coverage-map.mjs 로 이름을 확인하세요.`);
  process.exit(1);
}

// 🔪 **동네를 갈라서 도는 선택지** (2026-07-28 신설. 서울 종로구에서 필요해졌다).
//
//   격자는 `동네(바깥) × 메뉴(안쪽)` 순서로 돈다. 그래서 시간 예산에 걸려 멈추면
//   **뒤쪽 동네는 통째로 손도 못 댄 채** 끝난다. 종로구는 90동 × 131메뉴 × 정렬2 =
//   23,580번이라 한 회차에 절대 못 끝낸다.
//
//   이때 메뉴를 갈라 도는 것보다 **동네를 갈라 도는 것이 낫다**:
//     · 메뉴를 가르면 — 모든 동네가 '반쯤 훑은' 상태가 된다. 어디가 끝났는지 알 수 없다.
//     · 동네를 가르면 — 맡은 동네는 **메뉴 131개를 다 보고 끝난다.** 끝난 곳이 분명하다.
//   커버리지 지도(`--city 종로구`)가 세는 단위도 동네다. 단위를 맞춰야 진척이 읽힌다.
//
//   예: --dongs 1-30  (첫 30개 동)  ·  --dongs 청운동,효자동  (이름으로 콕 집어)
const DONGS_ARG = val("--dongs");
if (DONGS_ARG) {
  const range = DONGS_ARG.match(/^(\d+)\s*-\s*(\d+)$/);
  if (range) {
    const [from, to] = [Number(range[1]), Number(range[2])];
    dongs = dongs.slice(from - 1, to);
    console.log(`🔪 동네를 ${from}~${to}번만 돕니다 — ${dongs.length}개 (전체 ${cityDongs(CITY).length}개 중)`);
  } else {
    const want = new Set(DONGS_ARG.split(",").map((s) => s.trim()).filter(Boolean));
    const all = dongs;
    dongs = all.filter((d) => want.has(d));
    const missing = [...want].filter((w) => !all.includes(w));
    if (missing.length) console.log(`⚠️ ${CITY}에 없는 동네는 건너뜁니다: ${missing.join(", ")}`);
    console.log(`🔪 지정한 동네만 돕니다 — ${dongs.length}개`);
  }
  if (!dongs.length) { console.error("❌ 돌 동네가 하나도 없습니다."); process.exit(1); }
}

// 칩 이름과 실제 동 이름이 다른 경우를 맞춰 준다.
//   · "용현동(의정부)" 같은 이름은 다른 시와 겹쳐서 우리가 괄호를 붙인 것 — 검색어에서는 뗀다.
//   · "의정부"는 법정동 '의정부동'을 대표하는 칩이다(app.jsx 주석 참고).
const searchDong = (chip) => {
  const bare = chip.replace(/\(.*\)$/, "");
  return /동$|가$|읍$|면$|리$/.test(bare) ? bare : `${bare}동`;
};
/** 지번 주소에서 법정동 낱말을 **자리로** 뽑는다.
 *
 *  🚨 왜 '자리'인가 (2026-07-30에 중구에서 드러났다):
 *    예전에는 주소 문자열 **어디든** 칩 이름이 있으면 그 동네로 정했다. 그런데 네이버가
 *    주는 주소에는 **건물·지점 이름이 뒤에 붙는다** — 그래서 이런 일이 벌어졌다:
 *      · "중구 을지로2가 199-40 **명동**아르누보센텀" → 을지로2가인데 **명동**으로
 *      · "중구 남대문로4가 17-23 코트야드 … **명동** 호텔" → 남대문로4가인데 **명동**으로
 *      · "종로구 통의동 … **효자동**초밥" → 통의동인데 **효자동**으로
 *    CLAUDE.md는 "도로명으로 추측하지 말고 지번을 본다"고 적어 뒀는데, 정작 기계는
 *    지번 뒤에 붙은 **상호까지 읽고** 있었다. 상호가 동네를 정하면 안 된다.
 *
 *  지번 주소 꼴은 `시도 시군구 [구] 법정동 번지…`로 일정하다. 그래서 앞에서부터
 *  시·도·군·구로 끝나는 토큰을 건너뛰고 **그 다음 한 토큰만** 법정동으로 본다. */
const dongFromJibun = (addr) => {
  const parts = (addr || "").trim().split(/\s+/);
  let i = 0;
  while (i < parts.length && /(특별시|광역시|특별자치시|특별자치도|도|시|군|구)$/.test(parts[i])) i++;
  return parts[i] || null;
};

/** 지번에서 뽑은 법정동을 **앱 칩 이름으로** 되돌린다. 못 맞추면 null.
 *  ⚠️ `dongs`(이번 회차가 도는 동네)가 아니라 **그 구의 동네 전체**로 맞춘다.
 *     "청운동 칼국수"로 검색해도 옆 동네 가게가 섞여 나오는데, 이번 회차가 맡은
 *     동네만 놓고 맞추면 그런 곳이 전부 '동네 모름'으로 버려진다. */
// 🗺️ **대표 칩으로 묶어 온 법정동** — 지금 화면이 이렇게 돼 있으니 그대로 지킨다.
//
//   중구는 관광객이 아는 이름으로 '명동·남산·필동·장충동' 칩을 오래 써 왔고, 등록된
//   187곳이 거기 들어 있다. 그런데 2026-07-28에 서울 법정동 467개를 기계로 등록하면서
//   명동1가·명동2가·남산동1~3가·필동1~3가·장충동1가·2가 칩이 **함께 생겼다.**
//   그래서 지금은 같은 동네를 가리키는 칩이 두 벌이다.
//
//   ⚠️ 여기서 묶기를 풀면 새로 넣는 가게는 명동1가·명동2가로 가고 **이미 등록된 187곳은
//      명동에 남아** 한 동네가 칩 세 개로 쪼개진다. 그건 지금보다 나쁘다.
//      어느 쪽으로 통일할지는 **사람이 정할 일**이라(docs/HANDOFF.md에 숫자를 적어 뒀다)
//      정해질 때까지는 **오늘 화면 그대로** 대표 칩으로 묶는다.
const CHIP_ALIAS = {
  중구: {
    명동1가: "명동", 명동2가: "명동",
    남산동1가: "남산", 남산동2가: "남산", 남산동3가: "남산",
    필동1가: "필동", 필동2가: "필동", 필동3가: "필동",
    장충동1가: "장충동", 장충동2가: "장충동",
  },
};

let collapsed = 0; // 법정동을 대표 칩으로 접어 넣은 횟수 (아래에서 요약에 적는다)
const chipFromAddress = (addr) => {
  const token = dongFromJibun(addr);
  if (!token) return null;
  const chips = cityDongs(CITY);
  // ⓪ 대표 칩으로 묶어 온 법정동은 그 칩으로 (오늘 화면을 그대로 지킨다)
  const alias = (CHIP_ALIAS[CITY] || {})[token];
  if (alias && chips.includes(alias)) { collapsed++; return alias; }
  // ① 법정동 이름과 **정확히 같은** 칩
  for (const chip of chips) if (searchDong(chip) === token) return chip;
  // ② 없으면 그 법정동을 품는 **대표 칩**으로 접는다.
  //    중구에는 법정동 '명동'이 없다 — 실제 법정동은 명동1가·명동2가인데 칩으로는
  //    관광객이 아는 '명동'을 오래 써 왔다. 남산·필동·장충동도 같다. 여기서 접지 않으면
  //    그 가게들이 통째로 '동네 모름'이 되므로, 접되 **몇 곳을 접었는지 세어 알린다.**
  //    ⚠️ 이 접기가 있는 한 명동1가·명동2가 같은 칩은 **영원히 빈 칸**이다.
  //       칩 구조를 어떻게 할지는 사람이 정할 일이다(docs/HANDOFF.md 참고).
  let best = null;
  for (const chip of chips) {
    const bare = searchDong(chip);
    if (token.startsWith(bare) && (!best || bare.length > searchDong(best).length)) best = chip;
  }
  if (best) collapsed++;
  return best;
};

// 이미 등록된 곳 — 상호를 공백·괄호 없이 눌러서 비교한다.
const norm = (s) => (s || "").replace(/\s+|\(.*?\)/g, "");
const known = new Map();
for (const r of SEED_RESTAURANTS.filter(Boolean)) known.set(norm(r.name), r);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const found = new Map(); // norm(name) → 후보

// 📍 **좌표는 등록된 곳까지 전부 남긴다** (2026-07-30 신설).
//   후보(`found`)는 아직 seed에 없는 곳만 모은다 — 당연하다, 등록할 것을 고르는 목록이니까.
//   그런데 `add-region-coords.mjs`가 동네 좌표를 만들 때도 그 목록만 쓰다 보니
//   **이미 다 등록한 동네는 좌표를 못 채웠다.** 종로구는 26개 동에 가게가 378곳이나
//   등록돼 있는데 후보가 3곳도 안 남아 미뤄졌다. 재료가 없는 게 아니라 버린 것이다.
//   → 지역검색이 돌려준 좌표는 **등록 여부와 무관하게** 여기에 쌓는다.
//     같은 가게가 메뉴·정렬마다 다시 나오므로 상호로 한 번만 센다.
const coordPoints = new Map(); // region → Map(norm(name) → [lat, lng])
const notePoint = (region, name, it) => {
  if (!region || !VALID_REGIONS.has(region) || !it.mapy || !it.mapx) return;
  const lat = Number(it.mapy) / 1e7;
  const lng = Number(it.mapx) / 1e7;
  if (!(lat > 33 && lat < 39.5 && lng > 124 && lng < 132)) return; // 한반도 밖 = 좌표계 이상
  if (!coordPoints.has(region)) coordPoints.set(region, new Map());
  coordPoints.get(region).set(norm(name), [Number(lat.toFixed(6)), Number(lng.toFixed(6))]);
};

let queries = 0, errors = 0;

// 🔁 한 검색어를 **두 정렬로** 훑는다. 지역검색은 한 번에 5곳까지만 주는데,
//    정확도순(random)과 리뷰순(comment)이 서로 다른 5곳을 돌려주기 때문이다.
//    큰 도시일수록 이 차이가 크다 — 한 낱말에 가게가 수백 곳이라 5곳은 표면일 뿐이다.
const SORTS = ["random", "comment"];

console.log(`\n🔎 ${CITY} 후보 발굴 — 법정동 ${dongs.length}개 × 메뉴 ${MENUS.length}개 × 정렬 ${SORTS.length}가지 = ${dongs.length * MENUS.length * SORTS.length}번 검색\n`);

let stoppedAt = null; // 예산을 넘겨 멈춘 동네 (요약에 적어 다음 회차가 이어받게 한다)
for (const chip of dongs) {
  if (overBudget()) { stoppedAt = chip; break; }
  const dongName = searchDong(chip);
  let newHere = 0;
  for (const menu of MENUS) {
    const q = `${CITY} ${dongName} ${menu}`;
    const items = [];
    for (const sort of SORTS) {
      queries++;
      // 🔁 429(속도 제한)처럼 '잠깐 뒤면 되는' 실패는 한 번 쉬었다 다시 부른다.
      //    검색 횟수가 만 단위로 늘면서(수원 14,000번) 한두 번은 반드시 걸린다 —
      //    그때마다 그 동네·그 메뉴가 통째로 빠지면 커버리지에 구멍이 남는다.
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          const r = await searchLocal(q, 5, sort);
          items.push(...r.items);
          break;
        } catch (e) {
          if (attempt === 2) {
            errors++;
            if (errors <= 5) console.error(`   ⚠️ 검색 실패: ${q} (${sort}) — ${e.message.slice(0, 80)}`);
          } else {
            await sleep(1500);
          }
        }
      }
    }
    for (const it of items) {
      // 이 도시 밖의 결과는 버린다 (같은 상호가 다른 도시에 있는 경우를 막는다)
      if (!it.address.includes(CITY)) continue;
      const key = norm(it.name);
      const chipGuess = chipFromAddress(it.address);
      // 좌표는 등록된 곳까지 남긴다 — 아래 `continue`보다 **먼저** 적어야 한다.
      notePoint(chipGuess, it.name, it);
      if (known.has(key)) continue; // 이미 등록됨 (후보로는 안 쓴다)
      const prev = found.get(key);
      if (prev) { if (!prev.menus.includes(menu)) prev.menus.push(menu); continue; }
      found.set(key, {
        name: it.name,
        naverCategory: it.category,
        address: it.address,
        roadAddress: it.roadAddress,
        // 👇 동네를 **주소에서** 정한다. 사람 추측이 끼어들 자리가 없다.
        region: chipGuess,
        regionOk: Boolean(chipGuess) && VALID_REGIONS.has(chipGuess),
        menus: [menu],
        link: it.link,
        // 📍 좌표를 버리지 않고 남긴다 (2026-07-30 신설).
        //   지역검색은 mapx·mapy를 늘 함께 주는데 지금까지 통째로 버렸다. 그래서
        //   `REGION_COORDS`(동네 좌표)는 손으로만 채울 수 있었고 — 지금 346개뿐이다 —
        //   좌표 없는 동네는 '내 위치'의 후보에서 빠진다. 중구만 해도 가게가 들어온
        //   61개 동 가운데 52개가 좌표가 없었다. 여기서 남겨 두면
        //   `add-region-coords.mjs`가 **가게들의 중앙값**으로 동네 좌표를 만든다.
        //   단위는 1e-7도다(mapx=1269738937 → 126.9738937).
        lat: it.mapy ? Number(it.mapy) / 1e7 : null,
        lng: it.mapx ? Number(it.mapx) / 1e7 : null,
      });
      newHere++;
    }
    await sleep(120); // 네이버에 부담 주지 않으려는 간격
  }
  console.log(`   ${chip.padEnd(14)} 새 후보 ${String(newHere).padStart(3)}곳`);
}

let list = [...found.values()];

// 📍 이번 회차에 본 좌표를 파일에 담을 꼴로 만든다 — `{ 동네: [[lat,lng], …] }`.
//   후보와 마찬가지로 **먼젓번 회차 것을 이어붙인다**(아래에서 합친다). 회차를 나눠 도는데
//   덮어쓰면 앞 회차 동네의 좌표가 사라진다 — 후보에서 이미 당한 구멍이다.
const pointsOut = {};
for (const [region, m] of coordPoints) pointsOut[region] = [...m.values()];
const pointCount = Object.values(pointsOut).reduce((s, a) => s + a.length, 0);

// ♻️ **먼젓번 회차가 긁어 둔 후보를 이어붙인다** (2026-07-28 신설. 서울을 열며 드러난 구멍).
//
//   위의 시간 예산(--max-minutes)은 "절반이라도 남기자"고 만든 것인데, 정작 **다음 회차가
//   같은 파일을 덮어써서** 그 절반을 통째로 버리고 있었다. 기능 하나가 다른 기능을 무효로
//   만들고 있었던 셈이다 — 수원 3차에서 4시간을 넘겨 저장된 것도 이렇게 사라졌을 수 있다.
//
//   서울은 이 구멍이 치명적이다. 종로구만 해도 **90동 × 125메뉴 × 정렬 2 = 22,500번**이라
//   한 회차에 절대 못 끝낸다(하루 한도 25,000, Actions 6시간). 메뉴를 나눠 여러 번 도는 것이
//   유일한 방법인데, 이어붙이지 않으면 마지막 회차 것만 남는다.
//
//   합치는 열쇠는 상호(norm)다 — 위 격자에서 쓰는 것과 같다. 이번 회차에서 다시 만난 곳은
//   **이번 것을 쓴다**(메뉴·주소가 더 최신이다). 못 만난 곳은 예전 것을 그대로 살린다.
if (fs.existsSync(OUT)) {
  try {
    const prev = JSON.parse(fs.readFileSync(OUT, "utf8"));
    const prevList = Array.isArray(prev.candidates) ? prev.candidates : [];
    const seen = new Set(list.map((c) => norm(c.name)));
    const carried = prevList.filter((c) => c && c.name && !seen.has(norm(c.name)));
    if (carried.length) {
      list = [...list, ...carried];
      console.log(`\n♻️ 먼젓번 회차 후보 ${carried.length}곳을 이어붙였다 (${prev.at || "시각 모름"} 실행분)`);
    }
    // 좌표도 같이 이어붙인다. 열쇠가 상호가 아니라 좌표 자체이므로 값으로 겹침을 지운다.
    let carriedPts = 0;
    for (const [region, arr] of Object.entries(prev.coordPoints || {})) {
      if (!Array.isArray(arr)) continue;
      const have = new Set((pointsOut[region] || []).map((p) => `${p[0]},${p[1]}`));
      const add = arr.filter((p) => Array.isArray(p) && !have.has(`${p[0]},${p[1]}`));
      if (add.length) { pointsOut[region] = [...(pointsOut[region] || []), ...add]; carriedPts += add.length; }
    }
    if (carriedPts) console.log(`♻️ 먼젓번 회차 좌표 ${carriedPts}개도 이어붙였다`);
  } catch (e) {
    console.log(`\n⚠️ 먼젓번 후보 파일을 읽지 못해 이번 것만 씁니다 — ${e.message}`);
  }
}

// ── 걸러내기 (1차 실행 결과를 보고 고친 것들) ────────────────────────────────
//
// 2026-07-26 첫 실행에서 447곳이 나왔는데 상위권이 이런 꼴이었다:
//   1. 가능한 (2,036,380건) · 3. 옵션 (114,040건) · 5. 아이스토리 키즈카페 (81,862건)
// 세 가지가 깨져 있었다. 아래가 그 세 가지 수리다.

// 🔧 수리 ① **음식점이 아닌데 '카페'라는 낱말 때문에 들어온 것들.**
//    `/카페/`가 "키즈카페·실내놀이터"까지 잡았다. 스터디카페·만화카페·밀키트·반찬가게도 같다.
const FOOD_CAT = /음식점|카페|제과|베이커리|디저트|술집|주점/;
const NOT_FOOD_CAT = /키즈카페|실내놀이터|스터디카페|만화카페|애견카페|룸카페|밀키트|반찬|정육점(?!식당)|식료품|편의점|마트/;
const isFood = (c) => FOOD_CAT.test(c.naverCategory) && !NOT_FOOD_CAT.test(c.naverCategory);
const dropped = list.filter((c) => !isFood(c));
list = list.filter(isFood);

// 🔧 수리 ② **프랜차이즈 지점.** 이 앱이 따로 줄 정보가 없어 그동안 손으로 걸러 왔는데
//    첫 실행 상위 30곳에 설빙·크리스피크림·청년다방·팔각도·밥맛나는세상이 그대로 올라왔다.
//    두 가지로 잡는다: (가) 알려진 브랜드 이름 (나) "○○점"으로 끝나는 지점 표기.
//    ⚠️ 버리지 않고 **표시만 한다** — 지역 브랜드의 '본점'은 넣을 값이 있기 때문이다
//       (춘천골닭갈비 의정부본점처럼).
const FRANCHISE_BRANDS = [
  "설빙", "크리스피크림", "청년다방", "팔각도", "밥맛나는세상", "스시생각", "유가네", "죠스떡볶이",
  "우리할매떡볶이", "사보텐", "가장맛있는족발", "호랭이족발", "불난막창", "곱네한우곱창", "곱끌림",
  "배스킨", "스타벅스", "투썸", "이디야", "메가커피", "컴포즈", "빽다방", "커피빈", "탐앤탐스",
  "파리바게", "뚜레쥬르", "던킨", "롯데리아", "맥도날드", "버거킹", "KFC", "서브웨이", "맘스터치",
  "BHC", "bhc", "BBQ", "교촌", "굽네", "페리카나", "네네치킨", "처갓집", "노랑통닭", "60계",
  "김밥천국", "본죽", "홍콩반점", "새마을식당", "역전우동", "한신포차", "포차천국", "미분당",
  "홈플러스", "이마트", "코스트코", "다이소", "올리브영",
  // 🕳️ 2026-07-27 수원에서 손으로 걸러야 했던 것들 — 자동 판정이 놓쳤다.
  //   (가) **서울 브랜드의 지점.** "○○점"으로 끝나지 않아 지점 규칙에도 안 걸렸다.
  "런던베이글뮤지엄", "노티드", "다운타우너", "아비꼬", "호호식당", "미도인", "토끼정",
  "해피베어데이", "매드포갈릭", "애슐리", "빕스", "아웃백", "쉐이크쉑", "바스버거",
  "타코벨", "피자헛", "도미노", "미스터피자", "파파존스", "청년피자", "고피자",
  //   (나) **백화점·몰 입점.** 상호에 매장 이름이 붙는다 — 그 자체가 지점이라는 표시다.
  "AK플라자", "스타필드", "타임빌라스", "롯데백화점", "신세계백화점", "현대백화점", "갤러리아",
  "롯데몰", "스타필드시티", "아브뉴프랑", "앨리웨이", "메가박스", "CGV",
  // 🏨 2026-07-28 종로구에서 또 손으로 걸러야 했던 것들.
  //   (다) **호텔 안의 식당·바·베이커리.** 종로구 후보에 포시즌스만 6곳이 올라왔다
  //        (더 마켓 키친·아키라 백·보칼리노·찰스 H.·마루·컨펙션즈). 동네 맛집이 아니라
  //        호텔 부대시설이라 이 앱이 따로 줄 정보가 없다 — 백화점 입점과 같은 갈래다.
  "포시즌스", "JW메리어트", "메리어트", "신라스테이", "롯데호텔", "웨스틴", "조선호텔",
  "인터컨티넨탈", "그랜드하얏트", "하얏트", "코트야드", "이비스", "글래드", "나인트리",
  //   (라) **커피·베이커리 대형 체인.** 지점명이 안 붙어 "○○점" 규칙에 안 걸렸다.
  //        블루보틀 삼청 카페·포비 광화문이 그대로 통과했다.
  "블루보틀", "포비", "폴바셋", "할리스", "엔제리너스", "카페베네", "테라로사",
  "프릳츠", "앤트러사이트", "커피리브레", "성심당", "브레드05", "밀도",
];
// ⚠️ 지점 표기가 **괄호 안에** 들어가기도 한다 — "조쉐프의 쌀국수(영화점)".
//    괄호를 안 벗기면 이름이 ')'로 끝나 지점 규칙을 그대로 빠져나간다(2026-07-27 실측).
const bareName = (s) => s.replace(/\s+/g, "").replace(/[(（][^)）]*[)）]$/, (m) => m.slice(1, -1));
const isFranchise = (c) =>
  FRANCHISE_BRANDS.some((b) => c.name.includes(b)) ||
  /점$/.test(bareName(c.name));
list.forEach((c) => { c.franchise = isFranchise(c); });

// 🔧 수리 ④ **이름을 몰라도 체인은 티가 난다** (2026-07-27 신설).
//    브랜드 목록은 아무리 채워도 항상 뒤늦다 — 수원에서 런던베이글뮤지엄·아비꼬·
//    본만두·열정국밥을 두 회차에 걸쳐 손으로 걸러야 했다. 목록을 늘리는 대신
//    **행동으로 판별한다: 같은 상호가 한 도시의 서로 다른 동네 3곳 이상에 있으면 체인이다.**
//    개인 가게는 그럴 수 없다. 브랜드 이름을 하나도 몰라도 잡힌다.
//    ⚠️ 2곳까지는 체인으로 보지 않는다 — 본점+분점을 낸 동네 가게가 실제로 있다.
{
  const byBrand = new Map(); // 상호(점포명 뗀 것) → 동네 집합
  const brandOf = (name) => norm(name).replace(/(본점|직영점|[가-힣A-Za-z0-9]{1,10}점)$/, "");
  for (const c of list) {
    const b = brandOf(c.name);
    if (b.length < 2) continue;
    if (!byBrand.has(b)) byBrand.set(b, new Set());
    if (c.region) byBrand.get(b).add(c.region);
  }
  let auto = 0;
  for (const c of list) {
    const dongCount = (byBrand.get(brandOf(c.name)) || new Set()).size;
    if (dongCount >= 3 && !c.franchise) { c.franchise = true; c.chainByDongs = dongCount; auto++; }
  }
  if (auto) console.log(`🔗 상호가 동네 3곳 이상에 겹쳐 체인으로 본 곳: ${auto}곳 (브랜드 목록에 없던 것들)`);
}

// 💾 **블로그 측정 전에 한 번 저장해 둔다** (2026-07-27 신설).
//    측정은 후보 하나당 두 번을 더 부르는 긴 작업이라, 여기서 한도·시간에 걸리면
//    지역검색으로 몇 시간 긁은 것이 통째로 날아간다. 언급 수는 없어도 후보 목록은 쓸모가 있다
//    (등록한 뒤 regrade가 어차피 다시 잰다). 아래에서 측정이 끝나면 같은 파일에 덮어쓴다.
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify({ city: CITY, at: new Date().toISOString(), candidates: list, coordPoints: pointsOut }, null, 2));
console.log(`\n💾 블로그 측정 전 중간 저장 — ${list.length}곳 (${OUT})`);

// 블로그 언급 수까지 재서 정렬 — 위에서부터 2차 확인하면 된다.
if (WITH_BLOG) {
  console.log(`\n📊 블로그 언급 수 측정 — ${list.length}곳 × 2회 (상호가 일반 낱말인지도 같이 잰다)`);
  for (const [i, c] of list.entries()) {
    if (overBudget()) { console.log(`   ⏱️ 시간 예산(${MAX_MINUTES}분)을 넘겨 ${i}곳까지만 재고 멈춥니다.`); break; }
    // ♻️ 먼젓번 회차에 이미 잰 곳은 다시 재지 않는다 — 한도(하루 25,000)를 그만큼 아낀다.
    //    서울처럼 회차를 여러 번 나눠 도는 도시에서는 이 낭비가 회차마다 곱으로 붙는다.
    if (typeof c.blogCount === "number") continue;
    try {
      // ⚠️ 네이버는 검색어를 AND로 묶는다 — 단어를 많이 넣으면 결과가 줄어든다.
      //    그래서 동네가 아니라 **시 이름 + 상호**로만 잰다 (regrade.mjs와 같은 이유).
      const a = await searchBlog(`${CITY.replace(/시$|군$/, "")} ${c.name}`, 1);
      c.blogCount = a.total;

      // 🔧 수리 ③ **상호가 일반 낱말이면 언급 수가 뻥튀김된다.**
      //    "가능한"이 203만 건으로 1위였다. 가게가 유명해서가 아니라 **'가능한'이라는
      //    흔한 낱말**이 들어간 글이 그만큼 많았을 뿐이다. "옵션"(11만)·"동일"도 같다.
      //    → 상호만으로도 한 번 재서 **특이도 = (시+상호) / (상호)** 를 구한다.
      //      · 특이한 상호(강경불고기)는 그 가게가 의정부에만 있으니 두 수가 비슷 → 특이도 ↑
      //      · 흔한 낱말(가능한)은 전국 글이 압도적으로 많으니 → 특이도 ↓ (거의 0)
      //    이 값이 낮으면 **언급 수를 순위에 쓰지 않는다.** 숫자를 못 믿을 때는 안 쓰는 게
      //    맞다(CLAUDE.md: 숫자가 엇갈리면 숫자를 적지 않는다).
      const b = await searchBlog(c.name, 1);
      c.nameTotal = b.total;
      c.specificity = b.total > 0 ? c.blogCount / b.total : null;
      c.nameTooCommon = c.specificity != null && c.specificity < 0.05;
      // ⚠️ 특이도가 100%를 넘는 값이 나온다(2026-07-26 실측: 청사골 숯불 돼지왕갈비 20540%).
      //    시 이름을 더했는데 결과가 더 많아지는 건 논리적으로 불가능하니, **네이버의 total이
      //    낱말이 여러 개인 검색어에서 추정치라 믿을 수 없다**는 뜻이다. 낮은 쪽(0.5~4%)은
      //    흔한 낱말을 정확히 걸러 냈으므로 **이 지표는 '아래를 자르는 데만' 쓴다.**
      //    높은 값은 순위 근거로 삼지 않는다.
      if (c.specificity != null && c.specificity > 1) c.specificityNoisy = true;
    } catch { c.blogCount = c.blogCount ?? null; }
    if ((i + 1) % 25 === 0) console.log(`   ${i + 1} / ${list.length}`);
    await sleep(120);
  }
  // 믿을 수 있는 것끼리만 언급 수로 줄 세운다.
  //
  // 🚨 2026-07-28(종로구): `specificityNoisy`를 **적어 두기만 하고 순위에는 안 쓰고 있었다.**
  //   그래서 부풀려진 숫자가 그대로 맨 위를 차지했다 — 상위 10곳이 거의 전부 그랬다:
  //     · 익선당  "종로구 익선당" 129,642건 ↔ "익선당" 232건   (559배)
  //     · 샌드윕  "종로구 샌드윕"  44,814건 ↔ "샌드윕"  119건   (377배)
  //   검색어에 낱말을 더했는데 결과가 늘어날 수는 없다. 네이버가 AND가 아니라 **OR로 펼쳐**
  //   세기 때문이고, 그러면 그 숫자는 가게가 아니라 **"종로구"라는 낱말** 이야기다.
  //   1,297곳 중 154곳(12%)이 이 꼴이었다. 2026-07-26에 이미 알아채고 표시까지 해 뒀는데
  //   **정작 쓰지 않아** 두 번째로 같은 곳에 빠진 셈이다.
  //
  // → **두 수 중 작은 쪽**을 쓴다. 낱말을 더해 좁힌 검색은 원래 더 작아야 하므로,
  //   작은 쪽이 언제나 덜 부풀려진 값이다. (흔한 낱말은 nameTooCommon이 따로 걸러 낸다.)
  const score = (c) => {
    if (c.nameTooCommon) return -1;
    const a = c.blogCount, b = c.nameTotal;
    if (typeof a !== "number") return 0;
    return typeof b === "number" ? Math.min(a, b) : a;
  };
  list.sort((a, b) => score(b) - score(a));
} else {
  list.sort((a, b) => b.menus.length - a.menus.length);
}

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify({ city: CITY, at: new Date().toISOString(), candidates: list, coordPoints: pointsOut }, null, 2));

// ── 결과 ─────────────────────────────────────────────────────────────────────
console.log(`\n검색 ${queries}번 (실패 ${errors}번) → 음식·카페 후보 ${list.length}곳, 업종 불일치로 버림 ${dropped.length}곳`);
console.log(`저장: ${path.relative(process.cwd(), OUT)}\n`);
if (stoppedAt) {
  const left = dongs.slice(dongs.indexOf(stoppedAt));
  console.log(`⏱️ **시간 예산(${MAX_MINUTES}분)을 넘겨 '${stoppedAt}'부터 ${left.length}개 동네를 못 돌았습니다.**`);
  console.log(`   다음 회차에 --menus 를 그대로 두고 다시 돌리면 됩니다 (이미 등록한 곳은 건너뜁니다).`);
  console.log(`   못 돈 동네: ${left.join(", ")}\n`);
}

// 🔎 법정동을 대표 칩으로 접어 넣은 것을 **반드시 알린다** (2026-07-30 신설).
//    접힌 곳이 있다는 말은 그 법정동 칩이 화면에서 **영원히 빈 칸**이라는 뜻이다.
//    중구 2회차에서 402곳(17.8%)이 이렇게 접혔는데 아무 표시가 없어, 커버리지 지도가
//    명동1가·명동2가를 '빈 동네'로 계속 짚고 있었다 — 아무리 검색해도 안 채워지는 칸이다.
if (collapsed) {
  const folded = {};
  for (const c of list) if (c.region && searchDong(c.region) !== dongFromJibun(c.address)) {
    folded[c.region] = (folded[c.region] || 0) + 1;
  }
  console.log(`🔀 법정동을 대표 칩으로 접어 넣은 곳 ${Object.values(folded).reduce((s, n) => s + n, 0)}곳`);
  Object.entries(folded).sort((a, b) => b[1] - a[1]).forEach(([chip, n]) => console.log(`      · ${chip} ← ${n}곳`));
  console.log(`   ⚠️ 접힌 법정동 칩은 화면에서 영원히 빈 칸이다. 칩 구조를 사람이 정해야 한다.\n`);
}

const noRegion = list.filter((c) => !c.regionOk);
if (noRegion.length) {
  console.log(`⚠️ 주소에서 동네를 못 맞춘 곳 ${noRegion.length}곳 — 칩 목록에 없는 동일 수 있다:`);
  noRegion.slice(0, 8).forEach((c) => console.log(`      · ${c.name} — ${c.address}`));
  console.log("");
}

// 세 갈래로 나눠 보여 준다. 한 목록에 섞으면 프랜차이즈와 뻥튀김된 숫자가 위를 다 차지한다.
const line = (c) => {
  const b = c.blogCount != null ? `블로그 ${String(c.blogCount).padStart(6)}건` : `메뉴 ${c.menus.length}개`;
  const sp = c.specificity != null ? ` 특이도 ${(c.specificity * 100).toFixed(0).padStart(3)}%` : "";
  return `${b}${sp}  ${c.name}  [${c.region || "동네?"}]  ${c.naverCategory}`;
};

const real = list.filter((c) => !c.franchise && !c.nameTooCommon);
const franchise = list.filter((c) => c.franchise);
const shaky = list.filter((c) => !c.franchise && c.nameTooCommon);

console.log(`① 개인 가게 후보 ${real.length}곳 — **여기서부터 웹 검색으로 2차 확인할 것** (상위 40개)`);
real.slice(0, 40).forEach((c, i) => console.log(`  ${String(i + 1).padStart(2)}. ${line(c)}`));

console.log(`\n② 프랜차이즈 지점으로 보이는 곳 ${franchise.length}곳 — 이 앱이 따로 줄 정보가 없어 건너뛴다.`);
console.log(`   ⚠️ 다만 지역 브랜드의 '본점'은 값이 있을 수 있으니 이름만 훑어볼 것:`);
franchise.slice(0, 12).forEach((c) => console.log(`      · ${c.name} [${c.region || "?"}]`));

console.log(`\n③ 상호가 일반 낱말이라 언급 수를 믿을 수 없는 곳 ${shaky.length}곳`);
console.log(`   ("가능한"이 203만 건으로 1위였다 — 가게가 유명해서가 아니라 흔한 낱말이라서다)`);
console.log(`   → 순위에서 뺐다. 넣을지 말지는 웹 검색으로 따로 판단해야 한다:`);
shaky.slice(0, 12).forEach((c) => console.log(`      · ${c.name} [${c.region || "?"}] ${c.naverCategory} — 특이도 ${(c.specificity * 100).toFixed(1)}%`));

console.log(`
다음에 할 일:
  ① 위 후보를 **다른 검색어로 2번 이상** 찾아본다. 겹치는 사실만 쓴다 (CLAUDE.md 규칙).
     지역검색은 '있다/어디다'만 알려 준다 — 맛·방송 이력은 여기서 확인되지 않는다.
  ② 넣은 뒤 반드시:  node scripts/audit-seed.mjs --city ${CITY}
  ③ 등급 확정:       node scripts/regrade.mjs --city ${CITY.replace(/시$|군$/, "")}
`);
