// 미리 받아 저장해 둔 유튜브 데이터(썸네일·언급 수·출처·쇼츠 여부).
//
// 왜 이렇게 하나?
//   유튜브 검색은 하루 100번만 무료다. 손님이 올 때마다 실시간으로 검색하면,
//   무료 서버가 잠들었다 깰 때마다 식당 전체를 다시 검색해 금방 한도를 넘긴다.
//   그래서 검색은 미리 딱 한 번(scripts/refresh-youtube.mjs 또는 주간 자동 작업)만
//   실행해 그 결과를 이 JSON 파일에 저장하고, 실제 서비스는 이 파일만 읽는다.
//   → 앱이 아무리 많이 열려도 유튜브 할당량을 전혀 쓰지 않는다.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.join(__dirname, "youtube-data.json");

let store = {};

export function loadYoutubeData() {
  try {
    store = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
  } catch {
    store = {}; // 아직 한 번도 안 받았으면 빈 채로 시작 (앱은 픽토그램으로 정상 동작)
  }
  return store;
}

// 식당 id로 저장된 유튜브 데이터를 찾는다. 없으면 null.
export function getYoutubeData(id) {
  return store[String(id)] || null;
}

// 저장된 식당 수 (건강 점검 표시용)
export function youtubeDataCount() {
  return Object.keys(store).length;
}
