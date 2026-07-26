// 검색·공유용 메타 정보 (2026-07-26 추가).
//
// 왜 서버에서 만드나:
//   이 앱은 화면을 전부 브라우저에서 그린다(SPA). 그래서 검색엔진과 카톡·페북 미리보기가
//   보는 것은 **처음 내려가는 index.html 한 장뿐**이다. 그 안에 제목·설명·공유 이미지가
//   없으면 구글에는 "K Food" 다섯 글자만 뜨고, 링크를 붙여도 썸네일이 안 나온다.
//   그래서 index.html을 틀로 두고, 요청 언어에 맞는 값을 서버가 끼워 넣어 내려보낸다.
//
// 언어 결정 순서: ?lang= → Accept-Language 헤더 → 영어.
//   (앱 화면 자체는 브라우저에서 다시 판단한다. 여기서 정하는 건 "검색엔진이 볼 언어"다.)

import { SEED_RESTAURANTS } from "./seed.js";

// 배포 주소. canonical·og:url·사이트맵에 쓰이므로 실제 공개 주소여야 한다.
// (로컬에서 띄웠을 때도 이 주소가 들어간다 — 검색엔진에 localhost가 새는 것보다 낫다.)
export const SITE_URL = (process.env.SITE_URL || "https://kfood-t493.onrender.com").replace(/\/$/, "");

// 수록 식당 수는 세어서 쓴다. 문구에 손으로 숫자를 적어 두면 데이터가 늘어도 옛 숫자가 남는다.
const PLACE_COUNT = SEED_RESTAURANTS.length;

