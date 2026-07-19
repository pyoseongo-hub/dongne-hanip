// K Food 백엔드 서버 (Node.js + Express).
// 역할:
//   1. public/ 폴더의 프론트엔드(index.html)를 브라우저에 전달
//   2. 네이버 블로그 검색·유튜브 검색을 대신 호출 (API 키를 브라우저에 숨기기 위함)
//   3. 식당 목록을 실제 검색 결과(언급 횟수, 출처 링크)로 채워서 제공
import "dotenv/config";
import express from "express";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { SEED_RESTAURANTS } from "./seed.js";
import { searchBlog, naverConfigured } from "./naver.js";
import { searchDaumBlog, kakaoConfigured } from "./kakao.js";
import { searchVideos, youtubeConfigured } from "./youtube.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, "..", "public")));

// 자리표시 이미지: 외부 사진 대신 서버가 직접 그리는 파스텔 그림 (저작권 안전).
// 예: /img/gamjatang1?e=🍲 → 씨앗값으로 색을 정하고 이모지를 가운데 그린다.
const IMG_PALETTE = ["#FBEAF1", "#FFF3E6", "#EAF4EC", "#EDF0FA", "#FDF6DE", "#F3EAF8"];
app.get("/img/:seed", (req, res) => {
  let h = 0;
  for (const ch of req.params.seed) h = (h * 31 + ch.charCodeAt(0)) % 997;
  const bg = IMG_PALETTE[h % IMG_PALETTE.length];
  const emoji = (req.query.e || "🍚").slice(0, 4);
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

  if (naverConfigured()) {
    try {
      blog = await searchBlog(query, 5);
      lastSuccess.naver = new Date().toISOString();
    } catch (err) {
      console.error(`[네이버 검색 실패] ${query}:`, err.message);
      lastErrors.naver = `${new Date().toISOString()} ${String(err.message).slice(0, 300)}`;
    }
  }
  if (kakaoConfigured()) {
    try {
      daum = await searchDaumBlog(query, 5);
      lastSuccess.kakao = new Date().toISOString();
    } catch (err) {
      console.error(`[다음 검색 실패] ${query}:`, err.message);
      lastErrors.kakao = `${new Date().toISOString()} ${String(err.message).slice(0, 300)}`;
    }
  }
  if (youtubeConfigured()) {
    try {
      yt = await searchVideos(query, 5);
      lastSuccess.youtube = new Date().toISOString();
    } catch (err) {
      console.error(`[유튜브 검색 실패] ${query}:`, err.message);
      lastErrors.youtube = `${new Date().toISOString()} ${String(err.message).slice(0, 300)}`;
    }
  }

  const sources = [
    ...(blog ? blog.items.slice(0, 3).map((it) => ({ type: "blog", title: it.title, url: it.link })) : []),
    ...(daum ? daum.items.slice(0, 2).map((it) => ({ type: "blog", title: it.title, url: it.link })) : []),
    ...(yt ? yt.items.slice(0, 3).map((it) => ({ type: "youtube", title: it.title, url: it.link })) : []),
  ];

  const { fallback, ...rest } = seed;
  const anyBlog = Boolean(blog) || Boolean(daum);
  // 유튜브 키가 있으면 카드 이미지를 관련 영상의 실제 썸네일로 교체한다.
  // (영상 원본이 아니라 유튜브가 공개 제공하는 썸네일 주소만 사용)
  const firstVideo = yt && yt.items.length > 0 ? yt.items[0] : null;
  const ytThumb = firstVideo ? firstVideo.thumbnail : null;
  // 쇼츠(세로 영상) 추측: 유튜브가 직접 알려주지 않아 제목의 단서로 판단한다.
  // 맞으면 상세 화면에서 세로로 크게 보여주고, 틀려도 사진이 잘릴 뿐 오류는 아니다.
  const looksShorts = firstVideo ? /shorts|쇼츠/i.test(firstVideo.title || "") : false;
  return {
    ...rest,
    image: ytThumb || rest.image,
    imageShorts: Boolean(ytThumb) && looksShorts,
    // 네이버 + 다음 언급 수를 합산해서 보여준다.
    blogCount: anyBlog ? (blog ? blog.total : 0) + (daum ? daum.total : 0) : fallback.blogCount,
    ytCount: yt ? yt.total : fallback.ytCount,
    sources: sources.length > 0 ? sources : fallback.sources,
    live: { blog: anyBlog, youtube: Boolean(yt) },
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
  console.log(`  네이버 검색 API: ${naverConfigured() ? "연결됨 ✓" : "키 없음 (예시 데이터 사용)"}`);
  console.log(`  카카오(다음) 검색 API: ${kakaoConfigured() ? "연결됨 ✓" : "키 없음 (예시 데이터 사용)"}`);
  console.log(`  유튜브 Data API: ${youtubeConfigured() ? "연결됨 ✓" : "키 없음 (예시 데이터 사용)"}`);
});
