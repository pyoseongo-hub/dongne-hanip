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
import { searchLocalKakao, kakaoConfigured } from "../server/kakao.js";
import { cityDongs, guProvinces, VALID_REGIONS, genresOf } from "./lib/app-consts.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const args = process.argv.slice(2);
const val = (flag) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : null);
const CITY = val("--city");
const WITH_BLOG = args.includes("--blog");

// 🟡 **검색 엔진 고르기** (2026-08-17 신설. 사용자 결정: "카카오 병행 아주 좋은데").
//   발굴의 병목이 네이버 한도(25,000/일)라, 격자 '검색'만 카카오 로컬(무료 10만/일)로
//   옮길 수 있게 했다. **블로그 언급 수(등급 근거)는 엔진과 무관하게 계속 네이버다.**
//   · --engine kakao  — 격자 검색을 카카오로 돈다 (KAKAO_REST_API_KEY 필요)
//   · --engine naver  — 기본값. 지금까지와 같다
//   ⚠️ 전면 전환 전에 표본 구 하나를 양쪽으로 돌려 커버리지를 비교할 것 —
//     두 지도의 수록 가게가 100% 같지 않다.
const ENGINE = val("--engine") || "naver";
if (!["naver", "kakao"].includes(ENGINE)) {
  console.error(`❌ --engine 은 naver 또는 kakao 입니다 (받은 값: ${ENGINE})`);
  process.exit(1);
}

// 📍 **검색 응답에 이미 딸려 오는 좌표를 버리지 않는다** (2026-08-27 사용자 지적 —
//    좌표가 없어 fetch-coords.mjs가 네이버 지역검색을 또 불러 같은 곳을 다시 찾고
//    있었다). 두 엔진의 mapx/mapy 단위가 다르다 — 섞어 쓰면 좌표가 틀린다:
//    · 네이버 지역검색: WGS84 × 1e7 (문자열 정수) — /1e7 해야 보통 위경도가 된다
//    · 카카오 로컬검색: 이미 WGS84 소수 좌표(문자열) — 그대로 숫자만 바꾸면 된다
//    여기서 바로 표준 lat/lng로 정규화해 둬 다음 단계(register-candidates)가
//    엔진을 몰라도 되게 한다.
function toLatLng(mapx, mapy) {
  if (!mapx || !mapy) return null;
  const lat = ENGINE === "naver" ? Number(mapy) / 1e7 : Number(mapy);
  const lng = ENGINE === "naver" ? Number(mapx) / 1e7 : Number(mapx);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || !lat || !lng) return null;
  // 🇰🇷 **대한민국 대략 범위를 벗어나면 버린다** (2026-08-27 신설). 단위를 잘못 짚었을 때
  //    (예: 엔진별 배율 착각) 좌표가 지구 반대편으로 튀는 걸 여기서 막는다 — 틀린 좌표는
  //    빈 칸보다 나쁘다(CLAUDE.md). 제주·독도까지 넉넉히 잡았다.
  if (lat < 32 || lat > 39.5 || lng < 123 || lng > 132.5) return null;
  return { lat, lng };
}

