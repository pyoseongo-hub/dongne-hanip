// 🔴🟢⚫ 매장 등급 판정 규칙 (2026-07-25 사용자 지시로 전면 개정).
//
// 예전 기준은 "독립 출처 2개 이상" 같은 사람 판단이라 회차마다 흔들렸다.
// 새 기준은 **유튜브 언급**과 **블로그 언급**이라는 두 숫자만 본다 → 누가 돌려도 같은 답이 나온다.
//
//   🥇 골드  : 정확검색으로 **다시 세어 확인한** 블로그 언급이 아주 많은 곳 (전국구)
//   🔴 레드  : 유튜브 다수 언급(실버 이상 음식 유튜버 or 연예인 먹방) + 블로그 '일반' 언급 다수(협찬 제외)
//   🟢 그린  : 유튜브 없어도 됨 + 블로그 언급 다수(광고 포함해서 세도 됨)
//   ⚫ 블랙  : 유튜브 없어도 됨 + 블로그 언급은 있고 그린에 못 미침 (문턱을 낮게 둔다)
//   (등급 없음) : 그 외. 실존만 확인되면 '리뷰 수집 중' 줄 카드로 등록한다.
//
// 협찬 판별은 server/blog-ads.js의 isSponsoredPost가 이미 해준다 →
// blogOrganic(협찬 제외 추정) / blogTotal(광고 포함 전체)로 나눠 쓴다.
//
// ── 🥇 골드 신설·레드 확장 (2026-08-04 사용자 지시) ─────────────────────────
// 사용자가 서서갈비 화면으로 짚어 준 문제에서 출발했다:
//   "서서갈비는 유튜브 블로그 검색하면 스크롤 몇 번을 해도 끝이 안 나오는데" 레드 근거가 없었다.
//   → **유튜브에 의존하는 레드 조건이 진짜 유명한 집을 놓치고 있었다.**
// 그래서 두 가지를 바꾼다.
//   ① 레드에 **블로그 압도 경로**를 더한다 — "유튜브 없어도 블로그 숫자가 압도적이면 레드".
//   ② 그 위에 **골드**를 새로 둔다 — "블랙은 동네 어디에도 있는 그런 분류니" 넷으로 가른다.
//
// 🚨 **단, 지금 저장된 blogTotal로는 절대 못 한다.** 네이버 블로그 검색의 total은 낱말을
//    따로(OR) 세는 추정치라 이름이 흔하면 통째로 부풀려진다 — '이태원 주식'(술집) 30,023건은
//    주식(株式) 이야기다. 표본 검사로도 못 잡는다(표본은 검색 상위라 늘 깨끗하게 나온다).
//    → 골드·블로그레드는 **`"상호" 지역`으로 다시 센 값(blogExact)이 있는 곳에만** 준다.
//      아직 안 센 곳은 예전 규칙 그대로 — **못 센 것을 근거로 등급을 올리지 않는다.**
//      다시 세는 일은 scripts/verify-blog-counts.mjs가 한다.

