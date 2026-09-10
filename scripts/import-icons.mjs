// 🎨 메뉴 아이콘 받아 넣기 (2026-09-10, 사용자가 그림을 새로 만들 때마다 쓴다).
//
//   사용자가 주는 그림은 **초록 배경(크로마키)에서 잘라낸 1920×1920 PNG**다.
//   배경은 이미 투명하지만(투명 40~62%), **가장자리에 초록이 남는다** — 잘라낼 때
//   초록이 반투명 픽셀에 배어든 것이다. 그대로 줄이면 음식 둘레에 초록 띠가 생긴다.
//
//   ⚠️ **초록을 뺄 때 음식의 초록까지 빼면 안 된다.** 샐러드·파·오이는 진짜 초록이다.
//      그래서 **반투명 픽셀(alpha < 240)에만** 손댄다 — 거기가 테두리다. 속은 안 건드린다.
//
//   ⚠️ 돌린 뒤에는 **반드시 public/sw.js의 V를 올린다.** 파일 이름이 그대로면 브라우저가
//      저장해 둔 옛 아이콘을 계속 쓴다. 2026-09-09에 사용자가 "아이콘 그대로야"라고
//      한 게 이것이었다.
//
//   ⚠️ sharp는 이 저장소의 의존성이 아니다(shrink-images.mjs와 같은 규칙).
//      쓸 때만 `npm i sharp --no-save` 하고, package.json에 남지 않았는지 확인할 것.
//
//   실행:  node scripts/import-icons.mjs 목록.json          (맛보기)
//          node scripts/import-icons.mjs 목록.json --apply
//
//   목록.json 모양 — 받은 파일과 아이콘 열쇠를 짝지어 준다:
//     [{ "src": "/경로/1.png", "key": "krmeal" }, { "src": "…", "key": "gui" }]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

let sharp;
try {
  sharp = (await import("sharp")).default;
} catch {
  console.error("❌ sharp가 없습니다. 이 스크립트를 돌릴 때만 잠깐 설치하세요:");
  console.error("     npm i sharp --no-save");
  process.exit(1);
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.join(__dirname, "..", "public", "caticons");
const SIZE = 256;             // 지금 쓰는 아이콘과 같은 크기
const EDGE_ALPHA = 240;       // 이 아래면 '가장자리'로 보고 초록을 뺀다
const GREEN_HEADROOM = 20;    // 초록을 완전히 죽이지 않고 이만큼은 남긴다(진짜 초록 보호)

const listPath = process.argv[2];
const APPLY = process.argv.includes("--apply");
if (!listPath) {
  console.error("❌ 목록 파일을 주세요:  node scripts/import-icons.mjs 목록.json [--apply]");
  process.exit(1);
}
const items = JSON.parse(fs.readFileSync(listPath, "utf8"));

/** 반투명 가장자리에 밴 초록만 걷어낸다. 음식 속(불투명)은 손대지 않는다. */
function despill(data, n) {
  let touched = 0;
  for (let i = 0; i < n; i++) {
    const o = i * 4;
    if (data[o + 3] >= EDGE_ALPHA) continue;      // 속살은 그대로
    const r = data[o], g = data[o + 1], b = data[o + 2];
    const cap = Math.max(r, b) + GREEN_HEADROOM;
    if (g > cap) { data[o + 1] = cap; touched++; }
  }
  return touched;
}

console.log(`🎨 아이콘 ${items.length}장 ${APPLY ? "(실제 반영)" : "(맛보기 — 파일을 안 고칩니다)"}\n`);

for (const { src, key } of items) {
  if (!fs.existsSync(src)) { console.log(`  ❌ ${key.padEnd(12)} 원본이 없습니다: ${src}`); continue; }
  const dest = path.join(OUT_DIR, `${key}.png`);
  const before = fs.existsSync(dest) ? fs.statSync(dest).size : 0;

  const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const touched = despill(data, info.width * info.height);

  const out = await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
    .resize(SIZE, SIZE, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png({ compressionLevel: 9 })
    .toBuffer();

  console.log(
    `  ${APPLY ? "✅" : "· "} ${key.padEnd(12)} ${info.width}×${info.height} → ${SIZE}×${SIZE}` +
    ` · 초록 걷어낸 픽셀 ${String(touched).padStart(6)}` +
    ` · ${(before / 1024).toFixed(0)}KB → ${(out.length / 1024).toFixed(0)}KB`
  );
  if (APPLY) fs.writeFileSync(dest, out);
}

console.log(
  APPLY
    ? "\n  ✅ 넣었습니다. 이제 **public/sw.js의 V를 올리세요** — 안 올리면 화면이 안 바뀝니다."
    : "\n  → 확인했으면 --apply 를 붙여 다시 실행하세요."
);
