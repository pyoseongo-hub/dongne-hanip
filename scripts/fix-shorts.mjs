// 이미 저장된 유튜브 데이터(server/youtube-data.json)의 "쇼츠(세로 영상) 썸네일"을
// 가로 영상 썸네일로 한 번에 교체하는 가벼운 스크립트.
//
// 왜 따로 만드나?
//   전체 갱신(refresh-youtube.mjs)은 식당마다 '검색'을 다시 하기 때문에 비싸다(식당당 100유닛).
//   식당이 130곳을 넘으면 하루 무료 한도(10,000유닛)를 넘어 일부만 갱신된다.
//   하지만 쇼츠 판별에 필요한 건 '영상 길이'뿐이고, 영상 ID는 이미 저장돼 있다.
//   영상 길이 조회(videos.list)는 아주 저렴하다(1유닛/50개). → 전체 130여 곳도 ~10유닛이면 끝.
//
// 하는 일:
//   1) 저장된 각 영상 URL에서 영상 ID를 뽑는다.
//   2) 그 ID들의 '길이'만 한꺼번에 조회한다(검색 없음).
//   3) 60초 이하면 쇼츠로 표시(isShorts=true)하고,
//   4) 각 식당의 카드 썸네일을 '쇼츠가 아닌 가로 영상' 중 첫 번째로 다시 고른다.
//
// 실행: YOUTUBE_API_KEY=키 node scripts/fix-shorts.mjs
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { fetchVideoDurations, youtubeConfigured, isBlockedThumbnail } from "../server/youtube.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_FILE = path.join(__dirname, "..", "server", "youtube-data.json");

// API 키가 없으면 길이 조회는 건너뛰고, 이미 저장된 isShorts 값으로 썸네일만 다시 고른다.
// (정치인 필터처럼 '고르는 규칙'만 바뀐 경우엔 키 없이도 재실행 가능)
const hasKey = youtubeConfigured();
if (!hasKey) console.log("YOUTUBE_API_KEY 없음 — 길이 조회는 건너뛰고 저장된 쇼츠 표시로 썸네일만 다시 고릅니다.");

const data = JSON.parse(fs.readFileSync(OUT_FILE, "utf8"));

// 유튜브 영상 URL에서 11자리 영상 ID를 뽑는다. 예: watch?v=ABC..., /shorts/ABC..., youtu.be/ABC...
function videoIdFromUrl(url) {
  const m = /(?:v=|\/shorts\/|\/vi\/|youtu\.be\/)([\w-]{11})/.exec(url || "");
  return m ? m[1] : null;
}

// 1) 모든 식당의 모든 영상 ID를 모은다.
const allIds = new Set();
for (const entry of Object.values(data)) {
  for (const v of entry.videos || []) {
    const id = videoIdFromUrl(v.url);
    if (id) allIds.add(id);
  }
}
// 2) 길이를 한꺼번에 조회 (videos.list — 50개씩 묶어 아주 저렴). 키 없으면 생략.
let durations = {};
if (hasKey) {
  console.log(`영상 ID ${allIds.size}개의 길이를 조회합니다 (약 ${Math.ceil(allIds.size / 50)}유닛).`);
  durations = await fetchVideoDurations([...allIds]);
}

// 3) 각 식당별로 영상 isShorts 표시 + 카드 썸네일 재선정
const isShort = (id) => { const d = durations[id]; return typeof d === "number" && d > 0 && d <= 60; };
let changed = 0;
let stillShorts = 0;
for (const entry of Object.values(data)) {
  const videos = entry.videos || [];
  // 영상별 isShorts 플래그 갱신 (길이를 못 받은 영상은 기존 값 유지)
  for (const v of videos) {
    const id = videoIdFromUrl(v.url);
    if (id && typeof durations[id] === "number") v.isShorts = isShort(id);
  }
  // 카드 썸네일 = 정치인·부정적 내용 영상 제외 후, 쇼츠가 아닌 가로 영상 우선 → 없으면 쇼츠라도 사용.
  // 쓸 수 있는 영상이 없으면 썸네일을 비워(null) 앱이 자리표시 그림을 쓰게 한다.
  const usable = videos.filter((v) => v.thumbnail && !isBlockedThumbnail(v));
  const cardVideo = usable.find((v) => v.isShorts !== true) || usable[0] || null;
  const newThumb = cardVideo ? cardVideo.thumbnail : videos.length === 0 ? entry.thumbnail : null;
  const newIsShorts = cardVideo ? cardVideo.isShorts === true : false;
  if (newThumb !== entry.thumbnail) changed++;
  if (newIsShorts) stillShorts++;
  entry.thumbnail = newThumb;
  entry.isShorts = newIsShorts;
}

fs.writeFileSync(OUT_FILE, JSON.stringify(data, null, 2) + "\n");
console.log(`\n완료: 썸네일 교체 ${changed}곳 · 가로 영상이 없어 아직 쇼츠인 곳 ${stillShorts}곳 → ${OUT_FILE}`);