// 🌏 **어느 시·도의 그 구인가** (2026-08-10 신설. 서울을 끝내고 부산으로 넘어가며 필요해졌다).
//
//   서울만 돌 때는 `--city 중구`로 충분했다. 시·도가 늘어나면 그 순간 무너진다 —
//   **중구·서구·동구·남구·북구·강서구·사하구는 여러 시·도에 다 있다.**
//   실제로 부산 중구를 돌리려고 `--city 중구`로 워크플로를 걸었다가, cityDongs가
//   **서울 중구**를 돌려주는 것을 보고 1분 만에 취소했다(안 잡았으면 네이버 7,860회를
//   서울 재탕에 썼다). 같은 날 add-city-dongs도 같은 이유로 서울 중구를 덮어썼다.
//
//   그래서 세 자리에 시·도를 넣는다:
//     ① 동네 목록을 그 시·도에서 찾는다      ② 검색어 앞에 시·도를 붙인다
//     ③ 주소 거르개가 시·도까지 본다        (+ 후보 파일 이름도 시·도로 가른다)
const SIDO_KEY = val("--sido");
// 검색어에 쓸 이름(사람이 부르는 말)과 주소에 실제로 찍히는 이름은 다르다.
//   · 검색: "부산 중구 광복동 냉면" — 네이버는 AND로 묶으므로 짧은 쪽이 낫다
//   · 주소: 네이버가 돌려주는 지번은 "부산광역시 중구 …" 꼴이라 앞부분만 맞춰 본다
// ⚠️ addr는 배열일 수 있다 — **엔진마다 시·도 표기가 다르다**(2026-09-04에 청주시에서
//    후보 0곳으로 잡았다). 네이버는 도 이름을 그대로 돌려준다("충청북도 청주시 …")인데
//    카카오는 축약형이다("충북 청주시 …" — kakao.js 주석 참고). 서울·부산처럼 광역시나
//    강원·전북처럼 개칭된 특별자치도는 축약형이 원래 이름의 앞부분이라 문자열 하나로
//    둘 다 잡히지만, 충청북·충청남·전라남·경상북·경상남은 축약형이 앞부분이 아니라서
//    (예: "충북"은 "충청북도"의 연속된 부분 문자열이 아니다) 카카오 결과가 전부 걸러졌다.
const SIDO_NAMES = {
  seoul: { q: "서울", addr: "서울" }, busan: { q: "부산", addr: "부산" },
  daegu: { q: "대구", addr: "대구" }, incheon: { q: "인천", addr: "인천" },
  gwangju: { q: "광주", addr: "광주" }, daejeon: { q: "대전", addr: "대전" },
  ulsan: { q: "울산", addr: "울산" }, sejong: { q: "세종", addr: "세종" },
  gyeonggi: { q: "경기", addr: "경기" }, gangwon: { q: "강원", addr: "강원" },
  chungbuk: { q: "충북", addr: ["충청북", "충북"] }, chungnam: { q: "충남", addr: ["충청남", "충남"] },
  jeonbuk: { q: "전북", addr: "전북" }, jeonnam: { q: "전남", addr: ["전라남", "전남"] },
  gyeongbuk: { q: "경북", addr: ["경상북", "경북"] }, gyeongnam: { q: "경남", addr: ["경상남", "경남"] },
  jeju: { q: "제주", addr: "제주" },
};
const SIDO = SIDO_KEY ? SIDO_NAMES[SIDO_KEY] : null;
const addrMatches = (address, addr) =>
  Array.isArray(addr) ? addr.some((a) => address.includes(a)) : address.includes(addr);
// 🏛️ 세종특별자치시는 "구" 층이 없다 — 법정동 자료(data/법정동-전체.json)의 sigungu가
//    빈 문자열이다. REGION_TREE엔 구가 하나 있어야 해서 "세종시"라는 내부 이름을 붙여
//    뒀지만, 실제 주소는 "세종특별자치시 반곡동 …"뿐이고 "세종시"라는 문자열은 어디에도
//    안 찍힌다. CITY를 검색어·주소 거르개에 그대로 넣으면 다 걸러져 후보가 통째로 0곳이
//    된다(2026-08-28에 세종 30개 동을 돌렸는데 전부 0곳이 나와서 잡았다). 이런 도시는
//    SIDO 거르개만으로 충분하니 CITY를 검색어·거르개에서 뺀다.
const CITY_HAS_NO_ADDRESS_FORM = SIDO_KEY === "sejong";
if (SIDO_KEY && !SIDO) {
  console.error(`❌ --sido "${SIDO_KEY}"를 모릅니다. 열쇠로 주세요: ${Object.keys(SIDO_NAMES).join(" ")}`);
  process.exit(1);
}
const OUT = val("--out") || path.join(__dirname, "..", "data",
  `candidates-${SIDO_KEY ? `${SIDO.q}-` : ""}${CITY || "all"}.json`);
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
// 🚨 **같은 이름의 구가 여러 시·도에 있으면 --sido 없이는 시작하지 않는다.**
//    없이 돌면 조용히 맨 앞(대개 서울)을 다시 훑는다 — 실패가 아니라 **성공처럼 보이는 낭비**다.
const owners = guProvinces(CITY);
if (owners.length > 1 && !SIDO_KEY) {
  console.error(`❌ "${CITY}"는 ${owners.length}개 시·도에 있습니다: ${owners.join(" · ")}`);
  console.error(`   --sido <열쇠>를 함께 주세요. 예: --city ${CITY} --sido busan`);
  process.exit(1);
}
if (SIDO_KEY && !owners.includes(SIDO_KEY)) {
  console.error(`❌ ${SIDO.q}에는 "${CITY}"가 없습니다. 있는 곳: ${owners.join(" · ") || "(없음)"}`);
  process.exit(1);
}