// ── 문턱값. 여기만 고치면 전체 판정이 바뀐다 ────────────────────────────────
export const THRESHOLDS = {
  // 레드: 유튜브 조건과 블로그 조건을 모두 만족해야 한다
  redSilverVideos: 2, // 구독자 10만(실버) 이상 채널의 영상이 몇 개 이상이면 "다수 언급"인지
  redCelebVideos: 1, // 연예인 먹방 채널은 1개만 잡혀도 인정
  // 저장 영상 표본이 상위 5개뿐이라 실버 2개 조건이 지나치게 빡빡할 때가 있다(예: 오뎅식당은
  // 실버 1개인데 유튜브 언급이 22,787건). 그래서 "실버 1개 + 언급 다수"도 통과로 인정한다.
  // (2026-07-25 사용자 결정)
  redSilverWithBuzz: 1,
  redYtCountForBuzz: 1000,
  redBlogOrganic: 30, // 협찬 제외한 '일반' 블로그 언급 수
  // 그린: 블로그만 본다 (광고 포함 전체 수)
  //
  // 📊 2026-07-26 의정부 65곳 실측으로 정한 값이다 (사용자 결정: "100건으로 하고 나중에
  //    너무 많아지면 500 이런 식으로 상향"). 그전 값 20은 근거 없이 잡은 숫자였고,
  //    실제로 돌려 보니 **65곳 중 57곳이 그린**이 돼서 등급 구분이 사라졌다.
  //      기준 20건  → 그린 57 · 블랙  8
  //      기준 100건 → 그린 42 · 블랙 23   ← 지금 값
  //      기준 300건 → 그린 33 · 블랙 32   (중앙값 322)
  //      기준 1000건→ 그린 20 · 블랙 45
  //    ⚠️ 이 숫자는 네이버 블로그 검색의 '전체 결과 수'라서 **가게 이름이 흔할수록 부풀려진다**
  //       (골목식당 2,971건은 백종원 프로그램 영향). 그래서 절대적인 인기 순위가 아니라
  //       **같은 잣대로 줄 세우는 용도**로만 쓴다. 다른 도시로 넓힐 때 다시 실측해 볼 것.
  greenBlogTotal: 100,
  // 블랙: 언급이 있기만 하면 된다 (사용자 지시 — 기준을 너무 높이지 말 것)
  blackBlogTotal: 1,
  silverSubscribers: 100000, // '실버 버튼' = 구독자 10만

  // ── 🥇 골드 / 🔴 블로그 레드 (2026-08-04) ────────────────────────────────
  // 여기 두 값만은 **정확검색으로 다시 센 수(blogExact)** 에만 쓴다. blogTotal에는 쓰지 않는다.
  //
  // 📊 2,391곳을 다시 세어 보고 정한 값이다 (검증분 기준):
  //      10,000 이상 →  89곳   ← 골드
  //       5,000 이상 → 176곳
  //       3,000 이상 → 267곳
  //       1,000 이상 → 553곳   ← 레드(블로그 경로)
  //         500 이상 → 841곳
  //    10,000 언저리에 있는 집들: 평양면옥(장충동)·삼진어묵 본점(영도)·한국집(전주)·
  //    목멱산방(남산)·해운대암소갈비집·신승반점(차이나타운) — **전국에서 이름을 아는 집들**이다.
  //    그 아래로 내려가면 "그 도시에서 유명한 집"이 섞이기 시작한다. 그래서 10,000에서 끊었다.
  //
  // ⚠️ **이 표본은 위로 치우쳐 있다.** 레드 625곳 전부와 언급이 많은 그린부터 셌기 때문이다.
  //    전체 13,174곳을 다 세면 같은 문턱에서도 비율은 더 낮아진다(곳 수는 조금 늘어난다).
  //    문턱을 다시 볼 때는 **검증이 끝난 뒤** 다시 계산할 것.
  goldBlogExact: 10000,
  redBlogExact: 1000,
};

// 🏅 **이 배지가 있으면 최소 레드는 준다** (2026-08-04).
//   왜 필요한가 — 블로그 수만으로 끊으면 **작은 도시의 진짜 노포가 통째로 떨어진다.**
//   실측: 문턱 1,000에서 강등될 뻔한 곳에 신덕식당(고창)·영흥관(전주)·복화루(부평)·
//   서울식당(괴산)처럼 **백년가게·블루리본**이 41곳이나 들어 있었다.
//   블로그 글 수는 그 동네에 오는 사람 수를 따라가지, 가게의 됨됨이를 따라가지 않는다.
//   미쉐린·블루리본·백년가게는 **우리가 아니라 남이 확인해 준 근거**라 숫자보다 앞선다.
export const RED_FLOOR_AWARDS = new Set(["michelin_star", "michelin_bib", "bluribbon", "baengnyeon"]);
export const hasRedFloorAward = (awards) => (awards || []).some((a) => RED_FLOOR_AWARDS.has(a));

// 연예인·대형 먹방 채널. 채널명에 이 낱말이 들어가면 구독자 수와 무관하게 '연예인 먹방'으로 본다.
// 사용자가 예로 든 성시경·풍자·최자를 포함해 두고, 새 채널은 여기에 추가하면 된다.
export const CELEB_CHANNELS = [
  "성시경", "먹을텐데",
  "풍자", "또간집",
  "최자", "최자로드",
  "쯔양", "히밥", "입짧은햇님", "백종원", "이영자", "정지선", "김풍", "허영만",
  // 2026-07-26 사용자가 참고 유튜버로 추가. 박세리(골프 선수)는 '연예인 먹방' 쪽에 넣는다.
  // 채널명 확인: "박세리의 속사정" (youtube.com/@박세리의속사정, BAZ Creative 제작)
  "박세리",
  // 🆕 2026-08-05 사용자가 화면(지도 앱의 유튜버 칩)으로 넘겨준 목록에서 추가.
  //
  // ✅ **넣기 전에 이미 받아 둔 youtube-data.json에서 실제 채널명을 확인했다** — 추측으로
  //    넣었으면 두 군데가 어긋났을 것이다:
  //     · 화면에는 "홍석천 이원일"이지만 **실제 채널명은 「홍석천이원일」(공백 없음)** 이다.
  //       공백을 그대로 넣었으면 41만 채널이 한 건도 안 걸린다.
  //     · "민경장군"을 짧게 "장군"으로 넣으면 **「붕장군」(416명)** 이 딸려온다.
  //     · "윤코치 맛만볼까?"를 "맛만"으로 줄이면 **「맛만」(65명)** 이 딸려온다.
  //    → 주석의 경고("가급적 고유한 낱말")가 실제로 필요한 상황이었다. **낱말을 줄이지 말 것.**
  //
  // 실측 구독자(우리가 받아 둔 영상 기준): 먹보스 쭈엽이 67만 · 홍석천이원일 41만 · 민경장군 32만
  "홍석천",           // 홍석천(방송인)+이원일(셰프) 채널 「홍석천이원일」
  "민경장군",         // 김민경(개그우먼). ⚠️ "장군"으로 줄이면 붕장군이 걸린다
  "먹보스", "쭈엽",   // 먹보스 쭈엽이 — 대형 먹방(쯔양·히밥과 같은 급이라 여기)
  "운동부 둘이",      // 「운동부 둘이 왔어요」(@SportsmenMukbang, 현주엽·김태균. 2023.8 기준 42만)
];

