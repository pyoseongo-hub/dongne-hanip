// 📝 발굴 후보를 seed.js에 등록한다 (`docs/새-도시-시작하기.md` 4단계).
//
// 왜 만들었나 (2026-07-28, 서울 종로구):
//   수원 3차 1,048곳은 손으로 넣었다. 서울은 25개 구라 그 방식으로는 못 간다.
//   그리고 손으로 넣으면 **넣지 말아야 할 것을 넣는다** — 규칙이 사람 기억에 있기 때문이다.
//
// 🚨 이 스크립트가 **적는 것**과 **안 적는 것** (CLAUDE.md 정확도 기준):
//   ✅ 적는다 — 상호 · 지번에서 뽑은 법정동 · 업종.
//      전부 네이버에 **가게가 직접 등록한 사실**이라 근거 등급이 가장 높다.
//   ❌ 안 적는다 — 맛 · 방송 이력 · 개업 연도 · 값 · **등급**.
//      지역검색은 "있다/어디다"만 안다. 확인 못 한 것은 넣지 않는다.
//
// 🏴 **등급은 전부 black으로 넣는다. 여기서 그린·레드를 주지 않는다.**
//   발굴이 잰 언급 수는 "종로구 + 상호"로 센 값인데, 네이버가 이걸 AND가 아니라
//   **OR로 펼쳐** 세는 경우가 있다(익선당 129,642건 ↔ 상호만 232건 = 559배).
//   그 숫자로 등급을 주면 부풀려진 곳이 통째로 그린이 된다. 등급은 regrade가
//   동 이름으로 다시 재서 판단한다 — 거기엔 특이도 검사가 들어 있다.
//   → black은 소개글에 **추천 멘트를 달지 않는다**(등급-멘트 규칙).
//
// 실행:
//   node scripts/register-candidates.mjs --city 종로구            (맛보기)
//   node scripts/register-candidates.mjs --city 종로구 --apply     (실제 등록)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SEED_RESTAURANTS } from "../server/seed.js";
import { GENRE_RE, VALID_REGIONS } from "./lib/app-consts.mjs";
import { romanize } from "./lib/romanize.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const args = process.argv.slice(2);
const val = (f) => (args.includes(f) ? args[args.indexOf(f) + 1] : null);
const CITY = val("--city");
// 🌏 후보 파일 이름이 `candidates-부산-중구.json`처럼 시·도로 갈린다(2026-08-10).
//    같은 이름의 구가 여섯 시·도에 있어 파일 하나로는 서로 덮어쓴다.
const SIDO = val("--sido");
const LIMIT = Number(val("--limit")) || Infinity;
const APPLY = args.includes("--apply");
if (!CITY) { console.error("사용법: node scripts/register-candidates.mjs --city 종로구 [--apply]"); process.exit(1); }

const SIDO_Q = { seoul: "서울", busan: "부산", daegu: "대구", incheon: "인천", gwangju: "광주",
  daejeon: "대전", ulsan: "울산", sejong: "세종", gyeonggi: "경기", gangwon: "강원",
  chungbuk: "충북", chungnam: "충남", jeonbuk: "전북", jeonnam: "전남",
  gyeongbuk: "경북", gyeongnam: "경남", jeju: "제주" };
// 시·도를 줬으면 그 이름의 파일을, 안 줬으면 예전 이름을 본다(서울 회차 파일들이 그 꼴이다).
const CAND = path.join(ROOT, "data",
  SIDO ? `candidates-${SIDO_Q[SIDO] || SIDO}-${CITY}.json` : `candidates-${CITY}.json`);
if (!fs.existsSync(CAND)) { console.error(`❌ ${CAND} 가 없습니다. 먼저 Discover local을 돌리세요.`); process.exit(1); }
const cand = JSON.parse(fs.readFileSync(CAND, "utf8")).candidates || [];

