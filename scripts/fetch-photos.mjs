// 식당들의 "실제 음식·매장 사진"을 Google 지도(Google Places API)에서 미리 한 번만 받아
// public/photos/ 폴더에 저장하고, 저장 정보를 server/photos-data.json에 기록하는 스크립트.
//
// 왜 필요한가?
//   지금까지 카드 이미지는 유튜브 썸네일(사람·매장이 크게 나오기도 함) 아니면
//   서버가 그린 파스텔 그림(픽토그램)뿐이었다. Google 지도에 등록된 실제 사진을 쓰면
//   훨씬 먹음직스럽고, 유튜브처럼 부정적인 문구가 박혀 있을 걱정도 없다.
//
// 실행 방법:
//   GOOGLE_PLACES_API_KEY=키 node scripts/fetch-photos.mjs
//   (이미 사진을 받은 식당은 건너뛴다 — 다시 받고 싶으면 --force 옵션 추가)
//
// 비용: 138곳 기준 검색 138회 + 사진 138회. 2025년 3월부터 매달 무료 한도
//   (Essentials 10,000회 + Pro 5,000회)가 있어 이 정도 규모는 사실상 무료.
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SEED_RESTAURANTS } from "../server/seed.js";
import { placesConfigured, findPlacePhoto, fetchPhotoBytes } from "../server/google-places.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_FILE = path.join(__dirname, "..", "server", "photos-data.json");
const PHOTOS_DIR = path.join(__dirname, "..", "public", "photos");
const FORCE = process.argv.includes("--force");

if (!placesConfigured()) {
  console.error("GOOGLE_PLACES_API_KEY 환경변수가 없습니다. 예: GOOGLE_PLACES_API_KEY=키 node scripts/fetch-photos.mjs");
  process.exit(1);
}

fs.mkdirSync(PHOTOS_DIR, { recursive: true });

let prev = {};
try { prev = JSON.parse(fs.readFileSync(OUT_FILE, "utf8")); } catch {}

const out = { ...prev };
let ok = 0;
let skip = 0;
let fail = 0;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

for (const r of SEED_RESTAURANTS) {
  if (!FORCE && prev[r.id]) { skip++; continue; }
  const query = `대한민국 ${r.region} ${r.name}`;
  try {
    const found = await findPlacePhoto(query);
    if (!found) {
      console.warn(`  - ${r.id} ${r.name} — Google 지도에서 사진을 찾지 못함`);
      fail++;
      continue;
    }
    const { buffer, contentType } = await fetchPhotoBytes(found.photoName);
    const ext = contentType.includes("png") ? "png" : "jpg";
    const fileName = `${r.id}.${ext}`;
    fs.writeFileSync(path.join(PHOTOS_DIR, fileName), buffer);
    out[r.id] = {
      name: r.name,
      photo: `/photos/${fileName}`,
      authorName: found.authorName,
      authorUri: found.authorUri,
      updatedAt: new Date().toISOString(),
    };
    ok++;
    console.log(`  ✓ ${r.id} ${r.name}`);
  } catch (err) {
    fail++;
    console.error(`  ✗ ${r.id} ${r.name} — 실패: ${err.message}`);
  }
  await sleep(150); // API에 너무 빠르게 몰아치지 않도록 약간의 간격
}

fs.writeFileSync(OUT_FILE, JSON.stringify(out, null, 2) + "\n");
console.log(`\n저장 완료: 새로 받음 ${ok}곳 · 건너뜀(이미 있음) ${skip}곳 · 실패 ${fail}곳 → ${OUT_FILE}`);
