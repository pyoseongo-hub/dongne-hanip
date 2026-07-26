// K Food 백엔드 서버 (Node.js + Express).
// 역할:
//   1. public/ 폴더의 프론트엔드(index.html)를 브라우저에 전달
//   2. 네이버 블로그 검색·유튜브 검색을 대신 호출 (API 키를 브라우저에 숨기기 위함)
//   3. 식당 목록을 실제 검색 결과(언급 횟수, 출처 링크)로 채워서 제공
import "dotenv/config";
import express from "express";
import compression from "compression";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { renderIndex, manifestFor, robotsTxt, sitemapXml, pickLang, SITE_URL } from "./seo.js";
import { SEED_RESTAURANTS } from "./seed.js";
import { searchBlog, naverConfigured } from "./naver.js";
import { searchDaumBlog, kakaoConfigured } from "./kakao.js";
import { sponsoredRatio, splitCounts } from "./blog-ads.js";
import { searchVideos, youtubeConfigured, isBlockedThumbnail, isPoliticalVideo } from "./youtube.js";
import { loadYoutubeData, getYoutubeData, youtubeDataCount } from "./youtube-store.js";
import { loadBlogData, getBlogData, blogDataCount } from "./blog-store.js";
import { placesConfigured } from "./google-places.js";
import { loadPhotosData, getPhotoData, photosDataCount, loadGalleryData, getGalleryPhotos } from "./photos-store.js";

// 미리 받아 저장해 둔 유튜브 데이터·실제 음식 사진을 서버 시작 시 한 번 읽어 둔다.
loadYoutubeData();
loadBlogData(); // 미리 세어 둔 블로그 언급 수 (없으면 빈 채로 시작 — 앱은 정상 동작)
loadPhotosData();
loadGalleryData();
// YOUTUBE_LIVE=1 일 때만 손님 요청에서 실시간 유튜브 검색을 한다(테스트용).
// 평소에는 저장 파일만 써서 할당량을 전혀 소모하지 않는다.
const YOUTUBE_LIVE = process.env.YOUTUBE_LIVE === "1";
// BLOG_LIVE=1 일 때만 손님 요청에서 실시간 네이버 블로그 검색을 한다.
// 기본은 꺼짐 — 켜면 목록 한 번에 식당 수만큼 네이버를 부르게 되어 서버가 버티지 못한다.
const BLOG_LIVE = process.env.BLOG_LIVE === "1";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;

// 📦 응답 압축 (2026-07-26 추가).
//   /api/restaurants 응답이 **2.48 MB**였다. 화면(HTML·JS)은 금방 뜨는데 목록만
//   "불러오는 중..."에서 한참 걸리고 가끔 실패하던 이유가 이 크기다.
//   특히 서버가 싱가포르에 있어 한국에서 받으면 더 오래 걸린다.
//   gzip을 켜면 같은 내용이 **586 KB**로 줄어든다 — 4배 차이. 브라우저가 알아서 풀어 준다.
app.use(compression());

// 🔍 검색·공유용 메타 정보 (2026-07-26 추가).
//   이 앱은 화면을 브라우저에서 그리므로, 검색엔진과 카톡·페북 미리보기가 보는 것은
//   처음 내려가는 index.html 한 장뿐이다. 그래서 index.html을 **틀**로 두고
//   요청 언어에 맞는 제목·설명·공유 이미지를 서버가 끼워 넣어 내려보낸다.
//   ⚠️ express.static보다 **먼저** 등록해야 한다. 뒤에 두면 static이 틀 파일을
//      %TITLE% 글자가 그대로 든 채로 내려보낸다.
const INDEX_TEMPLATE = fs.readFileSync(path.join(__dirname, "..", "public", "index.html"), "utf8");

function sendIndex(req, res) {
  res.set("Content-Type", "text/html; charset=utf-8");
  // 메타를 고쳐 배포했을 때 바로 반영되도록 HTML은 캐시하지 않는다(용량이 작아 부담 없음).
  res.set("Cache-Control", "no-cache");
  res.send(renderIndex(INDEX_TEMPLATE, pickLang(req)));
}

app.get("/", sendIndex);
// /index.html 로 직접 들어와도 같은 화면을 보여 준다 (틀 파일이 그대로 보이면 안 되므로).
app.get("/index.html", sendIndex);