// ── 걸러내기 ────────────────────────────────────────────────────────────────
// 후보 파일은 **발굴 당시의 브랜드 목록**으로 판정된 것이다. 그 뒤에 목록이 늘었으면
// 예전 파일에는 반영이 안 돼 있다 — 그래서 여기서 한 번 더 본다(호텔·커피 체인이 그랬다).
// 🏨 '드래곤시티'는 2026-08-01 용산구 2회차에서 넣었다 — 한강로3가에 있는 호텔 복합관이라
//    THE 26 · 알라메종 · 푸드 익스체인지 · 운카이 등 **식당 6곳이 한 건물에서 나왔다.**
//    같은 건물의 그랜드하얏트·몬드리안 계열은 이미 걸러지고 있었는데 여기만 새고 있었다.
const BRANDS = /포시즌스|메리어트|신라스테이|롯데호텔|웨스틴|조선호텔|인터컨티넨탈|하얏트|코트야드|이비스|글래드|나인트리|드래곤시티|블루보틀|포비|폴바셋|할리스|엔제리너스|카페베네|테라로사|프릳츠|앤트러사이트|커피리브레|성심당|밀도|스타벅스|투썸|이디야|메가커피|컴포즈|빽다방|커피빈|탐앤탐스|파리바게|뚜레쥬르|던킨|배스킨|설빙|노티드|런던베이글뮤지엄|다운타우너|호호식당|백화점|면세|아울렛|더현대|타임스퀘어|IFC|콘래드|시그니엘|소피텔|롯데월드|월드타워|메이필드|롯데시티호텔|김포공항/;
// ✈️ '메이필드·롯데시티호텔·김포공항'은 2026-08-06 강서구에서 넣었다.
//    메이필드호텔 4곳(외발산동 426) + 롯데시티호텔 김포 1곳 = 호텔 안 식당 5곳,
//    그리고 **공항 터미널 안** 2곳(김포공항역 베이커리 · 국내선터미널 4층).
//    교통시설 입점은 이미 걸러 온 '면세·아울렛'과 같은 성격이다(CLAUDE.md의
//    '산성창녕집전용주차장(교통시설)' 사례와 같은 줄).
//    ⚠️ **'공항'만으로 거르면 안 된다** — 강서구에는 **공항동**이라는 법정동이 있어서
//       공항칼국수·공항치킨호프 같은 **동네 가게**가 통째로 날아간다(실측 63곳이 이 오탐이었다).
//       그래서 '김포공항'으로만 좁혔다.
//    ⚠️ 염창8경(JK블라썸호텔 15층)은 **남겼다** — 이름에 호텔이 없고 그 건물에 한 곳뿐이라
//       드래곤시티·시그니엘 같은 '한 건물 여러 곳' 모양이 아니다.
// 🏙️ '시그니엘·소피텔·롯데월드·월드타워'는 2026-08-06 송파구에서 넣었다.
//    **드래곤시티(용산)·더현대(영등포)와 똑같은 모양**이다 — 한 건물에서 식당이 무더기로 나온다:
//    시그니엘 서울(롯데월드타워 79·81층) 2곳 · 소피텔 앰배서더 5곳 · 롯데월드몰 3곳 ·
//    롯데월드 민속식당가 1곳 · 롯데월드캠퍼스 1곳 = **12곳**.
//    호텔·몰·테마파크 안 식당은 이 앱이 따로 줄 정보가 없다(관광객이 찾아가는 '동네 맛집'이 아니다).
//    ⚠️ '롯데월드'는 롯데월드몰·롯데월드타워·롯데월드캠퍼스를 한꺼번에 잡는다.
//       '월드타워'는 이름만 그렇게 단 곳(퍼프룸 X 치즈룸 월드타워)까지 잡으려고 따로 뒀다.
// 🏬 '더현대·타임스퀘어·IFC·콘래드'는 2026-08-01 영등포구에서 넣었다.
//    `백화점`은 이미 있었는데 **이름에 '백화점'이 안 들어간 같은 건물**이 새고 있었다 —
//    더현대서울(현대백화점 여의도점) 12곳 · IFC몰 4곳 · 타임스퀘어 2곳 · 콘래드 3곳.
//    영등포 후보 1,940곳 중 몰·호텔 계열이 163곳이었고 145곳은 이미 프랜차이즈로 걸러졌다.
//    새 규칙이 아니라 **있던 규칙을 이름이 다른 같은 것들에 맞춘 것**이다.
//    ⚠️ id 767·768(나이스웨더·테디뵈르하우스 더현대서울점)은 이 스크립트가 생기기 전에
//       사람이 직접 넣은 곳이라 **지우지 않았다.** 자동 규칙을 바꿨다고 손으로 고른 것을
//       되돌리지는 않는다 — 감사가 'id < 1290 예전 항목'으로 따로 세고 있다.
const norm = (s) => (s || "").replace(/\s+|\(.*?\)/g, "");
const known = new Set(SEED_RESTAURANTS.filter(Boolean).map((r) => norm(r.name)));

