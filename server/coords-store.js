// 📍 미리 받아 둔 가게 좌표 (scripts/fetch-coords.mjs가 채운다).
//   길찾기 딥링크에 dlat/dlng로 실어 목적지를 확정하는 데 쓴다.
//   좌표가 없는 곳은 예전처럼 이름으로만 길찾기가 열린다(빈 칸이 틀린 좌표보다 낫다).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.join(__dirname, "coords-data.json");

let store = {};

export function loadCoordsData() {
  try {
    store = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
  } catch {
    store = {}; // 아직 안 받았으면 빈 채로 — 앱은 이름 길찾기로 정상 동작
  }
  return store;
}

export function getCoords(id) {
  const c = store[String(id)];
  // 🚕 **한국어 지번 주소도 함께 돌려준다** (2026-09-18, 택시 카드).
  //    받아 둔 자료에 이미 들어 있었는데(158,199곳) 여기서 떼어 내고 있었다.
  //    기사님께 보여 줄 화면에는 로마자가 아니라 **한국어 그대로**가 필요하다.
  return c && c.lat && c.lng ? { lat: c.lat, lng: c.lng, address: c.address || "" } : null;
}

export function coordsCount() {
  return Object.keys(store).length;
}
