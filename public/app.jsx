const { useEffect, useState } = React;

// Approximate center coordinates, used only to guess the closest region to the user
const REGION_COORDS = {
  성수동: { lat: 37.5445, lng: 127.0559 },
  연남동: { lat: 37.5658, lng: 126.9257 },
  을지로: { lat: 37.5663, lng: 126.9910 },
  망원동: { lat: 37.5563, lng: 126.9016 },
  명동: { lat: 37.5636, lng: 126.9838 },
  종로: { lat: 37.5704, lng: 126.9922 },
  강남: { lat: 37.5045, lng: 127.0490 },
  해운대: { lat: 35.1631, lng: 129.1635 },
  남천동: { lat: 35.1364, lng: 129.1082 },
  남산동: { lat: 35.8646, lng: 128.5902 },
  은행동: { lat: 36.3282, lng: 127.4276 },
  송정동: { lat: 35.1398, lng: 126.7932 },
  신포동: { lat: 37.4713, lng: 126.6259 },
  전주: { lat: 35.8150, lng: 127.1530 },
  속초: { lat: 38.2070, lng: 128.5918 },
  제주시: { lat: 33.4996, lng: 126.5312 },
  영등포: { lat: 37.5185, lng: 126.9070 },
  여의도: { lat: 37.5219, lng: 126.9245 },
  의정부: { lat: 37.7381, lng: 127.0337 },
  수원: { lat: 37.2636, lng: 127.0286 },
  언양: { lat: 35.5664, lng: 129.1206 },
  세종: { lat: 36.4801, lng: 127.2890 },
  단양: { lat: 36.9845, lng: 128.3655 },
  병천: { lat: 36.7570, lng: 127.3160 },
  목포: { lat: 34.8118, lng: 126.3922 },
  담양: { lat: 35.3211, lng: 126.9880 },
  경주: { lat: 35.8562, lng: 129.2247 },
  안동: { lat: 36.5684, lng: 128.7294 },
  통영: { lat: 34.8544, lng: 128.4331 },
  진주: { lat: 35.1800, lng: 128.1076 },
  남포동: { lat: 35.0988, lng: 129.0287 },
  차이나타운: { lat: 37.4756, lng: 126.6178 },
  동인동: { lat: 35.8720, lng: 128.6050 },
  동성로: { lat: 35.8690, lng: 128.5940 },
  안지랑: { lat: 35.8290, lng: 128.5790 },
  선화동: { lat: 36.3295, lng: 127.4215 },
  삼성동: { lat: 36.3400, lng: 127.4400 },
  태평동: { lat: 36.3170, lng: 127.3970 },
  충장로: { lat: 35.1480, lng: 126.9170 },
  신정동: { lat: 35.5380, lng: 129.3110 },
  조치원: { lat: 36.6020, lng: 127.2970 },
  안성: { lat: 37.0080, lng: 127.2797 },
  강릉: { lat: 37.7519, lng: 128.8761 },
  군산: { lat: 35.9878, lng: 126.7106 },
  여수: { lat: 34.7382, lng: 127.7357 },
  영도: { lat: 35.0946, lng: 129.0413 },
  구룡포: { lat: 35.9886, lng: 129.5566 },
  제기동: { lat: 37.5789, lng: 127.0378 },
  통인동: { lat: 37.5797, lng: 126.9700 },
};

function nearestRegion(lat, lng) {
  let best = REGIONS[0];
  let bestDist = Infinity;
  REGIONS.forEach((rg) => {
    const c = REGION_COORDS[rg];
    const d = Math.pow(c.lat - lat, 2) + Math.pow(c.lng - lng, 2);
    if (d < bestDist) { bestDist = d; best = rg; }
  });
  return best;
}

// 지역 이름 다국어 표기 (일본어·중국어는 한자 표기가 더 익숙함)
const REGION_LABELS = {
  en: { 성수동: "Seongsu-dong", 연남동: "Yeonnam-dong", 을지로: "Euljiro", 망원동: "Mangwon-dong",
    명동: "Myeong-dong", 종로: "Jongno", 강남: "Gangnam", 해운대: "Haeundae", 남천동: "Namcheon-dong",
    남산동: "Namsan-dong", 은행동: "Eunhaeng-dong", 송정동: "Songjeong-dong", 신포동: "Sinpo-dong",
    전주: "Jeonju", 속초: "Sokcho", 제주시: "Jeju",
    영등포: "Yeongdeungpo", 여의도: "Yeouido", 의정부: "Uijeongbu", 수원: "Suwon",
    언양: "Eonyang", 세종: "Sejong", 단양: "Danyang", 병천: "Byeongcheon",
    목포: "Mokpo", 담양: "Damyang", 경주: "Gyeongju", 안동: "Andong", 통영: "Tongyeong", 진주: "Jinju",
    남포동: "Nampo-dong", 차이나타운: "Chinatown", 동인동: "Dongin-dong", 동성로: "Dongseongno",
    안지랑: "Anjirang", 선화동: "Seonhwa-dong", 삼성동: "Samseong-dong", 태평동: "Taepyeong-dong",
    충장로: "Chungjang-ro", 신정동: "Sinjeong-dong", 조치원: "Jochiwon", 안성: "Anseong",
    강릉: "Gangneung", 군산: "Gunsan", 여수: "Yeosu", 영도: "Yeongdo", 구룡포: "Guryongpo", 제기동: "Jegi-dong", 통인동: "Tongin-dong" },
  ja: { 성수동: "聖水洞", 연남동: "延南洞", 을지로: "乙支路", 망원동: "望遠洞",
    명동: "明洞", 종로: "鍾路", 강남: "江南", 해운대: "海雲台", 남천동: "南川洞",
    남산동: "南山洞", 은행동: "銀行洞", 송정동: "松汀洞", 신포동: "新浦洞",
    전주: "全州", 속초: "束草", 제주시: "済州市",
    영등포: "永登浦", 여의도: "汝矣島", 의정부: "議政府", 수원: "水原",
    언양: "彦陽", 세종: "世宗", 단양: "丹陽", 병천: "並川",
    목포: "木浦", 담양: "潭陽", 경주: "慶州", 안동: "安東", 통영: "統営", 진주: "晋州",
    남포동: "南浦洞", 차이나타운: "中華街", 동인동: "東仁洞", 동성로: "東城路",
    안지랑: "安吉郎", 선화동: "宣化洞", 삼성동: "三省洞", 태평동: "太平洞",
    충장로: "忠壮路", 신정동: "新亭洞", 조치원: "鳥致院", 안성: "安城",
    강릉: "江陵", 군산: "群山", 여수: "麗水", 영도: "影島", 구룡포: "九龍浦", 제기동: "祭基洞", 통인동: "通仁洞" },
  zh: { 성수동: "圣水洞", 연남동: "延南洞", 을지로: "乙支路", 망원동: "望远洞",
    명동: "明洞", 종로: "钟路", 강남: "江南", 해운대: "海云台", 남천동: "南川洞",
    남산동: "南山洞", 은행동: "银行洞", 송정동: "松汀洞", 신포동: "新浦洞",
    전주: "全州", 속초: "束草", 제주시: "济州市",
    영등포: "永登浦", 여의도: "汝矣岛", 의정부: "议政府", 수원: "水原",
    언양: "彦阳", 세종: "世宗", 단양: "丹阳", 병천: "并川",
    목포: "木浦", 담양: "潭阳", 경주: "庆州", 안동: "安东", 통영: "统营", 진주: "晋州",
    남포동: "南浦洞", 차이나타운: "中华街", 동인동: "东仁洞", 동성로: "东城路",
    안지랑: "安吉郎", 선화동: "宣化洞", 삼성동: "三省洞", 태평동: "太平洞",
    충장로: "忠壮路", 신정동: "新亭洞", 조치원: "鸟致院", 안성: "安城",
    강릉: "江陵", 군산: "群山", 여수: "丽水", 영도: "影岛", 구룡포: "九龙浦", 제기동: "祭基洞", 통인동: "通仁洞" },
  zhTW: { 성수동: "聖水洞", 연남동: "延南洞", 을지로: "乙支路", 망원동: "望遠洞",
    명동: "明洞", 종로: "鍾路", 강남: "江南", 해운대: "海雲台", 남천동: "南川洞",
    남산동: "南山洞", 은행동: "銀行洞", 송정동: "松汀洞", 신포동: "新浦洞",
    전주: "全州", 속초: "束草", 제주시: "濟州市",
    영등포: "永登浦", 여의도: "汝矣島", 의정부: "議政府", 수원: "水原",
    언양: "彥陽", 세종: "世宗", 단양: "丹陽", 병천: "並川",
    목포: "木浦", 담양: "潭陽", 경주: "慶州", 안동: "安東", 통영: "統營", 진주: "晉州",
    남포동: "南浦洞", 차이나타운: "中華街", 동인동: "東仁洞", 동성로: "東城路",
    안지랑: "安吉郎", 선화동: "宣化洞", 삼성동: "三省洞", 태평동: "太平洞",
    충장로: "忠壯路", 신정동: "新亭洞", 조치원: "鳥致院", 안성: "安城",
    강릉: "江陵", 군산: "群山", 여수: "麗水", 영도: "影島", 구룡포: "九龍浦", 제기동: "祭基洞", 통인동: "通仁洞" },
};
function regionLabel(rg, lang) {
  if (lang === "ko") return rg;
  return (REGION_LABELS[lang] && REGION_LABELS[lang][rg]) || REGION_LABELS.en[rg] || rg;
}

// "전국 전체" 표기 (기본 지역값 "all") — 12개 언어
const ALL_REGION_LABELS = {
  ko: "전국 전체", en: "All Korea", ja: "全国", zh: "全国", zhTW: "全國",
  es: "Toda Corea", fr: "Toute la Corée", de: "Ganz Korea",
  vi: "Toàn quốc", th: "ทั่วประเทศ", ru: "Вся Корея", id: "Seluruh Korea",
};
function allRegionLabel(lang) { return ALL_REGION_LABELS[lang] || ALL_REGION_LABELS.en; }

// 인기순 정렬 라벨 (블로그 언급 순 / 유튜브 언급 순) — 12개 언어
const SORT_OPTIONS = [
  { key: "blog", emoji: "✎" },
  { key: "youtube", emoji: "▶" },
];
const SORT_LABELS = {
  ko: { title: "인기순", blog: "블로그순", youtube: "유튜브순" },
  en: { title: "Sort", blog: "Blogs", youtube: "YouTube" },
  ja: { title: "並び順", blog: "ブログ順", youtube: "YouTube順" },
  zh: { title: "排序", blog: "博客热度", youtube: "YouTube热度" },
  zhTW: { title: "排序", blog: "部落格熱度", youtube: "YouTube熱度" },
  es: { title: "Orden", blog: "Blogs", youtube: "YouTube" },
  fr: { title: "Tri", blog: "Blogs", youtube: "YouTube" },
  de: { title: "Sortierung", blog: "Blogs", youtube: "YouTube" },
  vi: { title: "Sắp xếp", blog: "Blog", youtube: "YouTube" },
  th: { title: "จัดเรียง", blog: "บล็อก", youtube: "YouTube" },
  ru: { title: "Сортировка", blog: "Блоги", youtube: "YouTube" },
  id: { title: "Urutkan", blog: "Blog", youtube: "YouTube" },
};
function sortText(key, lang) {
  const tbl = SORT_LABELS[lang] || SORT_LABELS.en;
  return tbl[key] || SORT_LABELS.en[key];
}

// 다국어 필드 선택: nameJa/nameZh처럼 언어별 필드가 있으면 쓰고, 없으면 영어→한국어 순으로 대체
function loc(obj, field, lang) {
  if (!obj) return "";
  if (lang === "ko") return obj[field];
  const suffix = lang === "ja" ? "Ja" : lang === "zh" || lang === "zhTW" ? "Zh" : "En";
  return obj[field + suffix] || obj[field + "En"] || obj[field];
}

// 처음 열 때 휴대폰/브라우저의 언어를 자동 감지 (직접 바꾼 언어는 기억)
function detectLang() {
  try {
    const saved = localStorage.getItem("kfood-lang");
    if (saved && STRINGS[saved]) return saved;
  } catch (e) {}
  const nav = (navigator.language || "en").toLowerCase();
  if (nav.startsWith("ko")) return "ko";
  if (nav.startsWith("ja")) return "ja";
  if (nav.startsWith("zh"))
    return nav.includes("tw") || nav.includes("hant") || nav.includes("hk") ? "zhTW" : "zh";
  const two = nav.slice(0, 2);
  if (STRINGS[two]) return two;
  return "en";
}

