// 🌐 검색용 언어판 (2026-09-09, 사용자 지시: "순서대로" — 관광 도시 페이지 다음 차례).
//
//   왜 필요한가 — 이 앱의 가장 큰 자산 중 하나가 12개 언어인데, **구글은 그걸
//   모르고 있었다.** hreflang이 한 줄도 없었고 언어 전환은 `?hl=ja` 쿼리스트링뿐이라,
//   구글에게 "일본어판이 여기 있다"고 말한 적이 없다. 한류 검색은 한국어가 아니라
//   일본어·중국어·베트남어로 들어온다. 해자를 파 놓고 지도에 안 그린 셈이었다.
//
//   ⚠️ **실제로 번역된 언어만 넣는다.** 지금 seed 번역이 있는 건 6개
//      (ko·en·ja·zh·zhTW·vi)다. 나머지(es·fr·de·ru·id·th)는 화면이 영어로 대신
//      보여 주는데, 그걸 hreflang에 적으면 **같은 영어 페이지 여섯 장**을 서로 다른
//      언어판이라고 신고하는 꼴이 된다. 구글은 이런 걸 중복으로 보고 hreflang 묶음을
//      통째로 무시한다 — 넣을수록 손해다. 번역이 붙는 대로 여기에 추가한다.
export const SEO_LANGS = [
  { hl: "en",   hreflang: "en",      htmlLang: "en" },
  { hl: "ko",   hreflang: "ko",      htmlLang: "ko" },
  { hl: "ja",   hreflang: "ja",      htmlLang: "ja" },
  { hl: "zh",   hreflang: "zh-Hans", htmlLang: "zh-Hans" },
  { hl: "zhTW", hreflang: "zh-Hant", htmlLang: "zh-Hant" },
  { hl: "vi",   hreflang: "vi",      htmlLang: "vi" },
];
export const DEFAULT_HL = "en";
export const isSeoLang = (hl) => SEO_LANGS.some((l) => l.hl === hl);

// 제목·설명 틀. {name}은 그 지역 이름, {n}은 실제 곳수(서버가 내보낼 때 센다).
//
//   ⚠️ 제목은 **그 나라 사람이 실제로 치는 말**로 쓴다. "Pork cutlet"으로는 주문이
//      안 되는 것과 같은 이유다 — 일본 사람은 "韓国グルメ"로 찾지 "Korean food"로
//      찾지 않는다.
//   · district 틀을 따로 둔 이유 — 구·군이 26장인데 제목이 글자 하나까지 같으면
//     한 언어 안에서 서로 중복이 된다. 지역 이름이 달라 실제로는 안 겹치지만,
//     사람이 읽기에도 "어디서 먹나"가 구 단위에 더 맞는다.
export const SEO_TEXT = {
  en: {
    city: "Best Korean Restaurants in {name} | Kfood",
    district: "Where to Eat in {name} | Kfood",
    desc: "Browse {n} real restaurants in {name}, ranked by genuine blog and YouTube mentions — no paid placement, no sponsored posts.",
  },
  ko: {
    city: "{name} 맛집 | Kfood",
    district: "{name} 맛집 — 어디서 먹을까 | Kfood",
    desc: "{name}의 실제 맛집 {n}곳. 블로그·유튜브 언급 수로 매긴 순위입니다 — 광고·협찬은 걸러냈습니다.",
  },
  ja: {
    city: "{name}のおすすめ韓国グルメ | Kfood",
    district: "{name}でどこで食べる? | Kfood",
    desc: "{name}の実在する店{n}軒。ブログとYouTubeで実際に語られた回数で並べています — 広告・PR投稿は除外。",
  },
  zh: {
    city: "{name}美食推荐 | Kfood",
    district: "{name}去哪儿吃? | Kfood",
    desc: "{name}的{n}家真实餐厅，按博客与YouTube的真实提及次数排序 — 已过滤广告与商业推广。",
  },
  zhTW: {
    city: "{name}美食推薦 | Kfood",
    district: "{name}去哪裡吃? | Kfood",
    desc: "{name}的{n}家真實餐廳，依部落格與YouTube的真實提及次數排序 — 已過濾廣告與業配。",
  },
  vi: {
    city: "Quán ăn ngon ở {name} | Kfood",
    district: "Ăn gì ở {name}? | Kfood",
    desc: "{n} quán ăn có thật ở {name}, xếp hạng theo số lần được nhắc đến thật trên blog và YouTube — không quảng cáo trả tiền.",
  },
};

