// 상세 페이지 "사진 갤러리"용: 식당마다 Google 지도 등록 사진을 3장씩 받아
// public/photos/gallery/<id>/<i>.jpg 에 저장하고 server/photo-gallery.json 에 기록한다.
//
// 카드 대표 사진(fetch-photo-candidates + finalize)과 별개로,
// 상세 화면에서 옆으로 넘겨 보는 추가 사진들이다. 폭 480px로 작게 받아 용량을 아낀다.
//
// 실행 방법:
//   GOOGLE_PLACES_API_KEY=키 node scripts/fetch-photo-gallery.mjs
//   (특정 식당만: PHOTO_IDS=1,2,3 ... / 이미 받은 곳 건너뛰기: SKIP_EXISTING=1)
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SEED_RESTAURANTS } from "../server/seed.js";
import { placesConfigured, findPlacePhotoCandidates, fetchPhotoBytes, placeNameMatches } from "../server/google-places.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.join(__dirname, "..", "server", "photo-gallery.json");
const GALLERY_DIR = path.join(__dirname, "..", "public", "photos", "gallery");
const MAX_PHOTOS = 3;
const PHOTO_WIDTH = 480;

if (!placesConfigured()) {
  console.error("GOOGLE_PLACES_API_KEY 환경변수가 없습니다.");
  process.exit(1);
}

fs.mkdirSync(GALLERY_DIR, { recursive: true });

// 기존 데이터에 이어붙인다(전체 재실행 없이 새 식당만 추가할 수 있게)
let data = {};
try { data = JSON.parse(fs.readFileSync(DATA_FILE, "utf8")); } catch { data = {}; }

const idFilter = process.env.PHOTO_IDS
  ? new Set(process.env.PHOTO_IDS.split(",").map((s) => Number(s.trim())).filter(Boolean))
  : null;
const skipExisting = process.env.SKIP_EXISTING === "1";
let targets = idFilter ? SEED_RESTAURANTS.filter((r) => idFilter.has(r.id)) : SEED_RESTAURANTS;
// 💸 **갤러리는 레드만** (2026-08-03 — 무료 크레딧 $300을 태운 뒤 세운 원칙).
//   갤러리는 곳당 사진을 여러 장 받아 **비용이 몇 배**다. 강력추천(레드)에만 쓴다.
//   id를 콕 집어 넘긴 경우(PHOTO_IDS)는 사람이 고른 것이니 등급을 가리지 않는다.
//   전 등급을 받아야 할 특별한 사정이 있으면 GALLERY_ALL_GRADES=1 로만 풀 수 있다.
if (!idFilter && process.env.GALLERY_ALL_GRADES !== "1") {
  const before = targets.length;
  targets = targets.filter((r) => r.grade === "red");
  console.log(`갤러리는 레드만: ${before} → ${targets.length}곳 (GALLERY_ALL_GRADES=1로 해제 가능)`);
}
if (skipExisting) targets = targets.filter((r) => !data[String(r.id)]);
console.log(`처리 대상 ${targets.length}곳 (전체 ${SEED_RESTAURANTS.length}곳)`);

let ok = 0;
let fail = 0;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

for (const r of targets) {
  const query = `대한민국 ${r.region} ${r.name}`;
  try {
    const candidates = await findPlacePhotoCandidates(query, MAX_PHOTOS);
    if (!candidates.length) {
      console.warn(`  - ${r.id} ${r.name} — Google 지도에서 사진을 찾지 못함`);
      fail++;
      continue;
    }
    // 🏷️ 구글이 돌려준 가게 이름이 상호와 다르면 남의 가게다 — 갤러리로 쓰지 않는다 (2026-08-02)
    if (!placeNameMatches(candidates[0].placeName, r.name)) {
      console.warn(`  ✋ ${r.id} ${r.name} — 구글이 다른 가게를 돌려줌: "${candidates[0].placeName || "(이름 없음)"}" → 건너뜀`);
      fail++;
      continue;
    }
    const dir = path.join(GALLERY_DIR, String(r.id));
    fs.mkdirSync(dir, { recursive: true });
    const photos = [];
    for (let i = 0; i < candidates.length; i++) {
      const c = candidates[i];
      const { buffer } = await fetchPhotoBytes(c.photoName, PHOTO_WIDTH);
      const fileName = `${i}.jpg`;
      fs.writeFileSync(path.join(dir, fileName), buffer);
      photos.push({ src: `/photos/gallery/${r.id}/${fileName}`, authorName: c.authorName, authorUri: c.authorUri });
      await sleep(100);
    }
    data[r.id] = { name: r.name, googleName: candidates[0].placeName || null, photos, updatedAt: new Date().toISOString() };
    ok++;
    console.log(`  ✓ ${r.id} ${r.name} — ${photos.length}장`);
  } catch (err) {
    fail++;
    console.error(`  ✗ ${r.id} ${r.name} — 실패: ${err.message}`);
  }
  await sleep(150);
}

fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2) + "\n");
console.log(`\n갤러리 수집 완료: 성공 ${ok}곳 · 실패 ${fail}곳 → ${DATA_FILE}`);