// 전국 지역 트리: 시·도 → 구 → 동 (언어 시트와 같은 큰 버튼 시트로 고른다).
// districts가 비어 있는 시·도는 아직 맛집 데이터가 없어 "준비 중"으로 표시되고,
// 나중에 해당 지역 식당을 seed에 추가하고 여기 dongs에 동 이름만 넣으면 자동으로 열린다.
const REGION_TREE = [
  { key: "seoul", name: "서울", nameEn: "Seoul", nameJa: "ソウル", nameZh: "首尔", nameZhTW: "首爾",
    districts: [
      { name: "성동구", nameEn: "Seongdong-gu", nameJa: "城東区", nameZh: "城东区", nameZhTW: "城東區", dongs: ["성수동"] },
      { name: "마포구", nameEn: "Mapo-gu", nameJa: "麻浦区", nameZh: "麻浦区", nameZhTW: "麻浦區", dongs: ["연남동", "망원동"] },
      { name: "중구", nameEn: "Jung-gu", nameJa: "中区", nameZh: "中区", nameZhTW: "中區", dongs: ["을지로", "명동"] },
      { name: "종로구", nameEn: "Jongno-gu", nameJa: "鍾路区", nameZh: "钟路区", nameZhTW: "鍾路區", dongs: ["종로", "통인동"] },
      { name: "동대문구", nameEn: "Dongdaemun-gu", nameJa: "東大門区", nameZh: "东大门区", nameZhTW: "東大門區", dongs: ["제기동"] },
      { name: "강남구", nameEn: "Gangnam-gu", nameJa: "江南区", nameZh: "江南区", nameZhTW: "江南區", dongs: ["강남"] },
      { name: "영등포구", nameEn: "Yeongdeungpo-gu", nameJa: "永登浦区", nameZh: "永登浦区", nameZhTW: "永登浦區", dongs: ["영등포", "여의도"] },
    ] },
  { key: "busan", name: "부산", nameEn: "Busan", nameJa: "釜山", nameZh: "釜山",
    districts: [
      { name: "해운대구", nameEn: "Haeundae-gu", nameJa: "海雲台区", nameZh: "海云台区", nameZhTW: "海雲台區", dongs: ["해운대"] },
      { name: "수영구", nameEn: "Suyeong-gu", nameJa: "水営区", nameZh: "水营区", nameZhTW: "水營區", dongs: ["남천동"] },
      { name: "중구", nameEn: "Jung-gu", nameJa: "中区", nameZh: "中区", nameZhTW: "中區", dongs: ["남포동"] },
      { name: "영도구", nameEn: "Yeongdo-gu", nameJa: "影島区", nameZh: "影岛区", nameZhTW: "影島區", dongs: ["영도"] },
    ] },
  { key: "incheon", name: "인천", nameEn: "Incheon", nameJa: "仁川", nameZh: "仁川",
    districts: [
      { name: "중구", nameEn: "Jung-gu", nameJa: "中区", nameZh: "中区", nameZhTW: "中區", dongs: ["신포동", "차이나타운"] },
    ] },
  { key: "daegu", name: "대구", nameEn: "Daegu", nameJa: "大邱", nameZh: "大邱",
    districts: [
      { name: "중구", nameEn: "Jung-gu", nameJa: "中区", nameZh: "中区", nameZhTW: "中區", dongs: ["남산동", "동성로", "동인동"] },
      { name: "남구", nameEn: "Nam-gu", nameJa: "南区", nameZh: "南区", nameZhTW: "南區", dongs: ["안지랑"] },
    ] },
  { key: "daejeon", name: "대전", nameEn: "Daejeon", nameJa: "大田", nameZh: "大田",
    districts: [
      { name: "중구", nameEn: "Jung-gu", nameJa: "中区", nameZh: "中区", nameZhTW: "中區", dongs: ["은행동", "선화동", "태평동"] },
      { name: "동구", nameEn: "Dong-gu", nameJa: "東区", nameZh: "东区", nameZhTW: "東區", dongs: ["삼성동"] },
    ] },
  { key: "gwangju", name: "광주", nameEn: "Gwangju", nameJa: "光州", nameZh: "光州",
    districts: [
      { name: "광산구", nameEn: "Gwangsan-gu", nameJa: "光山区", nameZh: "光山区", nameZhTW: "光山區", dongs: ["송정동"] },
      { name: "동구", nameEn: "Dong-gu", nameJa: "東区", nameZh: "东区", nameZhTW: "東區", dongs: ["충장로"] },
    ] },
  { key: "ulsan", name: "울산", nameEn: "Ulsan", nameJa: "蔚山", nameZh: "蔚山",
    districts: [
      { name: "울주군", nameEn: "Ulju-gun", nameJa: "蔚州郡", nameZh: "蔚州郡", nameZhTW: "蔚州郡", dongs: ["언양"] },
      { name: "남구", nameEn: "Nam-gu", nameJa: "南区", nameZh: "南区", nameZhTW: "南區", dongs: ["신정동"] },
    ] },
  { key: "sejong", name: "세종", nameEn: "Sejong", nameJa: "世宗", nameZh: "世宗",
    districts: [
      { name: "세종시", nameEn: "Sejong-si", nameJa: "世宗市", nameZh: "世宗市", nameZhTW: "世宗市", dongs: ["세종", "조치원"] },
    ] },
  { key: "gyeonggi", name: "경기도", nameEn: "Gyeonggi-do", nameJa: "京畿道", nameZh: "京畿道",
    districts: [
      { name: "의정부시", nameEn: "Uijeongbu-si", nameJa: "議政府市", nameZh: "议政府市", nameZhTW: "議政府市", dongs: ["의정부"] },
      { name: "수원시", nameEn: "Suwon-si", nameJa: "水原市", nameZh: "水原市", nameZhTW: "水原市", dongs: ["수원"] },
      { name: "안성시", nameEn: "Anseong-si", nameJa: "安城市", nameZh: "安城市", nameZhTW: "安城市", dongs: ["안성"] },
    ] },
  { key: "gangwon", name: "강원도", nameEn: "Gangwon-do", nameJa: "江原道", nameZh: "江原道",
    districts: [
      { name: "속초시", nameEn: "Sokcho-si", nameJa: "束草市", nameZh: "束草市", nameZhTW: "束草市", dongs: ["속초"] },
      { name: "강릉시", nameEn: "Gangneung-si", nameJa: "江陵市", nameZh: "江陵市", nameZhTW: "江陵市", dongs: ["강릉"] },
    ] },
  { key: "chungbuk", name: "충청북도", nameEn: "Chungcheongbuk-do", nameJa: "忠清北道", nameZh: "忠清北道",
    districts: [
      { name: "단양군", nameEn: "Danyang-gun", nameJa: "丹陽郡", nameZh: "丹阳郡", nameZhTW: "丹陽郡", dongs: ["단양"] },
    ] },
  { key: "chungnam", name: "충청남도", nameEn: "Chungcheongnam-do", nameJa: "忠清南道", nameZh: "忠清南道",
    districts: [
      { name: "천안시", nameEn: "Cheonan-si", nameJa: "天安市", nameZh: "天安市", nameZhTW: "天安市", dongs: ["병천"] },
    ] },
  { key: "jeonbuk", name: "전라북도", nameEn: "Jeollabuk-do", nameJa: "全羅北道", nameZh: "全罗北道",
    districts: [
      { name: "전주시", nameEn: "Jeonju-si", nameJa: "全州市", nameZh: "全州市", nameZhTW: "全州市", dongs: ["전주"] },
      { name: "군산시", nameEn: "Gunsan-si", nameJa: "群山市", nameZh: "群山市", nameZhTW: "群山市", dongs: ["군산"] },
    ] },
  { key: "jeonnam", name: "전라남도", nameEn: "Jeollanam-do", nameJa: "全羅南道", nameZh: "全罗南道",
    districts: [
      { name: "목포시", nameEn: "Mokpo-si", nameJa: "木浦市", nameZh: "木浦市", nameZhTW: "木浦市", dongs: ["목포"] },
      { name: "담양군", nameEn: "Damyang-gun", nameJa: "潭陽郡", nameZh: "潭阳郡", nameZhTW: "潭陽郡", dongs: ["담양"] },
      { name: "여수시", nameEn: "Yeosu-si", nameJa: "麗水市", nameZh: "丽水市", nameZhTW: "麗水市", dongs: ["여수"] },
    ] },
  { key: "gyeongbuk", name: "경상북도", nameEn: "Gyeongsangbuk-do", nameJa: "慶尚北道", nameZh: "庆尚北道",
    districts: [
      { name: "경주시", nameEn: "Gyeongju-si", nameJa: "慶州市", nameZh: "庆州市", nameZhTW: "慶州市", dongs: ["경주"] },
      { name: "안동시", nameEn: "Andong-si", nameJa: "安東市", nameZh: "安东市", nameZhTW: "安東市", dongs: ["안동"] },
      { name: "포항시", nameEn: "Pohang-si", nameJa: "浦項市", nameZh: "浦项市", nameZhTW: "浦項市", dongs: ["구룡포"] },
    ] },
  { key: "gyeongnam", name: "경상남도", nameEn: "Gyeongsangnam-do", nameJa: "慶尚南道", nameZh: "庆尚南道",
    districts: [
      { name: "통영시", nameEn: "Tongyeong-si", nameJa: "統営市", nameZh: "统营市", nameZhTW: "統營市", dongs: ["통영"] },
      { name: "진주시", nameEn: "Jinju-si", nameJa: "晋州市", nameZh: "晋州市", nameZhTW: "晉州市", dongs: ["진주"] },
    ] },
  { key: "jeju", name: "제주도", nameEn: "Jeju", nameJa: "済州島", nameZh: "济州岛",
    districts: [
      { name: "제주시", nameEn: "Jeju-si", nameJa: "済州市", nameZh: "济州市", nameZhTW: "濟州市", dongs: ["제주시"] },
    ] },
];
// 활성화된 모든 동 목록 (내위치 감지 등에 사용) — 트리에서 자동 생성
const REGIONS = REGION_TREE.flatMap((c) => c.districts.flatMap((d) => d.dongs));
// 시·도/구 이름을 현재 언어로 (일·중은 한자, 그 외는 영문 로마자)
function areaLabel(area, lang) {
  if (lang === "ko") return area.name;
  if (lang === "ja") return area.nameJa || area.nameEn;
  if (lang === "zh") return area.nameZh || area.nameEn;
  if (lang === "zhTW") return area.nameZhTW || area.nameZh || area.nameEn;
  return area.nameEn;
}
// 데이터가 아직 없는 지역의 안내 문구
const COMING_SOON = {
  ko: "준비 중", en: "Coming soon", ja: "準備中", zh: "筹备中", zhTW: "籌備中",
  es: "Próximamente", fr: "Bientôt", de: "Bald verfügbar",
  vi: "Sắp ra mắt", th: "เร็ว ๆ นี้", ru: "Скоро", id: "Segera hadir",
};

// 음식/디저트 분류 탭. 이모지가 언어와 무관하게 뜻을 전달해 외국인도 바로 알아본다.
// 카테고리(음식/디저트/비건)는 식당마다 하나씩, 테마(전통한식·찻집 등)는
// themes: ["hansik", ...] 배열로 여러 개 붙일 수 있다. 탭에서는 둘 다 걸러진다.
const CATEGORIES = [
  { key: "all", emoji: "" },
  { key: "food", emoji: "🍜" },
  { key: "dessert", emoji: "🍰" },
  { key: "market", emoji: "🏮" },
  { key: "vegan", emoji: "🌿" },
  { key: "hansik", emoji: "🏺" },
  { key: "tea", emoji: "🍵" },
  { key: "rooftop", emoji: "🌃" },
  { key: "kpop", emoji: "🎤" },
  { key: "film", emoji: "🎬" },
];
const CATEGORY_LABELS = {
  ko: { all: "전체", food: "음식", dessert: "디저트·카페", market: "전통시장", vegan: "비건", hansik: "전통한식", tea: "전통차", rooftop: "루프탑 야경", kpop: "아이돌 단골", film: "촬영지" },
  en: { all: "All", food: "Food", dessert: "Dessert & Cafe", market: "Markets", vegan: "Vegan", hansik: "Traditional", tea: "Tea House", rooftop: "Rooftop", kpop: "K-pop Spots", film: "Filming Spots" },
  ja: { all: "すべて", food: "食事", dessert: "デザート・カフェ", market: "伝統市場", vegan: "ビーガン", hansik: "伝統韓食", tea: "伝統茶", rooftop: "ルーフトップ", kpop: "アイドル行きつけ", film: "ロケ地" },
  zh: { all: "全部", food: "美食", dessert: "甜点·咖啡", market: "传统市场", vegan: "纯素", hansik: "传统韩餐", tea: "传统茶", rooftop: "屋顶夜景", kpop: "爱豆常去", film: "影视取景地" },
  zhTW: { all: "全部", food: "美食", dessert: "甜點·咖啡", market: "傳統市場", vegan: "純素", hansik: "傳統韓餐", tea: "傳統茶", rooftop: "屋頂夜景", kpop: "愛豆常去", film: "影視取景地" },
  es: { all: "Todo", food: "Comida", dessert: "Postres y café", market: "Mercados", vegan: "Vegano", hansik: "Tradicional", tea: "Té coreano", rooftop: "Azotea", kpop: "Sitios K-pop", film: "Locaciones" },
  fr: { all: "Tout", food: "Plats", dessert: "Desserts & café", market: "Marchés", vegan: "Végane", hansik: "Traditionnel", tea: "Thé coréen", rooftop: "Rooftop", kpop: "Adresses K-pop", film: "Lieux de tournage" },
  de: { all: "Alle", food: "Essen", dessert: "Dessert & Café", market: "Märkte", vegan: "Vegan", hansik: "Traditionell", tea: "Teehaus", rooftop: "Rooftop", kpop: "K-pop-Spots", film: "Drehorte" },
  vi: { all: "Tất cả", food: "Món ăn", dessert: "Tráng miệng & cà phê", market: "Chợ truyền thống", vegan: "Thuần chay", hansik: "Truyền thống", tea: "Trà truyền thống", rooftop: "Sân thượng", kpop: "Quán idol hay ghé", film: "Bối cảnh phim" },
  th: { all: "ทั้งหมด", food: "อาหาร", dessert: "ของหวาน & คาเฟ่", market: "ตลาดดั้งเดิม", vegan: "วีแกน", hansik: "อาหารดั้งเดิม", tea: "ชาเกาหลี", rooftop: "รูฟท็อป", kpop: "ร้านโปรดไอดอล", film: "โลเคชั่นถ่ายทำ" },
  ru: { all: "Все", food: "Еда", dessert: "Десерты и кофе", market: "Рынки", vegan: "Веган", hansik: "Традиционная", tea: "Чайная", rooftop: "Терраса", kpop: "K-pop места", film: "Места съёмок" },
  id: { all: "Semua", food: "Makanan", dessert: "Dessert & kafe", market: "Pasar tradisional", vegan: "Vegan", hansik: "Tradisional", tea: "Teh tradisional", rooftop: "Rooftop", kpop: "Langganan idol", film: "Lokasi syuting" },
};
function categoryLabel(key, lang) {
  const tbl = CATEGORY_LABELS[lang] || CATEGORY_LABELS.en;
  return tbl[key] || CATEGORY_LABELS.en[key];
}

// 혼밥 여행객용 "1인분 가능" 배지와 예약 안내 제목 — 12개 언어
const SOLO_LABELS = {
  ko: "1인분 가능", en: "Solo dining OK", ja: "1人前OK", zh: "可点单人份", zhTW: "可點單人份",
  es: "Ración individual", fr: "Portion solo OK", de: "Einzelportion OK",
  vi: "Có phần 1 người", th: "สั่ง 1 ที่ได้", ru: "Порция на одного", id: "Porsi 1 orang",
};
const BOOKING_LABELS = {
  ko: "예약 안내", en: "Reservation", ja: "予約案内", zh: "预约信息", zhTW: "預約資訊",
  es: "Reservas", fr: "Réservation", de: "Reservierung",
  vi: "Đặt chỗ", th: "การจอง", ru: "Бронирование", id: "Reservasi",
};
function soloLabel(lang) { return SOLO_LABELS[lang] || SOLO_LABELS.en; }
function bookingLabel(lang) { return BOOKING_LABELS[lang] || BOOKING_LABELS.en; }

// 메뉴 사진·가격은 저작권 때문에 직접 싣지 않고, 그 가게의 네이버 페이지로 안내한다
const MENU_NAVER_LABELS = {
  ko: "메뉴 사진·가격 네이버에서 보기",
  en: "See menu photos & prices on Naver",
  ja: "メニュー写真・価格をNAVERで見る",
  zh: "在Naver查看菜单照片和价格",
  zhTW: "在Naver查看菜單照片和價格",
  es: "Ver fotos y precios del menú en Naver",
  fr: "Voir photos et prix du menu sur Naver",
  de: "Menüfotos & Preise auf Naver ansehen",
  vi: "Xem ảnh & giá menu trên Naver",
  th: "ดูรูปเมนูและราคาบน Naver",
  ru: "Фото меню и цены на Naver",
  id: "Lihat foto & harga menu di Naver",
};
function menuNaverLabel(lang) { return MENU_NAVER_LABELS[lang] || MENU_NAVER_LABELS.en; }