export function isCelebChannel(channelName) {
  const name = String(channelName || "");
  return CELEB_CHANNELS.some((c) => name.includes(c));
}

// 📺 **연예인 '프로그램' 이름** — 채널명이 아니라 **영상 제목**에서 찾는다 (2026-07-26 신설).
//
//   왜 필요한가: 채널 이름만 보면 놓치는 프로그램이 있다.
//   성시경 '먹을텐데'는 성시경 채널에 올라오니 채널명으로 잡히지만,
//   **풍자의 '또간집'은 쿠캣이 제작해서 채널 이름이 "쿠캣매거진"이다.**
//   그래서 돈까스갤러리(1416)가 또간집에 나왔는데도 연예인 조건 0으로 잡혔다.
//
//   ⚠️ 제목으로 잡는 건 채널명보다 느슨하다. 그래서 **근거 2곳 규칙을 그대로 적용한다**
//      (아래 youtubeSignal 참고): 서로 다른 채널 2곳이 말하거나, 실버 채널 1곳이 말해야 인정.
//      "또간집 근처 다른 집" 같은 글 하나로 레드가 되는 걸 막는다.
//   ⚠️ 사람 이름(백종원·이영자)은 여기 넣지 않는다 — "백종원 레시피로 만든" 같은 제목이
//      출연으로 오인된다. **프로그램 이름만** 넣는다.
export const CELEB_PROGRAMS = ["또간집", "먹을텐데", "최자로드", "속사정"];

export function isCelebProgramTitle(title) {
  const t = String(title || "");
  return CELEB_PROGRAMS.some((p) => t.includes(p));
}

