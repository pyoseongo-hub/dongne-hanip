// 식당마다 Google 지도(Google Places API)에 등록된 사진을 "여러 장" 받아
// public/photo-candidates/<id>/<idx>.jpg 에 저장하고, 각 사진의 출처 정보를
// server/photo-candidates-manifest.json 에 기록하는 스크립트.
//
// 왜 필요한가?
//   기존 fetch-photos.mjs는 Google이 주는 photos[0](대부분 매장 간판·건물 외관)을
//   그대로 썼다. 음식 사진을 고르려면 여러 장을 받아 실제로 어떤 사진인지 봐야 한다.
//   이 스크립트는 "후보"만 모으고, 어떤 후보를 최종으로 쓸지는 사람이(또는 이미지를
//   직접 보는 AI가) 고른 뒤 finalize-photos.mjs로 마무리한다.
//
// 실행 방법:
//   GOOGLE_PLACES_API_KEY=키 node scripts/fetch-photo-candidates.mjs
//   (특정 식당만: PHOTO_IDS=1,2,3 GOOGLE_PLACES_API_KEY=키 node scripts/fetch-photo-candidates.mjs)
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SEED_RESTAURANTS } from "../server/seed.js";
import { placesConfigured, findPlacePhotoCandidates, fetchPhotoBytes, placeNameMatches } from "../server/google-places.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MANIFEST_FILE = path.join(__dirname, "..", "server", "photo-candidates-manifest.json");
const CANDIDATES_DIR = path.join(__dirname, "..", "public", "photo-candidates");
const MAX_CANDIDATES = 5;

if (!placesConfigured()) {
  console.error("GOOGLE_PLACES_API_KEY 환경변수가 없습니다.");
  process.exit(1);
}

fs.mkdirSync(CANDIDATES_DIR, { recursive: true });

const idFilter = process.env.PHOTO_IDS
  ? new Set(process.env.PHOTO_IDS.split(",").map((s) => Number(s.trim())).filter(Boolean))
  : null;
const targets = idFilter ? SEED_RESTAURANTS.filter((r) => idFilter.has(r.id)) : SEED_RESTAURANTS;
if (idFilter) console.log(`PHOTO_IDS 지정됨 — ${targets.length}곳만 처리`);

const manifest = {};
let ok = 0;
let fail = 0;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

for (const r of targets) {
  const query = `대한민국 ${r.region} ${r.name}`;
  try {
    const candidates = await findPlacePhotoCandidates(query, MAX_CANDIDATES);
    if (!candidates.length) {
      console.warn(`  - ${r.id} ${r.name} — Google 지도에서 사진을 찾지 못함`);
      fail++;
      continue;
    }
    // 🏷️ 구글이 돌려준 가게 이름이 상호와 다르면 남의 가게다 — 후보로도 쓰지 않는다 (2026-08-02)
    if (!placeNameMatches(candidates[0].placeName, r.name)) {
      console.warn(`  ✋ ${r.id} ${r.name} — 구글이 다른 가게를 돌려줌: "${candidates[0].placeName || "(이름 없음)"}" → 건너뜀`);
      fail++;
      continue;
    }
    const dir = path.join(CANDIDATES_DIR, String(r.id));
    fs.mkdirSync(dir, { recursive: true });
    const entries = [];
    for (let i = 0; i < candidates.length; i++) {
      const c = candidates[i];
      const { buffer, contentType } = await fetchPhotoBytes(c.photoName, 500);
      const ext = contentType.includes("png") ? "png" : "jpg";
      const fileName = `${i}.${ext}`;
      fs.writeFileSync(path.join(dir, fileName), buffer);
      entries.push({ idx: i, file: fileName, photoName: c.photoName, authorName: c.authorName, authorUri: c.authorUri });
      await sleep(100);
    }
    manifest[r.id] = { name: r.name, region: r.region, googleName: candidates[0].placeName || null, candidates: entries };
    ok++;
    console.log(`  ✓ ${r.id} ${r.name} — 후보 ${entries.length}장`);
  } catch (err) {
    fail++;
    console.error(`  ✗ ${r.id} ${r.name} — 실패: ${err.message}`);
  }
  await sleep(150);
}

fs.writeFileSync(MANIFEST_FILE, JSON.stringify(manifest, null, 2) + "\n");
console.log(`\n후보 수집 완료: 성공 ${ok}곳 · 실패 ${fail}곳 → ${MANIFEST_FILE}`);
