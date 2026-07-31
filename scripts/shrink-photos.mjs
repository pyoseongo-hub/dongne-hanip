// 🖼️ **가게 사진을 화면 크기에 맞게 줄인다** (2026-07-31 신설).
//
// 왜 필요했나 — **Render 빌드 시간이 다 떨어져 배포가 통째로 막혔다.**
//   Events: "Build blocked — Your workspace has run out of pipeline minutes"
//   메모리를 다 고쳐 놓고도 **배포가 안 돼서** 앱이 계속 죽어 있었다.
//
//   빌드 시간을 먹는 것은 두 가지다:
//     ① 배포 횟수 — 하루 26~51번 (→ 데이터 커밋에 [skip render]를 붙여 하루 1번으로 줄였다)
//     ② **한 번의 빌드 시간** — Render가 저장소를 통째로 받는데 사진만 **1.88GB**다
//   ②가 이 스크립트가 맡는 부분이다.
//
// 무엇을 줄이나: 사진 원본이 가로 1200px인데 **화면에는 390px 카드**로 그린다.
//   레티나(2배)를 감안해도 780px이면 충분하다. 그 이상은 눈에 안 보이면서 용량만 먹는다.
//   실측: 장당 353KB → 78KB (78% 감소) · 전체 1.88GB → 약 0.42GB
//
// 덤: 손님이 받는 양도 그만큼 준다. 카드 한 장에 339KB를 내려보내고 있었다.
//
// ⚠️ **파일 이름을 바꾸지 않는다.** `/photos/1712.jpg` 그대로 덮어쓴다 —
//    seed의 image 경로가 그대로여야 하고, id는 재사용하지 않으므로 내용이 바뀔 일도 없다.
//    (사진 캐시가 1년 immutable이라 이름이 같으면 이미 받아 간 사람은 옛 사진을 본다.
//     이번 축소는 화질만 낮추는 것이라 그대로 둬도 문제없다.)
//
// ⚠️ sharp는 이 저장소의 의존성이 **아니다.** 돌릴 때만 `npm i sharp --no-save`.
//    --no-save를 빼면 package.json에 박혀 **배포가 깨진다**(2026-07-31에 실제로 겪었다).
//
// 실행: node scripts/shrink-photos.mjs          (보기만 — 표본 30장으로 추정)
//       node scripts/shrink-photos.mjs --apply
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

let sharp;
try {
  sharp = (await import("sharp")).default;
} catch {
  console.error("❌ sharp가 없습니다. 돌릴 때만 잠깐 설치하세요:");
  console.error("     npm i sharp --no-save     ← --no-save 를 꼭 붙이세요");
  process.exit(1);
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIR = path.join(__dirname, "..", "public", "photos");
const APPLY = process.argv.includes("--apply");

const WIDTH = 780;   // 390px 카드 × 2배(레티나)
const QUALITY = 76;

/** 확장자에 맞는 형식으로 다시 인코딩한다 — **이름을 바꾸지 않으므로 형식도 지켜야 한다.** */
function encode(pipe, ext) {
  if (ext === ".png") return pipe.png({ compressionLevel: 9, palette: true });
  if (ext === ".webp") return pipe.webp({ quality: QUALITY });
  return pipe.jpeg({ quality: QUALITY, mozjpeg: true });
}

const files = fs.readdirSync(DIR).filter((f) => /\.(jpg|jpeg|png|webp)$/i.test(f));
console.log(`사진 ${files.length.toLocaleString()}장 · 목표 가로 ${WIDTH}px · 품질 ${QUALITY}\n`);

if (!APPLY) {
  const step = Math.max(1, Math.floor(files.length / 30));
  const pick = files.filter((_, i) => i % step === 0).slice(0, 30);
  let before = 0, after = 0;
  for (const f of pick) {
    const p = path.join(DIR, f);
    const src = fs.readFileSync(p);
    const out = await encode(sharp(src).resize({ width: WIDTH, withoutEnlargement: true }), path.extname(f).toLowerCase()).toBuffer();
    before += src.length; after += out.length;
  }
  const total = files.reduce((s, f) => s + fs.statSync(path.join(DIR, f)).size, 0);
  console.log(`표본 ${pick.length}장: 장당 ${(before / 1024 / pick.length).toFixed(0)}KB → ${(after / 1024 / pick.length).toFixed(0)}KB (${(100 - after / before * 100).toFixed(0)}% 감소)`);
  console.log(`전체 추정: ${(total / 1024 ** 3).toFixed(2)}GB → 약 ${(total * (after / before) / 1024 ** 3).toFixed(2)}GB`);
  console.log("\n(보기만 했습니다. 줄이려면 --apply)");
  process.exit(0);
}

let before = 0, after = 0, skipped = 0, failed = 0, n = 0;
for (const f of files) {
  const p = path.join(DIR, f);
  try {
    const src = fs.readFileSync(p);
    const meta = await sharp(src).metadata();
    // 이미 작은 것은 건드리지 않는다 — 다시 인코딩하면 화질만 깎인다.
    if ((meta.width || 0) <= WIDTH && src.length < 120 * 1024) { before += src.length; after += src.length; skipped++; continue; }
    const out = await encode(sharp(src).resize({ width: WIDTH, withoutEnlargement: true }), path.extname(f).toLowerCase()).toBuffer();
    // 줄인 게 더 크면 원본을 둔다(작은 PNG에서 가끔 그렇다).
    if (out.length >= src.length) { before += src.length; after += src.length; skipped++; continue; }
    fs.writeFileSync(p, out);
    before += src.length; after += out.length;
  } catch (e) {
    failed++;
    console.error(`  ⚠️ ${f}: ${e.message.slice(0, 60)}`);
  }
  if (++n % 500 === 0) console.log(`  ${n.toLocaleString()} / ${files.length.toLocaleString()} …`);
}
console.log(`\n✅ ${(before / 1024 ** 3).toFixed(2)}GB → ${(after / 1024 ** 3).toFixed(2)}GB  (${(100 - after / before * 100).toFixed(0)}% 감소)`);
console.log(`   건드리지 않음 ${skipped.toLocaleString()}장${failed ? ` · 실패 ${failed}장` : ""}`);
