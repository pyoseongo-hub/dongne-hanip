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
import { searchVideos, fetchSubscriberCounts, youtubeConfigured } from "../server/youtube.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_FILE = path.join(__dirname, "..", "server", "youtube-data.json");

if (!youtubeConfigured()) {
  console.error("YOUTUBE_API_KEY 환경변수가 없습니다. 예: YOUTUBE_API_KEY=키 node scripts/refresh-youtube.mjs");
  process.exit(1);
}

const out = {};
let ok = 0;
let fail = 0;

for (const r of SEED_RESTAURANTS) {
  const query = `${r.region} ${r.name}`;
  try {
    const yt = await searchVideos(query, 5);
    const first = yt.items[0] || null;
    // 채널명·썸네일과 함께 저장. 구독자(팔로워) 수도 받아서 많은 순으로 정렬한다.
    let videos = yt.items.slice(0, 3).map((it) => ({
      channel: it.channel, channelId: it.channelId, title: it.title, url: it.link, thumbnail: it.thumbnail,
    }));
    try {
      const subs = await fetchSubscriberCounts(videos.map((v) => v.channelId));
      videos = videos
        .map((v) => ({ channel: v.channel, title: v.title, url: v.url, thumbnail: v.thumbnail, subscriberCount: subs[v.channelId] || 0 }))
        .sort((a, b) => (b.subscriberCount || 0) - (a.subscriberCount || 0));
    } catch (e) {
      // 구독자 수 조회에 실패해도 영상 자체는 저장 (채널명만, 검색 순서 유지)
      videos = videos.map((v) => ({ channel: v.channel, title: v.title, url: v.url, thumbnail: v.thumbnail }));
      console.warn(`    (구독자 수 생략: ${e.message})`);
    }
    out[r.id] = {
      name: r.name, // 사람이 파일을 열어봤을 때 알아보기 쉽게
      thumbnail: first ? first.thumbnail : null,
      ytCount: yt.total,
      isShorts: first ? /shorts|쇼츠/i.test(first.title || "") : false,
      videos, // '관련 유튜브 영상' — 구독자 많은 순 정렬
      updatedAt: new Date().toISOString(),
    };
    ok++;
    console.log(`  ✓ ${r.id} ${r.name} — 영상 약 ${yt.total}개`);
  } catch (err) {
    fail++;
    console.error(`  ✗ ${r.id} ${r.name} — 실패: ${err.message}`);
    // 실패해도 기존 데이터가 있으면 유지 (전체가 날아가지 않도록)
  }
}

// 이번에 실패한 식당은 예전 저장값이 있으면 살려 둔다.
try {
  const prev = JSON.parse(fs.readFileSync(OUT_FILE, "utf8"));
  for (const [id, val] of Object.entries(prev)) {
    if (!out[id]) out[id] = val;
  }
} catch {}

fs.writeFileSync(OUT_FILE, JSON.stringify(out, null, 2) + "\n");
console.log(`\n저장 완료: 성공 ${ok}곳 · 실패 ${fail}곳 → ${OUT_FILE}`);
