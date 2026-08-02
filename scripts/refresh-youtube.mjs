// 유튜브 데이터를 "미리 한 번만" 받아 server/youtube-data.json에 저장하는 스크립트.
//
// 왜 필요한가?
//   유튜브 검색은 하루 100번만 무료다. 실제 서비스가 손님마다 검색하면 금방 한도를 넘는다.
//   그래서 검색은 이 스크립트로 가끔(예: 주 1회) 한 번만 실행해 결과를 파일로 저장하고,
//   서비스는 그 파일만 읽는다. → 앱은 유튜브 할당량을 전혀 쓰지 않는다.
//
// 실행 방법:
//   1) 로컬: YOUTUBE_API_KEY=키 node scripts/refresh-youtube.mjs
//   2) 자동: .github/workflows/refresh-youtube.yml 이 매주 실행하고 결과를 커밋한다.
//
// 비용: 식당 수 × 100유닛 (예: 77곳 = 7,700유닛). 하루 무료 10,000유닛 안이라 1회 실행은 안전.
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SEED_RESTAURANTS } from "../server/seed.js";
import { searchVideos, fetchSubscriberCounts, fetchVideoDurations, youtubeConfigured, isBlockedThumbnail } from "../server/youtube.js";
import { titleMentions } from "../server/grade-rules.js";
import { localityWords } from "./lib/app-consts.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_FILE = path.join(__dirname, "..", "server", "youtube-data.json");

if (!youtubeConfigured()) {
  console.error("YOUTUBE_API_KEY 환경변수가 없습니다. 예: YOUTUBE_API_KEY=키 node scripts/refresh-youtube.mjs");
  process.exit(1);
}

// 기존 저장 데이터를 먼저 읽어, 아직 데이터가 없는 식당을 우선 처리한다.
// (유튜브 검색은 하루 약 100회뿐 → 식당이 100곳을 넘으면 한 번에 다 못 받는다.
//  그래서 '새로 추가돼 이미지가 없는 식당'을 먼저 채우고, 기존 식당은 예산이 남는 만큼 갱신한다.)
let prev = {};
try { prev = JSON.parse(fs.readFileSync(OUT_FILE, "utf8")); } catch {}
// 우선순위: ① 데이터가 아예 없는 식당 → ② 카드가 아직 쇼츠인 식당(가로 영상을 새로 찾아야 함) → ③ 나머지
const prio = (r) => { const p = prev[r.id]; if (!p) return 0; if (p.isShorts) return 1; return 2; };

// 📺 **같은 우선순위 안에서는 블로그 언급이 많은 곳부터** (2026-07-28 신설).
//
//   왜 필요한가 (사용자 지적): "수원이 의정부보다 대도시인데 레드가 적다."
//   맞는 지적이었다. 유튜브는 하루 100번이 한도인데 지금까지는 **seed 순서(=id 순)** 로 받았다.
//   수원 3차로 넣은 1,048곳은 id가 뒤쪽이라 순서가 영영 안 온다. 레드는 유튜브 근거를
//   요구하므로, 못 받으면 '근거 없음'이 아니라 **'안 봤음'인데도 그린으로 내려간다.**
//   → 레드가 될 만한 곳은 블로그 언급이 많은 곳이다. **그쪽부터 예산을 쓴다.**
let blogCounts = {};
try {
  const raw = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "server", "blog-data.json"), "utf8"));
  const store = raw.byId || raw;
  for (const [id, b] of Object.entries(store)) {
    // 못 믿는 수치는 0으로 본다 — '오렌지 124,211건' 때문에 예산을 쓰면 안 된다.
    blogCounts[id] = b && !b.unreliable ? Number(b.blogOrganic || 0) : 0;
  }
} catch { /* 없으면 예전처럼 seed 순서로 */ }
const buzz = (r) => blogCounts[String(r.id)] || 0;

// ⚠️ 하루 검색 한도(약 100회)가 있어, 데이터 없는 식당이 1000곳 넘으면 seed 뒤쪽(최근 추가분)은
//    영영 순서가 안 온다. 그래서 특정 지역만 콕 집어 받을 수 있게 옵션을 뒀다 (2026-07-25).
//      node scripts/refresh-youtube.mjs --region 의정부,신곡동,민락동(의정부)
//      node scripts/refresh-youtube.mjs --limit 80
// 한 곳당 저장할 영상 개수. 등급 판정(실버 채널이 몇 개냐)의 표본이라 넉넉해야 한다.
// search.list는 maxResults와 무관하게 호출당 100유닛이므로 늘려도 할당량 부담이 없다.
const VIDEOS_PER_PLACE = 15;

const argv = process.argv.slice(2);
const argVal = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : null; };
const regionArg = argVal("--region");
const limitArg = Number(argVal("--limit")) || 0;
const missingOnly = argv.includes("--missing-only");
const regions = regionArg ? regionArg.split(",").map((s) => s.trim()).filter(Boolean) : null;

let ordered = [...SEED_RESTAURANTS].sort((a, b) => prio(a) - prio(b) || buzz(b) - buzz(a));
if (regions) {
  ordered = ordered.filter((r) => regions.includes(r.region));
  console.log(`지역 한정: ${regions.join(" · ")} → ${ordered.length}곳`);
}
// --missing-only: 이미 데이터가 있는 곳은 건너뛴다. 메뉴 회차마다 몇 곳씩 추가하면서
// --region만 쓰면 그 동네 전체를 매번 다시 받아 하루 100회 한도를 금방 태운다.
// (실제로 2026-07-25에 순댓국 6곳 받으려다 30곳을 재조회해 한도를 넘겨 전부 실패했다.)
if (missingOnly) {
  const before = ordered.length;
  ordered = ordered.filter((r) => !prev[r.id]);
  console.log(`데이터 없는 곳만: ${before} → ${ordered.length}곳 (${before - ordered.length}곳 건너뜀)`);
}
if (limitArg > 0) {
  ordered = ordered.slice(0, limitArg);
  console.log(`처리 개수 제한: ${limitArg}곳`);
}