// 🍚 사용자가 직접 지정한 '믿는 맛집 채널' (2026-07-26 저장).
//
// 왜 따로 두나? 이들은 연예인이 아니라 **맛집 소개 유튜버**다. CELEB_CHANNELS에 넣으면
// 영상 1편만으로 레드의 유튜브 조건이 통과돼 버려서 너무 세다. 그래서 여기 있는 채널은
// **구독자 수와 무관하게 '실버 채널'로 쳐 준다** → 레드가 되려면 여전히 2곳 이상(또는
// 1곳 + 언급 다수)이 필요하다. 기존 문턱값 규율을 그대로 유지하면서 신뢰도만 얹는 방식이다.
//
// 확인한 것 (2026-07-26):
//   · 맛집남자 foodman  — youtube.com/@맛집남자foodman. **광고·스폰서 없음**을 채널이 명시. 영어 자막 있음
//   · 푸디랜드 FoodieLand — 누적 조회 12.9억. 길거리 음식 중심 (표기 주의: Foody 아니라 **Foodie**)
//   · 백년해방            — youtube.com/channel/UCSW_W-SE71e9OhZwPEkEDLA. **"맛집 광고가 없다"**고 채널이 명시
//   · 맛있겠다 Yummy      — 웹 검색으론 못 찾았는데 **이미 받아 둔 youtube-data.json 안에 있었다**.
//                          정식 채널명은 "맛있겠다 Yummy"(영어 자막 제공). 대전 진로집·포천 해장국 영상 확인
//
// ⚠️ 이름이 흔한 말이면 조심할 것. 채널명 **부분 일치**로 걸러서 "맛있겠다"처럼 흔한 표현은
//    엉뚱한 채널까지 딸려 올 수 있다. 새로 넣을 땐 가급적 고유한 낱말을 쓴다.
// 🍷 **와인킹** (2026-07-28 사용자가 참고 유튜버로 추가).
//   확인한 것 — 채널명 **"wineking 와인킹"**, 구독자 **68.3만**, 2017년 개설.
//   와인 평론가 겸 유튜버로 와인 전문 채널 중 세계 최초로 50만을 넘겼다
//   (나무위키·유튜브랭킹·소셜러스 세 곳이 같은 이름·규모를 말한다).
//
//   ⚠️ **솔직히 적어 둔다: 이 줄은 오늘 당장은 등급을 바꾸지 않는다.**
//      실버 판정은 `구독자 10만 이상 **또는** 믿는 채널`인데 68.3만이라 이미 통과한다.
//      그런데도 넣는 이유는 두 가지다 —
//       ① 구독자 수를 **못 받아 오는 경우가 실제로 있다**(hiddenSubscriberCount → 0).
//          지금 수집된 영상 4,060개 중 29개(0.7%)가 구독자 0으로 들어와 있다.
//          그 경우 이름이 목록에 있어야 실버로 남는다.
//       ② 왜 이 채널을 믿기로 했는지 근거가 코드에 남는다.
//
//   ⚠️ CELEB_CHANNELS에는 **넣지 않았다.** 거기 넣으면 영상 1편만으로 레드의 유튜브 조건이
//      통과된다. 와인킹은 연예인 먹방이 아니라 **전문 평론 채널**이라 이 목록이 맞다 —
//      레드가 되려면 여전히 근거 2곳(또는 실버 1곳 + 언급 다수)이 필요하다.
//
//   🍚 **이름은 '와인킹'이지만 한식 소개가 많다** (2026-07-28 사용자 지적).
//      처음엔 이 주석을 '와인 채널'로만 적어 뒀는데, 그러면 다음 사람이
//      **"와인바에만 해당한다"고 좁게 읽는다.** 실제로는 그렇지 않다 —
//       · 기능상 `isTrustedFoodChannel`은 **장르를 전혀 안 가린다.**
//         한식이든 카페든 그 채널 영상이면 똑같이 실버로 친다.
//       · 채널 성격도 와인 시음기만이 아니라 **국내외 식당을 다니며 음식과 곁들이는** 쪽이다
//         (소믈리에타임즈 채널 소개 기준).
//      → 한식이 이 앱에서 가장 큰 장르이므로, 실제 효과는 와인바보다 **한식 쪽이 훨씬 크다.**
//
//   ⚠️ 다만 한계가 하나 있다: `titleMentions`는 **영상 제목에 상호가 있어야** 언급으로 센다.
//      와인 채널은 제목을 술 중심으로 다는 일이 많아("2만원대 가성비 와인…"),
//      실제로 그 식당에 갔어도 안 잡힐 수 있다. 그런 곳을 발견하면 seed에
//      `ytVerified: true`를 달고 근거를 주석에 남기면 된다(이 파일 아래 설명 참고).
export const TRUSTED_FOOD_CHANNELS = [
  "맛집남자", "푸디랜드", "백년해방", "맛있겠다",
  "와인킹",
  // 🆕 2026-08-05 사용자 화면 목록에서 추가.
  //   「윤코치 맛만볼까?」 (youtube.com/channel/UCoJQwxLJ_tRte5F3DK27FZw,
  //    영문 표기 "Coach Yoon's Shall we have a taste?"). 연예인이 아니라 **맛집 소개 유튜버**라
  //    CELEB이 아닌 이쪽에 둔다 — 영상 1편으로 레드가 되지 않고, 근거 2곳 규칙이 그대로 남는다.
  //   ⚠️ 구독자 수는 확인 못 했고 우리가 받아 둔 영상에도 아직 없다. 그래서 이 줄은
  //      **오늘 등급을 바꾸지 않는다** — 나중에 이 채널 영상이 들어올 때를 위한 준비다.
  //   ⚠️ "맛만"으로 줄이면 무관한 「맛만」(65명) 채널이 걸린다. **"윤코치"로만 맞춘다.**
  "윤코치",
];

export function isTrustedFoodChannel(channelName) {
  const name = String(channelName || "");
  return TRUSTED_FOOD_CHANNELS.some((c) => name.includes(c));
}

// 뉴스·보도 채널은 '음식 소개 유튜버'가 아니라서 실버 집계에서 뺀다 (2026-07-25).
// 실제로 호원동 '맛쪼아'에 MBCNEWS(619만)·KBC 뉴스(51만)가 잡혀 레드 후보로 올라왔는데,
// 검색이 엉뚱한 뉴스 영상을 물어 온 것이었다. 지역 뉴스에 한 번 나온 걸로 레드가 되면 안 된다.
// ⚠️ 신문사·방송사 채널도 뉴스로 친다 (2026-07-28에 **경인일보**가 빠져나갔다).
//    수원 '콜링우드'의 유일한 근거가 경인일보(13만) 한 곳이었는데 레드 문턱을 넘었다.
//    언론 보도는 '광고를 걸러낸 손님들의 언급'이 아니다 — 보도자료 한 장으로도 나간다.
//    (이 앱이 파는 것은 "협찬을 걸러낸 진짜 언급"이다. CLAUDE.md 초심 1번.)
//    ⚠️ 그렇다고 **MBC·KBS·EBS를 통째로 막으면 안 된다.** 그 채널로 나가는 것 중에는
//       '생활의 달인'·'한국기행'처럼 이 앱이 바라는 바로 그 근거가 있다
//       (EBS 다큐 "부산 부평깡통시장｜한국기행", 끼룩푸드 "생활의 달인 맛나분식").
//       그래서 **신문사만** 막는다.
const NEWS_CHANNEL = /(뉴스|NEWS|News|연합뉴스|YTN|MBN|JTBC|TV조선|채널A|SBS\s?Ent|일보|신문)/;
export function isNewsChannel(channelName) {
  return NEWS_CHANNEL.test(String(channelName || ""));
}

