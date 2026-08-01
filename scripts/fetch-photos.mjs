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

// 📏 **받을 때부터 780px로 받는다** (2026-08-01).
//   그전에는 기본값 1200px로 받아 두고 나중에 shrink-photos.mjs로 780px으로 줄였다.
//   두 번 일하는 데다, 줄이는 쪽은 sharp가 필요한데 sharp는 **의존성에 넣으면
//   배포가 깨진다**(네이티브 모듈. 2026-07-30에 실제로 깨뜨렸다). 그래서 Actions에서는
//   줄이는 단계가 안 돌고 큰 사진이 그대로 저장소에 쌓였다.
//   앱은 390px 카드 × 레티나 2배 = 780px이면 충분하다(2026-07-31에 눈으로 확인했다).
//   → 애초에 780px로 받으면 줄일 일이 없고 저장소도 절반만 큰다.
//   저장소 크기는 남의 일이 아니다 — 2.5GB짜리 저장소를 하루 수십 번 빌드하다가
//   Render 빌드 시간을 다 태워 **이틀 동안 배포가 막혔다**.
const WIDTH = Number(process.env.PHOTO_WIDTH || 780);

// 🔢 **한 번에 몇 곳까지 받을지.** 비워 두면 전부.
//   Google Places 무료 한도(달마다 Pro 5,000회)와 Actions 실행 시간을 넘기지 않도록
//   나눠 돌릴 때 쓴다. 맛보기로 30곳만 먼저 받아 품질을 보고 전부 돌리는 걸 권한다.
const LIMIT = Number(process.env.PHOTO_LIMIT || 0);

const out = { ...prev };
let ok = 0;
let skip = 0;
let fail = 0;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

for (const r of SEED_RESTAURANTS) {
  if (LIMIT && ok >= LIMIT) break;
  // 📸 **직접 찍은 사진은 --force로도 덮어쓰지 않는다** (2026-07-28 신설).
  //
  //   왜: Google Places 사진은 **올린 사람이 따로 있는 남의 사진**이라(기여자 이름·프로필이
  //   photos-data.json에 그대로 남는다) 앱 안에서 출처를 밝히고 보여주는 것까지만 된다.
  //   광고·홍보물에는 못 쓴다. 그래서 사장님이 직접 찍은 사진으로 갈아 끼우는 것이
  //   **저작권을 푸는 유일한 길**인데, 그렇게 넣어 둔 사진을 봇이 --force 한 번에
  //   날려 버리면 그 수고가 통째로 사라진다.
  //
  //   👉 직접 찍은 사진은 photos-data.json 항목에 `manual: true`를 달아 둘 것.
  //      그러면 이 줄이 영원히 지켜 준다.
  if (prev[r.id] && prev[r.id].manual) { skip++; continue; }
  if (!FORCE && prev[r.id]) { skip++; continue; }
  const query = `대한민국 ${r.region} ${r.name}`;
  try {
    const found = await findPlacePhoto(query);
    if (!found) {
      console.warn(`  - ${r.id} ${r.name} — Google 지도에서 사진을 찾지 못함`);
      fail++;
      continue;
    }
    const { buffer, contentType } = await fetchPhotoBytes(found.photoName, WIDTH);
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
