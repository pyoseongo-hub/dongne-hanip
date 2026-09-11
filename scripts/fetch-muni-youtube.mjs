// 🏛️📺 지자체 공식 유튜브 채널 수집기 (2026-08-04 신설 — docs/전국-공식홍보-소스.md 실행 순서 3번).
//
// 무엇을 하나:
//   시·도(구·군청 포함)가 운영하는 **공식 맛집 홍보 채널**의 영상을 받아,
//   제목이 titleMentions(상호+지역, NFC — 등급 판정과 같은 잣대)를 통과하는 영상만
//   **이미 seed에 있는 가게**에 붙인다. 공식 홍보 영상은 광고비를 받은 노출이 아니라
//   지자체 선정 콘텐츠라 배지(fetch-public-badges)와 같은 급의 근거다.
//
// 🗺️ **도시 무관(city-agnostic) 구현** — 대구는 표본이지 범위가 아니다(CLAUDE.md 작업 규칙).
//   도시별 차이는 아래 MUNI_CHANNELS 레지스트리에만 담는다. **도시 추가 = 채널 ID 한 줄.**
//   채널·재생목록 ID는 각 지자체 사이트를 Actions "Recon page"로 정찰해 뽑는다
//   (이 개발 환경은 지자체 사이트가 프록시에 막힌다 — docs/전국-공식홍보-소스.md).
//
// 지킬 것:
//   🚫 **없는 가게를 이 소스로 새로 만들지 않는다** (사용자 지시). 커버리지는 발굴 절차 소관.
//   🚫 seed.js는 건드리지 않는다 — blog·photos·badges처럼 **server/muni-videos-data.json**
//      (id 열쇠)에 따로 저장하고 server/index.js가 응답에서 합친다. 감사 ❌B13이
//      id 재사용(남의 영상이 새 가게에 붙는 사고)을 감시한다 — B7·B8·B11과 같은 병.
//   ⚠️ 등급 계산(youtube-data.json)에는 **넣지 않는다.** 지자체 홍보는 '여러 채널이
//      자발적으로 말했다'는 신호가 아니라 한 기관의 선정이다 — 배지 급이지 언급 급이 아니다.
//
// 비용: playlistItems.list · channels.list 모두 1유닛/호출(50개씩). 재생목록 1,000개를
//   받아도 ~20유닛 — refresh-youtube의 검색 1회(100유닛)보다 싸다. 하루 10,000유닛과 나눠 쓴다.
//
// 실행:
//   YOUTUBE_API_KEY=키 node scripts/fetch-muni-youtube.mjs             # 맛보기: 매칭만 출력
//   YOUTUBE_API_KEY=키 node scripts/fetch-muni-youtube.mjs --apply     # 저장
//   --sido 대구      # 레지스트리에서 이 시·도만
//   --max-videos N   # 재생목록당 최대 영상 수 (기본 1000)
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SEED_RESTAURANTS } from "../server/seed.js";
import { titleMentions } from "../server/grade-rules.js";
import { REGION_TREE, localityWords } from "./lib/app-consts.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_FILE = path.join(__dirname, "..", "server", "muni-videos-data.json");

const args = process.argv.slice(2);
const APPLY = args.includes("--apply");
const arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const ONLY_SIDO = arg("--sido", null);
const MAX_VIDEOS = Number(arg("--max-videos", 1000));

