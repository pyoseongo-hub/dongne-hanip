// K Food 백엔드 서버 (Node.js + Express).
// 역할:
//   1. public/ 폴더의 프론트엔드(index.html)를 브라우저에 전달
//   2. 네이버 블로그 검색·유튜브 검색을 대신 호출 (API 키를 브라우저에 숨기기 위함)
//   3. 식당 목록을 실제 검색 결과(언급 횟수, 출처 링크)로 채워서 제공
import "dotenv/config";
import express from "express";
import { acceptMetric, acceptStreetOrigin, acceptStreetMetric } from "./visitor-metrics.js";
import compression from "compression";
import { 계량기 } from "./bytes-meter.js";
import { 문지기, 차단목록 } from "./bot-gate.js";
import path from "node:path";
import os from "node:os";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { SEED_RESTAURANTS } from "./seed.js";
import { searchBlog, naverConfigured } from "./naver.js";
import { sponsoredRatio, splitCounts } from "./blog-ads.js";
import { searchVideos, youtubeConfigured, isBlockedThumbnail, isPoliticalVideo } from "./youtube.js";
import { titleMentions, isRoundupTitle, nameMentions } from "./grade-rules.js";
import { loadYoutubeData, getYoutubeData, youtubeDataCount } from "./youtube-store.js";
import { loadBlogData, getBlogData, blogDataCount } from "./blog-store.js";
import { placesConfigured } from "./google-places.js";
import { loadPhotosData, getPhotoData, photosDataCount, loadGalleryData, getGalleryPhotos } from "./photos-store.js";
import { loadBadgesData, getBadgeAwards } from "./badges-store.js";
import { loadMuniVideos, getMuniVideos } from "./muni-videos-store.js";
import { loadCoordsData, getCoords, coordsCount } from "./coords-store.js";
import { loadCuisineDict, applyCuisineDict, cuisineDictSize } from "./cuisine-store.js";
import { loadStationData, getStation, stationCount } from "./station-store.js";
import { loadReviews, getReviews, addReview, reviewSummary, reviewCount, LIMITS as REVIEW_LIMITS } from "./reviews.js";
// 목록을 거르고 정렬하는 규칙 — app.jsx와 **같은 규칙**을 쓰려고 따로 뺐다(server/catalog.js).
import { queryPage, nonEmptyCategories, categoryTiles, regionDongs, matchCategory, hasRealPhoto } from "./catalog.js";
import { CATEGORY_ROWS, localityWords, REGION_TREE } from "../scripts/lib/app-consts.mjs";
import { SEO_DISTRICTS } from "./seo-districts.js";
import { SEO_HUBS, SEO_CITIES } from "./seo-cities.js";
import { SEO_CUISINES } from "./seo-cuisines.js";
import { SEO_LANGS, DEFAULT_HL, isSeoLang, SEO_TEXT, CUISINE_TEXT, SEO_TAGLINE, SEO_NAV_LABEL, NB_NAMES, PLACE_TEXT, FACT_LABEL, GRADE_TEXT } from "./seo-i18n.js";
import { SEO_PLACES, placeById, placePathSet } from "./seo-places.js";

// 🎯 화면에 내려보내는 유튜브 영상도 등급 판정과 **같은 잣대**로 거른다 (2026-08-02).
//   그동안 등급은 titleMentions(상호+지역이 제목에 있어야 인정)로 걸렀는데,
//   '관련 유튜브 영상' 목록은 검색 상위를 그대로 내려보냈다. 그래서 가능동 가게 화면에
//   파주·포천·고양 영상이 떴다(사용자가 화면 캡처로 짚음). 잣대는 하나여야 한다.
//   localityWords는 REGION_TREE를 매번 훑으므로 지역별로 한 번만 계산해 둔다.
const localityMemo = new Map();
function localityFor(region) {
  if (!localityMemo.has(region)) localityMemo.set(region, localityWords(region));
  return localityMemo.get(region);
}

// 미리 받아 저장해 둔 유튜브 데이터·실제 음식 사진을 서버 시작 시 한 번 읽어 둔다.
loadYoutubeData();
// 📷 **사람이(또는 AI가 이미지를 보고) 고른 사진의 명단** (2026-08-03).
//   photo-decisions.json에 "이 가게는 후보 중 n번 사진"이라고 적혀 있으면 그 사진은
//   음식 사진을 보고 고른 것이다. 명단에 없는 사진은 구글 '첫 번째 사진'을 자동으로
//   받은 것 — 대부분 간판·건물 외관이라(사용자가 화면 캡처로 짚음) 카드 우선순위를 낮춘다.
let curatedPhotoIds = new Set();
try {
  const dec = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "photo-decisions.json"), "utf8"));
  curatedPhotoIds = new Set(Object.keys(dec).filter((k) => dec[k] !== null && dec[k] !== undefined));
} catch { /* 파일이 없으면 빈 명단 */ }
loadBlogData(); // 미리 세어 둔 블로그 언급 수 (없으면 빈 채로 시작 — 앱은 정상 동작)
loadPhotosData();
loadGalleryData();
loadBadgesData(); // 공공 인증 배지(백년가게·착한가격업소) — seed의 손 확인 awards와 응답에서 합친다
loadMuniVideos(); // 🏛️ 지자체 공식 채널 영상 — '관련 유튜브 영상' 목록에 합친다 (등급 계산에는 안 씀)
// 🍚 **음식 종류 번역을 메모리에서 도로 붙인다** (2026-09-20).
//   seed.js 는 곳마다 cuisineEn·Ja·Zh·ZhTW·Vi 를 전부 들고 있었다. 서로 다른 값은
//   1,104가지뿐인데 207,312번 저장하던 셈이라 **28.9MB** 였고, 언어 하나가 파일을 7MB 씩
//   키워 100MB 벽에 두 번 부딪혔다(한 번은 번역 한도까지 날렸다).
//   이제 사전 한 벌(data/cuisine-i18n.json, 0.2MB)로 빼 두고 여기서 붙인다.
//   ⚠️ **빈 칸만 채운다.** 그 집만의 값(9,542칸)은 seed.js 에 그대로 있고 안 건드린다.
//   ⚠️ 이 줄이 **catalog 검색보다 먼저** 와야 한다 — 검색이 cuisineEn/Ja/Zh 를 본다.
//      seed 의 행 객체를 제자리에서 고치므로, 같은 객체를 보는 곳은 전부 함께 채워진다.
loadCuisineDict();
const CUISINE_FILLED = applyCuisineDict(SEED_RESTAURANTS);
loadCoordsData(); // 📍 길찾기 목적지 확정용 좌표 (없으면 이름 길찾기로 동작)
loadStationData(); // 🚇 가장 가까운 지하철역 (없으면 화면에서 역 칸을 숨긴다)
loadReviews(); // ✍️ 손님이 쓴 리뷰 (없으면 빈 채로 시작)
// YOUTUBE_LIVE=1 일 때만 손님 요청에서 실시간 유튜브 검색을 한다(테스트용).
// 평소에는 저장 파일만 써서 할당량을 전혀 소모하지 않는다.
const YOUTUBE_LIVE = process.env.YOUTUBE_LIVE === "1";
// BLOG_LIVE=1 일 때만 손님 요청에서 실시간 네이버 블로그 검색을 한다.
// 기본은 꺼짐 — 켜면 목록 한 번에 식당 수만큼 네이버를 부르게 되어 서버가 버티지 못한다.
const BLOG_LIVE = process.env.BLOG_LIVE === "1";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;

// 📏 **길별 계량기 — 제일 먼저 건다.** 아래 압축·사진·정적파일까지 **전부** 세야
//    "무엇이 대역폭을 먹나"가 나온다. 뒤에 걸면 앞에서 끝난 응답을 못 센다.
//    재는 값은 **압축된 뒤 실제로 선로에 나간 바이트**다(server/bytes-meter.js 머리말).
const 바이트 = 계량기();
app.use(바이트.미들웨어);

// 🚪 **문지기는 계량기 바로 뒤에 둔다.** 앞에 두면 막은 요청이 계량기에 안 잡혀
//    "얼마나 아꼈나"를 영영 못 센다. 막힌 응답도 바이트는 나가므로(작지만) 세는 게 맞다.
const 문 = 문지기();

/**
 * 🧠 **메모리 최고치를 기억한다.** 30초마다 들여다보고 가장 큰 값만 남긴다.
 *    왜 이렇게 — `/_bytes` 를 부르는 순간의 값만 보면 **한가한 때의 값**이다.
 *    천장에 닿는 것은 붐빌 때이고, 그때 우리는 안 보고 있다.
 */
let 최고rss = 0;
const 최고메모리 = () => Math.round(최고rss / 1048576);
setInterval(() => {
  const r = process.memoryUsage().rss;
  if (r > 최고rss) 최고rss = r;
}, 30_000).unref();
app.use(문.미들웨어);

// 📦 응답 압축 (2026-07-26 추가).
//   /api/restaurants 응답이 **2.48 MB**였다. 화면(HTML·JS)은 금방 뜨는데 목록만
//   "불러오는 중..."에서 한참 걸리고 가끔 실패하던 이유가 이 크기다.
//   특히 서버가 싱가포르에 있어 한국에서 받으면 더 오래 걸린다.
//   gzip을 켜면 같은 내용이 **586 KB**로 줄어든다 — 4배 차이. 브라우저가 알아서 풀어 준다.
app.use(compression());

// ✍️ 리뷰 본문을 읽기 위한 파서. **크기를 조인다** — 리뷰는 600자 한도라 16KB면 넉넉하고,
//    이걸 안 조이면 누가 큰 덩어리를 던져 메모리를 밀어낼 수 있다.
app.use(express.json({ limit: "16kb" }));
app.post("/_visitor-count", acceptMetric);
app.post("/_street-count", acceptStreetOrigin, express.text({ type: "text/plain", limit: 16, inflate: false }), acceptStreetMetric);

// 🖼️ **사진은 오래 캐시한다** (2026-07-31).
//   `/photos/1712.jpg`의 내용은 바뀌지 않는다 — **id를 재사용하지 않기 때문이다**
//   (CLAUDE.md 🔀 규칙. 지우고 물려주면 남의 집 사진이 뜬다). 그래서 한 번 받은 사진은
//   다시 받을 이유가 없다. 스크롤을 오르내리거나 다음 날 다시 열어도 그대로 쓴다.
//   사진이 5,815장 · 평균 339KB이라 이 한 줄이 재방문 트래픽의 대부분을 없앤다.
//   ⚠️ 사진을 **바꿔야 하면 파일 이름을 바꾼다**(예: 1712-2.jpg). 같은 이름으로 덮어쓰면
//      이미 받아 간 사람에게는 1년 동안 옛 사진이 보인다.
const YEAR = 365 * 24 * 60 * 60;
app.use("/photos", express.static(path.join(__dirname, "..", "public", "photos"), {
  maxAge: YEAR * 1000,
  immutable: true,
}));

// 🏷️ **장르 아이콘만 10분 캐시** (2026-10-16). 왜 public/ 전체에서 잘라 냈는가 —
//   대역폭 장부(data/bandwidth.json)에서 `/caticons/` 가 **전체의 30%**를 먹고 있었다.
//   59장에 5.2MB다. 그때까지 메모는 "사진이 범인일 것"이라고 적어 뒀는데 사진은 **2%**였다.
//   🚨 `no-cache` 는 "받지 마라"가 아니라 "묻고 받아라"다. 브라우저는 ETag로 물어보고
//      안 바뀌면 304(본문 0바이트)를 받는다 — **그런데 크롤러는 묻지 않는다.**
//      메타·페이스북 링크 미리보기 로봇이 전체 대역폭의 25%를 쓰면서 5.2MB를 매번 통째로
//      다시 받아 갔다. 아래 "304만 오가므로 거의 0"이라는 설명은 **사람 손님에게만 맞는 말**이었다.
//   ⏳ 왜 1년이 아니고 10분인가 — public/sw.js 에 적혀 있다: *"같은 파일명(caticons/krmeal.png
//      등)의 내용만 바꾸는 일이 실제로 생겨서"*. 길게 걸면 아이콘을 바꿔도 손님 화면이 안 바뀐다.
//      10분은 **한 번 방문 안에서는 다시 안 받고**, 아이콘을 바꿔도 10분 뒤엔 반영되는 선이다.
//      사진(1년·immutable)과 다른 이유가 이것이다 — 사진은 파일 이름을 바꿔서 교체한다.
const CATICON_CACHE = 10 * 60; // 초
app.use("/caticons", express.static(path.join(__dirname, "..", "public", "caticons"), {
  etag: true,
  maxAge: CATICON_CACHE * 1000,
}));

// 나머지 정적 파일(app.js·index.html·로고)은 **매번 확인**한다. 배포하면 곧바로 반영돼야 한다.
//   ETag가 같으면 304만 오가므로 실제 전송량은 거의 0이다.
// 🔢 첫 화면의 "곳 수"를 손으로 적어 두면 반드시 낡는다 (2026-09-09에 발견).
//    index.html에 **1,370곳**이라고 적혀 있었는데 그때 이미 187,539곳이었다 —
//    137배를 깎아서 말하고 있었던 셈이다. 이 두 줄은 구글 검색 결과에 그대로 뜨는
//    자리라, 이 앱의 가장 큰 자산(CLAUDE.md 초심 ⑤)을 스스로 감추고 있었다.
//    그래서 정적 파일로 내보내기 **전에** 숫자만 실제 seed 개수로 갈아 끼운다.
//    (자리표시자를 쓰지 않고 진짜 숫자를 두는 이유 — 이 갈아끼우기가 언젠가
//     깨지더라도 화면에 `__PLACE_COUNT__` 같은 날것이 뜨지 않게 하기 위함이다.)
const PLACE_COUNT_RE = /[\d,]+\+? places across Korea/;
const roundedPlaceCount = () =>
  `${(Math.floor(SEED_RESTAURANTS.length / 1000) * 1000).toLocaleString("en-US")}+ places across Korea`;
// 이 요청을 어느 언어로 낼까. 주소 칸(/ja/…)이 먼저, 없으면 옛 방식(?hl=ja), 그것도 없으면 영어.
const pickHl = (req) => {
  const v = req.seoHl || req.query.hl;
  return isSeoLang(v) ? String(v) : DEFAULT_HL;
};

// 🌐 **주소 앞의 언어 칸을 벗겨 낸다** — `/ja/seoul/myeongdong` → `/seoul/myeongdong?hl=ja`.
//   이렇게 한 줄에서 갈아 끼우면 **아래 라우트를 하나도 안 고쳐도** 언어 주소가 전부 걸린다.
//   (624장 × 5개 언어 = 3,120개 라우트를 따로 등록하면 모든 요청이 그 긴 목록을 지나야 한다.)
//   ⚠️ 시·도 열쇠(seoul·busan…)와 음식 열쇠(korean-bbq…)는 전부 세 글자가 넘어 언어 칸과
//      겹치지 않는다. 겹치면 주소가 안 갈리므로, 새 열쇠를 만들 때 확인할 것.
app.use((req, res, next) => {
  const m = /^\/([a-z]{2}(?:-[a-z]{2})?)(\/.*)?$/.exec(req.path);
  const hl = m && SEG_TO_HL[m[1]];
  if (!hl) return next();
  const rest = m[2] || "/";
  const qs = req.url.split("?")[1] || "";
  req.url = rest + (qs ? "?" + qs : "");
  // 🚨 **주소를 고쳐도 Express는 물음표 뒤를 다시 읽지 않는다**(req.query는 한 번 만들고 기억한다).
  //    그래서 `?hl=ja`를 붙여 봐야 소용이 없다 — 확인하는 데 한참 걸린 자리다.
  //    → 언어를 **요청에 직접 적어** 둔다. 아래 pickHl이 이걸 먼저 본다.
  req.seoHl = hl;
  next();
});

