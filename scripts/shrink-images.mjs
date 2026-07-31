// 🖼️ **화면 크기에 맞게 이미지를 줄인다** (2026-07-31 신설).
//
// 왜: 첫 화면이 느린 원인을 재어 보니, 폰트 다음으로 큰 것이 **이미지였다.**
//   · 로고 520×368 (130KB + 112KB) → 화면에는 **높이 64px**로 그린다
//   · 카테고리 아이콘 256×256 39개 (합계 1.2MB) → 화면에는 **44px**로 그린다
//   느린 모바일에서 이 1.5MB가 목록 API 요청을 뒤로 밀어내고 있었다
//   (실측: 아이콘들이 1.1초~4.7초 구간을 통째로 차지했다).
//
// 얼마나 줄이나: 화면 표시 크기의 **2배**(레티나 대비)까지만 남긴다. 그 이상은 눈에 안 보인다.
//
// 실행: node scripts/shrink-images.mjs          (보기만)
//       node scripts/shrink-images.mjs --apply
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
// ⚠️ **sharp는 이 저장소의 의존성이 아니다.** 서버는 안 쓰고, 이 스크립트만 쓴다.
//    2026-07-31에 `npm i sharp`로 설치했다가 package.json의 dependencies에 박혀 커밋됐고,
//    **Render 배포가 깨졌다**(네이티브 모듈이라 빌드에서 실패한다). 앱이 통째로 안 열렸다.
//    → 쓸 때만 `npm i sharp` 하고, 끝나면 package.json에 남지 않았는지 확인할 것.
let sharp;
try {
  sharp = (await import("sharp")).default;
} catch {
  console.error("❌ sharp가 없습니다. 이 스크립트를 돌릴 때만 잠깐 설치하세요:");
  console.error("     npm i sharp --no-save");
  console.error("   ⚠️ --no-save 를 꼭 붙이세요. package.json에 들어가면 배포가 깨집니다.");
  process.exit(1);
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUB = path.join(__dirname, "..", "public");
const APPLY = process.argv.includes("--apply");

// [파일, 목표 가로, 왜]
const JOBS = [
  ["logo.png", 260, "화면 높이 64px (원본 520×368)"],
  ["logo-dark.png", 260, "화면 높이 64px"],
  ...fs.readdirSync(path.join(PUB, "caticons")).filter((f) => f.endsWith(".png"))
    .map((f) => [`caticons/${f}`, 96, "화면 44px"]),
];

let before = 0, after = 0, n = 0;
for (const [rel, width, why] of JOBS) {
  const p = path.join(PUB, rel);
  const src = fs.readFileSync(p);
  const meta = await sharp(src).metadata();
  if (meta.width <= width) { before += src.length; after += src.length; continue; }
  // PNG 그대로 두되 팔레트화(색 수 줄이기)까지 해서 더 줄인다. 아이콘·로고라 손실이 눈에 안 띈다.
  const out = await sharp(src).resize({ width, withoutEnlargement: true })
    .png({ compressionLevel: 9, palette: true }).toBuffer();
  before += src.length; after += out.length; n++;
  if (APPLY) fs.writeFileSync(p, out);
  if (n <= 4) console.log(`  ${rel.padEnd(24)} ${meta.width}px ${(src.length/1024).toFixed(0)}KB → ${width}px ${(out.length/1024).toFixed(0)}KB   (${why})`);
}
console.log(`\n${n}개 파일 | 합계 ${(before/1024).toFixed(0)}KB → ${(after/1024).toFixed(0)}KB  (${(100 - after/before*100).toFixed(0)}% 감소)`);
console.log(APPLY ? "✅ 반영했습니다." : "(보기만 했습니다. --apply 로 반영하세요)");