// 전통시장 결제·이용 안내 (한국인·외국인 모두에게 유용). 시장(category:"market")에만 표시.
const MARKET_GUIDE = {
  ko: { title: "시장 결제·이용 안내", tips: [
    "💵 소액·노점은 현금이 편해요 — 카드가 안 되는 가게도 있어요",
    "💳 카드·카카오페이 등 QR 결제가 되는 가게도 점점 늘고 있어요",
    "🎟️ 온누리상품권(모바일·카드형)으로 전통시장에서 할인 구매·결제 가능",
    "🏧 현금이 없으면 시장 입구나 주변 편의점 ATM을 이용하세요",
    "🪙 일부 시장은 현금을 엽전·토큰으로 바꿔 쓰기도 해요 (예: 통인시장 엽전도시락)",
    "🏦 지역화폐(부산 동백전·대전 온통대전 등)를 충전해 쓰면 시장에서 캐시백·할인을 받아요",
  ] },
  en: { title: "Paying at the market", tips: [
    "💵 Bring cash for small stalls — some vendors don't take cards",
    "💳 More shops now accept cards and QR pay (KakaoPay, etc.)",
    "🎟️ Onnuri gift certificates (app/card) give discounts at traditional markets",
    "🏧 No cash? Use ATMs at the market entrance or nearby convenience stores",
    "🪙 Some markets swap cash for tokens ('yeopjeon' coins) — e.g., Tongin Market's token lunchbox",
    "🏦 Regional currency cards/apps (e.g., Busan Dongbaekjeon) give cashback at local markets",
  ] },
  ja: { title: "市場での支払い案内", tips: [
    "💵 屋台や少額は現金が便利 — カード不可の店もあります",
    "💳 カードやQR決済(カカオペイ等)対応の店も増えています",
    "🎟️ オンヌリ商品券(アプリ・カード式)で伝統市場をお得に利用",
    "🏧 現金がなければ市場入口や近くのコンビニATMを利用",
    "🪙 現金を「葉銭」トークンに替えて使う市場もあります(例:通仁市場の葉銭弁当)",
    "🏦 地域通貨(釜山トンベクチョン等)をチャージすると市場でキャッシュバック・割引",
  ] },
  zh: { title: "市场支付·使用指南", tips: [
    "💵 小摊和小额建议用现金 — 有些摊位不收卡",
    "💳 越来越多店铺支持刷卡和二维码支付(KakaoPay等)",
    "🎟️ Onnuri商品券(App/卡)可在传统市场折扣消费",
    "🏧 没现金时可用市场入口或附近便利店的ATM",
    "🪙 有些市场把现金换成代币'叶钱'使用(如通仁市场的代币便当)",
    "🏦 地方货币(如釜山冬柏电子钱包)充值后在市场可享返现·折扣",
  ] },
  zhTW: { title: "市場支付·使用指南", tips: [
    "💵 小攤與小額建議用現金 — 有些攤位不收卡",
    "💳 越來越多店家支援刷卡與QR支付(KakaoPay等)",
    "🎟️ Onnuri商品券(App/卡)可在傳統市場折扣消費",
    "🏧 沒現金時可用市場入口或附近便利商店的ATM",
    "🪙 有些市場把現金換成代幣「葉錢」使用(如通仁市場的代幣便當)",
    "🏦 地方貨幣(如釜山冬柏電子錢包)儲值後在市場可享回饋·折扣",
  ] },
  es: { title: "Pagar en el mercado", tips: [
    "💵 Lleva efectivo para los puestos pequeños; algunos no aceptan tarjeta",
    "💳 Cada vez más tiendas aceptan tarjeta y pago QR (KakaoPay, etc.)",
    "🎟️ Los vales Onnuri (app/tarjeta) dan descuentos en mercados tradicionales",
    "🏧 ¿Sin efectivo? Usa cajeros en la entrada o tiendas cercanas",
    "🪙 Algunos mercados cambian efectivo por fichas ('yeopjeon') — p. ej., el mercado Tongin",
    "🏦 Monedas locales (p. ej., Dongbaekjeon de Busan) dan reembolso en los mercados",
  ] },
  fr: { title: "Payer au marché", tips: [
    "💵 Prévoyez du liquide pour les petits stands ; certains refusent la carte",
    "💳 De plus en plus de boutiques acceptent carte et paiement QR (KakaoPay…)",
    "🎟️ Les bons Onnuri (appli/carte) offrent des réductions dans les marchés",
    "🏧 Pas de liquide ? Distributeurs à l'entrée ou en supérette proche",
    "🪙 Certains marchés échangent l'argent contre des jetons ('yeopjeon') — ex. marché Tongin",
    "🏦 Les monnaies locales (ex. Dongbaekjeon de Busan) offrent du cashback sur les marchés",
  ] },
  de: { title: "Bezahlen auf dem Markt", tips: [
    "💵 Bargeld für kleine Stände mitnehmen – manche nehmen keine Karte",
    "💳 Immer mehr Läden akzeptieren Karte und QR-Zahlung (KakaoPay usw.)",
    "🎟️ Onnuri-Gutscheine (App/Karte) bieten Rabatte auf traditionellen Märkten",
    "🏧 Kein Bargeld? Geldautomaten am Eingang oder im nahen Kiosk",
    "🪙 Manche Märkte tauschen Bargeld gegen 'Yeopjeon'-Münzen (z. B. Tongin-Markt)",
    "🏦 Regionalwährungen (z. B. Busan Dongbaekjeon) geben Cashback auf Märkten",
  ] },
  vi: { title: "Thanh toán ở chợ", tips: [
    "💵 Mang tiền mặt cho quầy nhỏ — vài nơi không nhận thẻ",
    "💳 Ngày càng nhiều cửa hàng nhận thẻ và QR (KakaoPay…)",
    "🎟️ Phiếu Onnuri (app/thẻ) được giảm giá ở chợ truyền thống",
    "🏧 Hết tiền mặt? Dùng ATM ở cổng chợ hoặc cửa hàng tiện lợi gần đó",
    "🪙 Vài chợ đổi tiền mặt lấy xu token ('yeopjeon') — vd: chợ Tongin",
    "🏦 Tiền địa phương (vd: Dongbaekjeon Busan) nạp vào được hoàn tiền tại chợ",
  ] },
  th: { title: "การชำระเงินในตลาด", tips: [
    "💵 พกเงินสดสำหรับแผงเล็ก — บางร้านไม่รับบัตร",
    "💳 ร้านค้ารับบัตรและ QR (KakaoPay ฯลฯ) มากขึ้น",
    "🎟️ คูปอง Onnuri (แอป/บัตร) ลดราคาในตลาดดั้งเดิม",
    "🏧 ไม่มีเงินสด? ใช้ ATM ที่ทางเข้าตลาดหรือร้านสะดวกซื้อใกล้ๆ",
    "🪙 บางตลาดแลกเงินสดเป็นเหรียญโทเคน ('ยอบจอน') — เช่น ตลาดทงอิน",
    "🏦 เงินท้องถิ่น (เช่น Dongbaekjeon ปูซาน) เติมแล้วได้เงินคืนที่ตลาด",
  ] },
  ru: { title: "Оплата на рынке", tips: [
    "💵 Берите наличные для мелких лавок — карту принимают не везде",
    "💳 Всё больше лавок принимают карты и QR-оплату (KakaoPay и др.)",
    "🎟️ Сертификаты Onnuri (прил./карта) дают скидки на традиционных рынках",
    "🏧 Нет наличных? Банкоматы у входа или в ближайшем магазине",
    "🪙 На некоторых рынках наличные меняют на жетоны ('ёпчон') — напр., рынок Тонин",
    "🏦 Местные валюты (напр., Dongbaekjeon в Пусане) дают кэшбэк на рынках",
  ] },
  id: { title: "Pembayaran di pasar", tips: [
    "💵 Bawa uang tunai untuk kios kecil — sebagian tak menerima kartu",
    "💳 Makin banyak toko menerima kartu dan QR (KakaoPay, dll.)",
    "🎟️ Kupon Onnuri (app/kartu) memberi diskon di pasar tradisional",
    "🏧 Tak ada tunai? Pakai ATM di pintu masuk atau minimarket terdekat",
    "🪙 Beberapa pasar menukar tunai dengan token ('yeopjeon') — mis. Pasar Tongin",
    "🏦 Mata uang lokal (mis. Dongbaekjeon Busan) beri cashback di pasar",
  ] },
};
function marketGuide(lang) { return MARKET_GUIDE[lang] || MARKET_GUIDE.en; }

// 매운맛 강도 (spice: 1~3) — 외국인에게 생소하니 단계와 기준점을 함께 보여준다
const SPICE_LABELS = {
  ko: ["", "약간 매움", "매움", "아주 매움"],
  en: ["", "Mildly spicy", "Spicy", "Very spicy"],
  ja: ["", "ピリ辛", "辛い", "激辛"],
  zh: ["", "微辣", "中辣", "特辣"],
  zhTW: ["", "微辣", "中辣", "特辣"],
  es: ["", "Poco picante", "Picante", "Muy picante"],
  fr: ["", "Peu épicé", "Épicé", "Très épicé"],
  de: ["", "Leicht scharf", "Scharf", "Sehr scharf"],
  vi: ["", "Hơi cay", "Cay", "Rất cay"],
  th: ["", "เผ็ดน้อย", "เผ็ด", "เผ็ดมาก"],
  ru: ["", "Слегка остро", "Остро", "Очень остро"],
  id: ["", "Sedikit pedas", "Pedas", "Sangat pedas"],
};
const SPICE_HINTS = {
  ko: "기준: 🌶️ 순한 편 · 🌶️🌶️ 신라면 정도 · 🌶️🌶️🌶️ 불닭 수준",
  en: "Scale: 🌶️ mild kick · 🌶️🌶️ like Shin Ramyun · 🌶️🌶️🌶️ fire-noodle level",
  ja: "目安: 🌶️ 控えめ · 🌶️🌶️ 辛ラーメン程度 · 🌶️🌶️🌶️ プルダック級",
  zh: "参考: 🌶️ 微辣 · 🌶️🌶️ 辛拉面程度 · 🌶️🌶️🌶️ 火鸡面级别",
  zhTW: "參考: 🌶️ 微辣 · 🌶️🌶️ 辛拉麵程度 · 🌶️🌶️🌶️ 火雞麵級別",
  es: "Guía: 🌶️ suave · 🌶️🌶️ como Shin Ramyun · 🌶️🌶️🌶️ nivel fideos de fuego",
  fr: "Repère : 🌶️ léger · 🌶️🌶️ niveau Shin Ramyun · 🌶️🌶️🌶️ niveau nouilles de feu",
  de: "Skala: 🌶️ mild · 🌶️🌶️ wie Shin Ramyun · 🌶️🌶️🌶️ Feuernudel-Level",
  vi: "Thang: 🌶️ cay nhẹ · 🌶️🌶️ cỡ mì Shin · 🌶️🌶️🌶️ cỡ mì Buldak",
  th: "ระดับ: 🌶️ เผ็ดน้อย · 🌶️🌶️ ประมาณชินราเมียน · 🌶️🌶️🌶️ ระดับมาม่าเผ็ดไฟ",
  ru: "Шкала: 🌶️ слегка · 🌶️🌶️ как Shin Ramyun · 🌶️🌶️🌶️ уровень огненной лапши",
  id: "Skala: 🌶️ ringan · 🌶️🌶️ setara Shin Ramyun · 🌶️🌶️🌶️ level mi Buldak",
};
function spiceLabel(level, lang) {
  const tbl = SPICE_LABELS[lang] || SPICE_LABELS.en;
  return tbl[level] || SPICE_LABELS.en[level] || "";
}
function spiceHint(lang) { return SPICE_HINTS[lang] || SPICE_HINTS.en; }

// "더 보기 / 접기" — 긴 글은 기본으로 접어두고 필요한 사람만 펼쳐 보게 (12개 언어)
const MORE_LABELS = {
  ko: "더 보기", en: "Read more", ja: "もっと見る", zh: "查看更多", zhTW: "查看更多",
  es: "Ver más", fr: "Voir plus", de: "Mehr anzeigen",
  vi: "Xem thêm", th: "ดูเพิ่มเติม", ru: "Показать ещё", id: "Selengkapnya",
};
const LESS_LABELS = {
  ko: "접기", en: "Show less", ja: "閉じる", zh: "收起", zhTW: "收起",
  es: "Ver menos", fr: "Voir moins", de: "Weniger",
  vi: "Thu gọn", th: "ย่อ", ru: "Свернуть", id: "Ciutkan",
};
function moreLabel(lang) { return MORE_LABELS[lang] || MORE_LABELS.en; }
function lessLabel(lang) { return LESS_LABELS[lang] || LESS_LABELS.en; }

// ✈️ 공항 도착 가이드 — 헤더의 ✈️ 버튼으로 여는 전체화면 안내.
// 버튼·제목 라벨은 12개 언어, 상세 내용은 한/영/일/중 작성 + 영어 폴백(앱의 긴 내용 처리 방식과 동일).
const ARRIVAL_LABELS = {
  ko: "도착 가이드", en: "Arrival Guide", ja: "到着ガイド", zh: "到达指南", zhTW: "抵達指南",
  es: "Guía de llegada", fr: "Guide d'arrivée", de: "Ankunfts-Guide",
  vi: "Hướng dẫn đến nơi", th: "คู่มือเมื่อมาถึง", ru: "Гид по прилёту", id: "Panduan tiba",
};
function arrivalLabel(lang) { return ARRIVAL_LABELS[lang] || ARRIVAL_LABELS.en; }

// 섹션마다 붙는 유튜브 설명 영상 링크 라벨 (12개 언어). 실제 링크는 각 섹션의 videoQuery로
// 유튜브 검색 결과 페이지를 열어, 특정 영상이 삭제돼도 항상 관련 최신 영상이 나오게 한다.
const VIDEO_LABELS = {
  ko: "관련 설명 영상 보기", en: "Watch a video guide", ja: "解説動画を見る", zh: "观看讲解视频", zhTW: "觀看講解影片",
  es: "Ver un vídeo guía", fr: "Voir une vidéo guide", de: "Video-Anleitung ansehen",
  vi: "Xem video hướng dẫn", th: "ดูวิดีโอแนะนำ", ru: "Смотреть видео-гид", id: "Tonton video panduan",
};
function videoLabel(lang) { return VIDEO_LABELS[lang] || VIDEO_LABELS.en; }
function youtubeSearchUrl(query) { return "https://www.youtube.com/results?search_query=" + encodeURIComponent(query); }