app.get("/", (req, res, next) => {
  let html;
  try { html = fs.readFileSync(indexHtmlPath, "utf8"); } catch { return next(); }
  // 🌐 첫 화면에도 언어판을 신고한다 — 사이트에서 가장 많이 걸리는 페이지다.
  //    (제목·설명 자체를 언어별로 바꾸는 건 아직 안 한다. index.html의 문구는
  //     지역 이름이 안 들어가는 한 문장이라 틀로 못 만든다 — 손으로 옮겨야 한다.)
  const hl = pickHl(req);
  const lang = SEO_LANGS.find((l) => l.hl === hl);
  // 🌐 **주소가 언어를 말했을 때만** 앱에 언어를 심는다 (2026-10-04에 잡은 버그).
  //
  //   `__SEO_HL__` 의 뜻은 「**주소가** 이 언어라고 말했다」다. 그런데 `/` 는 아무
  //   언어도 말하지 않는다 — 그런데도 pickHl 이 기본값 "en" 을 돌려주는 바람에
  //   **첫 화면에 늘 "en" 이 심기고 있었다.**
  //   앱의 detectLang() 은 `__SEO_HL__` 을 `navigator.language` 보다 **먼저** 보므로,
  //   한국어 폰으로 주소 없이 열면 심어 준 "en" 이 폰 언어를 이겨 **영어가 떴다.**
  //   바로 그 윗줄 주석에 "폰이 쓰는 언어를 그대로 따라간다"고 적어 둔 규칙이
  //   **실제로는 첫 화면에서 한 번도 참이 아니었다.**
  //
  //   ⚠️ `/ja/…` 같은 언어 주소에서는 그대로 심어야 한다 — 거기서는 주소가 진짜로
  //      언어를 말했으니까. 일본어 검색으로 들어온 사람이 영어를 보면 안 된다.
  //   ⚠️ canonical·hreflang·`<html lang>` 은 **건드리지 않는다.** 그건 검색엔진용이고
  //      지금도 맞게 나간다. 여기서 끄는 것은 **앱에 주는 귀띔 한 줄**뿐이다.
  const urlSaidLang = isSeoLang(req.seoHl || req.query.hl);
  res.set("Content-Type", "text/html; charset=utf-8").set("Cache-Control", "no-cache");
  res.send(
    html
      .replace(PLACE_COUNT_RE, roundedPlaceCount())
      .replace(/<html lang="[^"]*"/, `<html lang="${lang.htmlLang}"`)
      .replace("</head>",
        `<link rel="canonical" href="${altUrl("/", hl)}" />\n${hreflangLinks("/")}\n` +
        (urlSaidLang ? `<script>window.__SEO_HL__=${JSON.stringify(hl)};</script>\n` : "") +
        `</head>`)
      // 🔗 첫 화면은 **사이트에서 가장 힘이 센 페이지**다. 여기서 시·도와 큰 음식 페이지로
      //    이어 주면 그 힘이 아래로 흐른다. 링크가 없으면 6,300장이 고아로 남는다.
      // 🌐 WebSite — "이 사이트의 이름은 Kfood다"라고 구글에 알린다. 검색 결과의
      //    사이트 이름 표시에 쓰인다. 화면에 없는 것은 적지 않는다(검색창 기능은 없으므로 안 적는다).
      .replace("</head>",
        `<script type="application/ld+json">${JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            { "@type": "WebSite", name: "Kfood", url: SEO_DOMAIN + "/", inLanguage: lang.htmlLang,
              publisher: { "@id": SEO_DOMAIN + "/#org" } },
            // 🏛️ **누가 만들었나** — AI 검색은 출처의 정체를 못 찾으면 인용하지 않는다.
            //    ⚠️ 지어내지 않는다. 우리가 실제로 아는 것만: 이름 · 주소 · 무엇을 하는 곳인가 ·
            //       **어떤 기준으로 순위를 매기나(/how-we-rank)**. 창립일·직원 수 같은 건 안 적는다.
            { "@type": "Organization", "@id": SEO_DOMAIN + "/#org",
              name: "Kfood", url: SEO_DOMAIN + "/",
              description: SEO_TAGLINE[hl] || SEO_TAGLINE[DEFAULT_HL],
              publishingPrinciples: SEO_DOMAIN + "/how-we-rank" },
          ],
        }).replace(/</g, "\\u003c")}</script>\n</head>`)
      .replace("</body>", `${homeIndexBlock(hl)}\n</body>`)
  );
});

app.use(express.static(path.join(__dirname, "..", "public"), {
  etag: true,
  setHeaders: (res) => res.setHeader("Cache-Control", "no-cache"),
}));

// 🔎 SEO 랜딩페이지 (2026-09-08, 사용자 지시 — 성수·홍대·부산 등 외국인 검색량 많은
//    동네만 우선). 지금 앱은 순수 클라이언트 SPA라 주소가 사실상 하나뿐이라(?place=123
//    쿼리스트링만 바뀜) 구글이 페이지 하나로만 본다. 아래 경로는 같은 index.html을 주되
//    <title>·<meta description>·canonical만 동네별로 바꿔 끼우고, 화면 자체는
//    window.__SEO_REGION__을 app.jsx가 읽어 그 동네로 미리 걸러서 보여준다 —
//    실제 렌더된 목록도 동네마다 달라지므로 구글이 두 번째로 렌더링해서 읽어도
//    내용이 진짜로 다르다(가짜로 메타태그만 바꾸는 클로킹이 아니다).
const SEO_DOMAIN = "https://kfood-t493.onrender.com";
const escapeHtml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const indexHtmlPath = path.join(__dirname, "..", "public", "index.html");

// 🗺️ 시·도 허브(`/jeju`)와 도시 페이지(`/gyeongbuk/gyeongju`)를 동네 페이지와 같은
//    방식으로 낸다 (2026-09-09). 왜 만들었는지는 scripts/gen-seo-cities.mjs 머리말 참고 —
//    한 줄로 줄이면 **SEO 페이지 37장 중 33장이 서울이었다.**
// 🍳 음식 × 도시(499장)를 **같은 목록에 넣는다** — 라우트·사이트맵·길 표시·hreflang이
//    전부 이 목록 하나를 보므로, 여기에 넣으면 나머지가 저절로 따라온다.
//    잣대를 한 곳에 두는 것이 이 저장소의 방식이다(둘이면 반쪽만 적용된다).
const SEO_PAGES = [...SEO_HUBS, ...SEO_CITIES, ...SEO_DISTRICTS, ...SEO_CUISINES];

// 🔢 설명문의 {n}에 넣을 실제 곳수. 요청마다 187,623곳을 훑으면 느리므로
//    **동네별 곳수를 한 번만 세어 두고** 페이지가 덮는 동네만 더한다.
//    (숫자를 파일에 적어 두지 않는 이유는 첫 화면과 같다 — 손으로 적은 수는 낡는다.)
const placesPerDong = new Map();
for (const r of SEED_RESTAURANTS) placesPerDong.set(r.region, (placesPerDong.get(r.region) || 0) + 1);
const pageCountCache = new Map();
function placeCountOf(regionValue) {
  if (pageCountCache.has(regionValue)) return pageCountCache.get(regionValue);
  const dongs = regionDongs(regionValue);
  let n = 0;
  if (dongs) for (const g of dongs) n += placesPerDong.get(g) || 0;
  else n = SEED_RESTAURANTS.length;
  pageCountCache.set(regionValue, n);
  return n;
}

// 🍳 음식 × 도시 곳수. **앱 화면과 같은 함수(matchCategory)로 센다** — 잣대가 둘이면
//    "페이지엔 680곳인데 눌러 보니 3곳"이 된다. 값은 한 번만 세고 기억해 둔다(499장이다).
const cuisineCountCache = new Map();
function cuisineCountOf(page) {
  const key = page.path;
  if (cuisineCountCache.has(key)) return cuisineCountCache.get(key);
  const dongs = regionDongs(page.regionValue);
  let n = 0;
  for (const r of SEED_RESTAURANTS) {
    if (dongs && !dongs.has(r.region)) continue;
    if (matchCategory(r, page.cat, false)) n++;
  }
  cuisineCountCache.set(key, n);
  return n;
}

const PLACE_LANG_FIELD = { en: ["nameEn", "cuisineEn", "summaryEn"], ko: ["name", "cuisine", "summary"],
  ja: ["nameJa", "cuisineJa", "summaryJa"], zh: ["nameZh", "cuisineZh", "summaryZh"],
  zhTW: ["nameZh", "cuisineZh", "summaryZhTW"], vi: ["nameEn", "cuisineEn", "summaryVi"] };

// ─────────────────────────────────────────────────────────────────────────────
// 🔗 **검색엔진이 읽는 속살** (2026-09-11, 사용자 지시 2순위)
//
//   무엇이 문제였나 — 서버가 내보내는 HTML에 **h1이 0개, 내부 링크가 0개**였다.
//   앱은 React가 나중에 그리는데, 구글이 처음 읽는 건 그 전 화면이다. 그래서
//   6,300장이 **사이트맵 목록으로만 존재하고 서로 손을 안 잡고 있었다.**
//   구글은 링크를 따라다니며 "이게 중요하구나"를 배우는데 그 신호가 통째로 없었다.
//
//   ⚠️ **화면(디자인)은 건드리지 않는다**(사용자 지시). 그래서 이 덩어리는 #root 바깥에
//      두고 눈에 안 보이게 잘라 둔다(.seo-index, index.html 참고). 숨기는 것이지
//      속이는 것이 아니다 — 적는 내용은 그 페이지가 실제로 보여 주는 것과 같고,
//      링크는 전부 진짜로 열리는 주소다.
//   ⚠️ 링크는 **진짜 <a href>**여야 한다. 버튼이나 onClick은 구글이 못 따라간다.

// 사진 있는 가게(=페이지가 있는 가게)를 동네별로 미리 묶어 둔다. 페이지마다 다시 훑으면
// 189,668곳을 매 요청마다 도는 셈이라 느려진다.
const seoPlacesByDong = new Map();
for (const sp of SEO_PLACES) {
  const r = placeById.get(String(sp.id));
  if (!r) continue;
  if (!seoPlacesByDong.has(r.region)) seoPlacesByDong.set(r.region, []);
  seoPlacesByDong.get(r.region).push({ path: sp.path, r });
}

const esc = (x) => escapeHtml(String(x == null ? "" : x));
/** 그 언어의 가게 이름. 없으면 영어 → 한국어 순으로 — 지어내지 않는다. */
const placeName = (r, hl) => r[(PLACE_LANG_FIELD[hl] || PLACE_LANG_FIELD[DEFAULT_HL])[0]] || r.nameEn || r.name;
/** 제목에서 " | Kfood"를 뗀 것 — h1과 링크 글씨로 쓴다. */
const headingOf = (page, hl) => seoTextFor(page, hl).title.replace(/\s*\|\s*Kfood\s*$/, "");
const linkTo = (page, hl) => `<a href="${altUrl(page.path, hl)}">${esc(headingOf(page, hl))}</a>`;

/** 그 페이지가 보여 주는 가게 몇 곳 — 실제로 열리는 가게 페이지로 잇는다. */
function placeLinks(page, hl, limit = 24) {
  const dongs = regionDongs(page.regionValue);
  const out = [];
  for (const [dong, list] of seoPlacesByDong) {
    if (dongs && !dongs.has(dong)) continue;
    for (const { path: pp, r } of list) {
      if (page.cat && !matchCategory(r, page.cat, false)) continue;
      out.push(`<a href="${altUrl(pp, hl)}">${esc(placeName(r, hl))}</a>`);
      if (out.length >= limit) return out;
    }
  }
  return out;
}

/** 이 페이지에서 갈 만한 곳들. 종류마다 다르다. */
function relatedLinks(page, hl) {
  const links = [];
  const seen = new Set([page.path]);
  const push = (pg) => { if (pg && !seen.has(pg.path)) { seen.add(pg.path); links.push(linkTo(pg, hl)); } };

  if (page.parentPath) push(pageByPath.get(page.parentPath));
  else {
    const up = page.path.slice(0, page.path.lastIndexOf("/"));
    if (up) push(pageByPath.get(up));
  }
  if (page.cuisine) {
    // 같은 도시의 **다른 음식** → 이 도시에서 뭘 더 먹을 수 있는지
    for (const c of SEO_CUISINES) if (c.parentPath === page.parentPath) push(c);
    // 같은 음식의 **다른 도시** → 이 음식을 다른 데서도 찾는 사람
    for (const c of SEO_CUISINES) if (c.path.split("/")[1] === page.path.split("/")[1]) push(c);
  } else {
    // 지역 페이지 → 그 지역의 음식 페이지들, 그리고 아래 단위 지역
    for (const c of SEO_CUISINES) if (c.parentPath === page.path) push(c);
    for (const d of SEO_PAGES) if (!d.cuisine && d.path.startsWith(page.path + "/")) push(d);
  }
  return links.slice(0, 40);
}

/** 가게 페이지 길 표시 — Kfood › (그 가게가 속한 지역 페이지들) › 가게 이름.
 *  ⚠️ **가운데 칸은 진짜 페이지가 있을 때만 넣는다.** 없는 주소를 적으면 구글이 404를
 *     밟고 구조화 자료를 통째로 버린다(지역 페이지 쪽에 이미 적어 둔 규칙과 같다). */
function placeBreadcrumbJsonLd(r, canonical, hl, name) {
  const items = [{ "@type": "ListItem", position: 1, name: "Kfood", item: altUrl("/", hl) }];
  const chain = [];
  for (const d of SEO_PAGES) {
    if (d.cuisine) continue;                       // 길 표시는 지역으로만 — 음식은 갈래지 위치가 아니다
    const dongs = regionDongs(d.regionValue);
    if (dongs && dongs.has(r.region)) chain.push(d);
  }
  // 넓은 곳 → 좁은 곳 순으로. 주소가 짧을수록 위쪽이다(/seoul < /seoul/seongsu).
  chain.sort((a, b) => a.path.length - b.path.length);
  for (const d of chain.slice(0, 2)) items.push({ "@type": "ListItem", position: items.length + 1, name: localName(d, hl), item: altUrl(d.path, hl) });
  items.push({ "@type": "ListItem", position: items.length + 1, name, item: canonical });
  return JSON.stringify({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: items })
    .replace(/</g, "\\u003c");
}

/** 첫 화면용 — 시·도 허브 전부 + 각 음식의 대표 도시 한 장씩. */
function homeIndexBlock(hl) {
  const tag = esc(SEO_TAGLINE[hl] || SEO_TAGLINE[DEFAULT_HL]);
  const navLabel = esc(SEO_NAV_LABEL[hl] || SEO_NAV_LABEL[DEFAULT_HL]);
  const links = SEO_HUBS.map((h) => linkTo(h, hl));
  const firstOf = new Set();
  for (const c of SEO_CUISINES) {
    const key = c.path.split("/")[1];
    if (firstOf.has(key)) continue;       // 음식마다 대표 도시 한 장만 — 첫 화면을 링크로 덮지 않는다
    firstOf.add(key);
    links.push(linkTo(c, hl));
  }
  const h1 = esc(hl === "ko" ? "한국 맛집 — 광고를 걸러낸 진짜 언급" : "Real Korean Restaurants — No Sponsored Picks");
  return `<div class="seo-index"><h1>${h1}</h1><p>${tag}</p>` +
    `<nav aria-label="${navLabel}">${links.join("\n")}</nav></div>`;
}

