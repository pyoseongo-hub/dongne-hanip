// 식당 기본 정보 (seed 데이터).
// 이름/지역/메뉴/FAQ처럼 API로 얻을 수 없는 정보는 여기서 관리하고,
// 블로그·유튜브 언급 횟수와 출처 링크는 서버가 실제 API를 호출해서 채운다.
// fallback 안의 값들은 API 키가 아직 없을 때만 화면에 표시되는 예시 데이터다.
// 식당 이름은 실제 존재하는 곳들이지만, 요약/FAQ/언급 횟수는
// 실제 API 데이터가 채워지기 전까지 쓰는 예시 문구다.
export const SEED_RESTAURANTS = [
  {
    id: 1, region: "성수동",
    name: "소문난성수감자탕", nameEn: "Somunnan Seongsu Gamjatang",
    cuisine: "감자탕", cuisineEn: "Gamjatang", rating: 4.6,
    image: "https://picsum.photos/seed/gamjatang1/700/500",
    summary: "성수동에서 오래 자리를 지킨 감자탕 노포. 진한 국물과 푸짐한 등뼈로 유명하고, 식사 시간대에는 웨이팅이 있다는 후기가 많음.",
    summaryEn: "A long-running gamjatang institution in Seongsu. Known for rich broth and generous pork bones, with mentions of a wait at mealtimes.",
    faqs: [
      { q: "웨이팅이 얼마나 되나요?", a: "평일 점심 기준 약 15~20분, 주말은 더 길어질 수 있다는 후기가 많아요." },
      { q: "혼밥하기 괜찮은가요?", a: "1인용 뼈해장국 메뉴가 있어 혼자 방문하는 손님도 많다는 후기가 다수예요." },
    ],
    influencers: [
      { name: "푸드튜버 김맛있", type: "youtube", mentionCount: 3, url: "https://youtube.example.com/watch?v=kimmasit" },
      { name: "먹스타그램 박한입", type: "blog", mentionCount: 2, url: "https://blog.example.com/parkhanip" },
    ],
    menu: [
      { id: "m1-1", name: "감자탕 (중)", nameEn: "Gamjatang (Medium)", image: "https://picsum.photos/seed/menu-gamjatang-a/500/500", mentionCount: 21,
        summary: "이 집의 시그니처 메뉴. 등뼈에 붙은 살이 푸짐하고 국물이 진하다는 후기가 많음.",
        summaryEn: "The signature dish — meaty pork bones and a deep, rich broth come up in many reviews.",
        sources: [{ type: "blog", title: "감자탕 실제 후기", url: "https://blog.example.com/gamjatang-review" }] },
      { id: "m1-2", name: "뼈해장국", nameEn: "Pork-bone Haejangguk", image: "https://picsum.photos/seed/menu-gamjatang-b/500/500", mentionCount: 9,
        summary: "1인분으로 즐기는 메뉴. 점심 식사와 해장 목적 방문 후기에 자주 등장.",
        summaryEn: "A single-serving option that shows up often in lunch and hangover-cure reviews.",
        sources: [{ type: "youtube", title: "뼈해장국 먹방", url: "https://youtube.example.com/watch?v=haejangguk" }] },
    ],
    fallback: {
      blogCount: 34, ytCount: 6,
      sources: [
        { type: "blog", title: "성수동 감자탕 맛집 리뷰", url: "https://blog.example.com/seongsu-gamjatang" },
        { type: "blog", title: "웨이팅 없이 가는 법", url: "https://blog.example.com/gamjatang-waiting" },
        { type: "youtube", title: "성수 먹방 브이로그 #12", url: "https://youtube.example.com/watch?v=ss12" },
      ],
    },
  },
  {
    id: 2, region: "성수동",
    name: "대림창고", nameEn: "Daelim Changgo",
    cuisine: "카페", cuisineEn: "Cafe", rating: 4.4,
    image: "https://picsum.photos/seed/coffee1/700/500",
    summary: "옛 창고를 개조한 성수동 대표 카페 겸 갤러리. 높은 천장과 넓은 공간이 인상적이라 사진 찍으러 방문했다는 후기가 많음.",
    summaryEn: "A converted warehouse that became one of Seongsu's landmark cafe-galleries. High ceilings and a huge space draw plenty of photo-focused visits.",
    faqs: [
      { q: "노트북 작업하기 좋은가요?", a: "카페라기보다 구경하고 사진 찍는 공간에 가까워 오래 머무르긴 애매하다는 의견이 있어요." },
      { q: "빵도 파나요?", a: "베이커리 메뉴와 브런치류를 함께 판다는 후기가 있어요." },
    ],
    influencers: [
      { name: "카페투어 이커피", type: "youtube", mentionCount: 5, url: "https://youtube.example.com/watch?v=leecoffee" },
    ],
    menu: [
      { id: "m2-1", name: "카페라떼", nameEn: "Cafe Latte", image: "https://picsum.photos/seed/menu-latte-a/500/500", mentionCount: 33,
        summary: "공간 구경과 함께 가장 많이 주문되는 기본 메뉴라는 후기가 많음.",
        summaryEn: "The go-to order while taking in the space, according to many reviews.",
        sources: [{ type: "blog", title: "대림창고 방문 후기", url: "https://blog.example.com/daelim-latte-review" }] },
      { id: "m2-2", name: "베이커리 세트", nameEn: "Bakery Set", image: "https://picsum.photos/seed/menu-latte-b/500/500", mentionCount: 7,
        summary: "빵과 음료를 함께 즐기는 조합. 브런치로 방문했다는 후기가 있음.",
        summaryEn: "A pastry-and-drink combo that appears in brunch-visit reviews.",
        sources: [{ type: "blog", title: "성수 베이커리 카페", url: "https://blog.example.com/bakery-set" }] },
    ],
    fallback: {
      blogCount: 51, ytCount: 9,
      sources: [
        { type: "blog", title: "성수 카페 투어 브이로그", url: "https://blog.example.com/seongsu-cafe" },
        { type: "youtube", title: "창고 개조 카페 탐방기", url: "https://youtube.example.com/watch?v=warehouse1" },
      ],
    },
  },
  {
    id: 3, region: "성수동",
    name: "성수족발", nameEn: "Seongsu Jokbal",
    cuisine: "족발", cuisineEn: "Jokbal (braised pork trotters)", rating: 4.3,
    image: "https://picsum.photos/seed/jokbal1/700/500",
    summary: "성수동에서 오래된 족발 노포. 쫄깃한 껍질과 잡내 없는 속살로 단골이 많고, 저녁에는 포장 손님이 줄을 선다는 언급이 반복적으로 등장.",
    summaryEn: "A long-standing jokbal spot in Seongsu. Chewy skin and clean-tasting meat keep regulars coming, with repeated mentions of takeout lines in the evening.",
    faqs: [{ q: "포장 주문이 되나요?", a: "포장 손님이 많고, 미리 전화 주문하면 대기를 줄일 수 있다는 후기가 많아요." }],
    influencers: [{ name: "누들탐험대 최라멘", type: "blog", mentionCount: 1, url: "https://blog.example.com/choiramen" }],
    menu: [
      { id: "m3-1", name: "족발 (중)", nameEn: "Jokbal (Medium)", image: "https://picsum.photos/seed/menu-jokbal-a/500/500", mentionCount: 16,
        summary: "가장 기본이자 인기 메뉴. 껍질의 쫄깃함에 대한 호평이 많다는 후기가 있음.",
        summaryEn: "The classic and most popular order. Reviews often praise the chewy skin.",
        sources: [{ type: "blog", title: "성수 족발 비교기", url: "https://blog.example.com/jokbal-compare" }] },
      { id: "m3-2", name: "막국수", nameEn: "Makguksu (buckwheat noodles)", image: "https://picsum.photos/seed/menu-jokbal-b/500/500", mentionCount: 6,
        summary: "족발과 곁들여 먹는 메뉴로, 새콤한 양념이 잘 어울린다는 언급이 있음.",
        summaryEn: "A tangy noodle side that reviewers say pairs well with the jokbal.",
        sources: [{ type: "youtube", title: "족발+막국수 조합 먹방", url: "https://youtube.example.com/watch?v=jokbalmak" }] },
    ],
    fallback: {
      blogCount: 22, ytCount: 4,
      sources: [{ type: "blog", title: "성수 족발 노포 리뷰", url: "https://blog.example.com/seongsu-jokbal" }],
    },
  },
  {
    id: 4, region: "연남동",
    name: "툭툭누들타이", nameEn: "Tuk Tuk Noodle Thai",
    cuisine: "태국음식", cuisineEn: "Thai", rating: 4.2,
    image: "https://picsum.photos/seed/thai1/700/500",
    summary: "미쉐린 가이드에 이름을 올린 적 있는 연남동의 유명 태국 음식점. 현지 맛에 가깝다는 평가가 많고 식사 시간대 웨이팅 언급이 다수.",
    summaryEn: "A famous Thai restaurant in Yeonnam that has appeared in the Michelin Guide. Reviews call it close to authentic, with frequent mentions of mealtime waits.",
    faqs: [{ q: "웨이팅이 긴가요?", a: "주말 식사 시간대에는 대기가 길어 예약이나 이른 방문을 추천하는 후기가 많아요." }],
    influencers: [{ name: "분식러버 정떡볶", type: "youtube", mentionCount: 2, url: "https://youtube.example.com/watch?v=jungtteok" }],
    menu: [
      { id: "m4-1", name: "뿌팟퐁커리", nameEn: "Poo Pad Pong Curry", image: "https://picsum.photos/seed/menu-thai-a/500/500", mentionCount: 14,
        summary: "이 집의 대표 메뉴로 꼽히는 게 커리 볶음. 밥과 함께 먹는 조합을 추천하는 후기가 많음.",
        summaryEn: "The crab curry stir-fry often cited as the house specialty — best over rice, reviewers say.",
        sources: [{ type: "blog", title: "뿌팟퐁커리 후기", url: "https://blog.example.com/poopadpong-review" }] },
    ],
    fallback: {
      blogCount: 18, ytCount: 3,
      sources: [{ type: "blog", title: "연남동 태국 음식 투어", url: "https://blog.example.com/yeonnam-thai" }],
    },
  },
  {
    id: 5, region: "을지로",
    name: "만선호프", nameEn: "Manseon Hof",
    cuisine: "호프", cuisineEn: "Beer & anju", rating: 4.5,
    image: "https://picsum.photos/seed/nogari1/700/500",
    summary: "을지로 노가리골목을 대표하는 노포 호프. 저녁이면 골목 야장 자리가 가득 차고, 퇴근 후 방문 후기가 특히 많음.",
    summaryEn: "An iconic old-school hof on Euljiro's nogari alley. The outdoor alley seats fill up every evening, especially with after-work crowds.",
    faqs: [{ q: "예약이 되나요?", a: "예약은 받지 않고 선착순 입장이라는 후기가 대부분이에요." }],
    influencers: [
      { name: "힙지로탐방 한노포", type: "youtube", mentionCount: 4, url: "https://youtube.example.com/watch?v=hannopo" },
      { name: "레트로여행 서을지", type: "blog", mentionCount: 1, url: "https://blog.example.com/seoeulji" },
    ],
    menu: [
      { id: "m5-1", name: "노가리 구이", nameEn: "Grilled Nogari", image: "https://picsum.photos/seed/menu-nogari-a/500/500", mentionCount: 19,
        summary: "골목의 상징 같은 안주. 마요네즈·고추장 소스 조합이 인기라는 후기가 많음.",
        summaryEn: "The alley's signature snack. Reviews often mention pairing it with the mayo-gochujang sauce.",
        sources: [{ type: "blog", title: "노가리골목 맛집 리뷰", url: "https://blog.example.com/nogari-review" }] },
    ],
    fallback: {
      blogCount: 27, ytCount: 5,
      sources: [
        { type: "blog", title: "을지로 노포 탐방기", url: "https://blog.example.com/euljiro-nopo" },
        { type: "youtube", title: "을지로 힙지로 브이로그", url: "https://youtube.example.com/watch?v=hipjiro1" },
      ],
    },
  },
  {
    id: 6, region: "망원동",
    name: "소금집델리", nameEn: "Salt House Deli",
    cuisine: "샌드위치·델리", cuisineEn: "Sandwiches & deli", rating: 4.1,
    image: "https://picsum.photos/seed/deli1/700/500",
    summary: "직접 만든 수제 햄과 샤퀴테리로 유명해진 망원동 델리. 파스트라미 샌드위치가 대표 메뉴로 꼽히며 주말에는 웨이팅 언급이 있음.",
    summaryEn: "A Mangwon deli famous for house-cured hams and charcuterie. The pastrami sandwich is the standout order, with weekend waits mentioned.",
    faqs: [{ q: "샌드위치 말고 햄만 살 수도 있나요?", a: "수제 햄과 소시지를 따로 판매해 장 보러 방문했다는 후기도 있어요." }],
    influencers: [{ name: "월드푸드 남타코", type: "blog", mentionCount: 1, url: "https://blog.example.com/namtaco" }],
    menu: [
      { id: "m6-1", name: "파스트라미 샌드위치", nameEn: "Pastrami Sandwich", image: "https://picsum.photos/seed/menu-deli-a/500/500", mentionCount: 11,
        summary: "가장 많이 언급되는 대표 메뉴. 두툼한 파스트라미 양에 대한 호평이 많음.",
        summaryEn: "The most mentioned item — reviewers rave about the generous stack of pastrami.",
        sources: [{ type: "blog", title: "파스트라미 샌드위치 리뷰", url: "https://blog.example.com/pastrami-review" }] },
    ],
    fallback: {
      blogCount: 14, ytCount: 2,
      sources: [{ type: "blog", title: "망원동 델리 맛집", url: "https://blog.example.com/mangwon-deli" }],
    },
  },
];
