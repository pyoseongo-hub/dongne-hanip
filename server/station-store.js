// 🚇 미리 받아 둔 "가장 가까운 지하철역" (scripts/find-nearest-station.mjs가 채운다).
//   좌표와 같은 방식이다 — seed를 부풀리지 않고 id를 열쇠로 옆 파일에 둔다.
//
//   🚨 **세 가지 상태를 가른다.** 섞으면 화면에 거짓말이 나간다:
//     · 항목이 없다   → 아직 안 물어봤다. 화면은 **아무 말도 하지 않는다**
//     · { none:true } → 1.5km 안에 역이 정말 없다. 화면은 **"역이 없습니다"**라고 적는다
//     · { name, … }   → 역이 있다
//   "아직 안 물어봤다"를 "역이 없다"로 적으면 손님은 있는 역을 못 찾고 돌아선다.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.join(__dirname, "station-data.json");

let store = {};

export function loadStationData() {
  try {
    store = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
  } catch {
    store = {}; // 아직 안 받았으면 빈 채로 — 화면은 역 칸을 숨긴다
  }
  return store;
}

/** 화면에 실어 보낼 모양으로. 아직 안 물어본 곳은 null(칸을 숨긴다). */
export function getStation(id) {
  const s = store[String(id)];
  if (!s) return null;
  if (s.none) return { none: true };
  if (!s.name) return null;
  return { name: s.name, line: s.line || null, distance: s.distance ?? null };
}

export function stationCount() {
  return Object.keys(store).length;
}