// 🏷️ 한 줄 소개 — 검색으로 들어온 사람이 **처음 읽는 문장**이자, 이 앱이 남과 다른 점이다.
//   (사용자가 준 문구: "Real Korean restaurants locals talk about — ranked by Korean blog
//    and YouTube mentions, with sponsored posts filtered out.")
export const SEO_TAGLINE = {
  en:   "Real Korean restaurants locals talk about — ranked by Korean blog and YouTube mentions, with sponsored posts filtered out.",
  ko:   "한국 사람들이 실제로 이야기하는 맛집 — 블로그·유튜브 언급 수로 매기고 광고·협찬은 걸러냈습니다.",
  ja:   "韓国の人が実際に話している店 — ブログとYouTubeの言及数で並べ、広告・PR投稿は除外しています。",
  zh:   "韩国人真正在聊的餐厅 — 按博客与YouTube的提及次数排序，已过滤广告与商业推广。",
  zhTW: "韓國人真正在聊的餐廳 — 依部落格與YouTube的提及次數排序，已過濾廣告與業配。",
  vi:   "Những quán người Hàn thật sự nhắc đến — xếp hạng theo lượt nhắc trên blog và YouTube, đã lọc bài quảng cáo.",
};

// 🔗 내부 링크 묶음의 이름표 — 화면에는 안 보이지만 읽는 기계(스크린리더 포함)에게는 보인다.
export const SEO_NAV_LABEL = {
  en: "Explore more on Kfood", ko: "Kfood에서 더 보기", ja: "Kfoodでもっと見る",
  zh: "在 Kfood 查看更多", zhTW: "在 Kfood 查看更多", vi: "Xem thêm trên Kfood",
};

// 🍳 **음식 종류 × 도시 페이지 문구** (2026-09-11, 사용자 지시 1순위).
//   왜 따로 두나 — 지역 페이지는 "{지역} 맛집"이면 되지만, 이 페이지는 **음식이 주어**다.
//   외국인이 치는 말이 "best Korean BBQ in Seoul"이지 "Seoul restaurants"가 아니기 때문이다.
//   {cuisine}=음식 이름(그 언어) · {city}=도시 이름(그 언어) · {n}=실제 곳수(서버가 센다)
export const CUISINE_TEXT = {
  en:   { title: "Best {cuisine} in {city} | Kfood",
          desc: "{n} {cuisine} spots in {city}, ranked by real Korean blog and YouTube mentions — sponsored posts filtered out." },
  ko:   { title: "{city} {cuisine} 맛집 | Kfood",
          desc: "{city}의 {cuisine} {n}곳. 블로그·유튜브 언급 수로 매긴 순위입니다 — 광고·협찬은 걸러냈습니다." },
  ja:   { title: "{city}のおすすめ{cuisine} | Kfood",
          desc: "{city}の{cuisine}{n}軒。ブログとYouTubeで実際に語られた回数で並べています — 広告・PR投稿は除外。" },
  zh:   { title: "{city}{cuisine}推荐 | Kfood",
          desc: "{city}的{n}家{cuisine}，按博客与YouTube的真实提及次数排序 — 已过滤广告与商业推广。" },
  zhTW: { title: "{city}{cuisine}推薦 | Kfood",
          desc: "{city}的{n}家{cuisine}，依部落格與YouTube的真實提及次數排序 — 已過濾廣告與業配。" },
  vi:   { title: "{cuisine} ngon ở {city} | Kfood",
          desc: "{n} quán {cuisine} ở {city}, xếp hạng theo số lần được nhắc đến thật trên blog và YouTube — không quảng cáo trả tiền." },
};

