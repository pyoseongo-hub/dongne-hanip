// 🔎 SEO 랜딩페이지 정의 (2026-09-08, 사용자 지시).
//
//   왜 만들었나 — 지금 사이트는 순수 클라이언트 SPA라 주소가 사실상 하나뿐이다
//   (?place=123 같은 쿼리스트링만 바뀐다). 구글이 봐도 페이지 하나로 보여서,
//   18만 곳이 넘는 데이터라는 이 앱의 가장 큰 자산(CLAUDE.md)이 검색에 전혀 안 잡힌다.
//
//   범위 — "전부 다"는 너무 크다(사용자 지적: "너무 많이 안들 필요없고"). 그래서
//   외국인 관광객 검색량이 많은 동네만 우선 추린다. 나중에 늘리려면 이 배열에
//   항목을 더 넣고, server/catalog.js의 NEIGHBORHOODS에 동네 묶음을 추가하면 된다.
//
//   regionValue — "명동"처럼 단일 동이면 그 이름 그대로, 여러 법정동을 한 동네로
//   묶어야 하면 "nb:hongdae"처럼 적고 server/catalog.js NEIGHBORHOODS에 실제
//   restaurant.region 값 배열을 둔다. ⚠️ **반드시 seed.js의 실제 region 값과
//   정확히 일치해야 한다** — "명동"을 부분 문자열로 찾으면 "봉명동"·"광명동" 같은
//   전혀 다른 동네가 섞여 든다(2026-09-08에 이 사고를 실제로 겪고 전수 확인함).
//
//   title/description — 외국인이 실제 검색하는 영어 표현으로 쓴다(CLAUDE.md).
export const SEO_DISTRICTS = [
  {
    slug: "myeongdong", path: "/seoul/myeongdong", regionValue: "명동",
    nameEn: "Myeongdong, Seoul",
    title: "Best Korean Restaurants in Myeongdong, Seoul | Kfood",
    description: "Real Korean restaurants in Myeongdong ranked by genuine blog and YouTube mentions — no paid placement, no sponsored posts.",
  },
  {
    slug: "hongdae", path: "/seoul/hongdae", regionValue: "nb:hongdae",
    nameEn: "Hongdae, Seoul",
    title: "Where to Eat in Hongdae, Seoul | Kfood",
    description: "Hongdae's real food scene (including Yeonnam-dong and Mangwon-dong) — cafes, bars, and restaurants ranked by real mentions, not sponsored posts.",
  },
  {
    slug: "itaewon", path: "/seoul/itaewon", regionValue: "nb:itaewon",
    nameEn: "Itaewon, Seoul",
    title: "Best Restaurants in Itaewon, Seoul | Kfood",
    description: "Itaewon and Hannam-dong restaurants ranked by real blog and YouTube mentions — no sponsored rankings.",
  },
  {
    slug: "seongsu", path: "/seoul/seongsu", regionValue: "성수동",
    nameEn: "Seongsu, Seoul",
    title: "Best Cafes & Restaurants in Seongsu, Seoul | Kfood",
    description: "Seongsu-dong's trendiest cafes and restaurants, ranked by genuine mentions — no paid placement.",
  },
  {
    slug: "gangnam", path: "/seoul/gangnam", regionValue: "nb:gangnam",
    nameEn: "Gangnam, Seoul",
    title: "Best Korean Restaurants in Gangnam, Seoul | Kfood",
    description: "Gangnam, Apgujeong, Cheongdam, and Sinsa (Garosu-gil) restaurants ranked by real mentions, not sponsored posts.",
  },
  {
    slug: "bukchon", path: "/seoul/bukchon", regionValue: "nb:bukchon",
    nameEn: "Bukchon & Insadong, Seoul",
    title: "Where to Eat Near Bukchon Hanok Village & Insadong | Kfood",
    description: "Restaurants and cafes around Bukchon, Insadong, and Ikseondong — Seoul's traditional hanok neighborhoods.",
  },
  {
    slug: "euljiro", path: "/seoul/euljiro", regionValue: "nb:euljiro",
    nameEn: "Euljiro, Seoul",
    title: "Best Restaurants & Bars in Euljiro (Hipjiro), Seoul | Kfood",
    description: "Euljiro's retro-hip food and bar scene, ranked by real mentions — Seoul's most talked-about \"newtro\" district.",
  },
  {
    slug: "gwangjang-market", path: "/seoul/gwangjang-market", regionValue: "nb:gwangjang-market",
    nameEn: "Gwangjang Market, Seoul",
    title: "Best Street Food Stalls at Gwangjang Market, Seoul | Kfood",
    description: "Gwangjang Market's real street food stalls, ranked by genuine mentions — no sponsored rankings.",
  },
  {
    slug: "seomyeon", path: "/busan/seomyeon", regionValue: "nb:seomyeon",
    nameEn: "Seomyeon, Busan",
    title: "Best Restaurants in Seomyeon, Busan | Kfood",
    description: "Seomyeon, Busan's real restaurant scene, ranked by genuine blog and YouTube mentions.",
  },
  {
    slug: "haeundae", path: "/busan/haeundae", regionValue: "nb:haeundae",
    nameEn: "Haeundae, Busan",
    title: "Best Restaurants Near Haeundae Beach, Busan | Kfood",
    description: "Where to eat near Haeundae Beach, Busan — ranked by real mentions, no paid placement.",
  },
  {
    slug: "nampo-dong", path: "/busan/nampo-dong", regionValue: "남포동",
    nameEn: "Nampo-dong, Busan",
    title: "Best Restaurants in Nampo-dong, Busan | Kfood",
    description: "Nampo-dong and BIFF Square restaurants, ranked by genuine mentions — no sponsored posts.",
  },
  {
    slug: "hanok-village", path: "/jeonju/hanok-village", regionValue: "nb:jeonju-hanok",
    nameEn: "Jeonju Hanok Village",
    title: "Best Restaurants in Jeonju Hanok Village | Kfood",
    description: "Real restaurants around Jeonju Hanok Village, ranked by genuine blog and YouTube mentions — no sponsored posts.",
  },
];
