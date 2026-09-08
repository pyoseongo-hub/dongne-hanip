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

  // 🔗 서울 25개 구 — K-Street(동네 축제·시장 안내 앱) 쪽에서 같은 구 단위·같은 로마자
  //    표기(예: /seoul/jongno-gu/)로 링크를 걸기로 해서 맞춰 만들었다(2026-09-08).
  //    slug·nameEn은 REGION_TREE의 nameEn을 그대로 썼다(scripts/lib/app-consts.mjs) —
  //    로마자를 손으로 새로 지으면 표기가 갈릴 수 있어(jongno/jongro 등) 이미 있는
  //    공식 표기를 그대로 재사용한다. regionValue는 "dist:seoul|<구 한글이름>"로,
  //    25개 구 전부 실제 곳 수(0인 구 없음, 총 18,999곳)를 직접 세어 넣었다.
  {
    slug: "seongdong-gu", path: "/seoul/seongdong-gu", regionValue: "dist:seoul|성동구",
    nameEn: "Seongdong-gu, Seoul",
    title: "Best Korean Restaurants in Seongdong-gu, Seoul | Kfood",
    description: "Real Korean restaurants in Seongdong-gu, Seoul (693 places) ranked by genuine blog and YouTube mentions — no paid placement, no sponsored posts.",
  },
  {
    slug: "mapo-gu", path: "/seoul/mapo-gu", regionValue: "dist:seoul|마포구",
    nameEn: "Mapo-gu, Seoul",
    title: "Best Korean Restaurants in Mapo-gu, Seoul | Kfood",
    description: "Real Korean restaurants in Mapo-gu, Seoul (1559 places) ranked by genuine blog and YouTube mentions — no paid placement, no sponsored posts.",
  },
  {
    slug: "jung-gu", path: "/seoul/jung-gu", regionValue: "dist:seoul|중구",
    nameEn: "Jung-gu, Seoul",
    title: "Best Korean Restaurants in Jung-gu, Seoul | Kfood",
    description: "Real Korean restaurants in Jung-gu, Seoul (1611 places) ranked by genuine blog and YouTube mentions — no paid placement, no sponsored posts.",
  },
  {
    slug: "jongno-gu", path: "/seoul/jongno-gu", regionValue: "dist:seoul|종로구",
    nameEn: "Jongno-gu, Seoul",
    title: "Best Korean Restaurants in Jongno-gu, Seoul | Kfood",
    description: "Real Korean restaurants in Jongno-gu, Seoul (1970 places) ranked by genuine blog and YouTube mentions — no paid placement, no sponsored posts.",
  },
  {
    slug: "dongdaemun-gu", path: "/seoul/dongdaemun-gu", regionValue: "dist:seoul|동대문구",
    nameEn: "Dongdaemun-gu, Seoul",
    title: "Best Korean Restaurants in Dongdaemun-gu, Seoul | Kfood",
    description: "Real Korean restaurants in Dongdaemun-gu, Seoul (672 places) ranked by genuine blog and YouTube mentions — no paid placement, no sponsored posts.",
  },
  {
    slug: "gangnam-gu", path: "/seoul/gangnam-gu", regionValue: "dist:seoul|강남구",
    nameEn: "Gangnam-gu, Seoul",
    title: "Best Korean Restaurants in Gangnam-gu, Seoul | Kfood",
    description: "Real Korean restaurants in Gangnam-gu, Seoul (1003 places) ranked by genuine blog and YouTube mentions — no paid placement, no sponsored posts.",
  },
  {
    slug: "yongsan-gu", path: "/seoul/yongsan-gu", regionValue: "dist:seoul|용산구",
    nameEn: "Yongsan-gu, Seoul",
    title: "Best Korean Restaurants in Yongsan-gu, Seoul | Kfood",
    description: "Real Korean restaurants in Yongsan-gu, Seoul (1368 places) ranked by genuine blog and YouTube mentions — no paid placement, no sponsored posts.",
  },
  {
    slug: "songpa-gu", path: "/seoul/songpa-gu", regionValue: "dist:seoul|송파구",
    nameEn: "Songpa-gu, Seoul",
    title: "Best Korean Restaurants in Songpa-gu, Seoul | Kfood",
    description: "Real Korean restaurants in Songpa-gu, Seoul (949 places) ranked by genuine blog and YouTube mentions — no paid placement, no sponsored posts.",
  },
  {
    slug: "yeongdeungpo-gu", path: "/seoul/yeongdeungpo-gu", regionValue: "dist:seoul|영등포구",
    nameEn: "Yeongdeungpo-gu, Seoul",
    title: "Best Korean Restaurants in Yeongdeungpo-gu, Seoul | Kfood",
    description: "Real Korean restaurants in Yeongdeungpo-gu, Seoul (1096 places) ranked by genuine blog and YouTube mentions — no paid placement, no sponsored posts.",
  },
  {
    slug: "seodaemun-gu", path: "/seoul/seodaemun-gu", regionValue: "dist:seoul|서대문구",
    nameEn: "Seodaemun-gu, Seoul",
    title: "Best Korean Restaurants in Seodaemun-gu, Seoul | Kfood",
    description: "Real Korean restaurants in Seodaemun-gu, Seoul (791 places) ranked by genuine blog and YouTube mentions — no paid placement, no sponsored posts.",
  },
  {
    slug: "seongbuk-gu", path: "/seoul/seongbuk-gu", regionValue: "dist:seoul|성북구",
    nameEn: "Seongbuk-gu, Seoul",
    title: "Best Korean Restaurants in Seongbuk-gu, Seoul | Kfood",
    description: "Real Korean restaurants in Seongbuk-gu, Seoul (1021 places) ranked by genuine blog and YouTube mentions — no paid placement, no sponsored posts.",
  },
  {
    slug: "gwangjin-gu", path: "/seoul/gwangjin-gu", regionValue: "dist:seoul|광진구",
    nameEn: "Gwangjin-gu, Seoul",
    title: "Best Korean Restaurants in Gwangjin-gu, Seoul | Kfood",
    description: "Real Korean restaurants in Gwangjin-gu, Seoul (648 places) ranked by genuine blog and YouTube mentions — no paid placement, no sponsored posts.",
  },
  {
    slug: "seocho-gu", path: "/seoul/seocho-gu", regionValue: "dist:seoul|서초구",
    nameEn: "Seocho-gu, Seoul",
    title: "Best Korean Restaurants in Seocho-gu, Seoul | Kfood",
    description: "Real Korean restaurants in Seocho-gu, Seoul (644 places) ranked by genuine blog and YouTube mentions — no paid placement, no sponsored posts.",
  },
  {
    slug: "jungnang-gu", path: "/seoul/jungnang-gu", regionValue: "dist:seoul|중랑구",
    nameEn: "Jungnang-gu, Seoul",
    title: "Best Korean Restaurants in Jungnang-gu, Seoul | Kfood",
    description: "Real Korean restaurants in Jungnang-gu, Seoul (405 places) ranked by genuine blog and YouTube mentions — no paid placement, no sponsored posts.",
  },
  {
    slug: "gangbuk-gu", path: "/seoul/gangbuk-gu", regionValue: "dist:seoul|강북구",
    nameEn: "Gangbuk-gu, Seoul",
    title: "Best Korean Restaurants in Gangbuk-gu, Seoul | Kfood",
    description: "Real Korean restaurants in Gangbuk-gu, Seoul (319 places) ranked by genuine blog and YouTube mentions — no paid placement, no sponsored posts.",
  },
  {
    slug: "dobong-gu", path: "/seoul/dobong-gu", regionValue: "dist:seoul|도봉구",
    nameEn: "Dobong-gu, Seoul",
    title: "Best Korean Restaurants in Dobong-gu, Seoul | Kfood",
    description: "Real Korean restaurants in Dobong-gu, Seoul (339 places) ranked by genuine blog and YouTube mentions — no paid placement, no sponsored posts.",
  },
  {
    slug: "nowon-gu", path: "/seoul/nowon-gu", regionValue: "dist:seoul|노원구",
    nameEn: "Nowon-gu, Seoul",
    title: "Best Korean Restaurants in Nowon-gu, Seoul | Kfood",
    description: "Real Korean restaurants in Nowon-gu, Seoul (388 places) ranked by genuine blog and YouTube mentions — no paid placement, no sponsored posts.",
  },
  {
    slug: "eunpyeong-gu", path: "/seoul/eunpyeong-gu", regionValue: "dist:seoul|은평구",
    nameEn: "Eunpyeong-gu, Seoul",
    title: "Best Korean Restaurants in Eunpyeong-gu, Seoul | Kfood",
    description: "Real Korean restaurants in Eunpyeong-gu, Seoul (599 places) ranked by genuine blog and YouTube mentions — no paid placement, no sponsored posts.",
  },
  {
    slug: "yangcheon-gu", path: "/seoul/yangcheon-gu", regionValue: "dist:seoul|양천구",
    nameEn: "Yangcheon-gu, Seoul",
    title: "Best Korean Restaurants in Yangcheon-gu, Seoul | Kfood",
    description: "Real Korean restaurants in Yangcheon-gu, Seoul (293 places) ranked by genuine blog and YouTube mentions — no paid placement, no sponsored posts.",
  },
  {
    slug: "gangseo-gu", path: "/seoul/gangseo-gu", regionValue: "dist:seoul|강서구",
    nameEn: "Gangseo-gu, Seoul",
    title: "Best Korean Restaurants in Gangseo-gu, Seoul | Kfood",
    description: "Real Korean restaurants in Gangseo-gu, Seoul (597 places) ranked by genuine blog and YouTube mentions — no paid placement, no sponsored posts.",
  },
  {
    slug: "guro-gu", path: "/seoul/guro-gu", regionValue: "dist:seoul|구로구",
    nameEn: "Guro-gu, Seoul",
    title: "Best Korean Restaurants in Guro-gu, Seoul | Kfood",
    description: "Real Korean restaurants in Guro-gu, Seoul (383 places) ranked by genuine blog and YouTube mentions — no paid placement, no sponsored posts.",
  },
  {
    slug: "geumcheon-gu", path: "/seoul/geumcheon-gu", regionValue: "dist:seoul|금천구",
    nameEn: "Geumcheon-gu, Seoul",
    title: "Best Korean Restaurants in Geumcheon-gu, Seoul | Kfood",
    description: "Real Korean restaurants in Geumcheon-gu, Seoul (267 places) ranked by genuine blog and YouTube mentions — no paid placement, no sponsored posts.",
  },
  {
    slug: "dongjak-gu", path: "/seoul/dongjak-gu", regionValue: "dist:seoul|동작구",
    nameEn: "Dongjak-gu, Seoul",
    title: "Best Korean Restaurants in Dongjak-gu, Seoul | Kfood",
    description: "Real Korean restaurants in Dongjak-gu, Seoul (450 places) ranked by genuine blog and YouTube mentions — no paid placement, no sponsored posts.",
  },
  {
    slug: "gwanak-gu", path: "/seoul/gwanak-gu", regionValue: "dist:seoul|관악구",
    nameEn: "Gwanak-gu, Seoul",
    title: "Best Korean Restaurants in Gwanak-gu, Seoul | Kfood",
    description: "Real Korean restaurants in Gwanak-gu, Seoul (311 places) ranked by genuine blog and YouTube mentions — no paid placement, no sponsored posts.",
  },
  {
    slug: "gangdong-gu", path: "/seoul/gangdong-gu", regionValue: "dist:seoul|강동구",
    nameEn: "Gangdong-gu, Seoul",
    title: "Best Korean Restaurants in Gangdong-gu, Seoul | Kfood",
    description: "Real Korean restaurants in Gangdong-gu, Seoul (623 places) ranked by genuine blog and YouTube mentions — no paid placement, no sponsored posts.",
  },
];