// ── 업종 → cuisine(한국어) ──────────────────────────────────────────────────
// ⚠️ 순서가 중요하다 (2026-07-27 수원에서 배운 것):
//   ① 상호에 든 요리 이름 → ② 네이버 업종 → ③ 발굴 검색어
//   업종만 보면 "음식점>한식"으로 뭉뚱그려진 곳이 전부 '한식'이 된다.
const NAME_DISH = [
  ["수제비", "수제비"], ["칼국수", "칼국수"], ["냉면", "냉면"], ["막국수", "막국수"],
  ["삼계탕", "삼계탕"], ["설렁탕", "설렁탕"], ["곰탕", "곰탕"], ["해장국", "해장국"],
  ["순대국", "순대국"], ["순댓국", "순대국"], ["국밥", "국밥"], ["육개장", "육개장"],
  ["감자탕", "감자탕"], ["김치찌개", "김치찌개"], ["된장", "된장찌개"], ["청국장", "청국장"],
  ["부대찌개", "부대찌개"], ["추어", "추어탕"], ["매운탕", "매운탕"], ["샤브", "샤브샤브"],
  ["갈비탕", "갈비탕"], ["닭한마리", "닭한마리"], ["백숙", "백숙"],
  ["족발", "족발"], ["보쌈", "보쌈"], ["수육", "수육"],
  ["삼겹", "삼겹살"], ["갈비", "갈비"], ["곱창", "곱창"], ["막창", "막창"], ["대창", "대창"],
  ["불고기", "불고기"], ["한우", "한우"], ["육회", "육회"], ["구이", "구이"], ["장어", "장어"],
  ["치킨", "치킨"], ["통닭", "통닭"], ["닭강정", "닭강정"], ["닭발", "닭발"],
  ["떡볶이", "떡볶이"], ["김밥", "김밥"], ["만두", "만두"], ["빈대떡", "빈대떡"], ["분식", "분식"],
  ["돈까스", "돈까스"], ["돈가스", "돈까스"], ["카츠", "돈까스"],
  ["초밥", "초밥"], ["스시", "스시"], ["라멘", "라멘"], ["우동", "우동"], ["텐동", "텐동"],
  ["짜장", "짜장면"], ["짬뽕", "짬뽕"], ["탕수육", "탕수육"], ["반점", "중식"],
  ["파스타", "파스타"], ["피자", "피자"], ["스테이크", "스테이크"], ["버거", "수제버거"],
  ["샌드위치", "샌드위치"], ["베이글", "베이글"], ["토스트", "토스트"],
  ["베이커리", "베이커리"], ["빵", "베이커리"], ["제과", "베이커리"], ["케이크", "케이크"],
  ["도넛", "도넛"], ["마카롱", "마카롱"], ["타르트", "타르트"], ["크로플", "크로플"],
  ["빙수", "팥빙수"], ["꽈배기", "꽈배기"], ["호떡", "호떡"], ["붕어빵", "붕어빵"],
  ["커피", "카페"], ["카페", "카페"], ["로스터", "로스터리"], ["찻집", "전통찻집"], ["다방", "카페"],
  ["쌀국수", "쌀국수"], ["카레", "카레"], ["마라탕", "마라탕"], ["타코", "타코"],
  ["회", "회"], ["물회", "물회"], ["낙지", "낙지"], ["전복", "전복"], ["게장", "게장"],
  ["비빔밥", "비빔밥"], ["백반", "백반"], ["한정식", "한정식"], ["쌈밥", "쌈밥"], ["보리밥", "보리밥"],
  ["죽", "죽"], ["샐러드", "샐러드"], ["도시락", "도시락"],
];
const CAT_CUISINE = {
  "한식": "한식", "백반,가정식": "백반", "국수": "국수", "칼국수": "칼국수", "냉면": "냉면",
  "해장국": "해장국", "곰탕,설렁탕": "설렁탕", "삼계탕": "삼계탕", "국밥": "국밥",
  "고기요리": "고기", "육류,고기요리": "고기", "돼지고기구이": "삼겹살", "소고기구이": "한우",
  "곱창,막창,양": "곱창", "닭요리": "치킨", "치킨,닭강정": "치킨", "族발,보쌈": "족발",
  "족발,보쌈": "족발", "찌개,전골": "찌개", "해물,생선요리": "해물", "회": "회", "일식당": "일식",
  "초밥,롤": "초밥", "일본식라면": "라멘", "돈가스": "돈까스", "우동,소바": "우동",
  "중식당": "중식", "양식": "양식", "이탈리아음식": "파스타", "프랑스음식": "양식",
  "스테이크,립": "스테이크", "햄버거": "수제버거", "피자": "피자", "뷔페": "뷔페",
  "카페,디저트": "카페", "카페": "카페", "베이커리": "베이커리", "제과,베이커리": "베이커리",
  "디저트카페": "디저트", "차": "전통찻집", "전통찻집": "전통찻집",
  // 🍻 술집 — 2026-07-28에 앱에 'sul' 장르 탭이 생겨 이제 넣을 수 있다 (사용자 결정).
  //   포장마차도 **같은 칸**에 넣는다. 갈래를 쪼개면 칸마다 얇아지기 때문이다.
  "맥주,호프": "호프", "요리주점": "요리주점", "이자카야": "이자카야", "와인": "와인바",
  "바(BAR)": "칵테일바", "칵테일바": "칵테일바", "포장마차": "포장마차", "술집": "술집",
  "야식": "야식", "라이브카페": "카페",
  "분식": "분식", "떡볶이": "떡볶이", "김밥": "김밥",
  "샌드위치": "샌드위치", "샐러드": "샐러드", "아시아음식": "아시안", "베트남음식": "쌀국수",
  // 강남 1회차(2026-08-05): 네이버 업종 잎이 "다이어트,샐러드"처럼 복합으로 온다 — 샐러드로 본다
  "다이어트,샐러드": "샐러드",
  "태국음식": "태국", "인도음식": "카레", "멕시코,남미음식": "타코", "죽": "죽",
  "도시락,컵밥": "도시락", "음식점": "한식",
  "브런치": "브런치", "스페인음식": "양식", "샤브샤브": "샤브샤브", "퓨전음식": "양식",
  // 2026-07-28 2회차에서 더 드러난 업종들. 전부 이미 있는 장르에 걸린다.
  "전통,민속주점": "술집", "갤러리카페": "카페", "핫도그": "핫도그",
  "오뎅,꼬치": "어묵", "한식뷔페": "뷔페", "이북음식": "한식", "두부요리": "두부",
  // 3회차에서 더 나온 것들. 전부 기존 장르(bakery·coffee·snack)에 걸린다.
  "도넛": "도넛", "케이크전문": "케이크", "북카페": "카페", "와플": "와플", "떡,한과": "떡집",
  // 중구 1회차에서 더 나온 것들 (2026-07-29). 전부 이미 있는 장르에 걸린다.
  "아이스크림": "아이스크림", "양갈비": "양갈비", "커피번": "베이커리", "덮밥": "덮밥",
  "빙수": "팥빙수", "초콜릿전문점": "초콜릿",
  // 성북구 1회차 (2026-07-30)
  "카레": "카레", "일식튀김,꼬치": "튀김",
  // 용산구 1회차 (2026-07-31). "브런치"는 있었는데 "브런치카페"가 없어 한 곳이 샜다.
  "브런치카페": "브런치",
  // 영등포구 2회차 (2026-08-01). GENRE_RE gui의 `오리(?!백숙)`가 이미 잡아 준다.
  "오리요리": "오리",
  // 되살리기 회차 (2026-08-02). 서울에는 안 나오던 업종들 — 부산·대구는 바다·국밥 쪽이 두껍다.
  //   ⚠️ '생선회'는 **활어회**다. 영어 표기만 보고 일식으로 넣으면 틀린다(CLAUDE.md).
  "낙지요리": "낙지", "생선회": "회", "감자탕": "감자탕",
  // 서대문구 1회차 (2026-08-03). GENRE_RE hoe에 '킹크랩'이 이미 있다.
  "킹크랩요리": "킹크랩",
  // ✅ 아이스크림·빙수·초콜릿은 2026-07-28 GENRE_RE 수술로 이제 snack·bakery에 걸린다.
  //    (예전 주석: "걸릴 장르가 없다" — 더 이상 사실이 아니다.)
};
// cuisine(한국어) → 영어 표기. 🍚 한식은 **한국어 이름을 앞에, 영어 설명은 괄호로.**
const EN = {
  "한식": "Hansik (Korean home cooking)", "백반": "Baekban (Korean set meal)",
  "한정식": "Hanjeongsik (Korean course meal)", "비빔밥": "Bibimbap (mixed rice bowl)",
  "쌈밥": "Ssambap (rice with wrap greens)", "보리밥": "Boribap (barley rice)",
  "국수": "Guksu (Korean noodles)", "칼국수": "Kalguksu (hand-cut noodle soup)",
  "냉면": "Naengmyeon (cold buckwheat noodles)", "막국수": "Makguksu (cold buckwheat noodles)",
  "수제비": "Sujebi (hand-torn dough soup)", "만두": "Mandu (Korean dumplings)",
  "설렁탕": "Seolleongtang (ox bone soup)", "곰탕": "Gomtang (beef bone soup)",
  "갈비탕": "Galbitang (short rib soup)", "삼계탕": "Samgyetang (ginseng chicken soup)",
  "해장국": "Haejang-guk (hangover soup)", "국밥": "Gukbap (soup with rice)",
  "순대국": "Sundae-guk (blood sausage soup)", "육개장": "Yukgaejang (spicy beef soup)",
  "추어탕": "Chueotang (loach soup)", "감자탕": "Gamjatang (pork bone stew)",
  "김치찌개": "Kimchi-jjigae (kimchi stew)", "된장찌개": "Doenjang-jjigae (soybean paste stew)",
  "청국장": "Cheonggukjang (fermented soybean stew)", "부대찌개": "Budae-jjigae (army stew)",
  "찌개": "Jjigae (Korean stew)", "매운탕": "Maeuntang (spicy fish stew)",
  "샤브샤브": "Shabu-shabu", "닭한마리": "Dak-hanmari (whole chicken hot pot)",
  "백숙": "Baeksuk (whole chicken soup)", "죽": "Juk (Korean rice porridge)",
  "오리": "Ori (Korean duck dishes)",
  "족발": "Jokbal (braised pig's trotters)", "보쌈": "Bossam (boiled pork wraps)",
  "수육": "Suyuk (boiled sliced pork)", "삼겹살": "Samgyeopsal (grilled pork belly)",
  "갈비": "Galbi (grilled ribs)", "한우": "Hanu (Korean beef)", "고기": "Gogi (Korean grilled meat)",
  "곱창": "Gopchang (grilled beef intestines)", "막창": "Makchang (grilled pork intestines)",
  "대창": "Daechang (grilled beef intestines)", "불고기": "Bulgogi (marinated grilled beef)",
  "육회": "Yukhoe (Korean beef tartare)", "구이": "Gui (Korean grilled dishes)",
  "장어": "Jangeo (grilled eel)", "치킨": "Chikin (Korean fried chicken)",
  "통닭": "Tongdak (whole fried chicken)", "닭강정": "Dakgangjeong (sweet crispy chicken)",
  "닭발": "Dakbal (spicy chicken feet)", "떡볶이": "Tteokbokki (spicy rice cakes)",
  "김밥": "Gimbap (Korean rice rolls)", "분식": "Bunsik (Korean street snacks)",
  "빈대떡": "Bindaetteok (mung bean pancake)", "호떡": "Hotteok (sweet filled pancake)",
  "붕어빵": "Bungeoppang (fish-shaped pastry)", "꽈배기": "Kkwabaegi (twisted doughnut)",
  "돈까스": "Donkkaseu (Korean pork cutlet)", "회": "Hoe (Korean raw fish)",
  "물회": "Mulhoe (cold raw fish soup)", "해물": "Haemul (Korean seafood)",
  "킹크랩": "King crab",
  "낙지": "Nakji (octopus dishes)", "전복": "Jeonbok (abalone dishes)",
  "게장": "Gejang (soy-marinated crab)", "도시락": "Dosirak (Korean lunch box)",
  "전통찻집": "Traditional tea house", "팥빙수": "Patbingsu (shaved ice with red bean)",
  // 한식이 아닌 것은 영어 그대로 둔다
  "카페": "Cafe", "디저트": "Dessert cafe", "베이커리": "Bakery", "케이크": "Cake",
  "도넛": "Doughnuts", "마카롱": "Macarons", "타르트": "Tarts", "크로플": "Croffle",
  "로스터리": "Roastery", "초밥": "Sushi", "스시": "Sushi", "일식": "Japanese",
  "라멘": "Ramen", "우동": "Udon", "텐동": "Tendon", "이자카야": "Izakaya",
  "중식": "Chinese", "짜장면": "Jjajangmyeon (black bean noodles)", "짬뽕": "Jjamppong (spicy seafood noodles)",
  "탕수육": "Tangsuyuk (sweet and sour pork)", "양식": "Western", "파스타": "Pasta",
  "피자": "Pizza", "스테이크": "Steak", "수제버거": "Burgers", "샌드위치": "Sandwiches",
  "베이글": "Bagels", "토스트": "Toast", "샐러드": "Salad", "뷔페": "Buffet",
  "펍": "Pub", "요리주점": "Gastropub", "와인바": "Wine bar", "바": "Bar",
  "쌀국수": "Pho", "카레": "Curry", "마라탕": "Malatang", "타코": "Tacos",
  "아시안": "Asian", "태국": "Thai", "브런치": "Brunch",
  "핫도그": "Hotdog", "어묵": "Eomuk (Korean fish cake)", "뷔페": "Buffet", "두부": "Dubu (tofu dishes)",
  "와플": "Waffles", "떡집": "Tteok (Korean rice cakes)",
  "아이스크림": "Ice cream", "양갈비": "Yang-galbi (grilled lamb ribs)", "튀김": "Twigim (Korean fritters)",
  "덮밥": "Deopbap (rice bowl)", "초콜릿": "Chocolate",
  // 🍻 술집 — 한국 고유의 것은 **한국어 이름을 앞에** (포장마차·술집·야식)
  "포장마차": "Pojangmacha (Korean street food tent)", "술집": "Suljip (Korean bar)",
  "야식": "Yasik (late-night food)", "호프": "Hof (Korean beer pub)",
  "요리주점": "Gastropub", "이자카야": "Izakaya", "와인바": "Wine bar", "칵테일바": "Cocktail bar",
};
const EMOJI = {
  카페: "☕", 디저트: "🍰", 베이커리: "🥐", 케이크: "🍰", 도넛: "🍩", 마카롱: "🍬",
  타르트: "🥧", 크로플: "🧇", 로스터리: "☕", 전통찻집: "🍵", 팥빙수: "🍧",
  오리: "🦆", 치킨: "🍗", 통닭: "🍗", 닭강정: "🍗", 닭발: "🍗", 삼겹살: "🥓", 갈비: "🍖", 한우: "🥩",
  고기: "🍖", 곱창: "🍢", 막창: "🍢", 대창: "🍢", 불고기: "🍖", 육회: "🥩", 구이: "🍖",
  장어: "🐟", 족발: "🍖", 보쌈: "🍖", 수육: "🍖", 회: "🍣", 물회: "🍣", 해물: "🦐",
  낙지: "🐙", 킹크랩: "🦀", 전복: "🦪", 게장: "🦀", 초밥: "🍣", 스시: "🍣", 일식: "🍱", 라멘: "🍜",
  우동: "🍜", 텐동: "🍤", 이자카야: "🍶", 중식: "🥟", 짜장면: "🍜", 짬뽕: "🍜",
  탕수육: "🍖", 만두: "🥟", 김밥: "🍙", 떡볶이: "🌶️", 분식: "🍢", 빈대떡: "🥞",
  호떡: "🥞", 붕어빵: "🐟", 꽈배기: "🥨", 돈까스: "🍛", 죽: "🥣", 도시락: "🍱",
  파스타: "🍝", 피자: "🍕", 스테이크: "🥩", 수제버거: "🍔", 샌드위치: "🥪", 베이글: "🥯",
  토스트: "🍞", 샐러드: "🥗", 뷔페: "🍽️", 펍: "🍺", 요리주점: "🍺", 와인바: "🍷", 바: "🍸",
  쌀국수: "🍜", 카레: "🍛", 마라탕: "🍲", 타코: "🌮", 아시안: "🍜", 태국: "🍜", 브런치: "🍳",
  포장마차: "🏮", 술집: "🍻", 야식: "🌙", 호프: "🍺", 요리주점: "🍻", 이자카야: "🍶",
  와인바: "🍷", 칵테일바: "🍸", 핫도그: "🌭", 어묵: "🍢", 뷔페: "🍽️", 두부: "🥟", 와플: "🧇", 떡집: "🍡",
  아이스크림: "🍨", 양갈비: "🍖", 덮밥: "🍚", 초콜릿: "🍫", 팥빙수: "🍧", 튀김: "🍤",
};
const DESSERT = new Set(["카페","디저트","베이커리","케이크","도넛","마카롱","타르트","크로플","로스터리","전통찻집","팥빙수","붕어빵","꽈배기","호떡","베이글","토스트"]);

