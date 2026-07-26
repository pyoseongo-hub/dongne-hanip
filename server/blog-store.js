// 미리 세어 저장해 둔 블로그 언급 수 (네이버).
//
// 왜 이렇게 하나? — 2026-07-26에 앱이 안 열린 진짜 원인이 여기 있다.
//   `/api/restaurants`는 식당 하나하나에 대해 **실시간으로** 네이버 블로그를 검색하고 있었다.
//   식당이 1,351곳이니 손님이 목록을 한 번 열 때마다 **네이버 API를 1,351번** 부른다.
//   그것도 Promise.all이라 한꺼번에 → 네이버가 429(속도 제한)를 뱉고, 무료 서버(0.1 CPU)는
//   버티지 못해 응답이 안 온다. 화면에는 "데이터를 불러오지 못했어요"만 뜬다.
//   24시간 캐시가 있지만 무료 플랜은 디스크가 재배포·잠들기마다 지워져서 매번 처음부터였다.
//
//   → 유튜브(youtube-store.js)가 이미 쓰던 방식을 그대로 가져왔다.
//     **세는 건 미리 한 번(scripts/regrade.mjs), 서비스는 이 파일만 읽는다.**
//     앱이 아무리 많이 열려도 네이버를 한 번도 부르지 않는다.
//
// 파일 모양: { "1325": { "blogTotal": 410, "blogOrganic": 410, "blogSponsored": 0, "at": "2026-07-26" } }
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.join(__dirname, "blog-data.json");

let store = {};

export function loadBlogData() {
  try {
    store = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
  } catch {
    store = {}; // 아직 한 번도 안 세었으면 빈 채로 시작 → seed의 fallback 수치를 쓴다
  }
  return store;
}

// 식당 id로 저장된 블로그 수치를 찾는다. 없으면 null.
export function getBlogData(id) {
  return store[String(id)] || null;
}

// 저장된 식당 수 (건강 점검 표시용)
export function blogDataCount() {
  return Object.keys(store).length;
}