// 각 섹션: 큰 이모지(icon) + 제목(title) + 한 줄 요약(summary)은 항상 보이고,
// 자세한 내용(details)·설명 영상(videoQuery)은 눌렀을 때만 펼쳐진다 — 글이 길어 생기는 피로감을 줄임.
const ARRIVAL_GUIDE = {
  ko: {
    title: "공항 도착 가이드",
    intro: "한국에 막 도착했나요? 공항에서 바로 필요한 것만 모았어요. 각 항목을 누르면 자세한 내용과 설명 영상이 열려요.",
    sections: [
      { icon: "🚆", title: "공항에서 시내로", summary: "공항철도(AREX)가 가장 쉽고 저렴해요", videoQuery: "인천공항 공항철도 서울역 가는법", details: [
        "인천공항 → 서울역: 공항철도(AREX) 일반열차 약 60분(₩4,150), 직통열차 약 45분(₩11,000)",
        "표지판의 기차 그림과 파란 화살표를 따라 지하 1층 교통센터로 내려가면 돼요",
        "일반열차는 지하철처럼 중간역에 서고 환승 가능, 직통열차는 서울역까지 논스톱",
        "짐이 많거나 밤늦게 도착하면 공항 리무진 버스나 택시(카카오 T)도 편해요",
      ] },
      { icon: "💳", title: "교통카드 사기·충전 (T-money)", summary: "카드 한 장으로 지하철·버스·편의점까지", videoQuery: "티머니 카드 사용법 충전 방법", details: [
        "구입 장소: 공항·지하철역 자판기 또는 편의점(GS25·CU·세븐일레븐·이마트24). 카드값 약 2,500~4,000원",
        "충전 장소: 편의점 계산대에서 '충전(charge)'이라고 말하거나, 지하철역의 파란 충전 기계 이용",
        "충전은 현금만 되는 곳이 많아요 — 1만원 단위로 넣으면 편해요",
        "지하철·버스 탈 때 단말기에 카드를 대면(태그) 요금이 자동으로 빠져요",
        "떠날 때 남은 잔액은 편의점에서 환불 가능(수수료 약 500원)",
      ] },
      { icon: "📱", title: "인터넷 (유심·eSIM·와이파이)", summary: "공항에서 유심이나 eSIM을 바로 개통", videoQuery: "한국 여행 유심 eSIM 추천 개통", details: [
        "공항 도착층 통신사 부스(SKT·KT·LG U+)에서 여행용 유심(SIM) 구입·개통 — 여권 필요",
        "최신 폰이면 eSIM을 도착 전 온라인으로 미리 사두면 줄 안 서서 편해요",
        "요금은 기간·데이터량에 따라 달라요(예: 5일 무제한). 부스에서 비교해 고르세요",
        "공항·지하철·카페엔 무료 와이파이가 많지만, 지도·번역·택시 앱을 쓰려면 데이터가 있는 게 좋아요",
      ] },
      { icon: "💵", title: "돈 (환전·카드·ATM)", summary: "카드가 잘 되지만 약간의 현금도 유용", videoQuery: "한국 여행 환전 방법 카드 ATM", details: [
        "대부분의 식당·상점·택시에서 해외 카드(Visa·Mastercard)가 잘 됩니다",
        "환전은 공항보다 시내(명동 등) 사설 환전소가 환율이 더 좋은 편이에요",
        "전통시장·노점·작은 가게에서는 현금이 필요할 수 있어요",
        "'Global ATM' 표시가 있는 기계(편의점·은행)에서 해외 카드로 원화를 뽑을 수 있어요",
      ] },
      { icon: "🗺️", title: "꼭 깔아야 할 앱 (로그인 안내 포함)", summary: "지도·번역·택시 3가지면 충분해요", videoQuery: "카카오택시 외국인 사용법 가입", details: [
        "🗺️ 네이버 지도 / 카카오맵 — 한국은 구글 지도가 부정확해요. 이 앱들이 정확합니다. 네이버 지도는 로그인 없이 검색·길찾기를 바로 쓸 수 있어요",
        "💬 파파고(Papago) — 사진·음성·실시간 번역. 메뉴판을 찍으면 바로 번역돼요(로그인 불필요)",
        "🚕 카카오 T — 택시 부르기. 회원가입이 필요하고, 앱에서 국가번호를 골라 '해외 전화번호'로 문자(SMS) 인증할 수 있어요(영어 지원)",
        "⚠️ 카카오 T: 해외번호는 승인에 며칠 걸릴 수 있어 한국 도착 전에 미리 가입해 두는 걸 추천. 인증 문자를 받으려면 데이터·와이파이가 켜져 있어야 해요",
      ] },
    ],
  },
  en: {
    title: "Airport Arrival Guide",
    intro: "Just landed in Korea? Here's only what you need right at the airport. Tap any item for the details and a video guide.",
    sections: [
      { icon: "🚆", title: "From the airport to the city", summary: "The Airport Railroad (AREX) is easiest & cheapest", videoQuery: "Incheon airport to Seoul AREX train guide", details: [
        "Incheon Airport → Seoul Station: AREX all-stop train ~60 min (₩4,150), express ~45 min (₩11,000)",
        "Follow the train icon and blue arrows down to the Transportation Center (B1)",
        "The all-stop train works like a subway (stops en route, transfers OK); the express runs non-stop to Seoul Station",
        "With lots of luggage or a late arrival, an airport limousine bus or taxi (Kakao T) is also easy",
      ] },
      { icon: "💳", title: "Buy & top up a transit card (T-money)", summary: "One card for subway, bus, even convenience stores", videoQuery: "Korea T-money card how to use and charge", details: [
        "Where to buy: vending machines at the airport/stations, or convenience stores (GS25·CU·7-Eleven·emart24). Card costs about ₩2,500–4,000",
        "Where to top up: say 'charge' at a convenience-store counter, or use the blue top-up machines in subway stations",
        "Top-ups are usually cash only — adding ₩10,000 at a time is convenient",
        "Tap the card on the reader when boarding subway/bus and the fare is deducted automatically",
        "When you leave, refund the remaining balance at a convenience store (about ₩500 fee)",
      ] },
      { icon: "📱", title: "Internet (SIM · eSIM · Wi-Fi)", summary: "Activate a SIM or eSIM right at the airport", videoQuery: "Korea travel SIM card eSIM airport guide", details: [
        "Buy and activate a travel SIM at a carrier booth (SKT·KT·LG U+) on the arrivals floor — bring your passport",
        "On a recent phone, buying an eSIM online before you land saves you the queue",
        "Prices depend on days and data (e.g., 5-day unlimited). Compare options at the booth",
        "Airports, subways and cafés have lots of free Wi-Fi, but mobile data helps for map, translation and taxi apps",
      ] },
      { icon: "💵", title: "Money (exchange · cards · ATM)", summary: "Cards work well, but a little cash is handy", videoQuery: "Korea travel money exchange card ATM guide", details: [
        "Most restaurants, shops and taxis accept foreign cards (Visa·Mastercard)",
        "Private exchange shops downtown (e.g., Myeongdong) usually give better rates than the airport",
        "Traditional markets, street stalls and small shops may need cash",
        "Withdraw Korean won with a foreign card at machines marked 'Global ATM' (in stores & banks)",
      ] },
      { icon: "🗺️", title: "Apps to install (with login tips)", summary: "Maps, translation and taxi — three is enough", videoQuery: "Kakao T taxi app for foreigners how to sign up", details: [
        "🗺️ Naver Map / KakaoMap — Google Maps is inaccurate in Korea; these are the accurate ones. Naver Map works for search & directions without any login",
        "💬 Papago — photo, voice and live translation. Snap a menu and it translates instantly (no login needed)",
        "🚕 Kakao T — to call a taxi you must sign up; you can verify with a foreign phone number by choosing your country code and getting an SMS code (English supported)",
        "⚠️ Kakao T: with a foreign number, approval can take a few days, so sign up before you arrive. Keep data/Wi-Fi on to receive the verification SMS",
      ] },
    ],
  },
  ja: {
    title: "空港到着ガイド",
    intro: "韓国に着いたばかりですか?空港ですぐ必要なものだけまとめました。各項目をタップすると詳細と解説動画が開きます。",
    sections: [
      { icon: "🚆", title: "空港から市内へ", summary: "空港鉄道(AREX)が一番簡単で安いです", videoQuery: "仁川空港 ソウル 空港鉄道 行き方", details: [
        "仁川空港 → ソウル駅:空港鉄道(AREX)一般列車 約60分(₩4,150)、直通列車 約45分(₩11,000)",
        "案内板の列車マークと青い矢印に従って地下1階の交通センターへ",
        "一般列車は地下鉄のように途中駅に停まり乗換可、直通列車はソウル駅までノンストップ",
        "荷物が多い・深夜到着なら空港リムジンバスやタクシー(Kakao T)も便利",
      ] },
      { icon: "💳", title: "交通カードの購入・チャージ(T-money)", summary: "1枚で地下鉄・バス・コンビニまで", videoQuery: "韓国 T-money カード 使い方 チャージ", details: [
        "購入場所:空港・駅の自販機、またはコンビニ(GS25・CU・セブン・emart24)。カード代 約2,500~4,000ウォン",
        "チャージ場所:コンビニのレジで「チャージ(charge)」と伝える、または駅の青いチャージ機を利用",
        "チャージは現金のみの所が多い — 1万ウォン単位が便利",
        "地下鉄・バス乗車時に読み取り機へタッチすると自動で運賃が引かれます",
        "帰国時、残額はコンビニで払い戻し可(手数料 約500ウォン)",
      ] },
      { icon: "📱", title: "ネット(SIM・eSIM・Wi-Fi)", summary: "空港でSIMやeSIMをすぐ開通", videoQuery: "韓国 旅行 SIM eSIM 開通", details: [
        "空港到着階の通信会社ブース(SKT・KT・LG U+)で旅行用SIMを購入・開通 — パスポート必要",
        "最新のスマホならeSIMを到着前にオンライン購入すると行列を回避できます",
        "料金は日数・データ量で変わります(例:5日間無制限)。ブースで比較を",
        "空港・地下鉄・カフェは無料Wi-Fiが多いですが、地図・翻訳・タクシーアプリにはデータがあると安心",
      ] },
      { icon: "💵", title: "お金(両替・カード・ATM)", summary: "カードがよく使えますが現金も少し便利", videoQuery: "韓国 旅行 両替 カード ATM", details: [
        "ほとんどの飲食店・店・タクシーで海外カード(Visa・Mastercard)が使えます",
        "両替は空港より市内(明洞など)の両替所の方がレートが良い傾向",
        "伝統市場・屋台・小さな店では現金が必要な場合があります",
        "「Global ATM」表示の機械(コンビニ・銀行)で海外カードからウォンを引き出せます",
      ] },
      { icon: "🗺️", title: "入れておくアプリ(ログイン案内あり)", summary: "地図・翻訳・タクシーの3つで十分", videoQuery: "カカオタクシー 外国人 使い方 登録", details: [
        "🗺️ NAVERマップ / カカオマップ — 韓国ではGoogleマップは不正確。この2つが正確です。NAVERマップはログインなしで検索・経路検索が可能",
        "💬 パパゴ(Papago) — 写真・音声・リアルタイム翻訳。メニューを撮ればすぐ翻訳(ログイン不要)",
        "🚕 カカオ T — タクシー配車には会員登録が必要。アプリで国番号を選び「海外の電話番号」でSMS認証できます(英語対応)",
        "⚠️ カカオ T:海外番号は承認に数日かかることがあるため、韓国到着前の登録がおすすめ。認証SMS受信にはデータ・Wi-Fiが必要です",
      ] },
    ],
  },
  zh: {
    title: "机场到达指南",
    intro: "刚到韩国吗?这里只汇总了在机场马上会用到的信息。点击每一项可展开详细内容和讲解视频。",
    sections: [
      { icon: "🚆", title: "从机场到市区", summary: "机场铁路(AREX)最简单也最便宜", videoQuery: "仁川机场 到 首尔 机场铁路 乘坐", details: [
        "仁川机场 → 首尔站:机场铁路(AREX)普通列车约60分钟(₩4,150),直通列车约45分钟(₩11,000)",
        "跟着指示牌上的列车图标和蓝色箭头下到地下1层交通中心",
        "普通列车像地铁一样中途停靠、可换乘;直通列车直达首尔站不停站",
        "行李多或深夜到达,机场大巴或出租车(Kakao T)也很方便",
      ] },
      { icon: "💳", title: "购买·充值交通卡(T-money)", summary: "一张卡搞定地铁·公交·便利店", videoQuery: "韩国 T-money 交通卡 充值 使用", details: [
        "购买地点:机场·地铁站自助机,或便利店(GS25·CU·7-Eleven·emart24)。卡费约2,500~4,000韩元",
        "充值地点:在便利店收银台说「充值(charge)」,或使用地铁站蓝色充值机",
        "充值多为只收现金 — 每次充1万韩元较方便",
        "乘地铁·公交时把卡贴近读卡器,车费自动扣除",
        "离开时余额可在便利店退款(手续费约500韩元)",
      ] },
      { icon: "📱", title: "上网(SIM·eSIM·WiFi)", summary: "在机场即可开通SIM或eSIM", videoQuery: "韩国 旅行 SIM eSIM 开通", details: [
        "在机场到达层的运营商柜台(SKT·KT·LG U+)购买并开通旅行SIM卡 — 需要护照",
        "较新的手机可在到达前网上先买好eSIM,免排队",
        "价格按天数·流量不同(如5天无限量)。可在柜台比较后选择",
        "机场·地铁·咖啡店有很多免费WiFi,但用地图·翻译·打车App最好有流量",
      ] },
      { icon: "💵", title: "钱(换汇·刷卡·ATM)", summary: "刷卡很方便,备点现金也有用", videoQuery: "韩国 旅行 换钱 换汇 ATM", details: [
        "大多数餐厅·商店·出租车都能刷境外卡(Visa·Mastercard)",
        "换汇通常市区(如明洞)的私人换钱所比机场汇率更好",
        "传统市场·路边摊·小店可能需要现金",
        "在标有「Global ATM」的机器(便利店·银行)可用境外卡取韩元",
      ] },
      { icon: "🗺️", title: "必装的App(含登录说明)", summary: "地图·翻译·打车三个就够", videoQuery: "Kakao T 打车 外国人 注册 使用", details: [
        "🗺️ Naver地图 / KakaoMap — 韩国的谷歌地图不准,这两个才准确。Naver地图无需登录即可搜索·导航",
        "💬 Papago — 照片·语音·实时翻译,拍下菜单即可翻译(无需登录)",
        "🚕 Kakao T — 叫车需要注册;可在App里选择国家区号,用「境外手机号」接收短信验证(支持英文)",
        "⚠️ Kakao T:境外号码审核可能需要几天,建议抵达韩国前先注册。接收验证短信需开启数据·WiFi",
      ] },
    ],
  },
};
function arrivalGuide(lang) { return ARRIVAL_GUIDE[lang] || ARRIVAL_GUIDE.en; }

const LANGS = [
  { code: "ko", label: "한국어" },
  { code: "en", label: "English" },
  { code: "ja", label: "日本語" },
  { code: "zh", label: "简体中文" },
  { code: "zhTW", label: "繁體中文" },
  { code: "es", label: "Español" },
  { code: "fr", label: "Français" },
  { code: "de", label: "Deutsch" },
  { code: "vi", label: "Tiếng Việt" },
  { code: "th", label: "ไทย" },
  { code: "ru", label: "Русский" },
  { code: "id", label: "Bahasa Indonesia" },
];

