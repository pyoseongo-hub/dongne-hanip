// photo-candidates-manifest.json(후보 목록)과 photo-decisions.json(고른 결과)을 보고
// 최종 사진을 public/photos/에 저장 + server/photos-data.json을 갱신하는 스크립트.
//
// photo-decisions.json 형식: { "<식당id>": <고른 후보 idx 숫자> | null, ... }
//   null이면 "이 식당은 쓸만한 음식 사진이 없다"는 뜻 — 기존 저장된 사진을 지워서
//   카드 이미지가 유튜브 썸네일이나 픽토그램으로 자동 대체되게 한다.
//
// 실행 방법:
//   GOOGLE_PLACES_API_KEY=키 node scripts/finalize-photos.mjs
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { placesConfigured, fetchPhotoBytes } from "../server/google-places.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MANIFEST_FILE = path.join(__dirname, "..", "server", "photo-candidates-manifest.json");
const DECISIONS_FILE = path.join(__dirname, "..", "server", "photo-decisions.json");
const PHOTOS_DATA_FILE = path.join(__dirname, "..", "server", "photos-data.json");
const PHOTOS_DIR = path.join(__dirname, "..", "public", "photos");
const CANDIDATES_DIR = path.join(__dirname, "..", "public", "photo-candidates");

if (!placesConfigured()) {
  console.error("GOOGLE_PLACES_API_KEY 환경변수가 없습니다.");
  process.exit(1);
}

const manifest = JSON.parse(fs.readFileSync(MANIFEST_FILE, "utf8"));
const decisions = JSON.parse(fs.readFileSync(DECISIONS_FILE, "utf8"));
let photosData = {};
try { photosData = JSON.parse(fs.readFileSync(PHOTOS_DATA_FILE, "utf8")); } catch {}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let applied = 0;
let removed = 0;
let fail = 0;

for (const [id, entry] of Object.entries(manifest)) {
  if (!(id in decisions)) continue; // 결정이 없으면 건드리지 않음
  const chosenIdx = decisions[id];

  if (chosenIdx === null || chosenIdx === undefined) {
    if (photosData[id]) {
      const old = photosData[id];
      const oldPath = path.join(__dirname, "..", "public", old.photo.replace(/^\//, ""));
      try { fs.unlinkSync(oldPath); } catch {}
      delete photosData[id];
      removed++;
      console.log(`  🗑 ${id} ${entry.name} — 음식 사진 후보 없음, 기존 사진 제거`);
    }
    continue;
  }

  const candidate = entry.candidates.find((c) => c.idx === chosenIdx);
  if (!candidate) {
    console.warn(`  ✗ ${id} ${entry.name} — 결정된 idx(${chosenIdx})를 후보 목록에서 못 찾음`);
    fail++;
    continue;
  }

  try {
    const { buffer, contentType } = await fetchPhotoBytes(candidate.photoName, 1200);
    const ext = contentType.includes("png") ? "png" : "jpg";
    const fileName = `${id}.${ext}`;
    fs.writeFileSync(path.join(PHOTOS_DIR, fileName), buffer);
    photosData[id] = {
      name: entry.name,
      photo: `/photos/${fileName}`,
      authorName: candidate.authorName,
      authorUri: candidate.authorUri,
      updatedAt: new Date().toISOString(),
    };
    applied++;
    console.log(`  ✓ ${id} ${entry.name} — 후보 ${chosenIdx}번으로 확정`);
  } catch (err) {
    fail++;
    console.error(`  ✗ ${id} ${entry.name} — 실패: ${err.message}`);
  }
  await sleep(150);
}

fs.writeFileSync(PHOTOS_DATA_FILE, JSON.stringify(photosData, null, 2) + "\n");
fs.rmSync(CANDIDATES_DIR, { recursive: true, force: true });
try { fs.unlinkSync(MANIFEST_FILE); } catch {}
try { fs.unlinkSync(DECISIONS_FILE); } catch {}

console.log(`\n최종 반영 완료: 적용 ${applied}곳 · 제거 ${removed}곳 · 실패 ${fail}곳`);