// 🚨 그 영상이 '이 가게'를 다룬 게 맞는지 확인한다 (2026-07-25 추가, 매우 중요).
//
// 유튜브 검색은 가게 이름의 낱말만 걸려도 엉뚱한 영상을 물어 온다. 실제로 겪은 것들 —
//   · 용현동(의정부) '철원생고기' → 시사포커스TV "윤석열 막걸리", Berry TV "포천 이동갈비촌"
//     ('철원'·'포천'이 걸림)
//   · '하정식당' → 애주가TV참PD "간장게장 1등", 인천맛집 "**인천** 용현동 육회낙지탕탕이"
//   · '피스 오브 치즈' → 딜라이트 "치즈케이크 만드는 법" (레시피 영상)
//   · '의정부냉삼슈퍼' → 이희태 "삼겹살 상대법", 미니로운생활 "태양슈퍼 리뷰" (다른 가게)
// 이걸 그대로 세면 구독자 100만 채널이 붙어 레드가 돼 버린다. 그래서 **제목에 상호가
// 들어간 영상만** '언급'으로 인정한다. 띄어쓰기와 지점명(○○점)은 무시하고 비교한다.
//
// 한계: 상호를 제목에 안 쓴 진짜 소개 영상은 놓친다(예: 육식맨 "부대찌개 순례길 : 경기북부편").
// 그런 곳은 seed 항목에 ytVerified: true를 달아 손으로 인정해 주면 된다 — 근거를 주석에 남길 것.
//
// 🚨🚨 **2026-07-28에 이것만으로는 부족하다는 게 드러났다.** 수원 유튜브 110곳을 받자마자
//   레드 후보 8곳이 나왔는데 **6곳이 가짜**였다. 상호가 흔한 낱말이면 제목에 그냥 들어간다 —
//     · 지동 '고향집'   → 전부 **양지원의 트로트 곡 '고향집'** (1theK 2,510만 등 실버 4곳)
//     · 고색동 '오사카' → 전부 **일본 오사카 여행 영상** (공간탐닉 67만 등 실버 3곳)
//     · 파장동 '하늘아래' → "가을밤 **하늘 아래**, 서울 한양도성을 걷다"
//     · 조원동 '초밥집' → "국내 **초밥집** 다 가봤는데"
//     · 장안동 '나이스' → "튀르키예 사장님이 너무 **나이스**해요"
//     · 연무동 '모여라' → "수원에 있는 **친구모여라**" ← **다른 가게**다
//   블로그 쪽에는 '상호가 흔한 낱말이면 수치를 안 쓴다'(regrade의 unreliable)는 방어가 있는데
//   유튜브 쪽에는 같은 방어가 없었다. 그래서 두 가지를 더 건다:
//
//   ① **앞 글자 경계** — 상호 바로 앞에 한글·영숫자가 붙어 있으면 **다른 상호의 일부**로 본다.
//      "친구모여라"의 '모여라'는 앞에 '구'가 붙어 있다 → 안 센다.
//      ⚠️ 띄어쓰기를 지우고 비교하면 이 정보가 사라진다("수원통닭거리장안통닭"의 '장안통닭'도
//         앞이 '리'가 돼 버린다). 그래서 **원문 제목에서** 글자 사이 공백만 느슨하게 보고 찾는다.
//   ② **지역 확인** — 제목에 시·동네 이름이 함께 있어야 인정한다. 진짜 소개 영상은 거의 항상
//      지역을 말한다("**수원** 베이글 맛집 10593베이글커피하우스", "**수원**통닭거리 장안통닭").
//      트로트 곡·일본 여행 영상에는 그게 없다.
//      ⚠️ 놓치는 진짜가 생길 수 있다. 그건 `ytVerified: true`로 사람이 인정해 주면 된다 —
//         CLAUDE.md "애매하면 한 단계 낮추고, 그래도 애매하면 비워 둔다"에 따라
//         **틀린 레드를 주는 쪽보다 놓치는 쪽**을 고른다.
//
// 🔤 **유니코드 정규화(NFC)를 반드시 거친다** (2026-08-02 발견 — 조용히 크게 데였다).
//   유튜브 API가 제목을 **자모 분해형(NFD)**으로 줄 때가 있다. "가보정"이 화면에는 똑같이
//   보여도 분해형(ㄱ+ㅏ+ㅂ+ㅗ+...)과 조합형은 다른 문자열이라 includes·정규식이 전부 빗나간다.
//   실측: 수원 가보정 — 제목에 "수원 가보정"이 그대로 있는데도 titleMentions가 false를 냈고,
//   그 탓에 진짜 소개 영상이 등급 계산에서 통째로 빠져 있었다. 비교 전에 양쪽 다 NFC로 맞춘다.
const nfc = (s) => String(s || "").normalize("NFC");

