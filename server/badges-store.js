// 🏅 공공 인증 배지(백년가게·착한가격업소) 저장 파일 읽기.
//
// scripts/fetch-public-badges.mjs가 공공데이터포털 명단과 대조해 server/badges-data.json에
// 적어 두면, 응답을 만들 때 seed의 awards와 합쳐 내려보낸다 (server/index.js).
// seed.js를 프로그램으로 고치지 않기 위한 구조다 — B9(들여쓰기 사고)를 되풀이하지 않는다.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.join(__dirname, "badges-data.json");

let store = {};

export function loadBadgesData() {
  try {
    store = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
  } catch {
    store = {}; // 아직 안 받았으면 빈 채로 — seed의 손 확인 awards만 보인다
  }
  return store;
}

// 식당 id의 자동 배지 목록. 없으면 빈 배열.
export function getBadgeAwards(id) {
  const e = store[String(id)];
  return e && Array.isArray(e.awards) ? e.awards : [];
}

export function badgesDataCount() {
  return Object.keys(store).length;
}