if (!naverConfigured()) {
  // 카카오 엔진이어도 네이버 키는 필요하다 — 블로그 언급 수(--blog)는 항상 네이버다.
  console.error("❌ NAVER_CLIENT_ID / NAVER_CLIENT_SECRET 이 없습니다.");
  console.error("   GitHub Actions에서는 Secrets에 들어 있습니다 — 'Discover local' 워크플로를 쓰세요.");
  process.exit(1);
}
if (ENGINE === "kakao" && !kakaoConfigured()) {
  console.error("❌ --engine kakao 인데 KAKAO_REST_API_KEY 가 없습니다.");
  console.error("   저장소 Secrets에 KAKAO_REST_API_KEY 를 등록하세요 (developers.kakao.com 앱의 REST API 키).");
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
  // 🍞 2026-08-05 K토스트 테마를 만들며 추가. **검색어에 '토스트'가 아예 없었다** —
  //    그래서 전국 후보를 다 뒤져도 토스트집이 4곳뿐이었다(그중 3곳은 체인이라 걸러졌다).
  //    "낱개로 적으면 샌다"의 또 한 사례다(면 요리 219곳·빵 42곳과 같은 모양).
  "토스트",                              // ktoast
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

const allDongs = cityDongs(CITY, SIDO_KEY);
let dongs = allDongs;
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
    console.log(`🔪 동네를 ${from}~${to}번만 돕니다 — ${dongs.length}개 (전체 ${allDongs.length}개 중)`);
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
/** 지번 주소에서 법정동을 뽑아 **앱 칩 이름으로** 되돌린다. 못 맞추면 null.
 *  ⚠️ `dongs`(이번 회차가 도는 동네)가 아니라 **그 구의 동네 전체**로 맞춘다.
 *     "청운동 칼국수"로 검색해도 옆 동네 가게가 섞여 나오는데, 이번 회차가 맡은
 *     동네만 놓고 맞추면 그런 곳이 전부 '동네 모름'으로 버려진다. */
const chipFromAddress = (addr) => {
  for (const chip of allDongs) {
    const bare = searchDong(chip);
    if (addr.includes(` ${bare}`) || addr.includes(`${CITY} ${bare}`)) return chip;
  }
  return null;
};

// 이미 등록된 곳 — 상호를 공백·괄호 없이 눌러서 비교한다.
const norm = (s) => (s || "").replace(/\s+|\(.*?\)/g, "");
const known = new Map();
for (const r of SEED_RESTAURANTS.filter(Boolean)) known.set(norm(r.name), r);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const found = new Map(); // norm(name) → 후보
let queries = 0, errors = 0;

// 🔁 한 검색어를 **두 정렬로** 훑는다. 지역검색은 한 번에 5곳까지만 주는데,
//    정확도순(random)과 리뷰순(comment)이 서로 다른 5곳을 돌려주기 때문이다.
//    큰 도시일수록 이 차이가 크다 — 한 낱말에 가게가 수백 곳이라 5곳은 표면일 뿐이다.
const SORTS = ["random", "comment"];
// 🟡 카카오는 정렬 대신 **페이지**로 넓힌다 — 15곳 × 3페이지 = 검색어당 최대 45곳.
//    is_end면 다음 페이지를 부르지 않아, 시골 동은 검색어당 1회로 끝난다.
const KAKAO_PAGES = 3;

/** 한 검색어를 엔진에 맞게 훑어 items 배열로 돌려준다. 실패는 위 재시도 규칙과 같다. */
async function runQuery(q) {
  const items = [];
  if (ENGINE === "kakao") {
    for (let page = 1; page <= KAKAO_PAGES; page++) {
      queries++;
      let isEnd = true;
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          const r = await searchLocalKakao(q, 15, page);
          items.push(...r.items);
          isEnd = r.isEnd;
          break;
        } catch (e) {
          if (attempt === 2) {
            errors++;
            if (errors <= 5) console.error(`   ⚠️ 검색 실패: ${q} (p${page}) — ${e.message.slice(0, 80)}`);
          } else {
            await sleep(1500);
          }
        }
      }
      if (isEnd) break;
    }
  } else {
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
  }
  return items;
}

const perQuery = ENGINE === "kakao" ? `페이지 ≤${KAKAO_PAGES}` : `정렬 ${SORTS.length}가지`;
console.log(`\n🔎 ${SIDO ? SIDO.q + " " : ""}${CITY} 후보 발굴 [엔진: ${ENGINE}] — 법정동 ${dongs.length}개 × 메뉴 ${MENUS.length}개 × ${perQuery}\n`);