// 🏘️ 동네 이름 — REGION_TREE는 **시·군·구까지만** 번역 이름을 갖고 있다(230곳 전부
//    nameJa·nameZh가 있다). 법정동·동네 묶음은 없어서, 검색량이 많은 동네만 손으로 적는다.
//    여기에 없는 동네는 영어 이름을 그대로 쓴다 — 빈 칸이 틀린 번역보다 낫다.
//    ⚠️ 베트남어는 한자를 안 쓰므로 로마자 그대로가 맞다("Myeongdong"으로 검색한다).
export const NB_NAMES = {
  "/seoul/myeongdong":        { ko: "명동",       ja: "明洞",         zh: "明洞",       zhTW: "明洞",       vi: "Myeongdong" },
  "/seoul/hongdae":           { ko: "홍대",       ja: "弘大",         zh: "弘大",       zhTW: "弘大",       vi: "Hongdae" },
  "/seoul/itaewon":           { ko: "이태원",     ja: "梨泰院",       zh: "梨泰院",     zhTW: "梨泰院",     vi: "Itaewon" },
  "/seoul/seongsu":           { ko: "성수동",     ja: "聖水洞",       zh: "圣水洞",     zhTW: "聖水洞",     vi: "Seongsu" },
  "/seoul/gangnam":           { ko: "강남",       ja: "江南",         zh: "江南",       zhTW: "江南",       vi: "Gangnam" },
  "/seoul/bukchon":           { ko: "북촌",       ja: "北村",         zh: "北村",       zhTW: "北村",       vi: "Bukchon" },
  "/seoul/euljiro":           { ko: "을지로",     ja: "乙支路",       zh: "乙支路",     zhTW: "乙支路",     vi: "Euljiro" },
  "/seoul/gwangjang-market":  { ko: "광장시장",   ja: "広蔵市場",     zh: "广藏市场",   zhTW: "廣藏市場",   vi: "Chợ Gwangjang" },
  "/busan/seomyeon":          { ko: "서면",       ja: "西面",         zh: "西面",       zhTW: "西面",       vi: "Seomyeon" },
  "/busan/haeundae":          { ko: "해운대",     ja: "海雲台",       zh: "海云台",     zhTW: "海雲台",     vi: "Haeundae" },
  "/busan/nampo-dong":        { ko: "남포동",     ja: "南浦洞",       zh: "南浦洞",     zhTW: "南浦洞",     vi: "Nampo-dong" },
  "/jeonju/hanok-village":    { ko: "전주 한옥마을", ja: "全州韓屋村", zh: "全州韩屋村", zhTW: "全州韓屋村", vi: "Làng Hanok Jeonju" },
};

// 🍚 가게 페이지 제목·설명 틀.
//   ⚠️ **"in"을 그대로 두면 안 된다.** 일본어판 제목이 "…カムジャタン in 성수동"으로
//      나왔었다 — 영어 전치사와 한글 동네 이름이 일본어 제목에 섞여 있었다.
//      이어 주는 말도 언어마다 다르고, 동네 이름도 그 언어 이름을 써야 한다.
//   · {area}는 그 가게가 속한 **시·군·구** 이름을 쓴다. 법정동은 번역 이름이 없지만
//     시·군·구는 230곳 전부 있다(성수동 → 城東区). 없는 것을 지어내지 않는 방법이다.
export const PLACE_TEXT = {
  en:   { title: "{name} — {cuisine} in {area} | Kfood",  noCuisine: "{name} in {area} | Kfood",
          desc: "{name} in {area}. Ranked by genuine blog and YouTube mentions — no paid placement, no sponsored posts." },
  ko:   { title: "{name} — {area} {cuisine} | Kfood",     noCuisine: "{name} — {area} 맛집 | Kfood",
          desc: "{area} {name}. 블로그·유튜브 언급 수로 매긴 순위입니다 — 광고·협찬은 걸러냈습니다." },
  ja:   { title: "{name} — {area}の{cuisine} | Kfood",    noCuisine: "{name} — {area}のグルメ | Kfood",
          desc: "{area}の{name}。ブログとYouTubeで実際に語られた回数で並べています — 広告・PR投稿は除外。" },
  zh:   { title: "{name} — {area}{cuisine} | Kfood",      noCuisine: "{name} — {area}美食 | Kfood",
          desc: "{area}的{name}。按博客与YouTube的真实提及次数排序 — 已过滤广告与商业推广。" },
  zhTW: { title: "{name} — {area}{cuisine} | Kfood",      noCuisine: "{name} — {area}美食 | Kfood",
          desc: "{area}的{name}。依部落格與YouTube的真實提及次數排序 — 已過濾廣告與業配。" },
  vi:   { title: "{name} — {cuisine} ở {area} | Kfood",   noCuisine: "{name} ở {area} | Kfood",
          desc: "{name} ở {area}. Xếp hạng theo số lần được nhắc đến thật trên blog và YouTube — không quảng cáo trả tiền." },
};