const leafCat = (c) => (c || "").split(">").pop().trim();
function cuisineOf(x) {
  const n = x.name || "";
  for (const [k, v] of NAME_DISH) if (n.includes(k)) return v;      // ① 상호
  const c = CAT_CUISINE[leafCat(x.naverCategory)];
  if (c) return c;                                                   // ② 업종
  const m = (x.menus || [])[0];                                      // ③ 발굴 검색어
  if (m && EN[m]) return m;
  return null;
}
const hitsGenre = (cuisine, name) => Object.values(GENRE_RE).some((re) => re.test(`${cuisine} ${name}`));

// ── 새 id는 **세 파일까지 통틀어** 가장 큰 값 위에서 시작한다 ────────────────
//   id를 물려주면 지운 가게의 언급 수·사진이 새 가게에 그대로 붙는다(감사 ❌B7·B8).
let maxId = SEED_RESTAURANTS.filter(Boolean).reduce((m, r) => Math.max(m, r.id || 0), 0);
for (const f of ["blog-data.json", "photos-data.json", "youtube-data.json", "photo-gallery.json"]) {
  const p = path.join(ROOT, "server", f);
  if (!fs.existsSync(p)) continue;
  for (const k of Object.keys(JSON.parse(fs.readFileSync(p, "utf8")))) {
    const n = Number(k); if (Number.isFinite(n)) maxId = Math.max(maxId, n);
  }
}
console.log(`\n🔢 새 id는 ${maxId + 1}부터 (seed·blog·photos·youtube·gallery 통틀어 최대값 ${maxId})`);