// %N% 자리에 그 언어 방식으로 쓴 식당 수가 들어간다 (1,370 / 1.370 / 1 370).
// code   : 앱이 쓰는 언어 코드 (STRINGS의 키와 같아야 한다)
// bcp47  : hreflang·lang 속성에 쓰는 표준 코드 (zh는 간체/번체를 구분해야 한다)
// ogLocale: 페이스북·카톡이 읽는 형식
const L = [
  {
    code: "ko", bcp47: "ko", ogLocale: "ko_KR",
    title: "Kfood — 광고 아닌 실제 언급으로 고른 전국 맛집",
    desc: "블로그·유튜브에서 실제로 언급된 횟수만으로 고른 전국 맛집 %N%곳. 협찬 글은 걸러냈습니다. 12개 언어, 설치 없이 바로 씁니다.",
  },
  {
    code: "en", bcp47: "en", ogLocale: "en_US",
    title: "Kfood — Korean Restaurants People Actually Talk About",
    desc: "Find Korea's most talked-about restaurants, ranked only by real blog and YouTube mentions — never by ads. %N% places across Korea, in 12 languages. No install needed.",
  },
  {
    code: "ja", bcp47: "ja", ogLocale: "ja_JP",
    title: "Kfood — 広告ではなく口コミで選んだ韓国グルメ",
    desc: "ブログとYouTubeで実際に語られた回数だけで選んだ韓国全国の名店%N%軒。PR記事は除外しています。12言語対応、インストール不要。",
  },
  {
    code: "zh", bcp47: "zh-Hans", ogLocale: "zh_CN",
    title: "Kfood — 不靠广告，只看真实口碑的韩国美食",
    desc: "根据博客和YouTube上真实提及次数筛选的韩国全国%N%家餐厅，已过滤广告软文。支持12种语言，无需安装即可使用。",
  },
  {
    code: "zhTW", bcp47: "zh-Hant", ogLocale: "zh_TW",
    title: "Kfood — 不靠廣告，只看真實口碑的韓國美食",
    desc: "根據部落格與YouTube上真實提及次數篩選的韓國全國%N%家餐廳，已過濾廣告文。支援12種語言，無需安裝即可使用。",
  },
  {
    code: "es", bcp47: "es", ogLocale: "es_ES",
    title: "Kfood — Restaurantes coreanos de los que se habla de verdad",
    desc: "Descubre los restaurantes más mencionados de Corea, ordenados solo por menciones reales en blogs y YouTube, nunca por publicidad. %N% sitios, 12 idiomas, sin instalar nada.",
  },
  {
    code: "fr", bcp47: "fr", ogLocale: "fr_FR",
    title: "Kfood — Les restaurants coréens dont on parle vraiment",
    desc: "Trouvez les restaurants les plus mentionnés de Corée, classés uniquement selon les mentions réelles sur les blogs et YouTube, jamais selon la publicité. %N% adresses, 12 langues, sans installation.",
  },
  {
    code: "de", bcp47: "de", ogLocale: "de_DE",
    title: "Kfood — Koreanische Restaurants, über die wirklich geredet wird",
    desc: "Finde Koreas meistgenannte Restaurants – sortiert allein nach echten Erwähnungen in Blogs und auf YouTube, nie nach Werbung. %N% Orte, 12 Sprachen, ohne Installation.",
  },
  {
    code: "vi", bcp47: "vi", ogLocale: "vi_VN",
    title: "Kfood — Quán ăn Hàn Quốc được nhắc đến thật sự",
    desc: "Tìm những quán ăn được nhắc đến nhiều nhất ở Hàn Quốc, xếp hạng chỉ theo lượt nhắc thật trên blog và YouTube, không theo quảng cáo. %N% địa điểm, 12 ngôn ngữ, không cần cài đặt.",
  },
  {
    code: "th", bcp47: "th", ogLocale: "th_TH",
    title: "Kfood — ร้านอาหารเกาหลีที่คนพูดถึงจริง",
    desc: "ค้นหาร้านอาหารในเกาหลีที่ถูกพูดถึงมากที่สุด จัดอันดับจากการกล่าวถึงจริงในบล็อกและ YouTube ไม่ใช่จากโฆษณา %N% ร้านทั่วประเทศ 12 ภาษา ไม่ต้องติดตั้ง",
  },
  {
    code: "ru", bcp47: "ru", ogLocale: "ru_RU",
    title: "Kfood — корейские рестораны, о которых говорят по-настоящему",
    desc: "Самые упоминаемые рестораны Кореи: рейтинг только по реальным упоминаниям в блогах и на YouTube, а не по рекламе. %N% мест, 12 языков, без установки.",
  },
  {
    code: "id", bcp47: "id", ogLocale: "id_ID",
    title: "Kfood — Restoran Korea yang benar-benar dibicarakan",
    desc: "Temukan restoran yang paling banyak dibicarakan di Korea, diurutkan hanya dari sebutan nyata di blog dan YouTube, bukan dari iklan. %N% tempat, 12 bahasa, tanpa perlu instal.",
  },
];

// 숫자를 각 언어 방식으로 적는다. Intl을 못 쓰는 환경이면 기본 표기로 돌아간다.
function localizedCount(bcp47) {
  try {
    return PLACE_COUNT.toLocaleString(bcp47);
  } catch (e) {
    return String(PLACE_COUNT);
  }
}

export const SEO = L.map((l) => ({ ...l, desc: l.desc.replace("%N%", localizedCount(l.bcp47)) }));
const BY_CODE = new Map(SEO.map((l) => [l.code, l]));
export const DEFAULT_LANG = "en";

// 브라우저가 보낸 Accept-Language를 앱의 언어 코드로 바꾼다.
// 예: "ja,en-US;q=0.9" → ja / "zh-TW,zh;q=0.9" → zhTW
function fromAcceptLanguage(header) {
  if (!header) return null;
  const wanted = String(header)
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      return { tag: tag.toLowerCase(), q: q ? parseFloat(q.slice(2)) || 0 : 1 };
    })
    .filter((x) => x.tag)
    .sort((a, b) => b.q - a.q);
  for (const { tag } of wanted) {
    if (tag === "*") continue;
    if (tag.startsWith("zh")) {
      return /tw|hant|hk|mo/.test(tag) ? "zhTW" : "zh";
    }
    const two = tag.slice(0, 2);
    if (BY_CODE.has(two)) return two;
  }
  return null;
}