// 📋 **가게 페이지 본문에 적는 사실들의 이름표** (2026-09-12, AI 검색 최적화).
//
//   왜 필요한가 — ChatGPT·Perplexity 같은 AI 검색은 **화면의 글을 읽어 인용한다.**
//   지금 가게 페이지에는 제목 한 줄과 링크뿐이라 인용할 사실이 없었다.
//   ⚠️ **자료가 있는 것만 적는다.** 5,670장 기준 실측 —
//     · 100%: 상호(한/영) · 한 줄 소개 · 음식 분류 · 동네 · 등급 · 블로그 언급 수 · 잰 날짜
//     ·  55%: 가까운 역     ·  29%: 유튜브 영상  ·   9%: 대표 메뉴  ·  8%: 혼밥
//     ·   0%: 운영시간 · 휴무일 · 주소  → **아예 안 적는다.** 빈 칸이 틀린 정보보다 낫다.
export const FACT_LABEL = {
  en:   { cuisine: "Cuisine", area: "Area", station: "Nearest station", menu: "Signature dishes",
          blog: "Korean blog mentions", yt: "YouTube videos", checked: "Last checked",
          solo: "Good for solo dining", grade: "Kfood rating", why: "Why it is here",
          filtered: "Sponsored and duplicate posts excluded", howto: "How we rank" },
  ko:   { cuisine: "음식", area: "동네", station: "가까운 역", menu: "대표 메뉴",
          blog: "블로그 언급", yt: "유튜브 영상", checked: "최근 확인일",
          solo: "혼밥 가능", grade: "Kfood 등급", why: "추천 근거",
          filtered: "협찬·중복 글 제외", howto: "추천 기준" },
  ja:   { cuisine: "料理", area: "エリア", station: "最寄り駅", menu: "看板メニュー",
          blog: "ブログ言及数", yt: "YouTube動画", checked: "最終確認日",
          solo: "ひとり飯OK", grade: "Kfood評価", why: "掲載理由",
          filtered: "PR・重複投稿は除外", howto: "評価基準" },
  zh:   { cuisine: "菜系", area: "区域", station: "最近车站", menu: "招牌菜",
          blog: "博客提及", yt: "YouTube视频", checked: "最近核实",
          solo: "适合一人用餐", grade: "Kfood评级", why: "推荐理由",
          filtered: "已排除商业推广与重复内容", howto: "评级标准" },
  zhTW: { cuisine: "菜系", area: "區域", station: "最近車站", menu: "招牌菜",
          blog: "部落格提及", yt: "YouTube影片", checked: "最近查核",
          solo: "適合一人用餐", grade: "Kfood評級", why: "推薦理由",
          filtered: "已排除業配與重複內容", howto: "評級標準" },
  vi:   { cuisine: "Ẩm thực", area: "Khu vực", station: "Ga gần nhất", menu: "Món đặc trưng",
          blog: "Lượt nhắc trên blog", yt: "Video YouTube", checked: "Kiểm tra lần cuối",
          solo: "Hợp ăn một mình", grade: "Đánh giá Kfood", why: "Lý do có mặt",
          filtered: "Đã loại bài quảng cáo và trùng lặp", howto: "Cách chúng tôi xếp hạng" },
};

// 🏅 등급이 무슨 뜻인가 — AI가 "왜 이 집인가"에 답할 수 있게 **말로** 풀어 준다.
export const GRADE_TEXT = {
  en:   { red: "Talked about a lot — high blog and YouTube mention counts",
          gold: "Award or long-standing recognition on top of steady mentions",
          green: "Steadily mentioned by Korean bloggers",
          black: "Listed for coverage; not enough independent mentions yet to rank" },
  ko:   { red: "언급이 아주 많은 집 — 블로그·유튜브 모두 많다",
          gold: "꾸준한 언급에 더해 수상·오랜 인정이 있는 집",
          green: "한국 블로그에서 꾸준히 언급되는 집",
          black: "빠짐없이 담기 위해 올린 곳 — 아직 독립적인 언급이 충분하지 않다" },
  ja:   { red: "言及がとても多い店 — ブログもYouTubeも多い",
          gold: "継続的な言及に加え、受賞や長年の評価がある店",
          green: "韓国のブログで継続的に言及される店",
          black: "網羅のため掲載 — 独立した言及はまだ少ない" },
  zh:   { red: "被大量提及 — 博客与YouTube都很多",
          gold: "除持续被提及外，还有获奖或长期口碑",
          green: "韩国博主持续提及的店",
          black: "为完整收录而列出 — 独立提及尚不足" },
  zhTW: { red: "被大量提及 — 部落格與YouTube都很多",
          gold: "除持續被提及外，還有獲獎或長期口碑",
          green: "韓國部落客持續提及的店",
          black: "為完整收錄而列出 — 獨立提及尚不足" },
  vi:   { red: "Được nhắc rất nhiều — cả blog lẫn YouTube",
          gold: "Ngoài lượt nhắc đều đặn còn có giải thưởng hoặc uy tín lâu năm",
          green: "Được blogger Hàn nhắc đến đều đặn",
          black: "Đưa vào để phủ đủ — chưa đủ lượt nhắc độc lập để xếp hạng" },
};