/** 제목에서 상호를 찾되, 앞 글자가 한글·영숫자면(=다른 상호의 일부면) 못 찾은 것으로 본다. */
function hasStandaloneName(rawTitle, rawName) {
  const name = nfc(rawName).trim();
  if (name.length < 2) return false;
  const esc = (c) => c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // 상호 안의 공백은 있든 없든 맞춘다 ("본 수원 갈비" ↔ "본수원갈비")
  const body = name.split(/\s+/).map((w) => w.split("").map(esc).join("\\s*")).join("\\s*");
  // 앞 글자가 한글·영문·숫자면 안 된다. 줄 처음이거나 기호·공백이면 된다.
  const re = new RegExp(`(^|[^가-힣A-Za-z0-9])(${body})`, "i");
  return re.test(rawTitle);
}

export function titleMentions(video, placeName, locality = null) {
  const raw = nfc((video && video.title) || "");
  if (!raw || !placeName) return false;
  // "싹쓰리삼겹살 신곡본점" → "싹쓰리삼겹살"처럼 지점·괄호 표기를 떼고도 한 번 본다
  const full = nfc(placeName).trim();
  const base = full.replace(/\(.*?\)/g, "").replace(/\s*\S*(본점|지점|점)$/, "").trim();
  const found = hasStandaloneName(raw, full) || (base.replace(/\s+/g, "").length >= 3 && hasStandaloneName(raw, base));
  if (!found) return false;
  // 지역 이름을 안 넘기면(옛 호출부) 예전처럼 이름만으로 인정한다.
  if (!locality || !locality.length) return true;
  const flat = raw.replace(/\s+/g, "");
  return locality.some((loc) => loc && flat.includes(nfc(loc).replace(/\s+/g, "")));
}

