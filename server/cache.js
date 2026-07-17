// 검색 결과 캐시.
// 같은 검색어는 24시간 동안 저장된 결과를 재사용해서
// 유튜브 API의 하루 10,000 유닛 무료 할당량(검색 1회 = 100유닛)을 아낀다.
// 파일(data/cache.json)에 저장하므로 서버를 껐다 켜도 유지된다.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CACHE_FILE = path.join(__dirname, "..", "data", "cache.json");
const TTL_MS = 24 * 60 * 60 * 1000; // 24시간

let store = {};
try {
  store = JSON.parse(fs.readFileSync(CACHE_FILE, "utf8"));
} catch {
  store = {};
}

function persist() {
  // 일부 호스팅 환경은 디스크 쓰기가 제한될 수 있다.
  // 파일 저장에 실패해도 메모리 캐시는 살아있으므로 앱은 계속 동작한다.
  try {
    fs.mkdirSync(path.dirname(CACHE_FILE), { recursive: true });
    fs.writeFileSync(CACHE_FILE, JSON.stringify(store, null, 2));
  } catch (err) {
    console.warn("[캐시] 파일 저장 실패 (메모리 캐시로만 동작):", err.message);
  }
}

export function getCached(key) {
  const hit = store[key];
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value;
  return undefined;
}

export function setCached(key, value) {
  store[key] = { at: Date.now(), value };
  persist();
}
