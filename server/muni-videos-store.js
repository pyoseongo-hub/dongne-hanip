// 🏛️📺 지자체 공식 채널 영상 저장 파일 읽기 (2026-08-04 신설).
//
// scripts/fetch-muni-youtube.mjs가 지자체 공식 유튜브 채널(레지스트리)에서
// titleMentions(상호+지역, NFC)를 통과한 영상만 server/muni-videos-data.json에 적어 두면,
// 응답을 만들 때 '관련 유튜브 영상' 목록에 합쳐 내려보낸다 (server/index.js).
// ⚠️ 등급 계산(youtube-data.json)에는 섞지 않는다 — 지자체 홍보는 배지 급이지 언급 급이 아니다.
// badges-store.js와 같은 구조다. 감사 ❌B13이 id 재사용을 감시한다.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.join(__dirname, "muni-videos-data.json");

let store = {};

export function loadMuniVideos() {
  try {
    store = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
  } catch {
    store = {}; // 아직 안 받았으면 빈 채로
  }
  return store;
}

// 식당 id의 지자체 공식 영상 목록. 없으면 빈 배열.
export function getMuniVideos(id) {
  const e = store[String(id)];
  return e && Array.isArray(e.videos) ? e.videos : [];
}

export function muniVideosCount() {
  return Object.keys(store).length;
}