// 저장된 유튜브 데이터(server/youtube-data.json의 한 항목)에서 유튜브 신호를 뽑는다.
// placeName을 넘기면 '제목에 상호가 있는 영상'만 언급으로 센다 (권장).
// locality를 함께 넘기면 '제목에 지역까지 있는 영상'만 센다 — 흔한 상호의 가짜를 막는다.
export function youtubeSignal(ytEntry, th = THRESHOLDS, placeName = null, locality = null) {
  const all = (ytEntry && ytEntry.videos) || [];
  const videos = placeName ? all.filter((v) => titleMentions(v, placeName, locality)) : all;
  // 같은 채널이 영상을 여러 개 올렸어도 '한 곳'으로 센다 — 채널 수가 곧 '여러 곳에서 언급됐다'는 뜻이라
  // 영상 수로 세면 한 채널이 2편만 올려도 실버 2개가 돼 버린다 (2026-07-25 수정).
  const byChannel = (list) => {
    const seen = new Set();
    return list.filter((v) => { const k = v.channel || ""; if (seen.has(k)) return false; seen.add(k); return true; });
  };
  // '실버'로 치는 조건: 구독자 10만 이상 **또는** 사용자가 지정한 믿는 맛집 채널.
  // 뉴스 채널은 어느 쪽이든 제외한다.
  const silver = byChannel(
    videos.filter(
      (v) =>
        (Number(v.subscriberCount || 0) >= th.silverSubscribers || isTrustedFoodChannel(v.channel)) &&
        !isNewsChannel(v.channel)
    )
  );
  const celeb = byChannel(videos.filter((v) => isCelebChannel(v.channel)));
  // 📺 채널 이름으로 못 잡는 프로그램을 **제목**에서 찾는다 (또간집처럼 제작사 채널로 올라오는 경우).
  //    이 목록은 이미 `titleMentions`로 **가게 이름이 제목에 있는 영상**만 걸러 낸 것이라,
  //    "그 가게 + 그 프로그램"이 한 제목에 같이 있는 셈이다.
  //    그래도 제목은 채널명보다 느슨하니 **근거 2곳 규칙**을 건다 —
  //      · 서로 다른 채널 2곳 이상이 말했거나
  //      · 실버(10만+) 채널 1곳이 말했으면 인정.
  //    (돈까스갤러리: 쿠캣매거진 48만 + 다른 채널 5곳 → 넉넉히 통과)
  const celebByTitle = byChannel(videos.filter((v) => isCelebProgramTitle(v.title)));
  // 🚨 **서로 다른 채널 2곳 이상**이어야 인정한다. 처음엔 "실버 채널 1곳이면 인정"이라는
  //    지름길을 뒀는데 **바로 거짓 양성이 나왔다** (2026-07-26, 규칙을 넣자마자 전국 재계산으로 잡음):
  //      · 자일동 서락원 — 저녁하다쯩빵(11만) 제목: "…**또간집 감성** 제대로… 서락원 손만두전골"
  //        → 출연이 아니라 **비유**다. 이 집은 또간집에 나온 적이 없다.
  //      · 가능동 돈까스갤러리 — 쿠캣매거진(48만) "**풍자의 선택** 의정부 **또간집** 돈까스 갤러리"
  //        외 5개 채널이 같은 말을 한다 → 진짜 출연.
  //    한 채널이 비유로 쓴 말과 여러 채널이 사실로 말하는 것은 이렇게 갈린다.
  //    ⚠️ 이건 "방송 이력을 옆 가게에 붙이지 않는다"(CLAUDE.md)를 기계로 옮긴 것이다.
  const celebTitleConfirmed = celebByTitle.length >= 2;
  // 채널명으로 이미 잡혔으면 그대로 두고, 못 잡았을 때만 제목 근거를 한 건으로 더한다.
  const celebTotal = celeb.length + (celeb.length === 0 && celebTitleConfirmed ? 1 : 0);
  // ⚠️ ytCount는 '검색 결과 총 개수'라 이름이 흔하면 부풀려진다
  // (예: 의정부 '골목식당' 344,773건 — 백종원 프로그램 때문). 그래서 단독 조건으로는 절대 쓰지 않고,
  // 실버 채널이 최소 1개 확인된 곳에 한해 보조 근거로만 더한다.
  const ytCount = Number((ytEntry && ytEntry.ytCount) || 0);
  return {
    hasData: Boolean(ytEntry),
    videoCount: videos.length,
    ytCount,
    silverCount: silver.length,
    celebCount: celebTotal,
    // 로그에서 "왜 실버로 쳤나"가 바로 보이게 — 지정 채널이면 ⭐를 붙인다
    silverChannels: silver.map(
      (v) => `${v.channel}(${Math.round((v.subscriberCount || 0) / 10000)}만${isTrustedFoodChannel(v.channel) ? "⭐지정" : ""})`
    ),
    celebChannels: celeb.length
      ? celeb.map((v) => v.channel)
      : (celebTitleConfirmed ? celebByTitle.map((v) => `${v.channel}(제목:프로그램)`) : []),
    // 레드의 유튜브 조건 — 셋 중 하나면 통과
    //   ① 실버 이상 채널 2개+  ② 연예인 먹방 1개+  ③ 실버 1개+ 이면서 언급이 아주 많음
    passesRed:
      silver.length >= th.redSilverVideos ||
      celebTotal >= th.redCelebVideos ||
      (silver.length >= th.redSilverWithBuzz && ytCount >= th.redYtCountForBuzz),
  };
}