/** 가게 페이지용 — h1은 가게 이름, 링크는 그 동네·그 음식·이웃 가게. */
function placeIndexBlock(r, selfPath, hl, name, cuisine) {
  const tag = esc(SEO_TAGLINE[hl] || SEO_TAGLINE[DEFAULT_HL]);
  const navLabel = esc(SEO_NAV_LABEL[hl] || SEO_NAV_LABEL[DEFAULT_HL]);
  const links = [];
  const seen = new Set([selfPath]);
  const push = (pg) => { if (pg && !seen.has(pg.path)) { seen.add(pg.path); links.push(linkTo(pg, hl)); } };
  // 이 가게가 속한 지역 페이지(동네 → 도시 → 시·도 순으로 걸리는 대로)
  for (const d of SEO_PAGES) {
    if (d.cuisine) continue;
    const dongs = regionDongs(d.regionValue);
    if (dongs && dongs.has(r.region)) push(d);
    if (links.length >= 4) break;
  }
  // 이 가게가 속한 음식 페이지 — "이런 걸 더 보고 싶다"는 길
  for (const c of SEO_CUISINES) {
    if (!matchCategory(r, c.cat, false)) continue;
    const dongs = regionDongs(c.regionValue);
    if (dongs && dongs.has(r.region)) push(c);
    if (links.length >= 10) break;
  }
  // 같은 동네의 이웃 가게
  for (const { path: pp, r: o } of (seoPlacesByDong.get(r.region) || [])) {
    if (pp === selfPath || seen.has(pp)) continue;
    seen.add(pp);
    links.push(`<a href="${altUrl(pp, hl)}">${esc(placeName(o, hl))}</a>`);
    if (links.length >= 26) break;
  }
  const h1 = esc(cuisine ? `${name} — ${cuisine}` : name);
  return `<div class="seo-index"><h1>${h1}</h1><p>${tag}</p>` +
    placeFacts(r, hl) +
    `<nav aria-label="${navLabel}">${links.join("\n")}</nav></div>`;
}

// 📋 **가게 페이지에 적는 사실들** (2026-09-12, AI 검색 최적화).
//
//   왜 — ChatGPT·Perplexity는 **화면의 글을 읽어 인용한다.** 지금까지 가게 페이지에는
//   제목 한 줄과 링크뿐이라 인용할 사실이 없었다. 카드 그림만으로는 AI가 아무 말도 못 한다.
//
//   🚨 **자료가 있는 것만 적는다** (CLAUDE.md 정확도 기준: 빈 칸이 틀린 정보보다 낫다).
//      5,670장 실측 — 운영시간·휴무일·주소는 **0곳**이라 아예 안 적는다.
//      요청서에 있던 항목이라도 자료가 없으면 넣지 않는다. 없는 것을 적으면
//      AI가 그 거짓을 그대로 퍼뜨린다 — 검색에 뜨는 것보다 나쁘다.
//
//   ⚠️ **잰 날짜를 반드시 함께 적는다.** "블로그 6,108건"만 있으면 언제 기준인지 모른다.
//      AI가 인용할 때 날짜까지 같이 가야 우리 숫자가 신뢰를 얻는다.
function placeFacts(r, hl) {
  const L = FACT_LABEL[hl] || FACT_LABEL[DEFAULT_HL];
  const G = GRADE_TEXT[hl] || GRADE_TEXT[DEFAULT_HL];
  const rows = [];
  const add = (k, v) => { if (v) rows.push(`<dt>${esc(k)}</dt><dd>${v}</dd>`); };

  const cuisineK = (PLACE_LANG_FIELD[hl] || PLACE_LANG_FIELD[DEFAULT_HL])[1];
  add(L.cuisine, esc(r[cuisineK] || r.cuisineEn || r.cuisine || ""));
  add(L.area, esc(areaName(r.region, hl)));

  // 가까운 역 — 55%만 있다. station이 문자열인 옛 자료(랜드마크)는 거른다.
  const st = getStation(r.id);
  if (st && !st.none && st.name)
    add(L.station, esc(`${st.name}${st.line ? " " + st.line : ""}${st.distance ? ` · ${st.distance}m` : ""}`));

  // 대표 메뉴 — 9%만 있다
  const menu = Array.isArray(r.menu) ? r.menu.filter((m) => m && m.name).slice(0, 4) : [];
  if (menu.length) add(L.menu, menu.map((m) => esc(m.name)).join(", "));

  if (r.solo === true) add(L.solo, "✓");

  // 등급과 그 뜻 — "왜 이 집인가"에 AI가 답할 수 있게 말로 풀어 준다
  if (r.grade && G[r.grade]) add(L.why, esc(G[r.grade]));

  // 🔢 언급 수 + **잰 날짜** — 이 앱의 핵심 사실이다
  const b = getBlogData(r.id);
  if (b && Number.isFinite(Number(b.blogTotal)) && !b.unreliable)
    add(L.blog, esc(`${Number(b.blogTotal).toLocaleString("en-US")}`));
  const yv = (getYoutubeData(r.id) || {}).videos || [];
  if (yv.length) add(L.yt, esc(String(yv.length)));
  const checked = b && (b.at || b.checkedAt);
  if (checked) add(L.checked, esc(String(checked).slice(0, 10)));

  if (!rows.length) return "";
  return `<dl>${rows.join("")}</dl><p>${esc(L.filtered)} — <a href="${altUrl("/how-we-rank", hl)}">${esc(L.howto)}</a></p>`;
}

/** #root 바깥에 붙는 덩어리. h1 · 한 줄 소개 · 진짜 링크들. */
function seoIndexBlock(page, hl) {
  const h1 = esc(headingOf(page, hl));
  const tag = esc(SEO_TAGLINE[hl] || SEO_TAGLINE[DEFAULT_HL]);
  const navLabel = esc(SEO_NAV_LABEL[hl] || SEO_NAV_LABEL[DEFAULT_HL]);
  const links = [...relatedLinks(page, hl), ...placeLinks(page, hl)];
  return `<div class="seo-index"><h1>${h1}</h1><p>${tag}</p>` +
    `<nav aria-label="${navLabel}">${links.join("\n")}</nav></div>`;
}

// 🧭 길 표시(BreadcrumbList) — 검색 결과에서 긴 주소 대신 `Kfood › Jeju Island › Jeju City`
//    처럼 뜬다. 읽기 쉬워 눌릴 확률이 오르고, 위쪽 페이지가 뭔지도 알려 준다.
//
//    ⚠️ **가운데 칸은 그 주소에 진짜 페이지가 있을 때만 넣는다.** 없는 주소를 적으면
//       구글이 404를 밟고 구조화 자료를 통째로 버린다. 오늘 허브를 만들기 전까지는
//       `/seoul`이 없어서 두 칸으로만 냈다. 지금은 `/seoul`·`/jeju`가 생겨서 세 칸이 된다.
//       허브가 없는 주소(`/jeonju/hanok-village`의 `/jeonju`)는 자동으로 두 칸으로 남는다.
//
//    JSON 안에 `</script>`가 섞이면 태그가 거기서 끊긴다. 도시 이름에 그런 글자가
//    들어올 일은 없지만, 이 자리는 남이 준 문자열이 흘러드는 통로라 막아 둔다.
// 🌐 그 언어에서 이 지역을 뭐라 부르나. 왜 이렇게 찾는지는 server/seo-i18n.js 참고.
//   · dist:/city: → REGION_TREE가 230곳 전부의 nameJa·nameZh를 이미 갖고 있다
//   · 동네(nb:·법정동 하나) → NB_NAMES에 손으로 적은 것만. 없으면 영어 이름 그대로.
const sidoByKey = new Map(REGION_TREE.map((s) => [s.key, s]));
// 법정동이 어느 시·군·구에 속하나. 가게 페이지의 {area}에 쓴다 —
// 법정동은 번역 이름이 없지만 **시·군·구는 230곳 전부 있다**(성수동 → 城東区).
const districtByDong = new Map();
for (const sido of REGION_TREE)
  for (const d of sido.districts || [])
    for (const g of d.dongs || []) districtByDong.set(g, d);
function areaName(region, hl) {
  const d = districtByDong.get(region);
  if (!d) return region; // 트리에 없는 동네는 원래 이름 그대로 (지어내지 않는다)
  if (hl === "ko") return d.name;
  if (hl === "zhTW") return d.nameZhTW || d.nameZh || d.nameEn || d.name;
  const key = `name${hl[0].toUpperCase()}${hl.slice(1)}`;
  return d[key] || d.nameEn || d.name;
}
function localName(page, hl) {
  if (hl === DEFAULT_HL) return page.nameEn;
  const byPath = NB_NAMES[page.path]?.[hl];
  if (byPath) return byPath;
  const rv = page.regionValue || "";
  const pick = (o) => (hl === "ko" ? o.name : o[`name${hl[0].toUpperCase()}${hl.slice(1)}`]);
  if (rv.startsWith("city:")) return pick(sidoByKey.get(rv.slice(5)) || {}) || page.nameEn;
  if (rv.startsWith("dist:")) {
    const [key, dn] = rv.slice(5).split("|");
    const d = (sidoByKey.get(key)?.districts || []).find((x) => x.name === dn);
    return (d && pick(d)) || page.nameEn;
  }
  return page.nameEn; // 확인 못 한 이름은 지어내지 않는다
}

// 이 페이지가 그 언어에서 가질 제목·설명. 구·군은 "어디서 먹나" 틀을 쓴다.
function seoTextFor(page, hl) {
  const t = SEO_TEXT[hl] || SEO_TEXT[DEFAULT_HL];
  const name = localName(page, hl);
  // 🍳 음식 페이지는 **음식이 주어**다 — "Best Korean BBQ in Seoul".
  //    곳수는 그 도시 전체가 아니라 **그 음식만** 세야 한다. 안 그러면 "680곳"이라 적어 놓고
  //    눌러 보니 다른 음식이 섞여 있는 꼴이 된다.
  if (page.cuisine) {
    const ct = CUISINE_TEXT[hl] || CUISINE_TEXT[DEFAULT_HL];
    const cname = page.cuisine[hl] || page.cuisine.en;
    const cn = cuisineCountOf(page).toLocaleString(hl === "ko" ? "ko-KR" : "en-US");
    return {
      title: ct.title.replace("{cuisine}", cname).replace("{city}", name),
      desc: ct.desc.replace(/\{cuisine\}/g, cname).replace("{city}", name).replace("{n}", cn),
    };
  }
  const isDistrict = /[구군]$/.test((page.regionValue || "").split("|")[1] || "");
  const n = placeCountOf(page.regionValue).toLocaleString(hl === "ko" ? "ko-KR" : "en-US");
  return {
    title: (isDistrict ? t.district : t.city).replace("{name}", name),
    desc: t.desc.replace("{name}", name).replace("{n}", n),
  };
}

// 🔗 hreflang — "같은 내용의 다른 언어판이 여기 있다"고 구글에게 말하는 줄.
//    ⚠️ **각 언어판은 자기 자신을 canonical로 가리켜야 한다.** 전부 영어판을
//       가리키면 구글이 "이건 다 영어판 하나"라고 보고 언어판을 통째로 버린다.
//    ⚠️ x-default는 어느 언어도 안 맞는 사람에게 보여 줄 판이다 — 영어로 둔다.
// 🌐 **언어마다 고유 주소** (2026-09-11, 사용자 지시 5순위).
//   그전에는 `?hl=ja` 쿼리스트링뿐이었다. 구글이 인정하는 방식이긴 하지만, 주소만 봐서
//   무슨 언어인지 알 수 없고 공유될 때도 잘려 나가기 쉽다.
//   → `/ja/seoul/myeongdong` 처럼 **앞에 언어 칸**을 붙인다.
//
//   ⚠️ **영어만 칸을 안 붙이고 뿌리에 그대로 둔다.** 사용자가 준 예시(/en/...)와 다른데,
//      이유가 있다: 지금 구글에 이미 올라간 주소 **5,795개가 전부 영어 뿌리 주소**다.
//      /en/ 으로 옮기면 그 색인을 통째로 버리고 처음부터 다시 쌓아야 한다.
//      영어를 x-default로 두는 이 모양은 구글이 권하는 방식 중 하나이기도 하다.
//   ⚠️ zhTW는 주소에 대문자를 못 쓰므로 `zh-tw`로 적는다(주소는 대소문자를 가린다).
const LANG_SEG = { ko: "ko", ja: "ja", zh: "zh", zhTW: "zh-tw", vi: "vi" };
const SEG_TO_HL = Object.fromEntries(Object.entries(LANG_SEG).map(([hl, seg]) => [seg, hl]));
const altUrl = (p, hl) => SEO_DOMAIN + (LANG_SEG[hl] ? `/${LANG_SEG[hl]}${p}` : p);
const hreflangLinks = (p) =>
  SEO_LANGS.map((l) => `<link rel="alternate" hreflang="${l.hreflang}" href="${altUrl(p, l.hl)}" />`)
    .concat(`<link rel="alternate" hreflang="x-default" href="${altUrl(p, DEFAULT_HL)}" />`)
    .join("\n");

const pageByPath = new Map(SEO_PAGES.map((p) => [p.path, p]));
const breadcrumbJsonLd = (d, canonical, hl = DEFAULT_HL) => {
  const items = [{ "@type": "ListItem", position: 1, name: "Kfood", item: altUrl("/", hl) }];
  // 음식 페이지는 주소를 잘라 봐야 위쪽(/korean-bbq)이 없다 — 만들 때 적어 둔 도시 주소를 쓴다.
  const parentPath = d.parentPath || d.path.slice(0, d.path.lastIndexOf("/"));
  const parent = parentPath && pageByPath.get(parentPath);
  // 길 표시도 그 언어 이름으로 — 일본어판에 영어 칸이 섞이면 읽는 사람이 멈칫한다.
  if (parent) items.push({ "@type": "ListItem", position: 2, name: localName(parent, hl), item: altUrl(parent.path, hl) });
  // 마지막 칸은 그 페이지 이름이다. 음식 페이지에 도시 이름만 적으면 위 칸과 똑같아진다.
  const leaf = d.cuisine ? (d.cuisine[hl] || d.cuisine.en) : localName(d, hl);
  items.push({ "@type": "ListItem", position: items.length + 1, name: leaf, item: canonical });
  return JSON.stringify({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: items })
    .replace(/</g, "\\u003c");
};