// ── 고르기 ──────────────────────────────────────────────────────────────────
// 🍞 체인점을 예외로 받아 주는 칸 (2026-08-05 사용자 지시). 아래 루프 주석 참고.
//    ⚠️ K토스트는 **추천 메뉴 줄**에 있다 — 처음엔 테마 줄에 뒀다가 사용자가 바로잡았다.
//       줄이 어디든 판단 기준은 같다: **'가게'가 아니라 '먹거리'를 보여 주는 칸인가.**
const CHAIN_OK_CATEGORIES = ["ktoast"];
let chainKept = 0;

const skipped = { franchise: 0, brand: 0, known: 0, noRegion: 0, common: 0, noCuisine: 0, noGenre: 0 };
const noGenreCats = {}, noCuisineCats = {};
const picked = [];
for (const x of cand) {
  // 🍞 **먹거리 칸은 체인점도 넣는다** (2026-08-05 사용자 지시:
  //    "테마에는 외국인이 생소하거나 즐기는 먹거리 상품이니 체인점도 넣게 해").
  //
  //   왜 예외를 두나: 프랜차이즈를 거르는 이유는 "이 앱이 따로 줄 정보가 없어서"다.
  //   그런데 **K토스트 같은 칸은 '가게'가 아니라 '먹거리'를 보여 주는 칸**이다.
  //   외국인에게는 이삭토스트·에그드랍이 바로 그 음식이고, 체인이라는 게 흠이 아니라
  //   **어디서나 같은 걸 먹을 수 있다는 장점**이다. 그래서 이 테마에 걸리면 체인도 넣는다.
  //
  //   ⚠️ **BRANDS(호텔·백화점 건물)는 그대로 막는다** — 그건 '먹거리'가 아니라 건물이다.
  //   ⚠️ 여기 넣는 칸은 **먹거리 상품 칸만** 골라야 한다. 일반 장르(치킨·카페…)를 넣으면
  //      프랜차이즈 거르기가 통째로 무력해진다. 새 칸을 보탤 때 이 줄을 다시 읽을 것.
  const chainOkTheme = CHAIN_OK_CATEGORIES.some((k) => GENRE_RE[k] && GENRE_RE[k].test(`${leafCat(x.naverCategory)} ${x.name}`));
  if (x.franchise && !chainOkTheme) { skipped.franchise++; continue; }
  if (x.franchise) chainKept++;
  if (BRANDS.test(x.name)) { skipped.brand++; continue; }
  // 🎁 **파는 물건이 음식이어도 '먹으러 가는 곳'이 아니면 뺀다** (2026-08-06 송파구).
  //   '과일더소유 과일선물세트 과일바구니'가 업종 `과일,주스전문점`으로 들어왔는데,
  //   CAT_CUISINE에 그 잎이 없어서 **발굴 검색어(도시락)가 cuisine으로 붙었다** — 과일 선물가게가
  //   '도시락'집이 될 뻔했다. 이름에 선물세트·과일바구니가 있으면 선물가게로 본다.
  //   ⚠️ **정육식당은 빼지 않는다** — 고기를 사서 그 자리에서 구워 먹는 진짜 식당이고
  //      발굴 검색어에도 '정육식당'이 있다(송파에서 5곳 나왔다). 이름만 보고 지우면 안 된다.
  if (/선물세트|과일바구니/.test(x.name)) { skipped.brand++; continue; }
  // 🏬 **주소가 백화점·몰 건물이면 이름에 그 말이 없어도 뺀다** (2026-08-06 은평구).
  //   NC백화점 불광점 안 3곳(좋앗나빙수 9층 · 더카페 7층 · 월드푸드코트 9층)이 등록됐다가
  //   지워졌다 — BRANDS는 **이름만** 보는데 그 가게들 이름에는 '백화점'이 없었다.
  //   영등포 더현대에서 배운 것("이름에 '백화점'이 없는 같은 건물이 샌다")이 **주소 쪽에는
  //   적용돼 있지 않았다.** 건물 이름은 주소에 남으므로 여기서 잡는다.
  //   ⚠️ **'호텔'은 넣지 않았다** — 강서 염창8경(JK블라썸호텔 15층)처럼 그 건물에 한 곳뿐인
  //      곳까지 날아간다. 호텔은 지금처럼 이름(BRANDS)으로만 거른다.
  if (/백화점|아울렛|면세점|프리미엄아울렛/.test(x.address || "")) { skipped.brand++; continue; }
  if (!x.regionOk || !VALID_REGIONS.has(x.region)) { skipped.noRegion++; continue; }
  if (known.has(norm(x.name))) { skipped.known++; continue; }
  // ⚠️ `nameTooCommon`으로는 거르지 않는다 (2026-07-28에 한 번 잘못 걸렀다).
  //   그 표시는 **"언급 수를 못 믿는다"**는 뜻이지 "가짜 가게"라는 뜻이 아니다.
  //   지역검색이 돌려준 것은 전부 **실제로 등록된 가게**다 — 삼화식당·김영희해물찜·
  //   돌솥추어탕처럼 이름이 흔한 낱말이라 걸렸을 뿐인 진짜 노포가 343곳이나 있었다.
  //   여기서는 등급을 안 매기고 언급 수도 안 적으므로(전부 black) 못 믿는 수치는
  //   애초에 쓰이지 않는다. 거르면 **커버리지만 잃는다** — 이 작업의 목적 자체다.
  if (x.nameTooCommon) skipped.common++;
  const cuisine = cuisineOf(x);
  if (!cuisine) { skipped.noCuisine++; noCuisineCats[leafCat(x.naverCategory)] = (noCuisineCats[leafCat(x.naverCategory)] || 0) + 1; continue; }
  if (!hitsGenre(cuisine, x.name)) {
    skipped.noGenre++;
    noGenreCats[leafCat(x.naverCategory)] = (noGenreCats[leafCat(x.naverCategory)] || 0) + 1;
    continue;
  }
  known.add(norm(x.name));
  picked.push({ ...x, cuisine });
  if (picked.length >= LIMIT) break;
}