// 이 요청에 쓸 언어를 고른다. ?lang=이 가장 강하다(링크로 언어를 지정할 수 있게).
export function pickLang(req) {
  const asked = req.query && typeof req.query.lang === "string" ? req.query.lang : null;
  if (asked && BY_CODE.has(asked)) return asked;
  return fromAcceptLanguage(req.headers && req.headers["accept-language"]) || DEFAULT_LANG;
}

export function seoFor(code) {
  return BY_CODE.get(code) || BY_CODE.get(DEFAULT_LANG);
}

// 속성값에 그대로 넣어도 안전하게 만든다.
function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// 각 언어 주소. 기본 언어도 ?lang=을 붙여 하나의 규칙으로 통일한다.
function urlFor(code) {
  return `${SITE_URL}/?lang=${encodeURIComponent(code)}`;
}

// index.html 틀에 이 언어의 값을 끼워 넣는다.
export function renderIndex(template, code) {
  const s = seoFor(code);
  const canonical = urlFor(s.code);
  // 같은 내용의 다른 언어판을 검색엔진에 알려 준다. 어느 언어도 아닌 방문자에게는
  // x-default(언어 지정 없는 주소)를 보여 주면 서버가 Accept-Language로 판단한다.
  const alternates = [
    ...SEO.map((l) => `<link rel="alternate" hreflang="${l.bcp47}" href="${esc(urlFor(l.code))}" />`),
    `<link rel="alternate" hreflang="x-default" href="${esc(SITE_URL + "/")}" />`,
  ].join("\n");

  return template
    .replaceAll("%LANG%", esc(s.bcp47))
    .replaceAll("%TITLE%", esc(s.title))
    .replaceAll("%DESC%", esc(s.desc))
    .replaceAll("%OG_LOCALE%", esc(s.ogLocale))
    .replaceAll("%CANONICAL%", esc(canonical))
    .replaceAll("%SITE_URL%", esc(SITE_URL))
    .replaceAll("%LANG_CODE%", esc(s.code))
    .replaceAll("%ALTERNATES%", alternates);
}

// 홈 화면에 추가했을 때 쓰이는 정보. 아이콘·이름·시작 주소.
export function manifestFor(code) {
  const s = seoFor(code);
  return {
    name: s.title,
    short_name: "Kfood",
    description: s.desc,
    lang: s.bcp47,
    dir: "ltr",
    // 홈 화면 아이콘으로 열었다는 표시를 남긴다 — 광고비를 안 쓰는 대신
    // "무엇이 실제로 쓰이는지"는 이런 표시로만 셀 수 있다.
    start_url: `/?lang=${encodeURIComponent(s.code)}&from=homescreen`,
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#FCF9F8",
    theme_color: "#DA291C",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}

export function robotsTxt() {
  return [
    "User-agent: *",
    "Allow: /",
    // API는 사람이 읽을 페이지가 아니고, 크롤러가 계속 부르면 무료 서버가 버티지 못한다.
    "Disallow: /api/",
    "",
    `Sitemap: ${SITE_URL}/sitemap.xml`,
    "",
  ].join("\n");
}

// 언어판 12개를 서로 alternate로 묶어 알려 준다.
// (도시별 주소는 아직 없다. 만들면 여기에 함께 넣는다 — 그때가 검색 유입이 크게 늘 지점이다.)
export function sitemapXml() {
  const entries = SEO.map((l) => {
    const alts = SEO.map(
      (a) => `    <xhtml:link rel="alternate" hreflang="${a.bcp47}" href="${esc(urlFor(a.code))}" />`
    ).join("\n");
    return [
      "  <url>",
      `    <loc>${esc(urlFor(l.code))}</loc>`,
      alts,
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${esc(SITE_URL + "/")}" />`,
      "    <changefreq>weekly</changefreq>",
      `    <priority>${l.code === DEFAULT_LANG ? "1.0" : "0.8"}</priority>`,
      "  </url>",
    ].join("\n");
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
    '        xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...entries,
    "</urlset>",
    "",
  ].join("\n");
}