// ── 레지스트리 — 도시 추가는 여기 한 줄 ─────────────────────────────────
// sido      : REGION_TREE 최상위 이름 그대로 (대구·서울·경기도…). 매칭 후보를 이 시·도로 좁힌다.
// channelId : 공식 채널 (UC…). 채널의 업로드 전체를 훑는다. null이면 playlists만.
// playlists : 맛집 홍보 재생목록 (PL…). 채널 전체가 맛집이 아닐 때 이걸로 좁힌다.
// 출처는 줄 끝 주석에 — 정찰 날짜와 근거 문서를 남길 것.
const MUNI_CHANNELS = [
  {
    sido: "대구",
    label: "대구는 맛있다TV (대구푸드 공식)",
    channelId: "UCvBqykGSd7CYkj9VC3z2T-A",
    // 구군별 홍보영상 재생목록 PLzo_ZjCmkys3Rko5RyhapUcUeTv4Ts6tL 은 1차 실측(2026-08-04)에서
    // 404였다(삭제·비공개로 보임). 채널 업로드 전체(301개)가 어차피 다 담고 있어 뺐다.
    playlists: [],
    // 정찰 2026-08-03 (docs/전국-공식홍보-소스.md §2 대구 — daegufood.go.kr 메인 embed에서)
  },
];

const KEY = (process.env.YOUTUBE_API_KEY || "").trim();
if (!KEY) {
  console.error("❌ YOUTUBE_API_KEY가 없습니다.");
  process.exit(1);
}
const API = "https://www.googleapis.com/youtube/v3";