console.log(`\n📋 ${CITY} 후보 ${cand.length}곳 중 **${picked.length}곳** 등록 대상`);
console.log(`   건너뜀 — 프랜차이즈 ${skipped.franchise} · 브랜드/호텔 ${skipped.brand} · 이미등록 ${skipped.known}`);
if (chainKept) console.log(`   🍞 먹거리 칸(${CHAIN_OK_CATEGORIES.join("·")})이라서 **체인점인데도 받은 곳** ${chainKept}곳`);
console.log(`            동네모름 ${skipped.noRegion} · 흔한이름 ${skipped.common} · 업종모름 ${skipped.noCuisine} · 장르안걸림 ${skipped.noGenre}`);

const byCuisine = {};
for (const p of picked) byCuisine[p.cuisine] = (byCuisine[p.cuisine] || 0) + 1;
// 🚱 장르 탭에 자리가 없어 못 넣은 것들 — 앱의 빈칸이므로 **숫자로 보고한다.**
const gap = { ...noGenreCats, ...noCuisineCats };
const gapList = Object.entries(gap).sort((a, b) => b[1] - a[1]);
if (gapList.length) {
  console.log(`\n   🚱 장르 탭에 자리가 없어 못 넣은 곳 ${gapList.reduce((a, b) => a + b[1], 0)}곳:`);
  console.log(`      ` + gapList.map(([k, v]) => `${k} ${v}`).join(" · "));
  console.log(`      → 걸릴 장르 탭이 없다. 억지로 다른 장르로 적으면 표기가 틀린다(CLAUDE.md).`);
}