const STRINGS = {
  ko: {
    tagline: "블로그·유튜브 맛집 모음", searchPlaceholder: "지역, 음식점, 음식 종류로 검색",
    myLocationSuffix: " ·내위치", locateTitle: "내 위치로 새로고침",
    searchResultPrefix: "'", searchResultSuffix: "' 검색 결과 ", searchResultUnit: "곳",
    noResults: "일치하는 결과가 없어요.", noRegionData: "이 지역은 아직 모은 후기가 없어요.",
    naverMapView: "네이버 지도 보기", directions: "길찾기", googleMapView: "구글 지도로 보기",
    summaryTitle: "한눈에 요약", mentionedCount: (b, y) => `블로그 ${b} · 유튜브 ${y}`,
    influencerTitle: "관련 유튜브 영상", faqTitle: "궁금한 점", sourcesTitle: "블로그·유튜브 후기",
    mentionUnit: "회", dataNote: null, menuTitle: "메뉴", menuHint: "사진을 누르면 이 메뉴의 리뷰를 볼 수 있어요",
    menuReviewTitle: "이 메뉴 관련 리뷰",
    loading: "불러오는 중…", loadError: "데이터를 불러오지 못했어요. 서버가 실행 중인지 확인해주세요.",
    retry: "다시 시도", mockNotice: "예시 데이터 표시 중 — API 키를 설정하면 실제 검색 결과가 나와요",
    mentionsLabel: "언급", nearestStation: "가까운 역", transitDirections: "대중교통 길찾기",
  },
  en: {
    tagline: "Blog & YouTube food picks", searchPlaceholder: "Search region, restaurant, or cuisine",
    myLocationSuffix: " ·Near me", locateTitle: "Refresh my location",
    searchResultPrefix: "“", searchResultSuffix: "” — ", searchResultUnit: " results",
    noResults: "No matching results.", noRegionData: "No reviews collected for this area yet.",
    naverMapView: "View on Naver Map", directions: "Directions", googleMapView: "View on Google Maps",
    summaryTitle: "Quick summary", mentionedCount: (b, y) => `${b} blogs · ${y} videos`,
    influencerTitle: "Related YouTube videos", faqTitle: "FAQ", sourcesTitle: "Blog & YouTube reviews",
    mentionUnit: "x", dataNote: null, menuTitle: "Menu", menuHint: "Tap a photo to see reviews of that dish",
    menuReviewTitle: "Reviews for this dish",
    loading: "Loading…", loadError: "Couldn't load data. Make sure the server is running.",
    retry: "Retry", mockNotice: "Showing sample data — add API keys to see real results",
    mentionsLabel: "mentions", nearestStation: "Nearest station", transitDirections: "Get there by transit",
    naverTip: "Naver Map is the most accurate map in Korea — the app supports English · 日本語 · 中文",
  },
  ja: {
    tagline: "ブログ・YouTubeまとめグルメ", searchPlaceholder: "地域・店名・料理の種類で検索",
    myLocationSuffix: " ・現在地", locateTitle: "現在地を更新",
    searchResultPrefix: "「", searchResultSuffix: "」の検索結果 ", searchResultUnit: "件",
    noResults: "一致する結果がありません。", noRegionData: "この地域の情報はまだありません。",
    naverMapView: "Naverマップで見る", directions: "経路案内", googleMapView: "Googleマップで見る",
    summaryTitle: "要約", mentionedCount: (b, y) => `ブログ${b}件 · YouTube${y}件`,
    influencerTitle: "関連YouTube動画", faqTitle: "よくある質問", sourcesTitle: "ブログ・YouTubeレビュー",
    mentionUnit: "回", dataNote: "店舗の説明は英語表示です。", menuTitle: "メニュー", menuHint: "写真をタップするとこのメニューのレビューが見られます",
    menuReviewTitle: "このメニューのレビュー",
    loading: "読み込み中…", loadError: "データを読み込めませんでした。サーバーが起動しているか確認してください。",
    retry: "再試行", mockNotice: "サンプルデータ表示中 — APIキーを設定すると実際の結果が表示されます",
    mentionsLabel: "言及", nearestStation: "最寄り駅", transitDirections: "電車・バスで行く",
    naverTip: "韓国ではNaverマップが最も正確です — アプリは日本語に対応しています",
  },
  zh: {
    tagline: "博客·YouTube美食精选", searchPlaceholder: "按地区、店名或菜系搜索",
    myLocationSuffix: " ·我的位置", locateTitle: "刷新我的位置",
    searchResultPrefix: "“", searchResultSuffix: "” 的搜索结果 ", searchResultUnit: "家",
    noResults: "没有匹配的结果。", noRegionData: "该地区暂无收集到的评价。",
    naverMapView: "在Naver地图查看", directions: "路线导航", googleMapView: "在谷歌地图查看",
    summaryTitle: "一览摘要", mentionedCount: (b, y) => `博客${b}篇 · YouTube${y}个`,
    influencerTitle: "相关YouTube视频", faqTitle: "常见问题", sourcesTitle: "博客·YouTube点评",
    mentionUnit: "次", dataNote: "店铺描述目前以英文显示。", menuTitle: "菜单", menuHint: "点击照片查看该菜品的评价",
    menuReviewTitle: "该菜品的评价",
    loading: "加载中…", loadError: "无法加载数据。请确认服务器正在运行。",
    retry: "重试", mockNotice: "正在显示示例数据 — 设置API密钥后可查看真实结果",
    mentionsLabel: "次提及", nearestStation: "最近地铁站", transitDirections: "乘公共交通前往",
    naverTip: "在韩国，Naver地图最为精准 — 应用支持中文界面",
  },
  zhTW: {
    tagline: "部落格·YouTube美食精選", searchPlaceholder: "依地區、店名或料理種類搜尋",
    myLocationSuffix: " ·我的位置", locateTitle: "重新整理我的位置",
    searchResultPrefix: "“", searchResultSuffix: "” 的搜尋結果 ", searchResultUnit: "間",
    noResults: "沒有符合的結果。", noRegionData: "此地區尚無收集到的評價。",
    naverMapView: "在Naver地圖查看", directions: "路線導航", googleMapView: "在Google地圖查看",
    summaryTitle: "一覽摘要", mentionedCount: (b, y) => `部落格${b}篇 · YouTube${y}個`,
    influencerTitle: "相關YouTube影片", faqTitle: "常見問題", sourcesTitle: "部落格·YouTube評論",
    mentionUnit: "次", dataNote: "店家說明目前以英文顯示。", menuTitle: "菜單", menuHint: "點擊照片查看該菜品的評價",
    menuReviewTitle: "該菜品的評價",
    loading: "載入中…", loadError: "無法載入資料。請確認伺服器正在執行。",
    retry: "重試", mockNotice: "正在顯示範例資料 — 設定API金鑰後可查看真實結果",
    mentionsLabel: "次提及", nearestStation: "最近地鐵站", transitDirections: "搭大眾運輸前往",
    naverTip: "在韓國，Naver地圖最為精準 — 應用程式支援中文介面",
  },
  es: {
    tagline: "Reseñas de blogs y YouTube", searchPlaceholder: "Buscar por zona, restaurante o cocina",
    myLocationSuffix: " ·Cerca de mí", locateTitle: "Actualizar mi ubicación",
    searchResultPrefix: "“", searchResultSuffix: "” — ", searchResultUnit: " resultados",
    noResults: "No hay resultados coincidentes.", noRegionData: "Aún no hay reseñas para esta zona.",
    naverMapView: "Ver en Naver Map", directions: "Cómo llegar", googleMapView: "Ver en Google Maps",
    summaryTitle: "Resumen rápido", mentionedCount: (b, y) => `${b} blogs · ${y} videos`,
    influencerTitle: "Vídeos de YouTube relacionados", faqTitle: "Preguntas frecuentes", sourcesTitle: "Reseñas de blogs y YouTube",
    mentionUnit: "x", dataNote: "Las descripciones se muestran en inglés por ahora.", menuTitle: "Menú", menuHint: "Toca una foto para ver reseñas de ese plato",
    menuReviewTitle: "Reseñas de este plato",
    loading: "Cargando…", loadError: "No se pudieron cargar los datos. Verifica que el servidor esté en ejecución.",
    retry: "Reintentar", mockNotice: "Mostrando datos de ejemplo — añade claves API para ver resultados reales",
    mentionsLabel: "menciones", nearestStation: "Estación más cercana", transitDirections: "Llegar en transporte público",
  },
  fr: {
    tagline: "Sélection blogs & YouTube", searchPlaceholder: "Rechercher par quartier, resto ou cuisine",
    myLocationSuffix: " ·Près de moi", locateTitle: "Actualiser ma position",
    searchResultPrefix: "« ", searchResultSuffix: " » — ", searchResultUnit: " résultats",
    noResults: "Aucun résultat correspondant.", noRegionData: "Aucun avis collecté pour ce quartier.",
    naverMapView: "Voir sur Naver Map", directions: "Itinéraire", googleMapView: "Voir sur Google Maps",
    summaryTitle: "Résumé", mentionedCount: (b, y) => `${b} blogs · ${y} vidéos`,
    influencerTitle: "Vidéos YouTube liées", faqTitle: "Questions fréquentes", sourcesTitle: "Avis blogs & YouTube",
    mentionUnit: "x", dataNote: "Les descriptions sont affichées en anglais pour l'instant.", menuTitle: "Menu", menuHint: "Touchez une photo pour voir les avis sur ce plat",
    menuReviewTitle: "Avis sur ce plat",
    loading: "Chargement…", loadError: "Impossible de charger les données. Vérifiez que le serveur est lancé.",
    retry: "Réessayer", mockNotice: "Données d'exemple — ajoutez des clés API pour voir les vrais résultats",
    mentionsLabel: "mentions", nearestStation: "Station la plus proche", transitDirections: "Y aller en transports",
  },
  de: {
    tagline: "Blog- & YouTube-Empfehlungen", searchPlaceholder: "Suche nach Gegend, Restaurant oder Küche",
    myLocationSuffix: " ·In meiner Nähe", locateTitle: "Standort aktualisieren",
    searchResultPrefix: "„", searchResultSuffix: "“ — ", searchResultUnit: " Ergebnisse",
    noResults: "Keine passenden Ergebnisse.", noRegionData: "Für diese Gegend liegen noch keine Bewertungen vor.",
    naverMapView: "Auf Naver Map ansehen", directions: "Route", googleMapView: "Auf Google Maps ansehen",
    summaryTitle: "Kurzzusammenfassung", mentionedCount: (b, y) => `${b} Blogs · ${y} Videos`,
    influencerTitle: "Ähnliche YouTube-Videos", faqTitle: "Häufige Fragen", sourcesTitle: "Blog- & YouTube-Bewertungen",
    mentionUnit: "x", dataNote: "Beschreibungen werden derzeit auf Englisch angezeigt.", menuTitle: "Menü", menuHint: "Tippe auf ein Foto, um Bewertungen zu diesem Gericht zu sehen",
    menuReviewTitle: "Bewertungen zu diesem Gericht",
    loading: "Wird geladen…", loadError: "Daten konnten nicht geladen werden. Prüfe, ob der Server läuft.",
    retry: "Erneut versuchen", mockNotice: "Beispieldaten — API-Schlüssel hinzufügen für echte Ergebnisse",
    mentionsLabel: "Erwähnungen", nearestStation: "Nächste Station", transitDirections: "Mit Bahn & Bus hinkommen",
  },
  vi: {
    tagline: "Tổng hợp từ blog & YouTube", searchPlaceholder: "Tìm theo khu vực, quán ăn hoặc món",
    myLocationSuffix: " ·Gần tôi", locateTitle: "Làm mới vị trí của tôi",
    searchResultPrefix: "“", searchResultSuffix: "” — ", searchResultUnit: " kết quả",
    noResults: "Không có kết quả phù hợp.", noRegionData: "Khu vực này chưa có đánh giá nào.",
    naverMapView: "Xem trên Naver Map", directions: "Chỉ đường", googleMapView: "Xem trên Google Maps",
    summaryTitle: "Tóm tắt nhanh", mentionedCount: (b, y) => `${b} blog · ${y} video`,
    influencerTitle: "Video YouTube liên quan", faqTitle: "Câu hỏi thường gặp", sourcesTitle: "Đánh giá blog & YouTube",
    mentionUnit: " lần", dataNote: "Mô tả quán hiện đang hiển thị bằng tiếng Anh.", menuTitle: "Thực đơn", menuHint: "Nhấn vào ảnh để xem đánh giá về món này",
    menuReviewTitle: "Đánh giá về món này",
    loading: "Đang tải…", loadError: "Không tải được dữ liệu. Hãy kiểm tra máy chủ.",
    retry: "Thử lại", mockNotice: "Đang hiển thị dữ liệu mẫu — thêm khóa API để xem kết quả thật",
    mentionsLabel: "lượt nhắc", nearestStation: "Ga gần nhất", transitDirections: "Đi bằng phương tiện công cộng",
  },
  th: {
    tagline: "รวมรีวิวจากบล็อกและ YouTube", searchPlaceholder: "ค้นหาตามพื้นที่ ร้านอาหาร หรือประเภทอาหาร",
    myLocationSuffix: " ·ใกล้ฉัน", locateTitle: "รีเฟรชตำแหน่งของฉัน",
    searchResultPrefix: "“", searchResultSuffix: "” — ผลลัพธ์ ", searchResultUnit: " แห่ง",
    noResults: "ไม่พบผลลัพธ์ที่ตรงกัน", noRegionData: "ยังไม่มีรีวิวที่รวบรวมสำหรับพื้นที่นี้",
    naverMapView: "ดูใน Naver Map", directions: "นำทาง", googleMapView: "ดูใน Google Maps",
    summaryTitle: "สรุปโดยย่อ", mentionedCount: (b, y) => `บล็อก ${b} · YouTube ${y}`,
    influencerTitle: "วิดีโอ YouTube ที่เกี่ยวข้อง", faqTitle: "คำถามที่พบบ่อย", sourcesTitle: "รีวิวบล็อก & YouTube",
    mentionUnit: " ครั้ง", dataNote: "คำอธิบายร้านค้าตอนนี้แสดงเป็นภาษาอังกฤษ", menuTitle: "เมนู", menuHint: "แตะรูปเพื่อดูรีวิวเมนูนี้",
    menuReviewTitle: "รีวิวเมนูนี้",
    loading: "กำลังโหลด…", loadError: "โหลดข้อมูลไม่สำเร็จ โปรดตรวจสอบว่าเซิร์ฟเวอร์ทำงานอยู่",
    retry: "ลองอีกครั้ง", mockNotice: "กำลังแสดงข้อมูลตัวอย่าง — ตั้งค่าคีย์ API เพื่อดูผลลัพธ์จริง",
    mentionsLabel: "ครั้ง", nearestStation: "สถานีที่ใกล้ที่สุด", transitDirections: "เดินทางด้วยขนส่งสาธารณะ",
  },
  ru: {
    tagline: "Подборка из блогов и YouTube", searchPlaceholder: "Поиск по району, ресторану или кухне",
    myLocationSuffix: " ·Рядом со мной", locateTitle: "Обновить моё местоположение",
    searchResultPrefix: "«", searchResultSuffix: "» — результатов: ", searchResultUnit: "",
    noResults: "Совпадений не найдено.", noRegionData: "Для этого района пока нет отзывов.",
    naverMapView: "Открыть в Naver Map", directions: "Маршрут", googleMapView: "Открыть в Google Maps",
    summaryTitle: "Краткое описание", mentionedCount: (b, y) => `Блогов: ${b} · Видео: ${y}`,
    influencerTitle: "Похожие видео на YouTube", faqTitle: "Частые вопросы", sourcesTitle: "Обзоры блогов и YouTube",
    mentionUnit: " раз", dataNote: "Описания заведений пока отображаются на английском.", menuTitle: "Меню", menuHint: "Нажмите на фото, чтобы увидеть отзывы об этом блюде",
    menuReviewTitle: "Отзывы об этом блюде",
    loading: "Загрузка…", loadError: "Не удалось загрузить данные. Убедитесь, что сервер запущен.",
    retry: "Повторить", mockNotice: "Показаны примеры данных — добавьте API-ключи для реальных результатов",
    mentionsLabel: "упоминаний", nearestStation: "Ближайшая станция", transitDirections: "Маршрут на транспорте",
  },
  id: {
    tagline: "Kumpulan blog & YouTube kuliner", searchPlaceholder: "Cari berdasarkan area, restoran, atau jenis masakan",
    myLocationSuffix: " ·Dekat saya", locateTitle: "Perbarui lokasi saya",
    searchResultPrefix: "“", searchResultSuffix: "” — ", searchResultUnit: " hasil",
    noResults: "Tidak ada hasil yang cocok.", noRegionData: "Belum ada ulasan yang terkumpul untuk area ini.",
    naverMapView: "Lihat di Naver Map", directions: "Petunjuk arah", googleMapView: "Lihat di Google Maps",
    summaryTitle: "Ringkasan singkat", mentionedCount: (b, y) => `${b} blog · ${y} video`,
    influencerTitle: "Video YouTube terkait", faqTitle: "Pertanyaan umum", sourcesTitle: "Ulasan blog & YouTube",
    mentionUnit: "x", dataNote: "Deskripsi tempat saat ini ditampilkan dalam bahasa Inggris.", menuTitle: "Menu", menuHint: "Ketuk foto untuk melihat ulasan menu ini",
    menuReviewTitle: "Ulasan untuk menu ini",
    loading: "Memuat…", loadError: "Gagal memuat data. Pastikan server berjalan.",
    retry: "Coba lagi", mockNotice: "Menampilkan data contoh — tambahkan kunci API untuk hasil nyata",
    mentionsLabel: "sebutan", nearestStation: "Stasiun terdekat", transitDirections: "Naik transportasi umum",
  },
};

// 색상은 CSS 변수를 통해 지정 — 라이트/다크 테마 전환 시 자동으로 바뀐다 (<style> 참고)
const COLORS = {
  ink: "var(--ink)", paper: "var(--paper)", soft: "var(--soft)",
  pink: "var(--pink)", pinkSoft: "var(--pink-soft)", gray: "var(--gray)", border: "var(--border)",
};

// 테마 자동 감지: 저장된 선택 → 기기의 다크모드 설정 순서
function detectTheme() {
  try {
    const saved = localStorage.getItem("kfood-theme");
    if (saved === "dark" || saved === "light") return saved;
  } catch (e) {}
  return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

// Real search totals can be large (e.g. 34,512), so add thousands separators
function fmtCount(n) {
  return typeof n === "number" ? n.toLocaleString() : n;
}

function openNaverMap(query, mode) {
  const enc = encodeURIComponent(query);
  const appScheme =
    mode === "route"
      ? `nmap://route/public?dname=${enc}&appname=com.dongnehanip.app`
      : `nmap://search?query=${enc}&appname=com.dongnehanip.app`;
  const webFallback = `https://map.naver.com/v5/search/${enc}`;
  const start = Date.now();
  window.location.href = appScheme;
  setTimeout(() => {
    if (Date.now() - start < 2200 && !document.hidden) {
      window.open(webFallback, "_blank");
    }
  }, 1200);
}

// 언급 수 배지 — 타베로그의 점수처럼 "이 앱의 핵심 숫자"로 크게 강조한다
function StampBadge({ blogCount, ytCount, lang }) {
  const total = blogCount + ytCount;
  return (
    <div className="absolute flex items-baseline" style={{ top: 10, left: 10, gap: 5, borderRadius: 999, padding: "5px 12px", background: COLORS.pink, color: "#FFFFFF", boxShadow: "0 2px 8px rgba(246,41,107,0.35)" }}>
      <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 15, fontWeight: 700 }}>{fmtCount(total)}</span>
      <span style={{ fontSize: 10, fontWeight: 700 }}>{STRINGS[lang].mentionsLabel}</span>
    </div>
  );
}

function RatingStars({ rating }) {
  return (
    <div className="flex items-center" style={{ gap: 3 }}>
      <span style={{ color: COLORS.ink, fontSize: 12 }}>★</span>
      <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, fontWeight: 700, color: COLORS.ink }}>{rating.toFixed(1)}</span>
    </div>
  );
}