async function ytGet(pathname, params) {
  const qs = new URLSearchParams({ ...params, key: KEY });
  const res = await fetch(`${API}/${pathname}?${qs}`, { signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`유튜브 API 오류 (HTTP ${res.status}): ${(await res.text()).slice(0, 300)}`);
  return res.json();
}

// 채널의 '업로드 전체' 재생목록 id (UC… → UU…로도 구할 수 있지만 공식 API로 확인해 쓴다)
async function uploadsPlaylistOf(channelId) {
  const data = await ytGet("channels", { part: "contentDetails", id: channelId });
  const item = (data.items || [])[0];
  return item?.contentDetails?.relatedPlaylists?.uploads || null;
}

async function playlistVideos(playlistId, cap) {
  const out = [];
  let pageToken = "";
  while (out.length < cap) {
    const data = await ytGet("playlistItems", {
      part: "snippet", playlistId, maxResults: "50", ...(pageToken ? { pageToken } : {}),
    });
    for (const it of data.items || []) {
      const s = it.snippet || {};
      const videoId = s.resourceId?.videoId;
      if (!videoId) continue;
      // 삭제·비공개 영상은 제목이 "Private video"류로 온다 — 근거가 못 된다
      if (/^(private|deleted) video$/i.test(s.title || "")) continue;
      out.push({
        videoId,
        title: s.title || "",
        url: `https://www.youtube.com/watch?v=${videoId}`,
        thumbnail: s.thumbnails?.medium?.url || s.thumbnails?.default?.url || null,
        channel: s.channelTitle || "",
        publishedAt: s.publishedAt || null,
      });
    }
    pageToken = data.nextPageToken;
    if (!pageToken) break;
  }
  return out.slice(0, cap);
}

// region(법정동) → 시·도 이름. 배지 스크립트와 같은 REGION_TREE 대응.
const regionToSido = new Map();
for (const p of REGION_TREE) {
  for (const d of p.districts || []) {
    for (const dong of d.dongs || []) {
      if (!regionToSido.has(dong)) regionToSido.set(dong, p.name);
    }
  }
}

let prev = {};
try { prev = JSON.parse(fs.readFileSync(OUT_FILE, "utf8")); } catch {}

const VIDEOS_PER_PLACE = 5; // 화면에 다 못 보여 주는 양은 저장하지 않는다

const rows = MUNI_CHANNELS.filter((c) => !ONLY_SIDO || c.sido === ONLY_SIDO);
if (!rows.length) {
  console.error(`❌ 레지스트리에 ${ONLY_SIDO ? `'${ONLY_SIDO}'가` : "채널이"} 없습니다.`);
  process.exit(1);
}

// ⚡ **시·도별 가게를 미리 한 번만 갈라 둔다** (2026-09-11).
//    예전에는 채널을 돌 때마다 `SEED_RESTAURANTS.filter(Boolean).filter(...)`를 불렀다 —
//    19만 곳짜리 배열을 채널 수만큼 다시 훑고 그때마다 새 배열을 만드는 꼴이다.
//    감사 B9가 같은 병으로 71분을 먹었다(HANDOFF §25). 한 번만 갈라 두면 끝난다.
const placesBySido = new Map();
for (const r of SEED_RESTAURANTS) {
  if (!r) continue;
  const sido = regionToSido.get(r.region);
  if (!sido) continue;
  if (!placesBySido.has(sido)) placesBySido.set(sido, []);
  placesBySido.get(sido).push(r);
}

const out = {};
let totalMatched = 0;
for (const row of rows) {
  console.log(`\n📺 ${row.sido} — ${row.label}`);
  const places = placesBySido.get(row.sido) || [];
  console.log(`  대조할 seed 가게: ${places.length}곳 (${row.sido})`);
  if (!places.length) { console.log("  (이 시·도는 seed가 없어 건너뛴다)"); continue; }

  // 업로드 전체 + 지정 재생목록을 합치고 videoId로 겹침을 지운다
  const playlistIds = [...(row.playlists || [])];
  if (row.channelId) {
    try {
      const up = await uploadsPlaylistOf(row.channelId);
      if (up) playlistIds.push(up);
    } catch (e) {
      console.log(`  ✗ 채널 업로드 목록 조회 실패: ${e.message}`);
    }
  }
  const seen = new Set();
  const videos = [];
  for (const pid of playlistIds) {
    try {
      const list = await playlistVideos(pid, MAX_VIDEOS);
      let added = 0;
      for (const v of list) {
        if (seen.has(v.videoId)) continue;
        seen.add(v.videoId);
        videos.push(v);
        added++;
      }
      console.log(`  재생목록 ${pid}: ${list.length}개 (새로 ${added}개)`);
    } catch (e) {
      console.log(`  ✗ 재생목록 ${pid} 받기 실패: ${e.message}`);
    }
  }
  console.log(`  영상 합계 ${videos.length}개 → 제목 대조 (titleMentions: 상호+지역, NFC)`);

  // 영상 하나가 여러 가게를 말할 수 있다(10미 몰아보기류) — 맞는 가게 전부에 붙인다.
  let matchedPlaces = 0;
  for (const r of places) {
    const loc = localityWords(r.region);
    const hits = videos.filter((v) => titleMentions(v, r.name, loc)).slice(0, VIDEOS_PER_PLACE);
    if (!hits.length) continue;
    matchedPlaces++;
    totalMatched++;
    for (const h of hits) console.log(`  ✓ ${r.id} ${r.region} ${r.name} ← "${h.title.slice(0, 60)}"`);
    if (APPLY) {
      out[String(r.id)] = {
        name: r.name, // ❌B13 대조용 — id가 재사용되면 이 이름과 어긋나 걸린다
        sido: row.sido,
        channel: row.label,
        videos: hits.map((v) => ({ channel: v.channel, title: v.title, url: v.url, thumbnail: v.thumbnail, publishedAt: v.publishedAt })),
        updatedAt: new Date().toISOString().slice(0, 10),
      };
    }
  }
  console.log(`  → 매칭 ${matchedPlaces}곳 / ${places.length}곳`);
}

if (APPLY) {
  // 이번에 안 돈 시·도의 기존 항목은 살려 둔다 (부분 실행이 전체를 지우지 않게)
  const ranSidos = new Set(rows.map((r) => r.sido));
  for (const [id, val] of Object.entries(prev)) {
    if (!out[id] && !ranSidos.has(val.sido)) out[id] = val;
  }
  fs.writeFileSync(OUT_FILE, JSON.stringify(out, null, 2) + "\n");
  console.log(`\n✅ 저장 완료 (${totalMatched}곳) → ${OUT_FILE}`);
} else {
  console.log(`\n(맛보기였습니다. 저장하려면 --apply. 매칭 ${totalMatched}곳)`);
}