let stoppedAt = null; // 예산을 넘겨 멈춘 동네 (요약에 적어 다음 회차가 이어받게 한다)
for (const chip of dongs) {
  if (overBudget()) { stoppedAt = chip; break; }
  const dongName = searchDong(chip);
  let newHere = 0;
  for (const menu of MENUS) {
    const q = `${SIDO ? SIDO.q + " " : ""}${CITY_HAS_NO_ADDRESS_FORM ? "" : CITY + " "}${dongName} ${menu}`;
    const items = await runQuery(q);
    for (const it of items) {
      // 이 도시 밖의 결과는 버린다 (같은 상호가 다른 도시에 있는 경우를 막는다)
      if (!CITY_HAS_NO_ADDRESS_FORM && !it.address.includes(CITY)) continue;
      // 🌏 **시·도까지 봐야 한다** — "중구"만 보면 서울 중구 가게가 부산 후보로 섞인다.
      if (SIDO && !addrMatches(it.address, SIDO.addr)) continue;
      const key = norm(it.name);
      if (known.has(key)) continue; // 이미 등록됨
      const chipGuess = chipFromAddress(it.address);
      const prev = found.get(key);
      if (prev) { if (!prev.menus.includes(menu)) prev.menus.push(menu); continue; }
      const latLng = toLatLng(it.mapx, it.mapy);
      found.set(key, {
        name: it.name,
        naverCategory: it.category,
        address: it.address,
        roadAddress: it.roadAddress,
        ...(latLng || {}),
        // 👇 동네를 **주소에서** 정한다. 사람 추측이 끼어들 자리가 없다.
        region: chipGuess,
        regionOk: Boolean(chipGuess) && VALID_REGIONS.has(chipGuess),
        menus: [menu],
        link: it.link,
      });
      newHere++;
    }
    await sleep(120); // 네이버에 부담 주지 않으려는 간격
  }
  console.log(`   ${chip.padEnd(14)} 새 후보 ${String(newHere).padStart(3)}곳`);
}

let list = [...found.values()];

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
fs.writeFileSync(OUT, JSON.stringify({ city: CITY, at: new Date().toISOString(), candidates: list }, null, 2));
console.log(`\n💾 블로그 측정 전 중간 저장 — ${list.length}곳 (${OUT})`);

// 블로그 언급 수까지 재서 정렬 — 위에서부터 2차 확인하면 된다.
if (WITH_BLOG) {
  console.log(`\n📊 블로그 언급 수 측정 — ${list.length}곳 × 2회 (상호가 일반 낱말인지도 같이 잰다)`);
  for (const [i, c] of list.entries()) {
    if (overBudget()) { console.log(`   ⏱️ 시간 예산(${MAX_MINUTES}분)을 넘겨 ${i}곳까지만 재고 멈춥니다.`); break; }
    // ♻️ 먼젓번 회차에 이미 잰 곳은 다시 재지 않는다 — 한도(하루 25,000)를 그만큼 아낀다.
    //    서울처럼 회차를 여러 번 나눠 도는 도시에서는 이 낭비가 회차마다 곱으로 붙는다.
    if (typeof c.blogCount === "number") continue;
    // 🚫 프랜차이즈로 표시된 곳은 재지 않는다 (2026-08-17). 등록 단계가 어차피 걸러내는데
    //    미추홀구에서 1,810곳 × 2회 = 3,620회를 재고 있었다 — 후보의 절반이다.
    //    카카오 발굴로 후보가 4배가 되면서 블로그 측정이 새 병목이 됐다. 여기가 반이 준다.
    if (c.franchise) continue;
    try {
      // ⚠️ 네이버는 검색어를 AND로 묶는다 — 단어를 많이 넣으면 결과가 줄어든다.
      //    그래서 동네가 아니라 **시 이름 + 상호**로만 잰다 (regrade.mjs와 같은 이유).
      const a = await searchBlog(`${SIDO ? SIDO.q + " " : ""}${CITY.replace(/시$|군$/, "")} ${c.name}`, 1);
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
fs.writeFileSync(OUT, JSON.stringify({ city: CITY, at: new Date().toISOString(), candidates: list }, null, 2));

// ── 결과 ─────────────────────────────────────────────────────────────────────
console.log(`\n검색 ${queries}번 (실패 ${errors}번) → 음식·카페 후보 ${list.length}곳, 업종 불일치로 버림 ${dropped.length}곳`);
console.log(`저장: ${path.relative(process.cwd(), OUT)}\n`);
if (stoppedAt) {
  const left = dongs.slice(dongs.indexOf(stoppedAt));
  console.log(`⏱️ **시간 예산(${MAX_MINUTES}분)을 넘겨 '${stoppedAt}'부터 ${left.length}개 동네를 못 돌았습니다.**`);
  console.log(`   다음 회차에 --menus 를 그대로 두고 다시 돌리면 됩니다 (이미 등록한 곳은 건너뜁니다).`);
  console.log(`   못 돈 동네: ${left.join(", ")}\n`);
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