function SourceChip({ source }) {
  const isYt = source.type === "youtube";
  return (
    <a href={source.url} target="_blank" rel="noopener noreferrer"
      className="flex items-center shrink-0" style={{ gap: 6, borderRadius: 999, padding: "6px 12px", background: COLORS.soft, border: `1px solid ${COLORS.border}`, textDecoration: "none", maxWidth: 260 }}>
      <span style={{ fontSize: 12, color: isYt ? COLORS.pink : COLORS.gray }}>{isYt ? "▶" : "✎"}</span>
      <span style={{ fontSize: 11.5, color: COLORS.ink, fontFamily: "'Noto Sans KR', sans-serif", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{source.title}</span>
      <span style={{ fontSize: 10, color: COLORS.gray }}>↗</span>
    </a>
  );
}

// 구독자 수를 짧게 표기 (1,200,000 → 1.2M, 12,000 → 12K). 국제적으로 통용되는 M/K 사용.
function compactSubs(n) {
  if (!n || n < 1000) return n ? String(n) : "";
  if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(/\.0$/, "") + "M";
  return Math.round(n / 1e3) + "K";
}

// 실제 유튜브 영상 한 개를 보여주는 칩 (예전 '인플루언서' 칩 대체).
// 유튜버 채널 이름을 크게, 영상 제목을 작게, 구독자 수 배지, 누르면 실제 유튜브로 이동.
function VideoChip({ video }) {
  const subs = compactSubs(video.subscriberCount);
  return (
    <a href={video.url} target="_blank" rel="noopener noreferrer"
      className="flex items-center w-full" style={{ gap: 10, borderRadius: 16, padding: "10px 12px", background: COLORS.paper, border: `1px solid ${COLORS.border}`, textDecoration: "none" }}>
      <span className="shrink-0" style={{ color: COLORS.pink, fontSize: 13 }}>▶</span>
      <div style={{ minWidth: 0, flex: 1 }}>
        {video.channel && (
          <div className="flex items-center" style={{ gap: 6 }}>
            <span style={{ fontSize: 12.5, fontWeight: 700, color: COLORS.ink, fontFamily: "'Noto Sans KR', sans-serif", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{video.channel}</span>
            {subs && (
              <span className="shrink-0" style={{ fontSize: 10, fontWeight: 700, color: COLORS.pink, background: COLORS.pinkSoft, borderRadius: 999, padding: "1px 7px", fontFamily: "'Noto Sans KR', sans-serif" }}>👤 {subs}</span>
            )}
          </div>
        )}
        <div style={{ fontSize: 11, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{video.title}</div>
      </div>
      <span className="shrink-0" style={{ fontSize: 11, color: COLORS.gray }}>↗</span>
    </a>
  );
}

function FaqItem({ faq }) {
  const [open, setOpen] = useState(false);
  return (
    <button onClick={() => setOpen(!open)} className="w-full text-left" style={{ borderRadius: 16, padding: "12px 16px", background: COLORS.soft, border: `1px solid ${COLORS.border}` }}>
      <div className="flex items-center justify-between" style={{ gap: 8 }}>
        <div className="flex items-start" style={{ gap: 8 }}>
          <span style={{ color: COLORS.pink, fontSize: 14 }}>❓</span>
          <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 700, fontSize: 13.5, color: COLORS.ink }}>{faq.q}</span>
        </div>
        <span style={{ transform: open ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s", color: COLORS.ink, flexShrink: 0 }}>⌄</span>
      </div>
      {open && <p style={{ marginTop: 8, paddingLeft: 24, fontFamily: "'Noto Sans KR', sans-serif", fontSize: 13, color: "var(--ink-dim)", lineHeight: 1.6 }}>{faq.a}</p>}
    </button>
  );
}

// 긴 문단은 기본으로 몇 줄만 보여주고, 길면 "더 보기"로 펼친다 (요청: 텍스트 피로감 줄이기).
// CSS line-clamp로 자르고, 실제로 잘렸을 때만 버튼을 보여준다.
function ClampText({ text, lang, lines, style }) {
  const [open, setOpen] = useState(false);
  const [truncated, setTruncated] = useState(false);
  const ref = React.useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (el) setTruncated(el.scrollHeight > el.clientHeight + 2);
  }, [text, lines]);
  const clampStyle = open
    ? {}
    : { display: "-webkit-box", WebkitLineClamp: lines || 4, WebkitBoxOrient: "vertical", overflow: "hidden" };
  return (
    <div>
      <p ref={ref} style={{ margin: 0, ...style, ...clampStyle }}>{text}</p>
      {(truncated || open) && (
        <button
          onClick={() => setOpen(!open)}
          style={{ marginTop: 6, fontFamily: "'Noto Sans KR', sans-serif", fontSize: 12, fontWeight: 700, color: COLORS.pink, background: "none", border: "none", padding: 0 }}
        >
          {open ? lessLabel(lang) : moreLabel(lang)} <span style={{ fontSize: 9 }}>{open ? "▲" : "▼"}</span>
        </button>
      )}
    </div>
  );
}

// ✈️ 도착 가이드 한 섹션 — 큰 이모지 + 제목 + 한 줄 요약은 항상 보이고,
// 누르면 자세한 내용이 펼쳐진다 (글을 몰라도 이모지로 무슨 항목인지 짐작 가능).
function GuideSection({ section, lang, defaultOpen }) {
  const [open, setOpen] = useState(Boolean(defaultOpen));
  // 헤더(제목 줄)만 여닫는 버튼으로 두고, 펼친 내용(상세·영상 링크)은 그 아래 별도 영역에 둔다.
  // (버튼 안에 링크 <a>를 넣으면 안 되므로 분리)
  return (
    <div style={{ borderRadius: 18, background: COLORS.soft, border: `1px solid ${COLORS.border}`, marginBottom: 10, overflow: "hidden" }}>
      <button onClick={() => setOpen(!open)} className="w-full text-left" style={{ padding: "14px 16px", background: "none", border: "none" }}>
        <div className="flex items-center" style={{ gap: 13 }}>
          <span className="shrink-0" style={{ fontSize: 27, lineHeight: 1 }}>{section.icon}</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 800, fontSize: 14.5, color: COLORS.ink, lineHeight: 1.3 }}>{section.title}</div>
            <div style={{ fontFamily: "'Noto Sans KR', sans-serif", fontSize: 12, color: COLORS.gray, marginTop: 3, lineHeight: 1.45 }}>{section.summary}</div>
          </div>
          <span className="shrink-0" style={{ transform: open ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s", color: COLORS.gray }}>⌄</span>
        </div>
      </button>
      {open && (
        <div style={{ padding: "0 16px 14px" }}>
          <div className="flex flex-col" style={{ gap: 9, paddingLeft: 40 }}>
            {section.details.map((d, i) => (
              <div key={i} className="flex items-start" style={{ gap: 8 }}>
                <span className="shrink-0" style={{ color: COLORS.pink, fontSize: 11, marginTop: 4 }}>●</span>
                <p style={{ margin: 0, fontFamily: "'Noto Sans KR', sans-serif", fontSize: 12.5, lineHeight: 1.6, color: "var(--ink-dim)" }}>{d}</p>
              </div>
            ))}
          </div>
          {section.videoQuery && (
            <a
              href={youtubeSearchUrl(section.videoQuery)}
              target="_blank" rel="noopener noreferrer"
              className="flex items-center"
              style={{ marginTop: 12, marginLeft: 40, gap: 7, width: "fit-content", borderRadius: 999, padding: "7px 13px", background: "#FF0000", color: "#fff", textDecoration: "none", fontFamily: "'Noto Sans KR', sans-serif", fontSize: 12, fontWeight: 700 }}
            >
              <span style={{ fontSize: 12 }}>▶</span>{videoLabel(lang)}<span style={{ fontSize: 10, opacity: 0.85 }}>↗</span>
            </a>
          )}
        </div>
      )}
    </div>
  );
}

// ✈️ 공항 도착 가이드 전체화면 — 헤더의 ✈️ 버튼으로 열린다.
function ArrivalGuideScreen({ lang, onClose }) {
  const g = arrivalGuide(lang);
  return (
    <div className="absolute inset-0 overflow-y-auto" style={{ background: COLORS.paper, zIndex: 30 }}>
      <div style={{ position: "sticky", top: 0, zIndex: 2, background: COLORS.paper, borderBottom: `1px solid ${COLORS.border}`, padding: "15px 16px" }}>
        <div className="flex items-center" style={{ gap: 10 }}>
          <button onClick={onClose} className="flex items-center justify-center rounded-full shrink-0" style={{ width: 34, height: 34, background: COLORS.soft, border: `1px solid ${COLORS.border}`, color: COLORS.ink }}>‹</button>
          <span style={{ fontSize: 22 }}>✈️</span>
          <span style={{ fontFamily: "'Black Han Sans', sans-serif", fontSize: 17, color: COLORS.ink, letterSpacing: 0.5 }}>{g.title}</span>
        </div>
      </div>
      <div style={{ padding: "16px 16px 40px" }}>
        <p style={{ margin: "0 0 16px", fontFamily: "'Noto Sans KR', sans-serif", fontSize: 12.5, lineHeight: 1.6, color: COLORS.gray }}>{g.intro}</p>
        {g.sections.map((s, i) => <GuideSection key={i} section={s} lang={lang} defaultOpen={i === 0} />)}
      </div>
    </div>
  );
}

function MenuTile({ item, lang, onOpen }) {
  const name = loc(item, "name", lang);
  return (
    <button onClick={() => onOpen(item)} className="shrink-0 text-left" style={{ width: 128 }}>
      <div className="relative" style={{ width: 128, height: 128, borderRadius: 18, overflow: "hidden", border: `1px solid ${COLORS.border}` }}>
        <img src={item.image} alt={name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        <div className="absolute flex items-center" style={{ bottom: 6, left: 6, gap: 3, borderRadius: 999, padding: "2px 7px", background: "var(--overlay)" }}>
          <span style={{ color: COLORS.pink, fontSize: 9 }}>✦</span>
          <span style={{ color: "#fff", fontSize: 10, fontFamily: "'IBM Plex Mono', monospace" }}>{item.mentionCount}</span>
        </div>
      </div>
      <p style={{ marginTop: 6, fontSize: 12, fontWeight: 700, color: COLORS.ink, fontFamily: "'Noto Sans KR', sans-serif", lineHeight: 1.3 }}>{name}</p>
    </button>
  );
}

function MenuDetailScreen({ item, restaurant, lang, onClose }) {
  const t = STRINGS[lang];
  const name = loc(item, "name", lang);
  const summary = loc(item, "summary", lang);
  const restaurantName = loc(restaurant, "name", lang);
  return (
    <div className="absolute inset-0" style={{ background: "var(--modal-scrim)", zIndex: 20 }} onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="absolute overflow-y-auto"
        style={{ left: 0, right: 0, bottom: 0, maxHeight: "82%", background: COLORS.paper, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20 }}
      >
        <div className="mx-auto" style={{ width: 40, height: 4, borderRadius: 999, background: COLORS.border, marginBottom: 16 }} />
        <img src={item.image} alt={name} style={{ width: "100%", height: 180, objectFit: "cover", borderRadius: 18, marginBottom: 14 }} />
        <p style={{ fontSize: 11, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif", marginBottom: 2 }}>{restaurantName}</p>
        <div className="flex items-center" style={{ gap: 8, marginBottom: 12 }}>
          <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 900, fontSize: 17, color: COLORS.ink }}>{name}</span>
          <span style={{ borderRadius: 999, padding: "2px 8px", fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, background: COLORS.pinkSoft, color: COLORS.pink }}>{item.mentionCount}{t.mentionUnit}</span>
        </div>
        <p style={{ fontSize: 11, fontWeight: 700, color: COLORS.pink, fontFamily: "'Noto Sans KR', sans-serif", marginBottom: 8 }}>{t.menuReviewTitle}</p>
        <p style={{ marginBottom: 16, borderRadius: 16, padding: 14, fontFamily: "'Noto Sans KR', sans-serif", fontSize: 13, lineHeight: 1.7, color: COLORS.ink, background: COLORS.soft }}>{summary}</p>
        {item.sources && item.sources.length > 0 && (
          <div className="flex" style={{ gap: 8, overflowX: "auto", paddingBottom: 4 }}>
            {item.sources.map((s, i) => <SourceChip key={i} source={s} />)}
          </div>
        )}
      </div>
    </div>
  );
}

// 사진을 자르지 않고 16:9 틀에 통째로 담는다. 남는 공간은 같은 사진을
// 흐리게 깔아 자연스럽게 채운다 (썸네일 시안 3번 — 사용자 결정).
function ThumbBox({ src, alt, radius }) {
  return (
    <div className="relative" style={{ width: "100%", aspectRatio: "16 / 9", borderRadius: radius, overflow: "hidden", background: "#17171c" }}>
      <img src={src} alt="" aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", filter: "blur(14px) brightness(0.9)", transform: "scale(1.2)" }} />
      <img src={src} alt={alt} style={{ position: "relative", width: "100%", height: "100%", objectFit: "contain", display: "block" }} />
    </div>
  );
}

function RestaurantCard({ r, onOpen, showRegion, lang }) {
  const displayName = loc(r, "name", lang);
  const displayCuisine = loc(r, "cuisine", lang);
  const displaySummary = loc(r, "summary", lang);
  const displayRegion = regionLabel(r.region, lang);
  return (
    <button onClick={() => onOpen(r)} className="app-card w-full text-left" style={{ marginBottom: 16 }}>
      <div className="relative">
        <ThumbBox src={r.image} alt={displayName} radius={14} />
        <StampBadge blogCount={r.blogCount} ytCount={r.ytCount} lang={lang} />
        <div className="absolute flex items-center justify-center" style={{ top: 10, right: 10, width: 28, height: 28, borderRadius: 999, background: "var(--float)" }}>
          <span style={{ fontSize: 13 }}>♡</span>
        </div>
      </div>
      <div style={{ padding: "10px 2px 0" }}>
        <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 900, fontSize: 16, color: COLORS.ink }}>{displayName}</span>
        <div className="flex items-center" style={{ gap: 6, marginTop: 4, flexWrap: "wrap" }}>
          <RatingStars rating={r.rating} />
          <span style={{ color: COLORS.gray, fontSize: 12 }}>·</span>
          <span style={{ fontSize: 12, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif" }}>{displayCuisine}</span>
          {r.station && (
            <React.Fragment>
              <span style={{ color: COLORS.gray, fontSize: 12 }}>·</span>
              <span style={{ fontSize: 11.5, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif" }}>🚇 {loc(r.station, "name", lang)}</span>
            </React.Fragment>
          )}
          {r.solo && (
            <span style={{ fontSize: 10.5, borderRadius: 999, padding: "2px 8px", background: COLORS.pinkSoft, color: COLORS.pink, fontWeight: 700, fontFamily: "'Noto Sans KR', sans-serif" }}>🍽️ {soloLabel(lang)}</span>
          )}
          {r.spice > 0 && (
            <span style={{ fontSize: 10.5, borderRadius: 999, padding: "2px 8px", background: COLORS.soft, border: `1px solid ${COLORS.border}`, color: COLORS.gray, fontWeight: 700, fontFamily: "'Noto Sans KR', sans-serif" }}>{"🌶️".repeat(r.spice)} {spiceLabel(r.spice, lang)}</span>
          )}
          {showRegion && (
            <React.Fragment>
              <span style={{ color: COLORS.gray, fontSize: 12 }}>·</span>
              <span style={{ fontSize: 12, color: COLORS.pink, fontWeight: 700, fontFamily: "'Noto Sans KR', sans-serif" }}>{displayRegion}</span>
            </React.Fragment>
          )}
        </div>
        <p style={{ marginTop: 4, fontFamily: "'Noto Sans KR', sans-serif", fontSize: 12, color: COLORS.gray, lineHeight: 1.5 }}>{displaySummary}</p>
      </div>
    </button>
  );
}

function DetailScreen({ r, onBack, lang }) {
  const displayName = loc(r, "name", lang);
  const displayCuisine = loc(r, "cuisine", lang);
  const displaySummary = loc(r, "summary", lang);
  const t = STRINGS[lang];
  const [menuItem, setMenuItem] = useState(null);
  const [marketOpen, setMarketOpen] = useState(false); // 시장 결제 안내 펼침 여부
  // 외국인은 네이버 지도를 쓰기 어려우므로, 외국어 모드에서는 구글 지도가 기본.
  // 구글 지도의 대중교통(transit) 모드로 "지금 위치에서 지하철·버스로 가는 법"을 바로 보여준다.
  const gQuery = encodeURIComponent(`${r.nameEn || r.name} ${REGION_LABELS.en[r.region] || r.region} Seoul`);
  const gmapsTransit = `https://www.google.com/maps/dir/?api=1&destination=${gQuery}&travelmode=transit`;
  const isKo = lang === "ko";
  return (
    <div className="absolute inset-0 overflow-y-auto" style={{ background: COLORS.paper }}>
      <div className="relative">
        {/* 이미지는 항상 정상 비율(16:9)로 통째로 보여준다. 쇼츠(세로)를 확대/잘라
            깨져 보이던 방식은 없앰(사용자 요청). 남는 공간은 같은 사진을 흐리게 깔아 채운다. */}
        <ThumbBox src={r.image} alt={displayName} radius={0} />
        <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0) 40%)" }} />
        <button onClick={onBack} className="absolute flex items-center justify-center rounded-full" style={{ top: 16, left: 16, width: 34, height: 34, background: "var(--float)", color: COLORS.ink, border: "none" }}>‹</button>
        <div className="absolute" style={{ bottom: -20, left: 20, right: 20, borderRadius: 22, padding: "12px 16px", background: COLORS.paper, boxShadow: "0 8px 24px rgba(23,23,26,0.14)" }}>
          <div className="flex items-center justify-between">
            <div>
              <div style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 900, fontSize: 18, color: COLORS.ink }}>{displayName}</div>
              <span style={{ fontSize: 11.5, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif" }}>{displayCuisine}</span>
            </div>
            <RatingStars rating={r.rating} />
          </div>
        </div>
      </div>
      <div style={{ paddingTop: 40, paddingLeft: 20, paddingRight: 20, paddingBottom: 32 }}>
        {r.station && (
          <div className="flex items-center" style={{ gap: 7, marginBottom: 10, borderRadius: 12, padding: "9px 13px", background: COLORS.soft, border: `1px solid ${COLORS.border}` }}>
            <span style={{ fontSize: 14 }}>🚇</span>
            <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 700, fontSize: 12.5, color: COLORS.ink }}>
              {loc(r.station, "name", lang)} <span style={{ color: COLORS.pink }}>({loc(r.station, "line", lang)})</span>
            </span>
            <span style={{ fontSize: 10.5, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif", marginLeft: "auto" }}>{t.nearestStation}</span>
          </div>
        )}
        {r.solo && (
          <div className="flex items-center" style={{ gap: 7, marginBottom: 10, borderRadius: 12, padding: "9px 13px", background: COLORS.soft, border: `1px solid ${COLORS.border}` }}>
            <span style={{ fontSize: 14 }}>🍽️</span>
            <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 700, fontSize: 12.5, color: COLORS.ink }}>{soloLabel(lang)}</span>
          </div>
        )}
        {r.spice > 0 && (
          <div style={{ marginBottom: 10, borderRadius: 12, padding: "9px 13px", background: COLORS.soft, border: `1px solid ${COLORS.border}` }}>
            <div className="flex items-center" style={{ gap: 7 }}>
              <span style={{ fontSize: 13 }}>{"🌶️".repeat(r.spice)}</span>
              <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 700, fontSize: 12.5, color: COLORS.ink }}>{spiceLabel(r.spice, lang)}</span>
            </div>
            <p style={{ margin: "3px 0 0", fontSize: 10.5, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif" }}>{spiceHint(lang)}</p>
          </div>
        )}
        {r.booking && (
          <div style={{ marginBottom: 10, borderRadius: 12, padding: "10px 13px", background: COLORS.pinkSoft, border: `1px solid ${COLORS.border}` }}>
            <div className="flex items-center" style={{ gap: 6, marginBottom: 3 }}>
              <span style={{ fontSize: 13 }}>📞</span>
              <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 800, fontSize: 12, color: COLORS.pink }}>{bookingLabel(lang)}</span>
            </div>
            <p style={{ fontFamily: "'Noto Sans KR', sans-serif", fontSize: 11.5, lineHeight: 1.6, color: COLORS.ink }}>{loc(r.booking, "note", lang)}</p>
          </div>
        )}
        {/* 한국 내 장소 정확도는 네이버 지도가 가장 좋으므로 모든 언어에서 네이버가 기본.
            구글 지도는 네이버 앱이 없는 사용자를 위한 보조 링크로 제공한다. */}
        <div className="flex" style={{ gap: 8, marginBottom: 8 }}>
          <button
            onClick={() => openNaverMap(r.name + " " + r.region, "search")}
            className="flex items-center justify-center"
            style={{ flex: 1, gap: 6, borderRadius: 14, padding: "10px 0", background: COLORS.soft, border: `1px solid ${COLORS.border}` }}
          >
            <span style={{ fontSize: 13 }}>📍</span>
            <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 700, fontSize: 12.5, color: COLORS.ink }}>{t.naverMapView}</span>
          </button>
          <button
            onClick={() => openNaverMap(r.name + " " + r.region, "route")}
            className="flex items-center justify-center"
            style={{ flex: 1.3, gap: 6, borderRadius: 14, padding: "10px 0", background: COLORS.pink, border: `1px solid ${COLORS.pink}` }}
          >
            <span style={{ fontSize: 13 }}>🚇</span>
            <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 700, fontSize: 12.5, color: "#fff" }}>{isKo ? t.directions : t.transitDirections}</span>
          </button>
        </div>
        {!isKo && (
          <p style={{ textAlign: "center", fontSize: 10, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif", marginBottom: 6 }}>
            {t.naverTip || STRINGS.en.naverTip}
          </p>
        )}
        <a
          href={gmapsTransit}
          target="_blank" rel="noopener noreferrer"
          style={{ display: "block", textAlign: "center", fontSize: 11, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif", textDecoration: "underline", marginBottom: 22 }}
        >
          🌐 {t.googleMapView}
        </a>

        {/* 전통시장에만: 결제·이용 안내 (현금·카드·모바일페이·온누리상품권).
            내용이 6줄로 길어 기본은 접어두고, 필요한 사람이 눌러서 펼쳐 본다. */}
        {r.category === "market" && (
          <button onClick={() => setMarketOpen(!marketOpen)} className="w-full text-left" style={{ marginBottom: 22, borderRadius: 16, padding: "14px 16px", background: COLORS.pinkSoft, border: `1px solid ${COLORS.border}` }}>
            <div className="flex items-center" style={{ gap: 7 }}>
              <span style={{ fontSize: 14 }}>🧾</span>
              <span style={{ fontFamily: "'Black Han Sans', sans-serif", fontSize: 13, color: COLORS.pink, letterSpacing: 0.5, flex: 1 }}>{marketGuide(lang).title}</span>
              <span className="shrink-0" style={{ transform: marketOpen ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s", color: COLORS.pink }}>⌄</span>
            </div>
            {marketOpen && (
              <div className="flex flex-col" style={{ gap: 7, marginTop: 10 }}>
                {marketGuide(lang).tips.map((tip, i) => (
                  <p key={i} style={{ margin: 0, fontFamily: "'Noto Sans KR', sans-serif", fontSize: 12, lineHeight: 1.55, color: COLORS.ink }}>{tip}</p>
                ))}
              </div>
            )}
          </button>
        )}

        {r.menu && r.menu.length > 0 && (
          <React.Fragment>
            <div className="flex items-center justify-between" style={{ marginBottom: 10 }}>
              <span style={{ fontFamily: "'Black Han Sans', sans-serif", fontSize: 14, color: COLORS.ink, letterSpacing: 0.5 }}>{t.menuTitle}</span>
              <span style={{ fontSize: 10.5, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif" }}>{t.menuHint}</span>
            </div>
            <div className="flex" style={{ gap: 12, overflowX: "auto", marginBottom: 10, paddingBottom: 4 }}>
              {r.menu.map((item) => <MenuTile key={item.id} item={item} lang={lang} onOpen={setMenuItem} />)}
            </div>
            {/* 실제 메뉴 사진·가격은 저작권 문제 없이 네이버 페이지에서 보도록 안내 (사용자 결정) */}
            <button
              onClick={() => openNaverMap(r.name + " " + r.region, "search")}
              className="flex items-center justify-center w-full"
              style={{ gap: 7, borderRadius: 14, padding: "11px 0", marginBottom: 26, background: COLORS.soft, border: `1px solid ${COLORS.border}` }}
            >
              <span style={{ fontSize: 13 }}>📷</span>
              <span style={{ fontFamily: "'Noto Sans KR', sans-serif", fontWeight: 700, fontSize: 12.5, color: COLORS.ink }}>{menuNaverLabel(lang)}</span>
            </button>
          </React.Fragment>
        )}

        <div className="flex items-center" style={{ gap: 8, marginBottom: 8 }}>
          <span style={{ fontFamily: "'Black Han Sans', sans-serif", fontSize: 13, color: COLORS.pink, letterSpacing: 0.5 }}>{t.summaryTitle}</span>
          <span style={{ borderRadius: 999, padding: "2px 8px", fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, background: COLORS.pinkSoft, color: COLORS.pink }}>{t.mentionedCount(fmtCount(r.blogCount), fmtCount(r.ytCount))}</span>
        </div>
        <div style={{ marginBottom: t.dataNote ? 8 : 24, borderRadius: 16, padding: 16, background: COLORS.soft, border: `1px solid ${COLORS.border}` }}>
          <ClampText text={displaySummary} lang={lang} lines={5} style={{ fontFamily: "'Noto Sans KR', sans-serif", fontSize: 13.5, lineHeight: 1.7, color: COLORS.ink }} />
        </div>
        {t.dataNote && (
          <p style={{ marginBottom: 24, fontSize: 10.5, color: COLORS.gray, fontFamily: "'Noto Sans KR', sans-serif" }}>{t.dataNote}</p>
        )}

        {/* 실제 유튜브 영상 목록 (유튜브 키가 연결돼 데이터가 있을 때만 표시).
            예전의 예시(가짜) 인플루언서 목록을 실제 영상으로 대체. */}
        {r.videos && r.videos.length > 0 && (
          <React.Fragment>
            <div className="flex items-center" style={{ gap: 8, marginBottom: 12 }}>
              <span style={{ color: COLORS.pink, fontSize: 13 }}>▶</span>
              <span style={{ fontFamily: "'Black Han Sans', sans-serif", fontSize: 13, color: COLORS.pink, letterSpacing: 0.5 }}>{t.influencerTitle}</span>
            </div>
            <div className="flex flex-col" style={{ gap: 8, marginBottom: 24 }}>
              {/* 구독자(팔로워) 많은 채널 순으로 정렬해서 보여준다 (사용자 결정) */}
              {[...r.videos].sort((a, b) => (b.subscriberCount || 0) - (a.subscriberCount || 0)).map((v, i) => <VideoChip key={i} video={v} />)}
            </div>
          </React.Fragment>
        )}

        <div className="flex items-center" style={{ gap: 8, marginBottom: 12 }}>
          <span style={{ fontFamily: "'Black Han Sans', sans-serif", fontSize: 13, color: COLORS.ink, letterSpacing: 0.5 }}>{t.faqTitle}</span>
        </div>
        <div className="flex flex-col" style={{ gap: 8, marginBottom: 24 }}>
          {r.faqs.map((f, i) => <FaqItem key={i} faq={f} />)}
        </div>

        <div className="flex items-center" style={{ gap: 8, marginBottom: 12 }}>
          <span style={{ fontFamily: "'Black Han Sans', sans-serif", fontSize: 13, color: COLORS.ink, letterSpacing: 0.5 }}>{t.sourcesTitle}</span>
        </div>
        <div className="flex" style={{ gap: 8, overflowX: "auto", paddingBottom: 8 }}>
          {r.sources.map((s, i) => <SourceChip key={i} source={s} />)}
        </div>
      </div>
      {menuItem && <MenuDetailScreen item={menuItem} restaurant={r} lang={lang} onClose={() => setMenuItem(null)} />}
    </div>
  );
}

function App() {
  // 기본은 "전국 전체" — 비건처럼 지역이 몇 곳뿐인 테마도 바로 보이도록 (사용자 결정)
  const [region, setRegion] = useState("all");
  const [locatedRegion, setLocatedRegion] = useState(null); // 내위치 버튼으로 찾은 동네
  const [category, setCategory] = useState("all"); // 전체 / 음식 / 디저트·카페 / 테마
  const [sortBy, setSortBy] = useState("blog"); // 인기순 정렬 기준: 블로그 / 유튜브
  const [selected, setSelected] = useState(null);
  const [query, setQuery] = useState("");
  const [langOpen, setLangOpen] = useState(false); // 언어 선택 시트 열림 여부
  const [guideOpen, setGuideOpen] = useState(false); // ✈️ 공항 도착 가이드 열림 여부
  const [catOpen, setCatOpen] = useState(false); // 카테고리 격자 시트 열림 여부('전체'를 누르면 열림)
  const [regionOpen, setRegionOpen] = useState(false); // 지역 선택 시트 열림 여부
  const [regionCity, setRegionCity] = useState(null); // 시트 안에서 고른 시·도 (null이면 시·도 목록 단계)
  const [locating, setLocating] = useState(false);
  // 처음엔 휴대폰 언어를 자동 감지하고, 사용자가 직접 고르면 그 선택을 기억한다
  const [lang, setLangState] = useState(detectLang);
  const setLang = (code) => {
    setLangState(code);
    // 직접 고른 언어는 저장하고, "직접 골랐다"는 표시도 남긴다
    // (데모 등에서 기본 언어를 바꿔도 사용자의 선택은 덮어쓰지 않기 위함)
    try {
      localStorage.setItem("kfood-lang", code);
      localStorage.setItem("kfood-lang-user-set", "1");
    } catch (e) {}
  };
  // 선택된 동네 칩이 스크롤 밖에 있으면 자동으로 보이는 위치로 이동
  useEffect(() => {
    const el = document.getElementById("region-chip-" + region);
    if (el && el.scrollIntoView) el.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }, [region]);
  // 다크모드: 기기 설정을 따르되, 버튼으로 바꾸면 그 선택을 기억한다
  const [theme, setThemeState] = useState(detectTheme);
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);
  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setThemeState(next);
    try { localStorage.setItem("kfood-theme", next); } catch (e) {}
  };
  // Restaurant data now comes from the backend (/api/restaurants).
  // null = still loading; the backend attaches live blog/YouTube counts when API keys are set.
  const [restaurants, setRestaurants] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const [liveInfo, setLiveInfo] = useState({ blog: false, youtube: false });
  const t = STRINGS[lang];

  const loadRestaurants = () => {
    setLoadError(false);
    setRestaurants(null);
    fetch("/api/restaurants")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        setRestaurants(data.restaurants);
        setLiveInfo(data.live);
      })
      .catch(() => setLoadError(true));
  };

  const locate = () => {
    if (!navigator.geolocation) { setLocating(false); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const near = nearestRegion(pos.coords.latitude, pos.coords.longitude);
        setRegion(near);
        setLocatedRegion(near);
        setLocating(false);
      },
      () => setLocating(false),
      { timeout: 5000 }
    );
  };

  // 시작 화면은 전국 전체가 기본 — 내위치는 ⟳ 버튼을 눌렀을 때만 찾는다
  useEffect(() => { loadRestaurants(); }, []);

  const trimmed = query.trim();
  const isSearching = trimmed.length > 0;
  const allRestaurants = restaurants || [];
  const searchResults = isSearching
    ? allRestaurants.filter(
        (r) =>
          r.name.includes(trimmed) ||
          r.cuisine.includes(trimmed) ||
          r.region.includes(trimmed) ||
          (r.nameEn && r.nameEn.toLowerCase().includes(trimmed.toLowerCase())) ||
          (r.cuisineEn && r.cuisineEn.toLowerCase().includes(trimmed.toLowerCase())) ||
          (r.nameJa && r.nameJa.includes(trimmed)) ||
          (r.nameZh && r.nameZh.includes(trimmed)) ||
          (r.cuisineJa && r.cuisineJa.includes(trimmed)) ||
          (r.cuisineZh && r.cuisineZh.includes(trimmed))
      )
    : [];
  // 지역(또는 검색어)으로 거른 다음, 선택된 분류(음식/디저트)로 한 번 더 거른다
  const byCategory = (r) =>
    category === "all" || (r.category || "food") === category || (r.themes || []).includes(category);
  const base = isSearching
    ? searchResults
    : region === "all"
      ? allRestaurants
      : allRestaurants.filter((r) => r.region === region);
  // 인기순 정렬: 블로그 언급 수 또는 유튜브 언급 수 많은 순 (사용자가 고름)
  const sortKey = sortBy === "youtube" ? "ytCount" : "blogCount";
  const list = base.filter(byCategory).slice().sort((a, b) => (b[sortKey] || 0) - (a[sortKey] || 0));
  // 현재 선택된 동이 속한 시·도와, 그 시·도의 동 목록 (칩 줄에 표시)
  const currentCity = REGION_TREE.find((c) => c.districts.some((d) => d.dongs.includes(region))) || REGION_TREE[0];
  const cityDongs = region === "all" ? [] : currentCity.districts.flatMap((d) => d.dongs);
  const isMockData = restaurants !== null && !liveInfo.blog && !liveInfo.youtube;

  return (
    <div className="app-frame mx-auto relative overflow-hidden flex flex-col" style={{ width: 390, height: 780, maxWidth: "100%", background: COLORS.paper, borderRadius: 40, boxShadow: "0 20px 60px rgba(23,23,26,0.25)", border: `1px solid ${COLORS.border}`, fontFamily: "'Noto Sans KR', sans-serif" }}>
      <div className="shrink-0" style={{ padding: "20px 18px 14px", background: COLORS.paper, borderBottom: `1px solid ${COLORS.border}` }}>
        <div className="flex items-center justify-between" style={{ marginBottom: 12 }}>
          {/* 로고 위, 설명 문구 아래로 세로 배치 — ✈️ 버튼과 나란히 둬도 3줄로 깨지지 않게.
              긴 언어는 한 줄로 자르고 …로 표시 (minWidth:0 + ellipsis) */}
          <div className="flex flex-col" style={{ minWidth: 0, marginRight: 10 }}>
            <div className="flex items-baseline" style={{ gap: 4 }}>
              <span style={{ fontFamily: "'Black Han Sans', sans-serif", fontSize: 21, color: COLORS.ink }}>K</span>
              <span style={{ fontFamily: "'Black Han Sans', sans-serif", fontSize: 21, color: COLORS.pink }}>Food</span>
            </div>
            <span style={{ fontSize: 10, color: COLORS.gray, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "100%", marginTop: 1 }}>{t.tagline}</span>
          </div>
          <div className="flex items-center shrink-0" style={{ gap: 6 }}>
            {/* ✈️ 공항 도착 가이드 — 갓 도착한 관광객이 바로 알아보도록 눈에 띄는 분홍 버튼 */}
            <button
              onClick={() => setGuideOpen(true)}
              title={arrivalLabel(lang)}
              className="flex items-center"
              style={{ gap: 4, height: 28, borderRadius: 999, padding: "0 11px", background: COLORS.pinkSoft, border: `1px solid ${COLORS.pink}`, color: COLORS.pink, fontSize: 11, fontWeight: 700, fontFamily: "'Noto Sans KR', sans-serif" }}
            >
              ✈️ {arrivalLabel(lang)}
            </button>
            <button
              onClick={toggleTheme}
              title={theme === "dark" ? "Light mode" : "Dark mode"}
              className="flex items-center justify-center"
              style={{ width: 28, height: 28, borderRadius: 999, background: COLORS.soft, border: `1px solid ${COLORS.border}`, fontSize: 13, padding: 0 }}
            >
              {theme === "dark" ? "☀️" : "🌙"}
            </button>
            {/* 언어 선택: 작은 드롭다운은 휴대폰에서 조작이 어려워 큰 버튼 시트로 연다 */}
            <button
              onClick={() => setLangOpen(true)}
              title="Language / 언어"
              className="flex items-center"
              style={{ gap: 5, borderRadius: 999, padding: "5px 11px", background: COLORS.soft, border: `1px solid ${COLORS.border}`, color: COLORS.ink, fontSize: 11, fontWeight: 700, fontFamily: "'Noto Sans KR', sans-serif" }}
            >
              {/* 어느 언어 사용자든 알아보도록 버튼 표기는 영어 "Language"로 고정 */}
              🌐 Language <span style={{ fontSize: 8, color: COLORS.gray }}>▼</span>
            </button>
          </div>
        </div>

        <div className="flex items-center" style={{ gap: 8, marginBottom: 12, background: COLORS.soft, borderRadius: 999, padding: "9px 14px", border: `1px solid ${COLORS.border}` }}>
          <span style={{ fontSize: 13, color: COLORS.gray }}>⌕</span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            style={{ flex: 1, background: "transparent", border: "none", outline: "none", color: COLORS.ink, fontSize: 12.5, fontFamily: "'Noto Sans KR', sans-serif" }}
          />
          {query && (
            <button onClick={() => setQuery("")} style={{ background: "transparent", border: "none", color: COLORS.gray, fontSize: 13 }}>✕</button>
          )}
        </div>

        {/* 음식/디저트/테마 분류 탭 — 검색 중에도 유지되어 결과를 함께 거른다.
            탭이 많아 가로로 스크롤된다. */}
        <div className="flex" style={{ gap: 8, marginBottom: 12, overflowX: "auto", paddingBottom: 4, WebkitOverflowScrolling: "touch" }}>
          {/* 별도 ▦ 격자 버튼은 없애고, 그 '큰 아이콘 격자' 기능을 '전체' 알약에 넣었다(사용자 요청).
              '전체'를 누르면 격자 시트가 열려 카테고리를 한눈에 고른다 — 지역의 📍…▼ 와 같은 방식.
              나머지 알약(음식·디저트 등)은 눌러서 바로 거르는 빠른 필터. */}
          {CATEGORIES.map((c) => {
            const isAll = c.key === "all";
            return (
              <button
                key={c.key}
                onClick={() => (isAll ? setCatOpen(true) : setCategory(c.key))}
                className="shrink-0 flex items-center justify-center"
                style={{
                  gap: 5, borderRadius: 999, padding: "7px 15px", fontSize: 12.5, fontWeight: 700,
                  fontFamily: "'Noto Sans KR', sans-serif",
                  background: category === c.key ? COLORS.pink : COLORS.soft,
                  color: category === c.key ? "#fff" : COLORS.gray,
                  border: `1px solid ${category === c.key ? COLORS.pink : COLORS.border}`,
                }}
              >
                {isAll && <span style={{ fontSize: 12 }}>▦</span>}
                {c.emoji && <span style={{ fontSize: 13 }}>{c.emoji}</span>}
                {categoryLabel(c.key, lang)}
                {isAll && <span style={{ fontSize: 8, marginLeft: 1 }}>▼</span>}
              </button>
            );
          })}
        </div>

        {/* 인기순 정렬 토글 — 블로그 언급 많은 순 / 유튜브 언급 많은 순 */}
        <div className="flex items-center" style={{ gap: 6, marginBottom: 12 }}>
          <span style={{ fontSize: 10.5, color: COLORS.gray, fontWeight: 700, fontFamily: "'Noto Sans KR', sans-serif" }}>{sortText("title", lang)}</span>
          {SORT_OPTIONS.map((o) => (
            <button
              key={o.key}
              onClick={() => setSortBy(o.key)}
              className="shrink-0 flex items-center"
              style={{
                gap: 4, borderRadius: 999, padding: "5px 11px", fontSize: 11.5, fontWeight: 700,
                fontFamily: "'Noto Sans KR', sans-serif",
                background: sortBy === o.key ? COLORS.pink : COLORS.soft,
                color: sortBy === o.key ? "#fff" : COLORS.gray,
                border: `1px solid ${sortBy === o.key ? COLORS.pink : COLORS.border}`,
              }}
            >
              <span style={{ fontSize: 10 }}>{o.emoji}</span>
              {sortText(o.key, lang)}
            </button>
          ))}
        </div>

        {!isSearching && (
          <div className="flex items-center" style={{ gap: 8 }}>
            {/* 시·도 선택 버튼 — 언어 시트처럼 큰 버튼 시트가 열린다 */}
            <button
              onClick={() => { setRegionOpen(true); setRegionCity(null); }}
              className="shrink-0 flex items-center"
              style={{ gap: 4, borderRadius: 999, padding: "6px 12px", fontSize: 12.5, fontWeight: 700, fontFamily: "'Noto Sans KR', sans-serif", background: COLORS.pinkSoft, border: `1px solid ${COLORS.pink}`, color: COLORS.pink }}
            >
              📍 {region === "all" ? allRegionLabel(lang) : areaLabel(currentCity, lang)} <span style={{ fontSize: 8 }}>▼</span>
            </button>
            {/* '전국 전체'일 때는 📍 드롭다운이 이미 '전국 전체'를 보여주므로 칩을 숨겨 중복 제거.
                지역을 고르면 그때 '🌏 전국 전체(되돌리기) + 동네 칩'을 보여준다. flex:1 자리는 유지해 ⟳ 버튼을 오른쪽에. */}
            <div className="flex" style={{ gap: 8, overflowX: "auto", flex: 1 }}>
              {region !== "all" && (
                <React.Fragment>
                  <button id="region-chip-all" onClick={() => setRegion("all")} className="shrink-0" style={{ borderRadius: 999, padding: "6px 14px", fontSize: 12.5, fontWeight: 700, fontFamily: "'Noto Sans KR', sans-serif", background: "transparent", color: COLORS.gray, border: `1px solid ${COLORS.border}` }}>
                    🌏 {allRegionLabel(lang)}
                  </button>
                  {cityDongs.map((rg) => (
                    <button key={rg} id={"region-chip-" + rg} onClick={() => setRegion(rg)} className="shrink-0" style={{ borderRadius: 999, padding: "6px 14px", fontSize: 12.5, fontWeight: 700, fontFamily: "'Noto Sans KR', sans-serif", background: region === rg ? COLORS.ink : "transparent", color: region === rg ? COLORS.paper : COLORS.gray, border: `1px solid ${region === rg ? COLORS.ink : COLORS.border}` }}>
                      {regionLabel(rg, lang)}{locatedRegion === rg ? t.myLocationSuffix : ""}
                    </button>
                  ))}
                </React.Fragment>
              )}
            </div>
            <button
              onClick={locate}
              title={t.locateTitle}
              className="shrink-0 flex items-center justify-center"
              style={{ width: 30, height: 30, borderRadius: 999, background: COLORS.soft, border: `1px solid ${COLORS.border}`, color: COLORS.ink, fontSize: 14 }}
            >
              <span style={{ display: "inline-block", animation: locating ? "spin 0.8s linear infinite" : "none" }}>⟳</span>
            </button>
          </div>
        )}
      </div>
      {/* 헤더 줄 수가 바뀌어도 목록이 남은 공간을 자동으로 채우도록 flex 사용 */}
      <div className="relative overflow-y-auto" style={{ padding: "16px 16px 0", flex: 1, minHeight: 0, background: COLORS.paper }}>
        {isMockData && (
          <p style={{ fontSize: 10.5, color: COLORS.pink, background: COLORS.pinkSoft, borderRadius: 10, padding: "7px 12px", marginBottom: 12, fontFamily: "'Noto Sans KR', sans-serif" }}>
            {t.mockNotice}
          </p>
        )}
        {loadError ? (
          <div style={{ textAlign: "center", marginTop: 60 }}>
            <p style={{ fontSize: 13, color: COLORS.gray, marginBottom: 14, lineHeight: 1.6 }}>{t.loadError}</p>
            <button onClick={loadRestaurants} style={{ borderRadius: 999, padding: "8px 20px", background: COLORS.pink, color: "#fff", border: "none", fontSize: 13, fontWeight: 700, fontFamily: "'Noto Sans KR', sans-serif" }}>{t.retry}</button>
          </div>
        ) : restaurants === null ? (
          <div style={{ textAlign: "center", marginTop: 60 }}>
            <span style={{ display: "inline-block", fontSize: 22, color: COLORS.pink, animation: "spin 0.8s linear infinite" }}>⟳</span>
            <p style={{ fontSize: 13, color: COLORS.gray, marginTop: 10 }}>{t.loading}</p>
          </div>
        ) : (
          <React.Fragment>
            {isSearching && (
              <p style={{ fontSize: 11.5, color: COLORS.gray, marginBottom: 10, fontFamily: "'Noto Sans KR', sans-serif" }}>
                {t.searchResultPrefix}{trimmed}{t.searchResultSuffix}{list.length}{t.searchResultUnit}
              </p>
            )}
            {list.length === 0 ? (
              <p style={{ textAlign: "center", marginTop: 40, fontSize: 13, color: COLORS.gray }}>
                {isSearching ? t.noResults : t.noRegionData}
              </p>
            ) : (
              list.map((r) => <RestaurantCard key={r.id} r={r} onOpen={setSelected} showRegion={isSearching || region === "all"} lang={lang} />)
            )}
          </React.Fragment>
        )}
      </div>
      {selected && <DetailScreen r={selected} onBack={() => setSelected(null)} lang={lang} />}
      {guideOpen && <ArrivalGuideScreen lang={lang} onClose={() => setGuideOpen(false)} />}
      {regionOpen && (
        <div className="absolute inset-0" style={{ background: "var(--modal-scrim)", zIndex: 40 }} onClick={() => setRegionOpen(false)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute overflow-y-auto"
            style={{ left: 0, right: 0, bottom: 0, maxHeight: "72%", background: COLORS.paper, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20 }}
          >
            <div className="mx-auto" style={{ width: 40, height: 4, borderRadius: 999, background: COLORS.border, marginBottom: 14 }} />
            {!regionCity ? (
              <React.Fragment>
                {/* 1단계: 시·도 선택. 데이터 없는 곳은 흐리게 + "준비 중" */}
                <p style={{ fontWeight: 800, fontSize: 15, color: COLORS.ink, margin: "0 0 12px", fontFamily: "'Noto Sans KR', sans-serif" }}>📍 Region · 지역</p>
                {/* 전국 전체 — 기본값이자 지역 필터 해제 버튼 */}
                <button
                  onClick={() => { setRegion("all"); setRegionOpen(false); }}
                  style={{
                    width: "100%", marginBottom: 8, padding: "13px 8px", borderRadius: 13, fontSize: 13.5, fontWeight: 800,
                    textAlign: "center", fontFamily: "'Noto Sans KR', sans-serif",
                    background: region === "all" ? COLORS.pink : COLORS.soft,
                    color: region === "all" ? "#fff" : COLORS.ink,
                    border: `1px solid ${region === "all" ? COLORS.pink : COLORS.border}`,
                  }}
                >
                  🌏 {allRegionLabel(lang)}
                </button>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, paddingBottom: 8 }}>
                  {REGION_TREE.map((c) => {
                    const ready = c.districts.length > 0;
                    return (
                      <button
                        key={c.key}
                        onClick={ready ? () => setRegionCity(c.key) : undefined}
                        style={{
                          padding: "13px 8px", borderRadius: 13, fontSize: 13.5, fontWeight: 700, textAlign: "center",
                          fontFamily: "'Noto Sans KR', sans-serif",
                          background: COLORS.soft, color: ready ? COLORS.ink : COLORS.gray,
                          border: `1px solid ${COLORS.border}`,
                          opacity: ready ? 1 : 0.55, cursor: ready ? "pointer" : "default",
                        }}
                      >
                        {areaLabel(c, lang)}
                        {!ready && (
                          <span style={{ display: "block", fontSize: 10, fontWeight: 400, color: COLORS.gray, marginTop: 2 }}>{COMING_SOON[lang] || COMING_SOON.en}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </React.Fragment>
            ) : (
              (() => {
                const city = REGION_TREE.find((c) => c.key === regionCity) || REGION_TREE[0];
                return (
                  <React.Fragment>
                    {/* 2단계: 구별로 묶은 동 선택 */}
                    <button onClick={() => setRegionCity(null)} className="flex items-center" style={{ gap: 6, marginBottom: 12, fontWeight: 800, fontSize: 15, color: COLORS.ink, fontFamily: "'Noto Sans KR', sans-serif" }}>
                      <span style={{ fontSize: 17 }}>‹</span> 📍 {areaLabel(city, lang)}
                    </button>
                    {city.districts.map((d) => (
                      <div key={d.name} style={{ marginBottom: 12 }}>
                        <p style={{ fontSize: 11.5, fontWeight: 700, color: COLORS.gray, margin: "0 0 6px", fontFamily: "'Noto Sans KR', sans-serif" }}>{areaLabel(d, lang)}</p>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                          {d.dongs.map((dong) => (
                            <button
                              key={dong}
                              onClick={() => { setRegion(dong); setRegionOpen(false); setRegionCity(null); }}
                              style={{
                                padding: "13px 8px", borderRadius: 13, fontSize: 13.5, fontWeight: 700, textAlign: "center",
                                fontFamily: "'Noto Sans KR', sans-serif",
                                background: region === dong ? COLORS.pink : COLORS.soft,
                                color: region === dong ? "#fff" : COLORS.ink,
                                border: `1px solid ${region === dong ? COLORS.pink : COLORS.border}`,
                              }}
                            >
                              {regionLabel(dong, lang)}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </React.Fragment>
                );
              })()
            )}
          </div>
        </div>
      )}
      {catOpen && (
        <div className="absolute inset-0" style={{ background: "var(--modal-scrim)", zIndex: 40 }} onClick={() => setCatOpen(false)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute overflow-y-auto"
            style={{ left: 0, right: 0, bottom: 0, maxHeight: "72%", background: COLORS.paper, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20 }}
          >
            <div className="mx-auto" style={{ width: 40, height: 4, borderRadius: 999, background: COLORS.border, marginBottom: 14 }} />
            <p style={{ fontWeight: 800, fontSize: 15, color: COLORS.ink, margin: "0 0 12px", fontFamily: "'Noto Sans KR', sans-serif" }}>🗂️ Category · 카테고리</p>
            {/* 큰 이모지 타일 격자 — 글을 몰라도 그림으로 무슨 카테고리인지 알 수 있다 */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, paddingBottom: 8 }}>
              {CATEGORIES.map((c) => {
                const active = category === c.key;
                return (
                  <button
                    key={c.key}
                    onClick={() => { setCategory(c.key); setCatOpen(false); }}
                    className="flex flex-col items-center justify-center"
                    style={{
                      padding: "16px 6px", borderRadius: 16, gap: 7, fontFamily: "'Noto Sans KR', sans-serif",
                      background: active ? COLORS.pink : COLORS.soft,
                      color: active ? "#fff" : COLORS.ink,
                      border: `1px solid ${active ? COLORS.pink : COLORS.border}`,
                    }}
                  >
                    <span style={{ fontSize: 27, lineHeight: 1 }}>{c.emoji || "🗂️"}</span>
                    <span style={{ fontSize: 11.5, fontWeight: 700, textAlign: "center", lineHeight: 1.25 }}>{categoryLabel(c.key, lang)}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
      {langOpen && (
        <div className="absolute inset-0" style={{ background: "var(--modal-scrim)", zIndex: 40 }} onClick={() => setLangOpen(false)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute overflow-y-auto"
            style={{ left: 0, right: 0, bottom: 0, maxHeight: "72%", background: COLORS.paper, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20 }}
          >
            <div className="mx-auto" style={{ width: 40, height: 4, borderRadius: 999, background: COLORS.border, marginBottom: 14 }} />
            <p style={{ fontWeight: 800, fontSize: 15, color: COLORS.ink, margin: "0 0 12px", fontFamily: "'Noto Sans KR', sans-serif" }}>🌐 Language · 언어</p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, paddingBottom: 8 }}>
              {LANGS.map((l) => (
                <button
                  key={l.code}
                  onClick={() => { setLang(l.code); setLangOpen(false); }}
                  style={{
                    padding: "13px 8px", borderRadius: 13, fontSize: 13.5, fontWeight: 700, textAlign: "center",
                    fontFamily: "'Noto Sans KR', sans-serif",
                    background: lang === l.code ? COLORS.pink : COLORS.soft,
                    color: lang === l.code ? "#fff" : COLORS.ink,
                    border: `1px solid ${lang === l.code ? COLORS.pink : COLORS.border}`,
                  }}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