const out = {};
let ok = 0;
let fail = 0;

for (const r of ordered) {
  const query = `${r.region} ${r.name}`;
  try {
    const yt = await searchVideos(query, VIDEOS_PER_PLACE);
    // 상위 15개 영상 후보 (videoId·channelId는 판별용으로 잠시 들고 있는다).
    // 3개 → 5개 → 15개로 늘림(2026-07-25, 사용자 요청). 등급 판정이 "실버(10만+) 채널이 몇 개냐"를
    // 보는데 표본이 좁으면 실버 채널을 놓친다. **search.list는 maxResults와 무관하게 호출당 100유닛**
    // 이라 15개를 받아도 할당량은 5개일 때와 똑같다. 구독자 수·영상 길이 조회는 1유닛/50개라 무시 가능.
    // 화면에 내려주는 개수는 server/index.js에서 따로 잘라 응답이 커지지 않게 막아 뒀다.
    let videos = yt.items.slice(0, VIDEOS_PER_PLACE).map((it) => ({
      videoId: it.videoId, channel: it.channel, channelId: it.channelId, title: it.title, url: it.link, thumbnail: it.thumbnail,
    }));
    // 🎯 **저장하기 전에 거른다** (2026-08-02, 사용자가 화면 캡처로 짚은 사고에서).
    //   유튜브 검색은 정확히 맞는 영상이 부족하면 "지역이 비슷한 맛집 영상"을 채워 준다.
    //   그걸 그대로 저장했더니 가능동 가게 화면에 파주·포천·고양 영상이 떴다.
    //   등급 판정이 쓰는 titleMentions(제목에 상호+지역이 있어야 인정)와 **같은 잣대**로,
    //   수집 단계에서부터 걸러 저장한다. 0개가 되면 0개로 저장한다 — 빈 칸이 틀린 정보보다 낫다.
    //   ytVerified(사람이 영상을 직접 확인한 곳)는 거르지 않는다.
    const fetched = videos.length;
    if (!r.ytVerified) {
      const loc = localityWords(r.region);
      videos = videos.filter((v) => titleMentions(v, r.name, loc));
    }
    // ① 영상 길이로 쇼츠(세로 영상) 판별: 60초 이하면 쇼츠로 본다. videos.list는 아주 저렴(1유닛/50개).
    let durations = {};
    try {
      durations = await fetchVideoDurations(videos.map((v) => v.videoId));
    } catch (e) {
      console.warn(`    (영상 길이 조회 생략: ${e.message})`);
    }
    const isShortVid = (v) => { const d = durations[v.videoId]; return typeof d === "number" && d > 0 && d <= 60; };
    // ② 구독자(팔로워) 수를 받아 많은 순으로 정렬
    try {
      const subs = await fetchSubscriberCounts(videos.map((v) => v.channelId));
      videos = videos.map((v) => ({ ...v, subscriberCount: subs[v.channelId] || 0 }));
    } catch (e) {
      console.warn(`    (구독자 수 생략: ${e.message})`);
    }
    videos.sort((a, b) => (b.subscriberCount || 0) - (a.subscriberCount || 0));
    // ③ 카드 썸네일: 정치인·부정적 내용 영상(제목·채널명 기준) 제외 → 쇼츠 아닌 '가로 영상' 우선 → 없으면 있는 것
    const usable = videos.filter((v) => v.thumbnail && !isBlockedThumbnail(v));
    const cardVideo = usable.find((v) => !isShortVid(v)) || usable[0] || null;
    // 저장용 videos: 내부용 id는 빼고, 영상별 isShorts 플래그를 붙인다
    const savedVideos = videos.map((v) => ({
      channel: v.channel, title: v.title, url: v.url, thumbnail: v.thumbnail,
      subscriberCount: v.subscriberCount || 0, isShorts: isShortVid(v),
    }));
    out[r.id] = {
      name: r.name, // 사람이 파일을 열어봤을 때 알아보기 쉽게
      thumbnail: cardVideo ? cardVideo.thumbnail : null,
      ytCount: yt.total,
      isShorts: cardVideo ? isShortVid(cardVideo) : false, // 이제 카드 이미지는 가로 영상이라 대부분 false
      videos: savedVideos, // '관련 유튜브 영상' — 구독자 많은 순 정렬, 영상별 isShorts 포함
      updatedAt: new Date().toISOString(),
    };
    ok++;
    console.log(`  ✓ ${r.id} ${r.name} — 검증 ${videos.length}/${fetched}개 (검색 총 ${yt.total})${cardVideo && isShortVid(cardVideo) ? " (가로 영상 없어 쇼츠 사용)" : ""}`);
  } catch (err) {
    fail++;
    console.error(`  ✗ ${r.id} ${r.name} — 실패: ${err.message}`);
    // 실패해도 기존 데이터가 있으면 유지 (전체가 날아가지 않도록)
  }
}

// 이번에 실패하거나 예산 부족으로 못 받은 식당은 예전 저장값이 있으면 살려 둔다.
for (const [id, val] of Object.entries(prev)) {
  if (!out[id]) out[id] = val;
}

fs.writeFileSync(OUT_FILE, JSON.stringify(out, null, 2) + "\n");
console.log(`\n저장 완료: 성공 ${ok}곳 · 실패 ${fail}곳 → ${OUT_FILE}`);
