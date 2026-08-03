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
import { placesConfigured, findPlacePhoto, fetchPhotoBytes, placeNameMatches } from "../server/google-places.js";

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
let miss = 0;                  // 구글 지도에 사진이 없던 곳 (실패와 구분해서 센다)
let streak = 0;                // 연달아 실패한 횟수
let stopped = null;            // 중간에 멈춘 까닭
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 💾 **받은 것을 중간중간 적어 둔다** (2026-08-01).
//   그전에는 맨 끝에서 딱 한 번 적었다. 1,929곳을 돌리다 1,800곳째에 죽으면
//   **사진 파일은 다 받아 놓고도 photos-data.json이 안 써져 전부 헛일**이 된다.
//   (앱은 이 파일을 열쇠로 쓰므로, 파일에 없는 사진은 없는 사진이다.)
const SAVE_EVERY = 20;
function save() {
  fs.writeFileSync(OUT_FILE, JSON.stringify(out, null, 2) + "\n");
}

// ✋ **밖에서 끊길 때도 적고 나간다.** Actions가 시간 초과로 작업을 접을 때,
//   또는 사람이 취소 버튼을 누를 때 SIGTERM/SIGINT가 온다. 그냥 죽으면
//   마지막으로 적어 둔 뒤에 받은 것들(최대 19곳)이 헛일이 된다.
for (const sig of ["SIGINT", "SIGTERM"]) {
  process.on(sig, () => {
    console.log(`\n✋ ${sig} 받음 — 받아 둔 ${ok}곳을 적고 나간다`);
    try { save(); } catch (e) { console.error("  적는 데 실패:", e.message); }
    process.exit(0);
  });
}

// 🔁 **일시적인 실패는 두 번까지 다시 해 본다.** 5xx나 그물이 잠깐 나간 것이라면
//   한 번 더 부르면 대개 된다. 한도 초과·열쇠 문제는 다시 해 봐야 소용없으므로 즉시 던진다.
async function withRetry(fn) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (e) {
      if (e.quota || e.fatal || !e.transient || attempt >= 2) throw e;
      await sleep(1000 * (attempt + 1));   // 1초 → 2초
    }
  }
}

// 🛑 **연달아 실패하면 멈춘다.** 열쇠가 죽었거나 그물이 나갔는데도 1,900번을
//   끝까지 때리면 시간만 버린다. 한 곳씩 실패하는 것과 '다 실패하는 것'은 다르다.
const STREAK_STOP = 25;

// 💸 **그린·레드부터 받는다** (2026-08-03 — 무료 크레딧 $300을 태운 뒤 세운 원칙).
//   사진 예산(월 무료 쿼터)은 추천 등급에 먼저 쓴다. 블랙 9,800여 곳은
//   검증된 유튜브 썸네일·픽토그램으로 충분하다 — 사진은 등급이 올라오면 그때 받는다.
const GRADE_ORDER = { red: 0, green: 1 };
const ordered = [...SEED_RESTAURANTS].sort(
  (a, b) => (GRADE_ORDER[a.grade] ?? 2) - (GRADE_ORDER[b.grade] ?? 2)
);
for (const r of ordered) {
  if (LIMIT && ok >= LIMIT) break;
  if (stopped) break;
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
    const found = await withRetry(() => findPlacePhoto(query));
    if (!found) {
      // 사진이 없는 것은 '고장'이 아니라 '없는 것'이다 — 연속 실패로 세지 않는다.
      console.warn(`  - ${r.id} ${r.name} — Google 지도에 사진 없음`);
      miss++;
      streak = 0;
      await sleep(150);
      continue;
    }
    // 🏷️ 구글이 돌려준 가게 이름이 상호와 다르면 **남의 가게다** — 사진을 쓰지 않는다
    //    (2026-08-02 신설. 유튜브에서 검색 결과를 검증 없이 쓰다 데인 것과 같은 구조).
    if (!placeNameMatches(found.placeName, r.name)) {
      console.warn(`  ✋ ${r.id} ${r.name} — 구글이 다른 가게를 돌려줌: "${found.placeName || "(이름 없음)"}" → 사진 안 씀`);
      miss++;
      streak = 0;
      await sleep(150);
      continue;
    }
    const { buffer, contentType } = await withRetry(() => fetchPhotoBytes(found.photoName, WIDTH));
    const ext = contentType.includes("png") ? "png" : "jpg";
    const fileName = `${r.id}.${ext}`;
    fs.writeFileSync(path.join(PHOTOS_DIR, fileName), buffer);
    out[r.id] = {
      name: r.name,
      // 구글이 돌려준 가게 이름 — 나중에라도 "이 사진이 정말 그 가게 것인가"를 대조할 수 있게 남긴다
      googleName: found.placeName || null,
      photo: `/photos/${fileName}`,
      authorName: found.authorName,
      authorUri: found.authorUri,
      updatedAt: new Date().toISOString(),
    };
    ok++;
    streak = 0;
    console.log(`  ✓ ${r.id} ${r.name}`);
    if (ok % SAVE_EVERY === 0) { save(); console.log(`    … 여기까지 ${ok}곳 적어 뒀다`); }
  } catch (err) {
    fail++;
    streak++;
    console.error(`  ✗ ${r.id} ${r.name} — ${err.message}`);
    if (err.quota) stopped = "한도 초과 — 구글이 더 안 준다";
    else if (err.fatal) stopped = "열쇠·권한 문제 — 더 돌려도 다 실패한다";
    else if (streak >= STREAK_STOP) stopped = `연달아 ${STREAK_STOP}곳 실패 — 뭔가 통째로 잘못됐다`;
  }
  await sleep(150); // API에 너무 빠르게 몰아치지 않도록 약간의 간격
}

// 멈췄든 끝까지 갔든 **받은 것은 반드시 적고 나간다.**
save();
const left = SEED_RESTAURANTS.filter((r) => !out[r.id]).length;
console.log(
  `\n저장 완료 → ${OUT_FILE}\n` +
  `  새로 받음 ${ok}곳 · 사진 없음 ${miss}곳 · 실패 ${fail}곳 · 건너뜀(이미 있음) ${skip}곳\n` +
  `  아직 사진 없는 곳: ${left}곳`
);
if (stopped) {
  // ⚠️ 여기서 프로세스를 실패로 끝내면 안 된다 — 워크플로의 커밋 단계가 안 돈다.
  //    이미 받은 사진을 커밋은 해야 하므로, 크게 알리기만 하고 정상 종료한다.
  console.log(`\n🛑 중간에 멈췄다: ${stopped}`);
  console.log(`   받아 둔 ${ok}곳은 그대로 커밋된다. 까닭을 고친 뒤 다시 눌러 이어서 받으면 된다`);
  console.log(`   (이미 받은 곳은 건너뛰므로 처음부터 다시 받지 않는다)`);
}