app.get("/manifest.webmanifest", (req, res) => {
  res.set("Content-Type", "application/manifest+json; charset=utf-8");
  res.set("Cache-Control", "public, max-age=86400");
  res.send(JSON.stringify(manifestFor(pickLang(req)), null, 2));
});

app.get("/robots.txt", (req, res) => {
  res.set("Content-Type", "text/plain; charset=utf-8");
  res.set("Cache-Control", "public, max-age=86400");
  res.send(robotsTxt());
});

app.get("/sitemap.xml", (req, res) => {
  res.set("Content-Type", "application/xml; charset=utf-8");
  res.set("Cache-Control", "public, max-age=86400");
  res.send(sitemapXml());
});

app.use(express.static(path.join(__dirname, "..", "public")));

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
const lastErrors = { naver: null, kakao: null, youtube: null };
const lastSuccess = { naver: null, kakao: null, youtube: null };

// 서버와 API 키 설정 상태 확인용
app.get("/api/health", (req, res) => {
  res.json({
    ok: true,
    naverConfigured: naverConfigured(),
    kakaoConfigured: kakaoConfigured(),
    youtubeConfigured: youtubeConfigured(),
    youtubeLive: YOUTUBE_LIVE,
    blogLive: BLOG_LIVE,
    blogStored: blogDataCount(),
    youtubeStored: youtubeDataCount(), // 미리 저장된 유튜브 데이터 식당 수
    placesConfigured: placesConfigured(),
    photosStored: photosDataCount(), // 미리 저장된 Google 실제 사진 식당 수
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

// 다음(카카오) 블로그 검색: GET /api/search/daum?query=소문난성수감자탕
app.get("/api/search/daum", async (req, res) => {
  const query = (req.query.query || "").trim();
  if (!query) return res.status(400).json({ error: "query 파라미터가 필요합니다." });
  if (!kakaoConfigured()) {
    return res.status(503).json({ error: ".env에 KAKAO_REST_API_KEY를 설정해주세요." });
  }
  try {
    res.json(await searchDaumBlog(query));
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
  let daum = null; // 다음(카카오) 블로그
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
  if (kakaoConfigured()) {
    try {
      daum = await searchDaumBlog(query, 25);
      lastSuccess.kakao = new Date().toISOString();
    } catch (err) {
      console.error(`[다음 검색 실패] ${query}:`, err.message);
      lastErrors.kakao = `${new Date().toISOString()} ${String(err.message).slice(0, 300)}`;
    }
  }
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
  const videos = rawVideos.filter((v) => !isPoliticalVideo(v));

  // 쇼츠(세로) 영상의 썸네일은 가로 화면에서 어색하게 잘려 보이므로,
  // '가로 영상'의 썸네일을 우선 고른다. 영상별 isShorts 플래그(갱신 시 영상 길이로 판별)를 우선 쓰고,
  // 없으면 제목에 shorts/쇼츠가 있는지로 보조 판별한다.
  const isShortVid = (v) => v.isShorts === true || (v.isShorts === undefined && /shorts|쇼츠/i.test(v.title || ""));
  // 정치인이 나오거나 부정적 내용인 영상(제목·채널명 기준)의 썸네일은 카드에 쓰지 않는다.
  const usable = videos.filter((v) => v.thumbnail && !isBlockedThumbnail(v));
  const normalVideo = usable.find((v) => !isShortVid(v));
  const ytThumb =
    (normalVideo && normalVideo.thumbnail) ||
    (usable[0] && usable[0].thumbnail) ||
    (videos.length === 0 && stored ? stored.thumbnail : null) ||
    null;
  const ytCount = yt ? yt.total : stored ? stored.ytCount : null;

  // '블로그·유튜브 후기' 칩 목록 = 블로그(네이버·다음) + 유튜브 영상 링크
  const sources = [
    ...(blog ? blog.items.slice(0, 3).map((it) => ({ type: "blog", title: it.title, url: it.link })) : []),
    ...(daum ? daum.items.slice(0, 2).map((it) => ({ type: "blog", title: it.title, url: it.link })) : []),
    ...videos.map((v) => ({ type: "youtube", title: v.title, url: v.url })),
  ];

  const { fallback, ...rest } = seed;
  // 실시간 결과가 있으면 그걸, 없으면 미리 세어 둔 파일을, 그것도 없으면 seed의 예시 수치를 쓴다.
  const anyBlog = Boolean(blog) || Boolean(daum) || Boolean(storedBlog);
  const hasYt = ytThumb !== null || ytCount !== null;
  // 카드 이미지 우선순위: Google 지도 실제 사진 > 유튜브 썸네일(가로 영상) > 픽토그램.
  // 실제 사진은 사람·매장 간판보다 음식이 크게 나오는 경우가 많고 부정적 문구가 박힐 일도 없다.
  const photo = getPhotoData(seed.id);
  return {
    ...rest,
    image: (photo && photo.photo) || ytThumb || rest.image,
    photoAttribution: photo && photo.authorName ? { name: photo.authorName, uri: photo.authorUri } : null,
    gallery: getGalleryPhotos(seed.id), // 상세 화면 사진 갤러리 (없으면 빈 배열 → 섹션 숨김)
    videos, // '관련 유튜브 영상' 섹션 (없으면 빈 배열 → 섹션 자동 숨김)
    // 네이버 + 다음 언급 수를 합산해서 보여준다.
    blogCount: blog || daum
      ? (blog ? blog.total : 0) + (daum ? daum.total : 0)
      : storedBlog ? storedBlog.blogTotal : fallback.blogCount,
    // 협찬/일반 추정 분리 (사용자 요청): 표본에서 협찬 비율을 구해 total을 둘로 나눔.
    // ratio를 못 구하면(표본 부족·API 없음) blogSponsored=null → 화면에서 협찬 수 미표시.
    ...(() => {
      if (!blog && !daum) {
        // 실시간 검색을 안 한 평상시 경로 — 미리 세어 둔 값을 그대로 쓴다.
        return storedBlog
          ? { blogOrganic: storedBlog.blogOrganic, blogSponsored: storedBlog.blogSponsored }
          : { blogOrganic: fallback.blogCount, blogSponsored: null };
      }
      const sample = [...(blog ? blog.items : []), ...(daum ? daum.items : [])];
      const ratio = sponsoredRatio(sample);
      const { organic, sponsored } = splitCounts((blog ? blog.total : 0) + (daum ? daum.total : 0), ratio);
      return { blogOrganic: organic, blogSponsored: sponsored };
    })(),
    ytCount: ytCount !== null ? ytCount : fallback.ytCount,
    sources: sources.length > 0 ? sources : fallback.sources,
    live: { blog: anyBlog, youtube: hasYt },
  };
}

// 식당 목록 전체: GET /api/restaurants
// 첫 호출은 식당마다 블로그·유튜브 검색을 실행하므로 몇 초 걸릴 수 있지만,
// 이후 24시간은 캐시된 결과를 재사용해 즉시 응답한다.
app.get("/api/restaurants", async (req, res) => {
  try {
    const restaurants = await Promise.all(SEED_RESTAURANTS.map(enrichRestaurant));
    res.json({
      restaurants,
      // 키가 설정되어 있어도 실제 호출이 전부 실패하면(네트워크 차단 등)
      // 예시 데이터 안내 배너가 뜨도록, "실제로 성공했는지"를 기준으로 한다.
      live: {
        blog: restaurants.some((r) => r.live.blog),
        youtube: restaurants.some((r) => r.live.youtube),
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: String(err.message || err) });
  }
});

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
  console.log(`  공개 주소(canonical·사이트맵 기준): ${SITE_URL}  ← 다르면 SITE_URL 환경변수로 바꾼다`);
  console.log(`  네이버 검색 API: ${naverConfigured() ? "연결됨 ✓" : "키 없음 (예시 데이터 사용)"}`);
  console.log(`  카카오(다음) 검색 API: ${kakaoConfigured() ? "연결됨 ✓" : "키 없음 (예시 데이터 사용)"}`);
  console.log(`  유튜브 Data API: ${youtubeConfigured() ? "연결됨 ✓" : "키 없음 (예시 데이터 사용)"}`);
  console.log(`  Google Places API: ${placesConfigured() ? "연결됨 ✓" : "키 없음"} (저장된 실제 사진 ${photosDataCount()}곳)`);
});