console.log(`\n   장르 분포:`, Object.entries(byCuisine).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => `${k} ${v}`).join(" · "));

const slug = (s) => romanize(s).toLowerCase().replace(/[^a-z0-9]/g, "") || "spot";
const nameEnOf = (n) => n.split(/\s+/).map((w) => (/[가-힣]/.test(w) ? romanize(w) : w)).join(" ");

const esc = (s) => String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"');

// ── 소개글 ──────────────────────────────────────────────────────────────────
// 🏴 black이므로 **추천 멘트를 달지 않는다**(등급-멘트 규칙: 레드=강추 / 그린=추천 / 블랙=없음).
//   적는 것은 "어느 동네의 무슨 집인가" — 지역검색이 실제로 알려 준 사실뿐이다.
// ⚠️ 영문 소개글에 **한글 동 이름이 새면 안 된다**(2026-07-27 '낙양동' 사고).
//   REGION_LABELS.en의 표기를 쓰고, 괄호로 붙인 시·구 이름은 뗀다.
const appSrc = fs.readFileSync(path.join(ROOT, "public", "app.jsx"), "utf8");
const enStart = appSrc.indexOf("en: {", appSrc.indexOf("const REGION_LABELS"));
const REGION_EN = eval("(" + appSrc.slice(enStart + 4, appSrc.indexOf("\n  ja:", enStart)).trim().replace(/,\s*$/, "") + ")");
const regionEn = (rg) => String(REGION_EN[rg] || rg).replace(/\s*\([^)]*\)\s*$/, "");
const shortEn = (cuisine) => (EN[cuisine] || cuisine).replace(/\s*\(.*$/, "");
const lines = picked.map((x, i) => {
  const id = maxId + 1 + i;
  const en = EN[x.cuisine] || x.cuisine;
  const emoji = EMOJI[x.cuisine] || "🍽️";
  const cat = DESSERT.has(x.cuisine) ? "dessert" : "food";
  const nameEn = nameEnOf(x.name);
  // 🏴 black — 소개글에 추천 멘트를 달지 않는다. 사실만 적는다.
  return `  { id: ${id}, grade: "black", region: "${esc(x.region)}", category: "${cat}", name: "${esc(x.name)}", nameEn: "${esc(nameEn)}", nameJa: "${esc(nameEn)}", nameZh: "${esc(nameEn)}",
    cuisine: "${esc(x.cuisine)}", cuisineEn: "${esc(en)}", cuisineJa: "${esc(en)}", cuisineZh: "${esc(en)}", image: "/img/${slug(x.name)}${id}?e=${emoji}",
    summary: "${esc(x.region.replace(/\(.*?\)/g, ""))}에 있는 ${esc(x.cuisine)} 집.",
    summaryEn: "A ${esc(shortEn(x.cuisine))} spot in ${esc(regionEn(x.region))}." },`;
  // 📦 **빈 `fallback` 을 더 이상 넣지 않는다** (2026-09-15).
  //   `fallback: { blogCount: 0, ytCount: 0, sources: [] }` 은 아무 정보도 없는데
  //   곳마다 54바이트를 먹었다. 20만 곳이면 **10.4MB** 다 — 그것 때문에 seed.js 가
  //   101MB가 되어 **GitHub 100MB 한도에 걸려 푸시가 막혔다.**
  //   서버는 이 칸을 쓰지도 않는다: `server/index.js` 가 `const { fallback, ...rest } = seed`
  //   로 **꺼내서 버린다**(2026-08-04에 "seed의 fallback은 화면에 절대 안 쓴다"로 정했다).
  //   지울 때 202,460곳을 하나씩 지문으로 대조해 **나머지가 하나도 안 달라진 것**을 확인했다.
});

console.log(`\n   보기 (처음 5곳):`);
picked.slice(0, 5).forEach((x, i) => console.log(`     ${maxId + 1 + i}  ${x.region.padEnd(9)} ${x.name} — ${x.cuisine}`));

if (!APPLY) { console.log(`\n   → 확인했으면 --apply 를 붙여 다시 실행하세요.\n`); process.exit(0); }

const SEED = path.join(ROOT, "server", "seed.js");
let src = fs.readFileSync(SEED, "utf8");
// ⚠️ **맨 끝 `];` 앞에 넣는다.** "마지막 summary 뒤"처럼 내용으로 자리를 찾으면
//    메뉴 안의 같은 이름 칸에 박힌다(2026-07-28 번역 사고, 감사 ❌B9).
const end = src.lastIndexOf("\n];");
if (end < 0) { console.error("❌ seed.js의 끝을 찾지 못했습니다."); process.exit(1); }
src = src.slice(0, end) + "\n" + lines.join("\n") + src.slice(end);
fs.writeFileSync(SEED, src);

// 📍 **발굴이 이미 받아 둔 좌표를 여기서 같이 저장한다** (2026-08-27 사용자 지적 —
//    카카오·네이버 응답에 좌표가 딸려 오는데 버리고 있었다. 나중에 fetch-coords.mjs가
//    네이버 지역검색으로 같은 곳을 또 찾던 것을 줄인다). 후보의 이름·주소가 곧 그
//    가게 자신이라 fetch-coords처럼 별도 이름·지역 대조는 필요 없다.
const COORDS = path.join(ROOT, "server", "coords-data.json");
let coordsStore = {};
try { coordsStore = JSON.parse(fs.readFileSync(COORDS, "utf8")); } catch {}
let coordsAdded = 0;
const today = new Date().toISOString().slice(0, 10);
picked.forEach((x, i) => {
  if (!x.lat || !x.lng) return;
  const id = maxId + 1 + i;
  coordsStore[String(id)] = { lat: x.lat, lng: x.lng, matchedName: x.name, address: x.address, at: today };
  coordsAdded++;
});
if (coordsAdded) {
  fs.writeFileSync(COORDS, JSON.stringify(coordsStore, null, 2) + "\n");
}

console.log(`\n   ✅ ${picked.length}곳 등록${coordsAdded ? ` (좌표 ${coordsAdded}곳도 같이 저장)` : ""}. 이제 감사를 돌리세요: node scripts/audit-seed.mjs --city ${CITY}\n`);
