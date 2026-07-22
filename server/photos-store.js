// 미리 받아 저장해 둔 Google 실제 음식·매장 사진 정보(파일 경로·출처 표기).
//
// 왜 이렇게 하나?
//   유튜브 방식과 같은 이유: Google Places 사진도 호출마다 과금되는 API라
//   손님이 올 때마다 실시간으로 부르면 금방 무료 한도를 넘긴다.
//   그래서 scripts/fetch-photos.mjs로 미리 딱 한 번 받아 public/photos/ 폴더에 저장하고,
//   실제 서비스는 이 저장 파일만 읽는다. → 앱이 아무리 많이 열려도 추가 비용 0.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.join(__dirname, "photos-data.json");

let store = {};

export function loadPhotosData() {
  try {
    store = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
  } catch {
    store = {}; // 아직 한 번도 안 받았으면 빈 채로 시작 (앱은 기존 이미지로 정상 동작)
  }
  return store;
}

// 식당 id로 저장된 사진 정보를 찾는다. 없으면 null.
export function getPhotoData(id) {
  return store[String(id)] || null;
}

// 저장된 식당 수 (건강 점검 표시용)
export function photosDataCount() {
  return Object.keys(store).length;
}

// ─── 상세 페이지 사진 갤러리(곳당 3장, scripts/fetch-photo-gallery.mjs로 수집) ───
const GALLERY_FILE = path.join(__dirname, "photo-gallery.json");
let galleryStore = {};

export function loadGalleryData() {
  try {
    galleryStore = JSON.parse(fs.readFileSync(GALLERY_FILE, "utf8"));
  } catch {
    galleryStore = {}; // 아직 수집 전이면 빈 채로 — 상세 화면에서 갤러리 섹션이 숨겨진다
  }
  return galleryStore;
}

// 식당 id로 갤러리 사진 목록을 찾는다. 없으면 빈 배열.
export function getGalleryPhotos(id) {
  const entry = galleryStore[String(id)];
  return entry && Array.isArray(entry.photos) ? entry.photos : [];
}