// 최종 등급을 고른다.
//   blogOrganic : 협찬 제외 추정 언급 수 (모르면 null)
//   blogTotal   : 광고 포함 전체 언급 수 (모르면 null)
//   yt          : youtubeSignal() 결과
//   redExempt   : seed 항목의 redExempt 플래그 — 켜져 있으면 아무리 조건을 넘어도 레드로 안 올린다
// 판정에 쓸 블로그 수치가 없으면 null을 돌려준다 → 호출한 쪽이 "판정 불가"로 남겨 둔다.
//
// 🚩 redExempt는 무한리필·프랜차이즈처럼 **유튜브에 많이 나오지만 '찾아가서 먹을 집'은 아닌** 곳에 쓴다.
//    (2026-07-25 사용자 확인 — 엉터리생고기 의정부중앙점이 첫 사례.)
//    숫자만으로는 못 거르는 성격 문제라, 규칙을 흔드는 대신 항목에 플래그를 달아 예외로 둔다.
//
// 🔒 반대 방향 플래그도 있다 — seed의 `gradeLocked: true`는 **사용자가 직접 정한 등급**이라는 뜻이라
//    regrade.mjs가 아예 건너뛴다(여기 decideGrade까지 오지 않는다). 숫자로는 미달이어도 사람이
//    판단해 올린 곳을 자동 재분류가 끌어내리지 않게 하는 장치다.
//    예: 평양면옥 (의정부) — 을지면옥·필동면옥의 본가 / 수락산 숯불닭갈비 — 토밥 '의정부 3미'.
//   blogExact   : `"상호" 지역`으로 **다시 세어 확인한** 수. 아직 안 센 곳은 null.
//                 ⚠️ 이 값이 null이면 골드·블로그레드 경로는 아예 안 쓴다 (예전 규칙 그대로).
//   awards      : seed의 awards 배열 — 미쉐린·블루리본·백년가게는 최소 레드를 보장한다.
export function decideGrade({ blogOrganic, blogTotal, yt, redExempt, ytVerified, blogExact = null, awards = null }, th = THRESHOLDS) {
  if (blogTotal == null) return null;
  const organic = blogOrganic == null ? blogTotal : blogOrganic;
  // ytVerified: 제목에 상호가 없어 자동 판별이 놓치지만 사람이 확인한 곳 (근거를 seed 주석에 남길 것)
  if (ytVerified && yt) yt = { ...yt, passesRed: true };
  const exact = typeof blogExact === "number" && blogExact >= 0 ? blogExact : null;

  if (redExempt) {
    // 레드만 막고 그린·블랙 판정은 평소대로.
    // 🚩 골드도 막는다 — redExempt는 "유명하긴 한데 찾아가서 먹을 집은 아니다"라는 뜻이라
    //    등급을 더 올리는 건 그 취지에 정면으로 어긋난다.
    return blogTotal >= th.greenBlogTotal ? "green" : blogTotal >= th.blackBlogTotal ? "black" : undefined;
  }

  // 🥇 골드 — 다시 세어 확인한 언급 10,000+ 에 **유튜브·수상이라는 별도 근거까지** 있는 전국구만.
  //    정확검색 숫자 '하나만'으로는 골드에 못 오른다 (2026-08-20 사용자 지시로 비율 확정하며 조임).
  //    상호에 지명이 든 가게(공덕집·수영식당류)는 지역+상호 검색이 수십만 건으로 부풀어서,
  //    숫자 단독 경로를 열어 두면 그 노이즈가 최상위 등급까지 그대로 올라온다.
  if (exact !== null && exact >= th.goldBlogExact
      && ((yt && yt.passesRed) || hasRedFloorAward(awards))) return "gold";
  // 🔴 레드 세 갈래 (하나만 맞아도 된다)
  //   ① 유튜브 근거 (예전 규칙 그대로)
  if (yt && yt.passesRed && organic >= th.redBlogOrganic) return "red";
  //   ② 블로그 압도 — 사용자 지시: "유튜브 없어도 블로그 숫자가 압도적이면 레드"
  if (exact !== null && exact >= th.redBlogExact) return "red";
  //   ③ 남이 확인해 준 배지 (미쉐린·블루리본·백년가게)
  if (hasRedFloorAward(awards)) return "red";

  if (blogTotal >= th.greenBlogTotal) return "green";
  if (blogTotal >= th.blackBlogTotal) return "black";
  return undefined; // 등급 없음 = 리뷰 수집 중 (줄 카드로 등록)
}

// 왜 그 등급이 됐는지 사람이 읽을 한 줄.
export function explainGrade(grade, { blogOrganic, blogTotal, yt, blogExact = null, awards = null }, th = THRESHOLDS) {
  const ytPart = !yt || !yt.hasData
    ? "유튜브 데이터 없음"
    : `실버 ${yt.silverCount}개${yt.celebCount ? ` · 연예인 ${yt.celebCount}개` : ""}`;
  const exactPart = typeof blogExact === "number" ? `정확검색 ${blogExact.toLocaleString()}` : "정확검색 아직 안 셈";
  const blogPart = `블로그 일반 ${blogOrganic == null ? "?" : blogOrganic} / 전체 ${blogTotal == null ? "?" : blogTotal} / ${exactPart}`;
  if (grade === "gold") return `골드 — ${exactPart} (${th.goldBlogExact.toLocaleString()}+ 충족, 전국구)`;
  if (grade === "red" && yt && yt.passesRed && (blogOrganic == null ? blogTotal : blogOrganic) >= th.redBlogOrganic)
    return `레드 — ${ytPart}, ${blogPart} (일반 ${th.redBlogOrganic}+ 충족)`;
  if (grade === "red" && typeof blogExact === "number" && blogExact >= th.redBlogExact)
    return `레드 — 유튜브 없이 블로그만으로 (${exactPart} ≥ ${th.redBlogExact.toLocaleString()})`;
  if (grade === "red" && hasRedFloorAward(awards))
    return `레드 — 배지 보유(${(awards || []).filter((a) => RED_FLOOR_AWARDS.has(a)).join("·")}), ${blogPart}`;
  if (grade === "red") return `레드 — ${ytPart}, ${blogPart} (일반 ${th.redBlogOrganic}+ 충족)`;
  if (grade === "green") return `그린 — ${blogPart} (전체 ${th.greenBlogTotal}+ 충족, 유튜브 불문)`;
  if (grade === "black") return `블랙 — ${blogPart} (언급 있음, 그린 미만)`;
  if (grade === undefined) return `등급 없음(수집 중) — ${blogPart}`;
  return `판정 불가 — 블로그 수치를 못 구함`;
}