for (const d of SEO_PAGES) {
  app.get(d.path, (req, res) => {
    let html;
    try { html = fs.readFileSync(indexHtmlPath, "utf8"); } catch { return res.status(500).end(); }
    // 🌐 `?hl=ja`면 일본어판이다. 모르는 언어값은 영어로 되돌린다 — 아무 값이나
    //    주소에 넣어 페이지를 무한히 늘리는 것을 막는다(구글이 싫어하는 중복이 된다).
    const hl = pickHl(req);
    const lang = SEO_LANGS.find((l) => l.hl === hl);
    const { title: rawTitle, desc: rawDesc } = seoTextFor(d, hl);
    const title = escapeHtml(rawTitle);
    const desc = escapeHtml(rawDesc);
    // 언어판은 **자기 자신**을 canonical로 가리킨다(seo-i18n.js 머리말 참고).
    const canonical = altUrl(d.path, hl);
    html = html
      .replace(/<html lang="[^"]*"/, `<html lang="${lang.htmlLang}"`)
      .replace(/<title>.*?<\/title>/, `<title>${title}</title>`)
      .replace(/(<meta name="description" content=")[^"]*(" \/>)/, `$1${desc}$2`)
      .replace(/(<meta property="og:title" content=")[^"]*(" \/>)/, `$1${title}$2`)
      .replace(/(<meta property="og:description" content=")[^"]*(" \/>)/, `$1${desc}$2`)
      .replace(
        "</head>",
        `<link rel="canonical" href="${canonical}" />\n` +
        `<meta property="og:url" content="${canonical}" />\n` +
        `<meta property="og:locale" content="${lang.htmlLang.replace("-", "_")}" />\n` +
        `${hreflangLinks(d.path)}\n` +
        `<script type="application/ld+json">${breadcrumbJsonLd(d, canonical, hl)}</script>\n` +
        `<script>window.__SEO_HL__=${JSON.stringify(hl)};window.__SEO_REGION__=${JSON.stringify(d.regionValue)};` +
        (d.cat ? `window.__SEO_CAT__=${JSON.stringify(d.cat)};` : "") +
        `</script>\n</head>`
      )
      // 🔗 h1 + 내부 링크를 **#root 바깥**에 붙인다 — React가 지우지 않는다.
      .replace("</body>", `${seoIndexBlock(d, hl)}\n</body>`);
    res.set("Content-Type", "text/html; charset=utf-8");
    res.send(html);
  });
}

// 🍚 가게 개별 주소 — `/place/1-somunnan-seongsu-gamjatang`.
//    왜 사진 있는 곳만 내는지는 server/seo-places.js 머리말 참고.
//    라우트를 5,670개 따로 걸지 않고 **하나로 받아 id로 찾는다** — 라우터에 수천 개를
//    등록하면 모든 요청이 그만큼 긴 목록을 지나야 한다.
app.get("/place/:slug", (req, res, next) => {
  const full = `/place/${req.params.slug}`;
  // 목록에 없는 주소는 404가 아니라 **앱 첫 화면**으로 넘긴다(아래 정적/SPA 처리로).
  // 사진이 아직 없는 가게는 페이지를 안 내기 때문에 여기 자주 들어온다.
  if (!placePathSet.has(full)) return next();
  const r = placeById.get(String(req.params.slug.split("-")[0]));
  if (!r) return next();

  let html;
  try { html = fs.readFileSync(indexHtmlPath, "utf8"); } catch { return res.status(500).end(); }
  const hl = pickHl(req);
  const lang = SEO_LANGS.find((l) => l.hl === hl);
  const [nameK, cuisineK, summaryK] = PLACE_LANG_FIELD[hl];
  // 그 언어 값이 없으면 영어로, 영어도 없으면 한국어로 — 지어내지 않는다.
  const name = r[nameK] || r.nameEn || r.name;
  const cuisine = r[cuisineK] || r.cuisineEn || r.cuisine || "";
  const blurb = r[summaryK] || r.summaryEn || "";
  const area = areaName(r.region, hl);
  const t = PLACE_TEXT[hl] || PLACE_TEXT[DEFAULT_HL];
  const fill = (s) => s.replace("{name}", name).replace("{cuisine}", cuisine).replace("{area}", area);

  const title = escapeHtml(fill(cuisine ? t.title : t.noCuisine));
  const desc = escapeHtml((blurb || fill(t.desc)).slice(0, 300));
  const canonical = altUrl(full, hl);
  const photo = getPhotoData(r.id);

  // 🍽️ Restaurant 구조화 자료 — 검색 결과에 음식 종류·사진이 함께 뜬다.
  //    ⚠️ **별점은 넣지 않는다.** 영수증 리뷰는 가게가 손님에게 요청할 수 있어
  //       이 앱은 별점을 쓰지 않기로 했다(CLAUDE.md). 구조화 자료에 넣으면
  //       "쓰지 않는 근거"를 검색 결과에 내세우는 셈이 된다.
  //    ⚠️ 확인 못 한 칸은 아예 빼는 게 맞다 — 빈 값을 넣으면 구글이 잘못된 정보로 본다.
  const ld = { "@context": "https://schema.org", "@type": "Restaurant", name, url: canonical };
  if (cuisine) ld.servesCuisine = cuisine;
  if (photo?.url) ld.image = photo.url.startsWith("http") ? photo.url : SEO_DOMAIN + photo.url;
  // 주소 칸은 **영어로** 적는다 — 언어판마다 다른 주소를 신고하면 구글이 헷갈린다.
  const dEn = districtByDong.get(r.region);
  ld.address = { "@type": "PostalAddress", addressLocality: (dEn && dEn.nameEn) || r.region, addressCountry: "KR" };
  const coords = getCoords(r.id);
  if (coords?.lat && coords?.lng) ld.geo = { "@type": "GeoCoordinates", latitude: coords.lat, longitude: coords.lng };
  // 🍽️ 아래 칸들은 **그 가게에 실제로 있을 때만** 넣는다 (2026-09-11).
  //    사용자 계획서 6번이 openingHours·priceRange 등을 요구했는데, 자료를 세어 보니
  //    영업시간은 **0곳**, 값 있는 메뉴는 **52곳**, 네이버 place id는 **33곳**뿐이었다.
  //    없는 칸을 지어 넣으면 구글이 "화면에 없는 것을 신고했다"고 보고 구조화 자료를
  //    통째로 버린다(사용자 계획서 15번과 같은 말이다). **있는 것만 넣는다.**
  if (r.menu && r.menu.length) {
    ld.hasMenu = {
      "@type": "Menu",
      hasMenuItem: r.menu.slice(0, 12).map((m) => {
        const item = { "@type": "MenuItem", name: m[nameK] || m.nameEn || m.name };
        // 값은 **숫자만** 넣는다. "12,000원"처럼 적으면 구글이 못 읽는다.
        if (m.price) item.offers = { "@type": "Offer", price: String(m.price).replace(/[^0-9]/g, ""), priceCurrency: "KRW" };
        return item;
      }).filter((x) => x.name),
    };
    const prices = r.menu.map((m) => Number(String(m.price || "").replace(/[^0-9]/g, ""))).filter((x) => x > 0);
    if (prices.length) {
      // priceRange는 글자다. 실제 메뉴 값의 아래·위를 그대로 적는다 — 지어낸 등급($$)이 아니다.
      ld.priceRange = `₩${Math.min(...prices).toLocaleString("en-US")}–₩${Math.max(...prices).toLocaleString("en-US")}`;
    }
  }
  // 네이버 가게 페이지가 확인된 곳만 — 검색 결과에서 "같은 가게"를 이어 준다.
  if (r.naverPlaceId) ld.sameAs = [`https://map.naver.com/p/entry/place/${r.naverPlaceId}`];

  html = html
    .replace(/<html lang="[^"]*"/, `<html lang="${lang.htmlLang}"`)
    .replace(/<title>.*?<\/title>/, `<title>${title}</title>`)
    .replace(/(<meta name="description" content=")[^"]*(" \/>)/, `$1${desc}$2`)
    .replace(/(<meta property="og:title" content=")[^"]*(" \/>)/, `$1${title}$2`)
    .replace(/(<meta property="og:description" content=")[^"]*(" \/>)/, `$1${desc}$2`)
    .replace("</head>",
      `<link rel="canonical" href="${canonical}" />\n` +
      `<meta property="og:url" content="${canonical}" />\n` +
      `<meta property="og:locale" content="${lang.htmlLang.replace("-", "_")}" />\n` +
      `${hreflangLinks(full)}\n` +
      `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>\n` +
      // 🧭 가게 페이지에도 길 표시를 단다 — 검색 결과에 `Kfood › Seoul › Seongsu` 처럼 뜬다.
      //    지역 페이지에만 있고 가게 5,670장에는 빠져 있었다.
      `<script type="application/ld+json">${placeBreadcrumbJsonLd(r, canonical, hl, name)}</script>\n` +
      `<script>window.__SEO_HL__=${JSON.stringify(hl)};window.__SEO_PLACE__=${JSON.stringify(String(r.id))};` +
      // 공유 단추가 **이 가게의 고유 주소**를 쓸 수 있게 알려 준다(쿼리 주소로 공유하면
      // 받는 사람에게도, 구글에게도 무슨 가게인지 안 보인다).
      `window.__SEO_PLACE_PATHS__=${JSON.stringify({ [String(r.id)]: full })};</script>\n</head>`)
    // 🔗 가게 페이지도 혼자 떠 있으면 안 된다 — 그 동네·그 음식 페이지로 이어 준다.
    //    구글은 링크를 따라다니며 무엇이 중요한지 배운다.
    .replace("</body>", `${placeIndexBlock(r, full, hl, name, cuisine)}\n</body>`);
  res.set("Content-Type", "text/html; charset=utf-8");
  res.send(html);
});

// 🤖 robots.txt — **AI 검색 봇을 이름으로 적어 둔다** (2026-09-12).
//
//   `User-agent: * / Allow: /` 하나로도 기술적으로는 다 허용된다. 그런데 이름을 적어 두는
//   이유가 둘 있다 —
//     ① **운영자가 봇마다 따로 끌 수 있다.** 아래 GPTBot이 그 예다.
//     ② 사람이 파일을 열었을 때 **무엇을 허용하고 있는지 한눈에 보인다.**
//
//   ⚠️ **'검색에 뜨는 봇'과 '학습에 쓰는 봇'은 다르다.**
//     · `OAI-SearchBot` — ChatGPT **검색 결과**에 우리를 띄우는 봇. 막으면 ChatGPT에서 안 보인다.
//     · `GPTBot` — OpenAI **모델 학습**용. 검색 노출과는 무관하다.
//       → 지금은 **허용**한다. 우리 자산은 "광고를 걸러낸 등급"이라는 **판단**이지 글 자체가 아니고,
//         학습에 들어가는 편이 이름이 알려지는 데 낫다고 봤다.
//       → 막고 싶으면 아래 GPTBot 줄의 Allow를 **Disallow**로 바꾸면 된다. 그 한 줄이 전부다.
//     · `ClaudeBot`·`PerplexityBot`·`Google-Extended` — 같은 결로 적어 둔다.
const ROBOTS_BOTS = [
  ["Googlebot", "allow", "구글 검색"],
  ["Bingbot", "allow", "빙 검색 (ChatGPT가 빙 색인도 쓴다)"],
  ["OAI-SearchBot", "allow", "ChatGPT 검색 노출 — 막으면 ChatGPT에서 안 보인다"],
  ["ChatGPT-User", "allow", "사용자가 ChatGPT에서 우리 주소를 열 때"],
  ["PerplexityBot", "allow", "Perplexity 검색"],
  ["ClaudeBot", "allow", "Claude 검색"],
  ["Claude-SearchBot", "allow", "Claude 검색"],
  ["Google-Extended", "allow", "구글 AI(제미나이) 학습·인용"],
  ["GPTBot", "allow", "OpenAI 학습용 — 막으려면 이 줄만 Disallow로"],
];
// 📜 **추천 기준 페이지** `/how-we-rank` (2026-09-12, AI 검색 최적화).
//
//   왜 만드나 — AI 검색은 "이 순위를 누가 어떻게 매겼나"를 못 찾으면 인용하지 않는다.
//   우리는 **광고를 걸러낸 언급**이 유일한 무기인데, 그 방법이 어디에도 글로 없었다.
//   ⚠️ 여기 적는 것은 전부 **실제로 코드가 하는 일**이어야 한다. 지어내면 그게 거짓이 된다.
//      근거: server/grade-rules.js(문턱) · server/blog-ads.js(협찬 거르기) · CLAUDE.md(원칙).
const RANK_DOC = {
  en: { title: "How Kfood ranks restaurants",
    lead: "Kfood never takes money to raise a restaurant's position. Ranking comes only from how often Koreans actually mention a place.",
    items: [
      ["Where the numbers come from", "We count mentions of each restaurant on Korean blogs (Naver) and YouTube. The search is the restaurant name together with its neighbourhood, so a common name does not borrow someone else's count."],
      ["Sponsored posts are removed", "Posts carrying paid-partnership wording are excluded before counting. A post only counts if the restaurant name actually appears in its title or body."],
      ["Duplicates are removed", "The same post republished across blogs is counted once."],
      ["Old posts still count as mentions, but not as facts", "A ten-year-old post still proves a place is talked about, so it counts. We do not quote prices, hours or addresses from posts older than five years — those change."],
      ["Ratings", "Red: talked about a lot, on both blogs and YouTube. Gold: steady mentions plus an award or long-standing recognition. Green: steadily mentioned. Black: listed for coverage, not enough independent mentions yet."],
      ["When counts are not trustworthy", "If a restaurant's name is a common everyday phrase, the raw count is inflated. We measure how often the name really appears in a sample, and hide the number when it does not hold up."],
      ["Closed or moved", "Places with no new posts for over two years are flagged for a human to check."],
      ["How often we refresh", "Mention counts are re-measured in batches; every restaurant page shows the date its numbers were last checked."],
      ["Prices", "Prices are only published when read from a physical menu, never from web search — and we still ask you to confirm at the restaurant."],
    ] },
  ko: { title: "Kfood는 어떻게 맛집을 고르나",
    lead: "Kfood는 식당에게 돈을 받고 순위를 올려 주지 않습니다. 순위는 오직 한국 사람들이 실제로 얼마나 이야기했는가로만 정해집니다.",
    items: [
      ["숫자는 어디서 오나", "가게마다 네이버 블로그와 유튜브 언급 수를 셉니다. 검색은 **상호 + 동네**로 해서, 흔한 상호가 남의 수를 물려받지 않게 합니다."],
      ["협찬 글은 뺍니다", "유료 광고 표기가 있는 글은 세기 전에 걸러냅니다. 제목이나 본문에 상호가 실제로 있는 글만 셉니다."],
      ["중복도 뺍니다", "같은 글이 여러 블로그에 퍼진 것은 한 번만 셉니다."],
      ["오래된 글은 '언급'으로는 세지만 '사실'로는 안 씁니다", "10년째 회자되는 것 자체가 근거라 언급 수로는 셉니다. 다만 5년 넘은 글의 값·주소·영업시간은 인용하지 않습니다 — 그런 건 바뀝니다."],
      ["등급", "레드: 블로그·유튜브 모두 언급이 아주 많음. 골드: 꾸준한 언급에 더해 수상·오랜 인정. 그린: 꾸준히 언급됨. 블랙: 빠짐없이 담기 위해 올린 곳, 아직 독립적 언급이 부족함."],
      ["믿을 수 없는 수치", "상호가 흔한 낱말이면 수치가 통째로 부풀려집니다. 표본에서 상호가 실제로 나오는 비율을 재어, 못 미더우면 화면에서 숫자를 감춥니다."],
      ["폐업·이전", "2년 넘게 새 글이 없는 곳은 사람이 확인하도록 따로 표시합니다."],
      ["얼마나 자주 갱신하나", "언급 수는 나눠서 다시 잽니다. 가게마다 **최근 확인일**을 함께 적어 둡니다."],
      ["값", "값은 실제 메뉴판으로 확인한 것만 적습니다. 웹 검색으로는 넣지 않습니다 — 그래도 가게에서 다시 확인해 주세요."],
    ] },
  ja: { title: "Kfoodの店選びの基準",
    lead: "Kfoodは掲載順を上げるために店からお金を受け取りません。順位は、韓国の人が実際にどれだけその店を話題にしたかだけで決まります。",
    items: [
      ["数字の出どころ", "各店について韓国のブログ（Naver）とYouTubeでの言及数を数えます。検索は「店名＋その町名」で行うため、ありふれた店名が他店の数を借りることはありません。"],
      ["PR投稿は除外", "有料タイアップの表記がある投稿は、数える前に除外します。タイトルか本文に店名が実際に出てくる投稿だけを数えます。"],
      ["重複も除外", "同じ記事が複数のブログに転載されている場合は一度だけ数えます。"],
      ["古い投稿は「言及」には数えるが「事実」には使わない", "十年前の投稿でも話題になっている証拠になるので言及数には数えます。ただし五年より古い投稿の価格・住所・営業時間は引用しません — そこは変わるからです。"],
      ["評価", "レッド：ブログもYouTubeも言及がとても多い。ゴールド：継続的な言及に加え受賞や長年の評価がある。グリーン：継続的に言及される。ブラック：網羅のため掲載、独立した言及はまだ少ない。"],
      ["数字が信用できないとき", "店名がありふれた言葉だと数字が大きく膨らみます。抜き取り調査で店名が実際に出てくる割合を測り、確かでなければ数字を画面に出しません。"],
      ["閉店・移転", "二年以上新しい投稿がない店は、人が確認するよう印を付けます。"],
      ["更新の頻度", "言及数は分けて測り直します。店ごとに「最終確認日」を併記しています。"],
      ["価格", "価格は実物のメニューで確認したものだけを載せます。ウェブ検索では入れません — それでも店で再確認してください。"],
    ] },
  zh: { title: "Kfood 如何为餐厅评级",
    lead: "Kfood 绝不收钱提高餐厅的排名。排名只取决于韩国人实际提及这家店的次数。",
    items: [
      ["数字从哪里来", "我们统计每家店在韩国博客（Naver）和 YouTube 上被提及的次数。搜索使用「店名＋所在洞名」，这样常见店名不会借用别家的数字。"],
      ["排除商业推广", "带有付费合作标识的帖子在统计前被排除。只有标题或正文中确实出现店名的帖子才计入。"],
      ["排除重复", "同一篇文章转载到多个博客时只计一次。"],
      ["旧帖仍算「提及」，但不作「事实」", "十年前的帖子仍能证明这家店被谈论，所以计入提及。但五年以上的帖子中的价格、地址、营业时间我们不引用 — 这些会变。"],
      ["评级", "红：博客和 YouTube 都被大量提及。金：除持续被提及外还有获奖或长期口碑。绿：持续被提及。黑：为完整收录而列出，独立提及尚不足。"],
      ["数字不可信时", "若店名是常见词语，原始数字会被严重放大。我们测量抽样中店名真正出现的比例，若站不住脚就不显示数字。"],
      ["歇业或搬迁", "超过两年没有新帖的店会被标出，由人工核实。"],
      ["更新频率", "提及次数分批重新测量。每个餐厅页面都标注了数字的最近核实日期。"],
      ["价格", "价格只在依据实体菜单确认后才发布，绝不来自网络搜索 — 即便如此也请到店再确认。"],
    ] },
  zhTW: { title: "Kfood 如何為餐廳評級",
    lead: "Kfood 絕不收錢提高餐廳的排名。排名只取決於韓國人實際提及這家店的次數。",
    items: [
      ["數字從哪裡來", "我們統計每家店在韓國部落格（Naver）和 YouTube 上被提及的次數。搜尋使用「店名＋所在洞名」，這樣常見店名不會借用別家的數字。"],
      ["排除業配", "帶有付費合作標示的貼文在統計前被排除。只有標題或內文中確實出現店名的貼文才計入。"],
      ["排除重複", "同一篇文章轉載到多個部落格時只計一次。"],
      ["舊文仍算「提及」，但不作「事實」", "十年前的貼文仍能證明這家店被談論，所以計入提及。但五年以上的貼文中的價格、地址、營業時間我們不引用 — 這些會變。"],
      ["評級", "紅：部落格和 YouTube 都被大量提及。金：除持續被提及外還有獲獎或長期口碑。綠：持續被提及。黑：為完整收錄而列出，獨立提及尚不足。"],
      ["數字不可信時", "若店名是常見詞語，原始數字會被嚴重放大。我們測量抽樣中店名真正出現的比例，若站不住腳就不顯示數字。"],
      ["歇業或搬遷", "超過兩年沒有新貼文的店會被標出，由人工核實。"],
      ["更新頻率", "提及次數分批重新測量。每個餐廳頁面都標註了數字的最近查核日期。"],
      ["價格", "價格只在依據實體菜單確認後才發布，絕不來自網路搜尋 — 即便如此也請到店再確認。"],
    ] },
  vi: { title: "Kfood xếp hạng quán ăn như thế nào",
    lead: "Kfood không bao giờ nhận tiền để đẩy thứ hạng của một quán. Thứ hạng chỉ đến từ việc người Hàn thực sự nhắc đến quán đó bao nhiêu lần.",
    items: [
      ["Các con số đến từ đâu", "Chúng tôi đếm số lần mỗi quán được nhắc trên blog Hàn Quốc (Naver) và YouTube. Tìm kiếm dùng «tên quán + tên phường», nên một cái tên phổ biến không mượn được lượt nhắc của quán khác."],
      ["Loại bỏ bài quảng cáo", "Bài có ghi hợp tác trả phí bị loại trước khi đếm. Chỉ tính bài mà tên quán thực sự xuất hiện trong tiêu đề hoặc nội dung."],
      ["Loại bỏ bài trùng", "Cùng một bài đăng lại trên nhiều blog chỉ được tính một lần."],
      ["Bài cũ vẫn tính là «lượt nhắc», nhưng không dùng làm «dữ kiện»", "Bài mười năm trước vẫn chứng minh quán được nhắc đến, nên vẫn tính. Nhưng giá, địa chỉ và giờ mở cửa trong bài cũ hơn năm năm thì chúng tôi không trích — những thứ đó thay đổi."],
      ["Xếp loại", "Đỏ: được nhắc rất nhiều, cả blog lẫn YouTube. Vàng: lượt nhắc đều đặn cộng thêm giải thưởng hoặc uy tín lâu năm. Xanh: được nhắc đều đặn. Đen: đưa vào để phủ đủ, chưa đủ lượt nhắc độc lập."],
      ["Khi con số không đáng tin", "Nếu tên quán là một cụm từ thường ngày, con số thô sẽ bị thổi phồng. Chúng tôi đo tỉ lệ tên quán thực sự xuất hiện trong mẫu, và ẩn con số khi nó không đứng vững."],
      ["Đóng cửa hoặc chuyển đi", "Quán không có bài mới quá hai năm sẽ được đánh dấu để người kiểm tra."],
      ["Bao lâu cập nhật", "Lượt nhắc được đo lại theo đợt. Mỗi trang quán đều ghi ngày kiểm tra gần nhất."],
      ["Giá", "Giá chỉ được đăng khi đọc từ thực đơn giấy, không bao giờ từ tìm kiếm web — và bạn vẫn nên xác nhận lại tại quán."],
    ] },
};
app.get("/how-we-rank", (req, res) => {
  const hl = pickHl(req);
  const doc = RANK_DOC[hl] || RANK_DOC[DEFAULT_HL];
  const body = doc.items.map(([h, p]) => `<h2>${esc(h)}</h2><p>${esc(p)}</p>`).join("\n");
  const lang = (SEO_LANGS.find((l) => l.hl === hl) || SEO_LANGS[0]).htmlLang;
  res.type("html").send(
    `<!doctype html><html lang="${lang}"><head><meta charset="utf-8">` +
    `<meta name="viewport" content="width=device-width,initial-scale=1">` +
    // 🏯 이 쪽은 index.html 을 안 거치고 head 를 직접 짓는다 — 아이콘을 여기도 달아야
    //    탭에 빈 종이가 안 뜬다 (2026-09-14).
    `<link rel="icon" href="/kfood-mark.svg" type="image/svg+xml">` +
    `<link rel="icon" href="/kfood-favicon-64-v1.png" sizes="64x64" type="image/png">` +
    `<title>${esc(doc.title)} | Kfood</title>` +
    `<meta name="description" content="${esc(doc.lead)}">` +
    // ⚠️ altUrl()이 이미 도메인을 붙여 준다 — 앞에 SEO_DOMAIN을 또 쓰면 주소가 두 번 붙는다.
    //    (2026-09-12에 실제로 그렇게 냈다가 화면에서 잡았다)
    `<link rel="canonical" href="${altUrl("/how-we-rank", hl)}">` +
    hreflangLinks("/how-we-rank") +
    `<style>body{max-width:44rem;margin:0 auto;padding:24px 18px 72px;font:16px/1.75 system-ui,sans-serif}` +
    `h1{font-size:26px}h2{font-size:17px;margin:28px 0 6px}a{color:#2b5fd9}</style></head><body>` +
    `<h1>${esc(doc.title)}</h1><p>${esc(doc.lead)}</p>${body}` +
    `<p><a href="${altUrl("/", hl)}">Kfood</a></p></body></html>`
  );
});

// 📏 **계량기 읽는 자리.** 하루 한 번 Actions 가 받아 가 장부에 적는다
//    (.github/workflows/watch-bandwidth.yml). 사람이 눌러 봐도 된다.
//    ⚠️ 서버가 다시 켜지면 **0부터 다시 센다** — 그래서 `시작` 을 같이 돌려준다.
//       받아 가는 쪽이 그 값을 보고 「이어진 것인지 새로 센 것인지」를 가른다.
app.get("/_bytes", (req, res) => {
  // 🧠 **메모리도 같이 내준다** (2026-10-11).
  //    사장님: "왜 자꾸 이런 일이 일어나는지 찾아서" — 찾아 보니 패턴이 하나였다:
  //    **늘어나는 값을 아무도 안 쟀다.** 메모리가 바로 그런 값이다 —
  //    2026-08-25 에 서버가 죽어 요금제를 $7 → $25 로 올렸고, 지금 2,048MB 중
  //    1,266MB 를 쓴다. 곳이 더 늘면 다음 요금제는 **$85** 다.
  //    그런데 **여유가 얼마나 빨리 줄고 있는지는 아무 데도 안 적힌다.**
  //    → 날마다 적어 두면 「몇 달 뒤 천장」을 알 수 있다.
  const m = process.memoryUsage();
  res.set("Cache-Control", "no-store").json({
    ...바이트.보고(),
    문지기: 문.기록(),
    메모리: {
      rssMB: Math.round(m.rss / 1048576),
      // 🚨 **「지금」만 재면 안심하게 만든다** (2026-10-11).
      //    서버가 막 켜졌을 때는 816MB 인데, 손님이 **전체 목록을 열면 1,266MB** 가 된다.
      //    천장(2,048MB)에 닿는 것은 「지금」이 아니라 **최고치**다.
      //    「지금 40%」를 보고 안심하면, 곳이 늘어 최고치가 천장을 칠 때까지 모른다 —
      //    2026-08-25 에 서버가 그렇게 죽었다.
      최고rssMB: 최고메모리(),
      heapMB: Math.round(m.heapUsed / 1048576),
      한도MB: 2048,
    },
  });
});

app.get("/robots.txt", (req, res) => {
    // 🚪 돌려보내는 장사용 수집기도 **글로 적어 둔다.** 예의 있는 쪽은 403을 받기 전에
  //    스스로 물러나고, 사람이 파일을 열었을 때 무엇을 막고 있는지 한눈에 보인다
  //    (server/bot-gate.js 가 실제로 막는다 — robots.txt 는 부탁이고 그쪽이 집행이다).
  const 돌려보냄 = 차단목록
    .map((ua) => `User-agent: ${ua}\nDisallow: /\n`)
    .join("\n");
  const blocks = ROBOTS_BOTS
    .map(([ua, rule, why]) => `# ${why}\nUser-agent: ${ua}\n${rule === "allow" ? "Allow" : "Disallow"}: /\n`)
    .join("\n");
  res.type("text/plain").send(
    `# Kfood — 광고를 걸러낸 한국 맛집. 추천 기준: ${SEO_DOMAIN}/how-we-rank\n\n` +
    `User-agent: *\nAllow: /\nDisallow: /_bytes\n\n${blocks}\n` +
    `# 아래는 손님을 한 명도 안 보내는 장사용 수집기다 — 돌려보낸다\n${돌려보냄}\n` +
    `Sitemap: ${SEO_DOMAIN}/sitemap.xml\n`
  );
});

// 🗺️ 사이트맵을 **색인 + 조각**으로 나눈다 (2026-09-09).
//    도시 125장에 가게 5,670장이 붙으면서 한 파일이 4MB를 넘었다. 한도(5만 주소·50MB)
//    안이긴 하지만, 조각으로 나누면 구글이 **어느 쪽이 언제 바뀌었는지** 따로 볼 수 있고
//    가게가 더 늘어도 이 구조를 안 바꿔도 된다.
const langAlts = (u, indent) =>
  SEO_LANGS.map((l) => `${indent}<xhtml:link rel="alternate" hreflang="${l.hreflang}" href="${altUrl(u, l.hl)}"/>`)
    .concat(`${indent}<xhtml:link rel="alternate" hreflang="x-default" href="${altUrl(u, DEFAULT_HL)}"/>`)
    .join("\n");

const urlsetXml = (paths) => {
  const body = paths.map((u) => `  <url>\n    <loc>${SEO_DOMAIN}${u}</loc>\n${langAlts(u, "    ")}\n  </url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${body}\n</urlset>\n`;
};

app.get("/sitemap.xml", (req, res) => {
  const parts = ["/sitemap-pages.xml", "/sitemap-places.xml"];
  const body = parts.map((u) => `  <sitemap><loc>${SEO_DOMAIN}${u}</loc></sitemap>`).join("\n");
  res.type("application/xml").send(
    `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</sitemapindex>\n`
  );
});

// 첫 화면 + 시·도 허브 + 도시 + 동네
app.get("/sitemap-pages.xml", (req, res) => {
  res.type("application/xml").send(urlsetXml(["/", "/how-we-rank", ...SEO_PAGES.map((d) => d.path)]));
});

// 가게 — 사진이 있어 내용이 찬 곳만 (server/seo-places.js)
app.get("/sitemap-places.xml", (req, res) => {
  res.type("application/xml").send(urlsetXml(SEO_PLACES.map((p) => p.path)));
});

// 자리표시 이미지: 외부 사진 대신 서버가 직접 그리는 파스텔 그림 (저작권 안전).
// 예: /img/gamjatang1?e=🍲 → 씨앗값으로 색을 정하고 이모지를 가운데 그린다.
const IMG_PALETTE = ["#FBEAF1", "#FFF3E6", "#EAF4EC", "#EDF0FA", "#FDF6DE", "#F3EAF8"];
app.get("/img/:seed", (req, res) => {
  let h = 0;
  for (const ch of req.params.seed) h = (h * 31 + ch.charCodeAt(0)) % 997;
  const bg = IMG_PALETTE[h % IMG_PALETTE.length];
  // ⚠️ slice(0,4)는 🧑‍🍳처럼 여러 글자가 ZWJ로 이어진 이모지를 **중간에서 잘라** 깨뜨린다
  //    (2026-07-26 뮤지엄김치간 카드가 그랬다: 사람+◆? 로 나왔다).
  //    자를 땐 코드 단위가 아니라 **글자 단위**로 세야 한다.
  const emoji = [...(req.query.e || "🍚")].slice(0, 4).join("");
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="700" height="500">` +
    `<rect width="700" height="500" fill="${bg}"/>` +
    `<text x="50%" y="55%" text-anchor="middle" font-size="150">${emoji}</text></svg>`;
  res.set("Content-Type", "image/svg+xml").set("Cache-Control", "public, max-age=86400").send(svg);
});

// 각 API가 마지막으로 실패한 이유를 기억해 뒀다가 /api/health에서 보여준다.
// (키는 넣었는데 결과가 안 바뀔 때, 무엇이 문제인지 브라우저에서 바로 확인하기 위함)
const lastErrors = { naver: null, youtube: null };
const lastSuccess = { naver: null, youtube: null };

// 서버와 API 키 설정 상태 확인용
// 🏷️ **지금 떠 있는 게 어느 커밋인지** 알려 준다 (2026-07-31).
//    2026-07-31에 "새 로고가 왜 안 보이지"로 한참을 헤맸다. 푸시는 다 됐는데
//    화면은 이틀 전 것이었다 — Render가 **빌드를 막고 있었다**(파이프라인 시간 소진).
//    그때 알 방법이 없었던 게 진짜 문제였다: 배포된 화면만 봐서는
//    "코드가 틀렸나 / 캐시인가 / 배포가 안 됐나"를 가릴 수가 없다.
//    → 휴대폰에서 /api/health 한 번만 열면 셋을 바로 가른다.
//    RENDER_GIT_COMMIT·RENDER_GIT_BRANCH는 Render가 빌드할 때 넣어 주는 값이다.
//    (로컬에서는 없으므로 null — 그것 자체가 '로컬'이라는 표시가 된다.)
const STARTED_AT = new Date().toISOString();
function frontendBuiltAt() {
  // app.js는 git에 없다. npm start의 prestart가 app.jsx에서 만든다.
  // 이 파일의 시각 = 이 서버가 실제로 들고 있는 프론트엔드가 만들어진 시각.
  try {
    return fs.statSync(path.join(__dirname, "..", "public", "app.js")).mtime.toISOString();
  } catch (e) { return null; }
}

app.get("/api/health", (req, res) => {
  res.json({
    ok: true,
    version: {
      commit: process.env.RENDER_GIT_COMMIT || null,   // 배포된 커밋 (없으면 로컬)
      branch: process.env.RENDER_GIT_BRANCH || null,
      startedAt: STARTED_AT,                            // 서버가 켜진 시각
      frontendBuiltAt: frontendBuiltAt(),               // app.js가 만들어진 시각
    },
    naverConfigured: naverConfigured(),
    youtubeConfigured: youtubeConfigured(),
    youtubeLive: YOUTUBE_LIVE,
    blogLive: BLOG_LIVE,
    blogStored: blogDataCount(),
    youtubeStored: youtubeDataCount(), // 미리 저장된 유튜브 데이터 식당 수
    placesConfigured: placesConfigured(),
    photosStored: photosDataCount(), // 미리 저장된 Google 실제 사진 식당 수
    coordsStored: coordsCount(), // 길찾기 목적지 확정용 좌표를 가진 식당 수
    lastSuccess,
    lastErrors,
  });
});

// 블로그 검색: GET /api/search/blog?query=성수돈까스
app.get("/api/search/blog", async (req, res) => {
  const query = (req.query.query || "").trim();
  if (!query) return res.status(400).json({ error: "query 파라미터가 필요합니다." });
  if (!naverConfigured()) {
    return res.status(503).json({ error: ".env에 NAVER_CLIENT_ID / NAVER_CLIENT_SECRET을 설정해주세요." });
  }
  try {
    res.json(await searchBlog(query));
  } catch (err) {
    console.error(err);
    res.status(502).json({ error: String(err.message || err) });
  }
});

// 유튜브 검색: GET /api/search/youtube?query=성수돈까스
app.get("/api/search/youtube", async (req, res) => {
  const query = (req.query.query || "").trim();
  if (!query) return res.status(400).json({ error: "query 파라미터가 필요합니다." });
  if (!youtubeConfigured()) {
    return res.status(503).json({ error: ".env에 YOUTUBE_API_KEY를 설정해주세요." });
  }
  try {
    res.json(await searchVideos(query));
  } catch (err) {
    console.error(err);
    res.status(502).json({ error: String(err.message || err) });
  }
});

// 식당 하나를 실제 검색 결과로 채운다.
// API 키가 없거나 호출이 실패하면 seed의 fallback(예시 데이터)을 그대로 쓴다.
async function enrichRestaurant(seed) {
  const query = `${seed.region} ${seed.name}`;
  let blog = null; // 네이버 블로그
  let yt = null;

  // 협찬 비율 추정을 위해 표본을 넉넉히(각 25건) 받는다 — API 호출 수는 그대로(1회),
  // 응답만 커진다. sort는 sim/accuracy라 상위 관련 글 위주 표본이라 협찬 비율 추정에 적합.
  // ⚠️ 기본값은 **실시간 검색을 안 한다** (2026-07-26 변경 — 앱이 안 열리던 진짜 원인).
  //    예전엔 여기서 식당마다 네이버를 실시간으로 불렀는데, 목록 한 번 여는 데
  //    **1,351번**을 한꺼번에 부르는 셈이라 네이버가 429를 뱉고 무료 서버가 죽었다.
  //    이제 미리 세어 둔 server/blog-data.json을 읽는다(유튜브와 같은 방식).
  //    BLOG_LIVE=1 로 켠 경우에만 예전처럼 실시간 검색한다 — 데이터 만들 때 등 특수 상황용.
  if (BLOG_LIVE && naverConfigured()) {
    try {
      blog = await searchBlog(query, 25);
      lastSuccess.naver = new Date().toISOString();
    } catch (err) {
      console.error(`[네이버 검색 실패] ${query}:`, err.message);
      lastErrors.naver = `${new Date().toISOString()} ${String(err.message).slice(0, 300)}`;
    }
  }
  const storedBlog = getBlogData(seed.id);
  // 🗑️ **카카오(다음)는 통째로 걷어냈다** (2026-08-01 사용자 확인: "다음 블로그는 서비스 종료").
  //    없어진 서비스인데 코드에는 남아 있었고, 그게 **앱이 안 열리던 원인**이었다 —
  //    목록을 만들 때 가게마다 한 번씩, 8,946번을 줄줄이 불렀다(재현: 45초 지나도 안 끝남).
  //    네이버는 2026-07-26에 BLOG_LIVE 뒤로 넣었는데 카카오만 그 문을 안 지났다.
  //    ⚠️ 남겨 두고 문만 달지 않고 **지운** 이유: 서비스가 없으니 되살릴 일이 없고,
  //       코드가 남아 있으면 언젠가 또 켜진다. 블로그 언급 수는 네이버 하나로 센다.
  // 유튜브는 기본적으로 실시간 호출을 하지 않고, 미리 저장한 파일을 쓴다.
  // (YOUTUBE_LIVE=1 로 켠 경우에만 실시간 검색 — 새 데이터를 만들 때 등 특수 상황용)
  if (YOUTUBE_LIVE && youtubeConfigured()) {
    try {
      yt = await searchVideos(query, 5);
      lastSuccess.youtube = new Date().toISOString();
    } catch (err) {
      console.error(`[유튜브 검색 실패] ${query}:`, err.message);
      lastErrors.youtube = `${new Date().toISOString()} ${String(err.message).slice(0, 300)}`;
    }
  }
  // 저장 파일에서 이 식당의 유튜브 데이터를 찾는다 (평상시 경로).
  const stored = getYoutubeData(seed.id);

  // 실제 유튜브 영상 목록(채널명·제목·링크·썸네일). 실시간 결과 > 저장 파일(videos) >
  // 옛 저장 형식(sources, 채널 없음) 순으로 고른다. '관련 유튜브 영상' 섹션에 쓰인다.
  const rawVideos = yt
    ? yt.items.slice(0, 3).map((it) => ({ channel: it.channel, title: it.title, url: it.link, thumbnail: it.thumbnail }))
    : stored && stored.videos
      // 저장은 등급 판정용으로 15개까지 하지만(scripts/refresh-youtube.mjs), 화면 목록에는
      // 8개만 내린다 — 응답이 커지고 상세 화면이 지나치게 길어지는 걸 막는다 (2026-07-25).
      ? stored.videos.slice(0, 8)
      : stored && stored.sources
        ? stored.sources.map((s) => ({ channel: null, title: s.title, url: s.url }))
        : [];
  // 정치인·대통령 등이 나오는 영상은 '관련 유튜브 영상' 목록과 후기 칩에서도 뺀다
  // (2026-07-22 사용자 결정 — 이전에는 카드 썸네일에서만 제외했음)
  // 🎯 그리고 **제목에 상호(+지역)가 있는 영상만** 내려보낸다 (2026-08-02, 사용자 화면 캡처로 발견).
  //   검색 상위를 그대로 쓰면 가능동 가게에 파주·포천 영상이 붙는다. 등급 판정(youtubeSignal)이
  //   이미 쓰는 titleMentions와 같은 잣대다. ytVerified(사람이 확인한 곳)는 거르지 않는다.
  //   빈 목록이 되면 섹션 자체가 숨는다 — 빈 칸이 틀린 정보보다 낫다(CLAUDE.md).
  //   🧭 그리고 **여러 곳을 묶어 소개하는 글**을 한 번 더 뺀다 (2026-09-16 사용자 지시).
  //     titleMentions 만으로는 상호가 흔한 지명일 때 못 거른다 — 대구 서문시장에 붙어 있던
  //     여덟 개가 **전부 제목에 "서문시장"이 있어서** 통과했다(여행 코스·남의 호텔 지점 글).
  //     잣대는 grade-rules.js 의 isRoundupTitle 하나뿐이다 — 화면·감사가 같은 것을 쓴다.
  //     ⚠️ `ytVerified`(사람이 직접 확인한 9곳)는 **거르지 않는다** — titleMentions 를
  //        건너뛰는 것과 같은 이유다. 사람 판단이 기계 잣대보다 위다.
  const verified = seed.ytVerified
    ? rawVideos
    : rawVideos.filter((v) => titleMentions(v, seed.name, localityFor(seed.region))
                           && !isRoundupTitle(v.title, seed.name));
  // 🏛️ 지자체 공식 채널 영상(fetch-muni-youtube — 수집 때 이미 titleMentions를 통과한 것만
  //    저장된다)을 **맨 앞에** 합친다. 시청이 직접 만든 소개 영상이라 관광객에게 신뢰가 가장 높다.
  //    같은 영상이 검색 수집분에도 있으면 url로 겹침을 지운다. 등급 계산에는 안 섞는다(배지 급).
  //    ⚠️ 지자체 영상에도 **같은 나열-글 잣대를 건다.** 시청이 만든 "○○ 맛집 투어" 영상은
  //       공식이어도 그 가게 소개가 아니다 — 잣대가 둘이면 반쪽 적용이 생긴다(CLAUDE.md).
  const muni = getMuniVideos(seed.id)
    .filter((v) => seed.ytVerified || !isRoundupTitle(v.title, seed.name));
  const merged = [...muni, ...verified.filter((v) => !muni.some((m) => m.url === v.url))];
  const videos = merged.filter((v) => !isPoliticalVideo(v));

  // 쇼츠(세로) 영상의 썸네일은 가로 화면에서 어색하게 잘려 보이므로,
  // '가로 영상'의 썸네일을 우선 고른다. 영상별 isShorts 플래그(갱신 시 영상 길이로 판별)를 우선 쓰고,
  // 없으면 제목에 shorts/쇼츠가 있는지로 보조 판별한다.
  const isShortVid = (v) => v.isShorts === true || (v.isShorts === undefined && /shorts|쇼츠/i.test(v.title || ""));
  // 정치인이 나오거나 부정적 내용인 영상(제목·채널명 기준)의 썸네일은 카드에 쓰지 않는다.
  const usable = videos.filter((v) => v.thumbnail && !isBlockedThumbnail(v));
  const normalVideo = usable.find((v) => !isShortVid(v));
  // ⚠️ 예전에는 videos가 비면 stored.thumbnail(검색 상위 1번 영상 것)로 받쳤는데 **뺐다** (2026-08-02).
  //   검증을 통과한 영상이 하나도 없다는 건 그 썸네일도 남의 가게 영상일 확률이 높다는 뜻이다.
  //   카드 사진은 구글 실측 사진 > 검증된 영상 썸네일 > 픽토그램 순으로만 간다.
  const ytThumb =
    (normalVideo && normalVideo.thumbnail) ||
    (usable[0] && usable[0].thumbnail) ||
    null;
  // 📺 **화면에 내보내는 유튜브 수는 '검증된 영상 수'다** (2026-08-04, 블로그와 같은 이유).
  //
  //   예전에는 저장해 둔 `ytCount`를 그대로 보냈는데, 그건 유튜브가 주는
  //   `pageInfo.totalResults`다 — **구글이 스스로 '추정치'라고 적어 둔 수**이고 상한이 100만이다.
  //   실제로 이런 것들이 화면에 "언급"으로 떠 있었다:
  //     · 진국집(서산) **1,000,000** ← 상한값이 그대로 · 실제 확인된 영상은 13개
  //     · 한국집(전주) **1,000,000** ← 같은 상한값 · 확인된 영상 7개
  //     · 골목식당(의정부동) 343,897 ← 백종원 프로그램 이름과 겹쳐서다
  //   전체를 더하면 **955만 vs 실제 확인 3,270개.** 자릿수가 셋 다르다.
  //
  //   등급 판정은 이미 이 수를 단독 근거로 안 쓴다(grade-rules.js). 그런데 **화면만 그대로**였다.
  //   → 제목에 상호와 지역이 있는 것만 센 `videos.length`를 보낸다. 적게 나오지만 전부 진짜다.
  //   ⚠️ 저장하는 쪽(refresh-youtube)은 ytCount를 계속 적어 둔다 — 나중에 견줄 근거로는 쓴다.
  const ytCount = videos.length;

  // '블로그·유튜브 후기' 칩 목록 = 네이버 블로그 + 유튜브 영상 링크.
  //   블로그 글은 실시간 검색(BLOG_LIVE, 특수 상황) > regrade가 저장해 둔 '상호 확인된 글'(posts) 순.
  //   posts는 표본에서 제목·본문에 상호가 실제로 나오고 협찬 표시가 없는 글만 담는다(regrade.mjs).
  //   🧭 **`posts` 자료는 그대로 두고 화면에 보낼 것만 고른다** — 등급 판정(비협찬 언급 수)이
  //     posts 를 쓰기 때문이다. 지우면 등급이 흔들린다(docs/할-일-대기.md 4번 주의).
  //
  //   ✂️ **제목에 상호가 있는 글만 띄운다** (2026-10-26 사장님 지시).
  //      그동안 블로그만 **"제목 또는 본문"** 이라는 예외를 갖고 있었다. 그래서 "성수동"만
  //      맞고 본문 어딘가에 상호가 한 번 나오면 통과해, 소문난성수감자탕 칸에
  //      「성수동 농심 40주년 팝업 신라면분식 더 팩토리」 같은 **남의 가게 글**이 떴다.
  //      저장된 글 41,960건 중 **9,733건(23.2%)**이 제목에 상호가 없었다.
  //      🚨 「네이버에서 더 보기」 단추를 뺀 뒤로 **이 카드가 블로그 쪽의 전부**라 더 중요해졌다 —
  //         예전엔 "직접 더 찾아보라"는 퇴로가 있었지만 이제 없다.
  //      잣대는 **regrade 가 쓰던 것과 같은 nameMentions** 다(그래서 grade-rules 로 옮겼다).
  //      바뀐 것은 **보는 범위**뿐이다 — 제목+본문 → **제목만**.
  //      ⚠️ 영상용 titleMentions 를 쓰지 않은 이유 — 블로그는 상호 사이에 말을 끼워 쓴다.
  //         「경인미술관 블루리본 가득한 전통다원」은 상호 두 낱말이 다 있는데 떨어져 있어
  //         titleMentions 가 못 잡는다. 실측도 그쪽이 나빴다:
  //           titleMentions  글 76.8% 남음 · 칸 비는 곳 454 (5.2%)
  //           nameMentions   글 79.5% 남음 · 칸 비는 곳 232 (2.6%)   ← 이쪽
  //         진짜 글은 더 남기고 남의 가게 글은 똑같이 거른다.
  const storedPosts = (storedBlog && Array.isArray(storedBlog.posts) ? storedBlog.posts : [])
    .filter((p) => !isRoundupTitle(p.title, seed.name))
    .filter((p) => nameMentions(p.title, seed.name));
  const sources = [
    ...(blog
      ? blog.items.slice(0, 3).map((it) => ({ type: "blog", title: it.title, url: it.link }))
      : storedPosts.slice(0, 5).map((p) => ({ type: "blog", title: p.title, url: p.link }))),
    ...videos.map((v) => ({ type: "youtube", title: v.title, url: v.url })),
  ];

  const { fallback, ...rest } = seed;
  // 실시간 결과가 있으면 그걸, 없으면 미리 세어 둔 파일을, 그것도 없으면 seed의 예시 수치를 쓴다.
  const anyBlog = Boolean(blog) || Boolean(storedBlog);
  // ⚠️ ytCount는 이제 항상 숫자다(검증 영상 수). null 비교로는 늘 참이 되므로 0인지를 본다.
  const hasYt = ytThumb !== null || ytCount > 0;
  // 카드 이미지 우선순위: Google 지도 실제 사진 > 유튜브 썸네일(가로 영상) > 픽토그램.
  // 실제 사진은 사람·매장 간판보다 음식이 크게 나오는 경우가 많고 부정적 문구가 박힐 일도 없다.
  const photo = getPhotoData(seed.id);
  const galleryPhotos = getGalleryPhotos(seed.id);
  // 🖼️ 본사진·검증 썸네일이 없어도 **상세 갤러리에 사진이 있으면 첫 장을 카드에 쓴다**
  //    (2026-08-03 사용자 지시 "상세엔 이미지가 있는데 첫 썸네일 없는 매장 채워").
  //    상세에서 이미 보여주는 사진이라 새로 생기는 위험은 없다. 출처 표기도 같이 단다.
  const galleryFirst = galleryPhotos.length ? galleryPhotos[0] : null;
  return {
    ...rest,
    // 🏅 인증 배지: seed의 손 확인(awards) + 공공 명단 자동 대조(badges-data.json)를 합친다.
    //    자동 쪽은 fetch-public-badges.mjs가 이름+지역 대조를 통과시킨 것만 적는다.
    ...(() => {
      const auto = getBadgeAwards(seed.id);
      if (!auto.length) return {};
      return { awards: [...new Set([...(rest.awards || []), ...auto])] };
    })(),
    // 📷 카드 이미지 우선순위 (2026-08-03 사용자 결정 + 같은 날 갤러리 폴백 추가):
    //   ⓐ 사장님 제공(manual)·사람이 고른(curated)·공공 TourAPI(source:"tour") 사진 — 음식이 보이는 사진
    //   ⓑ 검증된 유튜브 썸네일 — 먹방 장면이라 음식이 크게 나온다
    //   ⓒ 자동으로 받은 구글 첫 장 — 대부분 간판·건물이라 뒤로 미룬다
    //   ⓓ 상세 갤러리 첫 장 — 상세엔 사진이 있는데 카드만 픽토그램이던 89곳을 채운다(사용자 지시)
    //   ⓔ 픽토그램
    //   출처 표기는 **실제로 고른 사진의 것**을 단다(구글 사진이면 구글 출처, 갤러리면 그 사진 출처).
    ...(() => {
      const good = photo && (photo.manual || photo.source === "tour" || curatedPhotoIds.has(String(seed.id)));
      const img =
        (good && photo.photo) ||
        ytThumb ||
        (photo && photo.photo) ||
        (galleryFirst && galleryFirst.src) ||
        rest.image;
      const photoAttribution =
        photo && img === photo.photo && photo.authorName
          ? { name: photo.authorName, uri: photo.authorUri }
          : galleryFirst && img === galleryFirst.src && galleryFirst.authorName
            ? { name: galleryFirst.authorName, uri: galleryFirst.authorUri }
            : null;
      return { image: img, photoAttribution };
    })(),
    gallery: galleryPhotos, // 상세 화면 사진 갤러리 (없으면 빈 배열 → 섹션 숨김)
    // 📍 좌표가 있으면 실어 보낸다 — 길찾기 딥링크가 목적지를 확정하는 데 쓴다 (2026-08-03)
    //   🚕 **한국어 지번 주소도 함께 보낸다** (2026-09-18, 택시 카드).
    //      손님이 기사님께 보여 줄 화면에는 **한국어 그대로**가 필요하다 — 로마자로는 못 읽으신다.
    //      주소는 상세 화면에서만 쓰므로 DETAIL_ONLY 에 넣어 목록 응답은 안 키운다.
    ...(() => { const c = getCoords(seed.id); return c ? { lat: c.lat, lng: c.lng, address: c.address || "" } : {}; })(),
    // 🚇 가장 가까운 지하철역 (2026-09-11, 사용자 지적: "가까운역이 왜 없어 뚝섬역 있는데").
    //   ⚠️ **seed에 제대로 된 역 객체가 있으면 그게 이긴다.** 손으로 넣은 494곳은
    //      번역 이름(nameEn·nameJa·nameZh)까지 있어 기계가 받은 것보다 낫다.
    //   ⚠️ seed의 station이 **문자열**인 곳이 293곳 있다("속리산 법주사" 같은 랜드마크).
    //      지하철역이 아니므로 받아 둔 값으로 덮는다.
    ...(() => {
      // ...rest가 seed의 station을 이미 실었다. 쓸 만하면 그대로 둔다.
      if (seed.station && typeof seed.station === "object" && seed.station.name) return {};
      // 그렇지 않으면 받아 둔 값으로 덮는다. 받은 것도 없으면 **null로 지운다** —
      // 안 지우면 "속리산 법주사" 같은 문자열이 역 자리에 그대로 실려 나간다.
      return { station: getStation(seed.id) };
    })(),
    videos, // '관련 유튜브 영상' 섹션 (없으면 빈 배열 → 섹션 자동 숨김)
    // 네이버 블로그 언급 수를 보여준다 (다음은 서비스 종료 — 2026-08-01에 걷어냈다).
    // 🔢 **못 믿을 언급 수는 아예 안 보여준다** (2026-07-27, 수원에서 걸렸다).
    //   상호가 흔한 낱말의 조합이면("수원식당", "행궁맛집") 네이버가 낱말을 따로 세어
    //   917,328건 같은 숫자가 나온다. 그 가게 이야기가 아니다.
    //   regrade가 표본에서 상호가 실제로 나온 비율을 재어 unreliable로 표시해 둔다.
    //   → 그런 곳은 0으로 내려 화면에서 '언급 수' 칸이 뜨지 않게 한다.
    //     CLAUDE.md: 빈 칸이 틀린 정보보다 낫다.
    // 🚨 **seed의 fallback은 화면에 절대 안 쓴다** (2026-08-04).
    //   fallback은 API 키가 없던 시절에 넣어 둔 **예시 숫자**다. 그런데 실측이 없는 곳에서
    //   그게 그대로 "언급 N건"으로 떴다 — 537곳이 그 상태였고, 출처 링크는 전부
    //   `blog.example.com/...`라는 **없는 주소**였다. id 542 서서갈비의 "유튜브 9건"이 그것이다.
    //   지어낸 숫자를 근거처럼 보여 주는 건 이 앱이 가장 하면 안 되는 일이다.
    //   → 실측이 없으면 **0을 보내 칸 자체를 감춘다**(CLAUDE.md: 빈 칸이 틀린 정보보다 낫다).
    // 🎯 **못 믿을 때는 감추지 말고 '동네까지 걸어' 다시 센 수를 쓴다** (2026-08-07 사용자 지적:
    //    "오뎅식당이 이렇게 작을 수가 없다 — 의정부 오뎅식당 두 키워드로 봐야지").
    //
    //    예전에는 unreliable이면 **0으로 감췄다.** 그런데 감춰 놓고 보니 이런 꼴이었다:
    //      · 의정부동 오뎅식당 — 상호만 세면 29,502건('오뎅'+'식당'으로 갈려 부풀었다).
    //        그래서 감췄더니 화면엔 **유튜브 8건만** 남았다. 45년 된 부대찌개 원조집인데.
    //      · 같은 상태인 곳이 **7,080곳**이었다.
    //
    //    답은 이미 재 놨었다. verify-blog-counts가 `"상호" 동네`로 다시 센 값
    //    (**exactRegion**)이 그것이다 — 오뎅식당 **618건**. 사용자가 말한 '두 키워드'가 바로 이 값이다.
    //    · 상호는 큰따옴표로 묶어 통째로 찾고, 동네 이름을 AND로 건다 → 남의 가게가 안 섞인다.
    //    · 그러니 **감출 이유가 없다.** 감추는 건 이 값조차 없을 때만이다(아직 안 잰 1,309곳).
    //    ⚠️ 등급 판정은 건드리지 않았다 — 화면에 무엇을 보여 줄지만 고친 것이다.
    blogCount: blog
      ? blog.total
      : storedBlog
        ? storedBlog.unreliable
          ? (typeof storedBlog.exactRegion === "number" ? storedBlog.exactRegion : 0)
          : storedBlog.blogTotal
        : 0,
    // 화면이 "0건"과 "모른다"를 구별할 수 있게 표시를 같이 보낸다 (app.jsx BlogSplitChips).
    // 동네까지 걸어 다시 센 값이 있으면 **더 이상 '못 믿음'이 아니다** — 그 수를 그대로 보여 준다.
    blogUnreliable: Boolean(
      storedBlog && storedBlog.unreliable && !blog && typeof storedBlog.exactRegion !== "number",
    ),
    // ✍️ 손님이 쓴 리뷰. **블로그 언급과 따로 담는다** — 화면에서도 따로 보여야 한다.
    //    등급에는 안 쓴다(server/reviews.js 머리말 참고).
    reviews: getReviews(seed.id),
    reviewSummary: reviewSummary(seed.id),
    // 협찬/일반 추정 분리 (사용자 요청): 표본에서 협찬 비율을 구해 total을 둘로 나눔.
    // ratio를 못 구하면(표본 부족·API 없음) blogSponsored=null → 화면에서 협찬 수 미표시.
    ...(() => {
      if (!blog) {
        // 실시간 검색을 안 한 평상시 경로 — 미리 세어 둔 값을 그대로 쓴다.
        return storedBlog
          ? storedBlog.unreliable
            // 협찬/일반 나누기는 **상호만으로 센 표본**에서 구한 비율이라, 동네까지 건 수에는
            // 그대로 못 쓴다(표본이 다른 검색의 것이다). 수는 보여 주되 **쪼개지는 않는다.**
            ? { blogOrganic: null, blogSponsored: null }
            : { blogOrganic: storedBlog.blogOrganic, blogSponsored: storedBlog.blogSponsored }
          : { blogOrganic: 0, blogSponsored: null }; // 위 주석 참고 — 예시 숫자는 안 쓴다
      }
      const ratio = sponsoredRatio(blog.items);
      const { organic, sponsored } = splitCounts(blog.total, ratio);
      return { blogOrganic: organic, blogSponsored: sponsored };
    })(),
    ytCount, // 검증된 영상 수 (위 주석 참고 — 유튜브의 추정 총계는 안 보낸다)
    sources, // 실측 출처만. 없으면 빈 배열 → 화면에서 섹션이 숨는다 (fallback.sources는 예시 링크라 안 쓴다)
    live: { blog: anyBlog, youtube: hasYt },
  };
}

// 📦 **목록에서는 빼고 상세에서만 보내는 칸들** (2026-07-28 신설).
//
//   왜 나눴나: `/api/restaurants`가 **전체 목록을 한 번에** 내려보내는데, 곳 수가 늘면서
//   응답이 3,253곳에 **3.8MB(gzip 944KB)** 가 됐다. 서울까지 넣으면 10MB가 넘는다.
//   Render Starter(0.5GB)로는 버겁고, 휴대폰에서 첫 화면이 뜨는 데도 오래 걸린다.
//
//   재 보니 무거운 것은 전부 **상세 화면에서만 쓰는 칸**이었다:
//     videos 550KB · gallery 352KB · menu 325KB · sources 321KB · faqs 80KB · live 92KB
//   목록(카드)에 필요한 건 상호·동네·등급·업종·사진·언급 수뿐이다.
//   → 목록에서 빼면 **3.8MB → 1.7MB (gzip 433KB)**, 56% 줄어든다.
//
//   ⚠️ `photoAttribution`은 **빼지 않는다.** 카드에도 사진이 뜨고, 구글 사진은
//      촬영자 표시가 함께 있어야 한다(저작권). 240KB지만 뺄 수 없는 칸이다.
// address 는 택시 카드(상세 화면)에서만 쓴다 — 목록 20곳에 실으면 응답만 커진다.
const DETAIL_ONLY = ["menu", "faqs", "videos", "featuredVideo", "gallery", "sources", "live", "address"];

// 🌐 **소개글은 보는 언어 것만 보낸다** (2026-07-28, 번역을 넣은 직후에 생긴 문제).
//
//   자동 번역으로 곳마다 소개글이 ko·en·ja·zh·zhTW·vi 여섯 벌이 됐다. 그랬더니 목록 응답이
//   **2.42MB → 4.45MB (gzip 529KB → 1.13MB)** 로 도로 늘었다. 방금 절반으로 줄인 것을
//   그대로 되돌린 셈이다. 언어를 더 채울수록(나머지 6개가 남았다) 더 나빠진다.
//
//   손님은 **한 번에 한 언어만** 본다. 그래서 `?lang=ja`면 summaryJa만 보내고 나머지는 뺀다.
//   ⚠️ **`summaryEn`은 언제나 함께 보낸다.** loc()가 번역이 없을 때 영어로 대신 내려주고,
//      앱은 "지금 영어로 보이는 중"이라는 안내를 `summary === summaryEn`으로 판단한다.
//      이걸 빼면 번역이 없는 언어에서 소개글이 통째로 사라진다.
//   ⚠️ lang이 없으면(옛 앱·직접 호출) **전부** 보낸다 — 빼서 화면이 비는 쪽이 더 나쁘다.
const SUMMARY_SUFFIX = { ko: "", en: "En", ja: "Ja", zh: "Zh", zhTW: "ZhTW", es: "Es", fr: "Fr", de: "De", vi: "Vi", th: "Th", ru: "Ru", id: "Id" };
const ALL_SUMMARY_FIELDS = Object.values(SUMMARY_SUFFIX).map((s) => `summary${s}`);

const slimForList = (r, lang) => {
  const o = { ...r };
  for (const k of DETAIL_ONLY) delete o[k];
  if (lang && Object.prototype.hasOwnProperty.call(SUMMARY_SUFFIX, lang)) {
    // 한국어 원문(`summary`)은 **한국어 화면일 때만** 보낸다. 3,253곳 전부 summaryEn이 있어서
    // 다른 언어에서는 마지막 대체가 영어에서 끝난다 — 원문까지 갈 일이 없다.
    const keep = new Set(["summaryEn", `summary${SUMMARY_SUFFIX[lang]}`]);
    if (lang === "ko") keep.add("summary");
    for (const f of ALL_SUMMARY_FIELDS) if (!keep.has(f)) delete o[f];
  }
  return o;
};

// ✍️ **리뷰 읽기·쓰기** (2026-08-11 신설)
//
//   ⚠️ 이 리뷰는 **등급에 영향을 주지 않는다.** 등급은 regrade가 블로그·유튜브로만 정한다.
//      가게가 리뷰를 만들어 넣어도 노출 순위가 안 올라간다 —
//      "식당에게 돈을 받고 노출을 올려주지 않는다"(CLAUDE.md 초심 1)와 같은 선이다.
app.get("/api/restaurants/:id/reviews", (req, res) => {
  res.json({ reviews: getReviews(req.params.id), limits: REVIEW_LIMITS });
});

app.post("/api/restaurants/:id/reviews", (req, res) => {
  const seed = SEED_RESTAURANTS.find((r) => r && String(r.id) === String(req.params.id));
  if (!seed) return res.status(404).json({ error: "그런 id가 없습니다" });
  // 같은 사람인지 가릴 표시. 정확할 필요는 없고 **하루 한도**에만 쓴다.
  const who = String(req.headers["x-forwarded-for"] || req.ip || "anon").split(",")[0].trim();
  const out = addReview({ ...req.body, id: req.params.id }, who);
  if (out.error) return res.status(400).json({ error: out.error });
  res.status(201).json({ review: out.review, summary: reviewSummary(req.params.id) });
});

// 식당 하나의 **전체** 정보: GET /api/restaurants/:id
//   앱은 카드를 열 때 이걸 따로 받아 상세 화면을 채운다. 목록에서 뺀 칸들이 여기 다 있다.
app.get("/api/restaurants/:id", async (req, res) => {
  try {
    const seed = SEED_RESTAURANTS.find((r) => r && String(r.id) === String(req.params.id));
    if (!seed) return res.status(404).json({ error: "그런 id가 없습니다" });
    res.json(await enrichRestaurant(seed));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: String(err.message || err) });
  }
});

// 식당 목록 전체: GET /api/restaurants
// 첫 호출은 식당마다 블로그·유튜브 검색을 실행하므로 몇 초 걸릴 수 있지만,
// 이후 24시간은 캐시된 결과를 재사용해 즉시 응답한다.
// ⚡ **만든 목록을 들고 있는다** (2026-07-31 신설).
//
//   그전에는 손님이 올 때마다 6,405곳을 **처음부터 다시 조립**했다 —
//   enrichRestaurant를 6,405번 돌리고, 언어별로 잘라 내고, 3.9MB짜리 JSON을 만든다.
//   이 컴퓨터에서 0.16초인데 Render의 공유 CPU에서는 몇 배가 걸리고, **손님 수만큼 반복**된다.
//
//   평상시(BLOG_LIVE·YOUTUBE_LIVE 꺼짐)에는 그 결과가 **언제 만들어도 똑같다** —
//   블로그·유튜브·사진을 전부 저장 파일에서 읽고, 그 파일은 실행 중에 바뀌지 않는다
//   (갱신은 GitHub Actions가 하고, 그러면 배포가 다시 돼서 프로세스가 새로 뜬다).
//   그래서 한 번 만들어 두고 그대로 내보낸다. 두 번째 손님부터는 조립 비용이 0이다.
//
//   ⚠️ 실시간 검색을 켠 경우(BLOG_LIVE=1 등)에는 캐시하지 않는다 — 매번 달라져야 한다.
// ⚡ **목록을 한 번만 만들어 둔다.**
//
//   그전에는 손님이 올 때마다 7,700곳을 처음부터 다시 조립했다 —
//   enrichRestaurant를 곳 수만큼 돌리고, 언어별로 잘라 내고, 4MB짜리 JSON을 만든다.
//   이 컴퓨터에서 0.34초인데 Render의 공유 CPU에서는 몇 배가 걸리고 **손님 수만큼 반복**된다.
//
//   평상시(BLOG_LIVE·YOUTUBE_LIVE 꺼짐)에는 그 결과가 언제 만들어도 똑같다 —
//   블로그·유튜브·사진을 전부 저장 파일에서 읽고, 그 파일은 실행 중에 바뀌지 않는다
//   (갱신은 GitHub Actions가 하고, 그러면 배포가 다시 돼 프로세스가 새로 뜬다).
//
//   ⚠️ **만드는 중에 두 번째 요청이 오면 또 만들면 안 된다.** 앱은 첫 화면에서 요청을
//      두 개 동시에 보낸다 — 그때 조립이 두 번 돌면 메모리·CPU가 두 배로 튄다.
//      그래서 값이 아니라 **약속(Promise)을 캐시**해서 뒤에 온 요청이 같은 것을 기다리게 한다.
const CACHEABLE = !BLOG_LIVE && !YOUTUBE_LIVE;

// 🚨 **메모리 512MB 안에서 살아야 한다** (2026-07-31. 실제로 죽었다).
//
//   Render Events에 이렇게 찍혔다:
//     Instance failed — "Ran out of memory (used over 512MB) while running your code."
//   앱은 502 Bad Gateway를 냈다.
//
//   왜 국지 테스트에서는 안 잡혔나 — 재어 볼 때 `--max-old-space-size=400`을 걸었더니
//   V8이 부지런히 청소해서 259MB로 버텼다. **Render에는 그 설정이 없다.**
//   Node는 컨테이너 한도를 모르고 호스트 메모리를 기준으로 힙을 잡아서, 청소를 미루다가
//   그대로 한도를 넘어 죽는다. → package.json의 start에 `--max-old-space-size`를 박았다.
//
//   그리고 코드 쪽도 세 군데를 고쳤다:
//     ① **언어별로 목록을 따로 들고 있지 않는다.** 예전에는 ko·en·ja·zh·zhTW·vi 여섯 벌을
//        통째로 캐시했다. 7,729곳 × 6 = 메모리가 여섯 배였다.
//        이제 **한 벌만** 들고, 보낼 20곳에만 언어를 입힌다.
//     ② **한꺼번에 다 만들지 않는다.** `Promise.all(...map(enrichRestaurant))`는 메뉴·영상·
//        사진·출처까지 붙은 **무거운 객체 7,729개를 동시에** 만들어 놓고 그 뒤에 잘라 냈다.
//        그 순간이 제일 크다. 이제 하나씩 만들어 **바로 잘라** 담는다 — 무거운 원본은
//        곧바로 버려진다.
//     ③ limit 없는 '전부 보내기'는 **문자열을 캐시하지 않는다.** 4MB짜리를 들고 있을 이유가 없다.
const CATALOG = { promise: null }; // 언어와 무관한 목록 한 벌

function getCatalog() {
  if (CACHEABLE && CATALOG.promise) return CATALOG.promise;
  const p = (async () => {
    const list = [];
    let liveBlog = false, liveYt = false;
    const t0 = Date.now();
    // ⚠️ 한 곳씩 돌면서 바로 잘라 담는다. map+Promise.all로 한꺼번에 만들면 메모리가 튄다.
    for (const seed of SEED_RESTAURANTS) {
      const r = await enrichRestaurant(seed);
      if (r.live.blog) liveBlog = true;
      if (r.live.youtube) liveYt = true;
      // ⚡ 사진이 있는지 **여기서 한 번만** 재 둔다 — 정렬이 비교마다 문자열을 안 보게 한다.
      //    (보낼 때 forLang 이 떼어 내므로 화면으로는 안 나간다.)
      const slim = slimForList(r);
      slim._hasPhoto = hasRealPhoto(slim);
      list.push(slim); // 언어는 아직 안 자른다 — 보낼 때 20곳에만 적용한다
    }
    // ⏱️ **이 줄이 없어서 하루를 잃었다** (2026-08-01).
    //    카카오를 가게마다 부르고 있었는데, 서버는 안 죽고 화면만 '불러오는 중…'이었다.
    //    로그에 아무것도 안 찍히니 배포판 로그를 봐도 알 수가 없었다.
    //    이 목록은 **파일만 읽어서** 만든다 — 저장된 데이터라 1초 안쪽이 정상이다.
    //    몇 초를 넘으면 어딘가에서 **밖으로 나가고 있다는 뜻**이다. 반드시 눈에 띄게 남긴다.
    const ms = Date.now() - t0;
    const line = `목록 ${list.length.toLocaleString()}곳 준비 — ${(ms / 1000).toFixed(1)}초`;
    if (ms > 5000) {
      console.error(`🐌 ${line}  ← 너무 느리다. 목록을 만들면서 외부 API를 부르고 있지 않은지 확인할 것`);
      console.error(`   (네이버 BLOG_LIVE=${BLOG_LIVE ? "켬" : "끔"} · 유튜브 YOUTUBE_LIVE=${YOUTUBE_LIVE ? "켬" : "끔"} — 손님 요청에서는 둘 다 꺼져 있어야 한다)`);
    } else {
      console.log(`✅ ${line}`);
    }
    // 키가 설정되어 있어도 실제 호출이 전부 실패하면(네트워크 차단 등) 예시 데이터
    // 안내 배너가 뜨도록, "실제로 성공했는지"를 기준으로 한다.
    return { list, live: { blog: liveBlog, youtube: liveYt } };
  })();
  // ⚠️ 만드는 중에 두 번째 요청이 오면 또 만들면 안 된다 — **약속을 캐시**해서 같이 기다리게 한다.
  if (CACHEABLE) CATALOG.promise = p;
  return p;
}

/** 보낼 몇 곳에만 언어를 입힌다 — 다른 언어의 소개글을 떼어 낸다(slimForList의 lang 부분). */
const forLang = (rows, lang) =>
  rows.map((r) => { const o = lang ? slimForList(r, lang) : { ...r }; delete o._hasPhoto; return o; });

// 📖 목록: GET /api/restaurants
//
//   **타베로그 방식** — 서버가 거르고 정렬해서 **한 페이지만** 보낸다 (2026-07-31).
//   지역·분류·검색어·정렬이 전부 여기서 처리되므로 응답 크기가 **곳 수와 무관**하다.
//     ?region=삼청동 / city:seoul / dist:seoul|종로구 / all
//     ?cat=chicken   ?sort=blog|youtube   ?q=검색어   ?ids=1,2,3(즐겨찾기)
//     ?offset=0 &limit=20
//   ⚠️ limit을 안 주면 **예전처럼 전부** 보낸다 — 옛 앱이 그대로 동작해야 한다.
app.get("/api/restaurants", async (req, res) => {
  try {
    // 🔁 **재방문에는 다시 받지 않게 한다.**
    //   express가 ETag는 붙여 주는데 Cache-Control이 없어서 브라우저가 그냥 다시 받았다.
    //   `no-cache`는 '캐시 금지'가 아니라 **'쓰기 전에 물어보라'**는 뜻이다 —
    //   내용이 그대로면 304만 오가고 본문은 전송되지 않는다.
    //   ⚠️ max-age를 주면 안 된다. 등급·언급 수가 매일 갱신되는데 옛 값이 그대로 남는다.
    res.setHeader("Cache-Control", "no-cache");

    const lang = String(req.query.lang || "");
    const { list, live } = await getCatalog();

    // 🚨 **'전부 보내기'는 없앴다** (2026-07-31. 이것 때문에 인스턴스가 죽었다).
    //
    //   limit을 안 주면 예전처럼 7,729곳을 다 보내도록 남겨 뒀었다 — "옛 앱도 동작하게".
    //   그런데 그 길이 **메모리 폭탄**이었다. 실측:
    //     페이지 요청 193MB → 전부 보내기 1번 213MB → **동시 3번 282MB**
    //   4MB짜리 JSON 문자열에 언어를 입힌 배열 복사본까지 겹치고, 여기에 압축 버퍼가 붙는다.
    //   크롤러 한 번, 옛 캐시 한 번이면 512MB를 넘긴다. Render가 실제로 그렇게 죽였다.
    //
    //   앱은 이제 **언제나 limit을 붙여** 부른다(public/app.jsx의 fetchPage).
    //   그러니 안 붙은 요청은 옛 앱이거나 크롤러다 — 첫 장을 주면 충분하다.
    const asked = Number(req.query.limit);
    const limit = Math.min(asked > 0 ? asked : 20, 100); // 한 번에 100곳을 넘기지 않는다

    const page = queryPage(list, {
      region: req.query.region,
      category: req.query.cat,
      q: String(req.query.q || "").trim(),
      sort: req.query.sort,
      offset: Math.max(0, Number(req.query.offset) || 0),
      limit,
      ids: req.query.ids ? String(req.query.ids).split(",").filter(Boolean) : null,
    });

    // 첫 페이지에는 화면을 짜는 데 필요한 것들을 함께 준다 — 요청 수를 늘리지 않으려고.
    //   · categories: 가게가 한 곳이라도 있는 탭 (빈 탭을 숨기는 데 쓴다)
    //   · tiles: 분류 타일에 쓸 대표 사진
    //   예전에는 이 둘을 브라우저가 전체 목록을 받아 계산했다.
    const extra = Number(req.query.offset) ? {} : { meta: getMeta(list) };
    res.type("application/json").send(JSON.stringify({ ...page, restaurants: forLang(page.restaurants, lang), live, ...extra }));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: String(err.message || err) });
  }
});

// 탭 목록·타일 사진은 언어와 무관하고 계산이 무거우니 한 번만 만든다.
let META = null;
function getMeta(list) {
  if (META && CACHEABLE) return META;
  // ⚠️ CATEGORY_ROWS는 **문자열(키) 배열의 배열**이다. 객체가 아니다 —
  //    처음에 `c.key`로 읽었다가 탭이 1개만 나왔다(전부 undefined였다).
  const keys = [...new Set(CATEGORY_ROWS.flat())].filter(Boolean);
  const m = { categories: nonEmptyCategories(list, keys), tiles: categoryTiles(list, keys) };
  if (CACHEABLE) META = m;
  return m;
}

// 같은 와이파이에 연결된 휴대폰에서 접속할 수 있는 이 컴퓨터의 주소를 찾는다.
function lanAddresses() {
  const addrs = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const ni of list || []) {
      if (ni.family === "IPv4" && !ni.internal) addrs.push(ni.address);
    }
  }
  return addrs;
}

app.listen(PORT, () => {
  console.log(`K Food 서버 실행 중 → http://localhost:${PORT}`);
  for (const ip of lanAddresses()) {
    console.log(`  📱 휴대폰에서 (같은 와이파이): http://${ip}:${PORT}`);
  }
  console.log(`  네이버 검색 API: ${naverConfigured() ? "연결됨 ✓" : "키 없음 (예시 데이터 사용)"}`);
  console.log(`  유튜브 Data API: ${youtubeConfigured() ? "연결됨 ✓" : "키 없음 (예시 데이터 사용)"}`);
  console.log(`  Google Places API: ${placesConfigured() ? "연결됨 ✓" : "키 없음"} (저장된 실제 사진 ${photosDataCount()}곳)`);
  console.log(`  음식 종류 사전: ${cuisineDictSize().toLocaleString()}가지 · ${CUISINE_FILLED.toLocaleString()}칸을 메모리에서 붙임`);
});
