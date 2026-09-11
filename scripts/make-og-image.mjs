// 🖼️ 공유용 대표 그림(og:image) 한 장 만들기 (2026-09-11, 사용자 지시 3순위).
//
//   왜 필요한가 — 카카오톡·페이스북·트위터에 주소를 붙이면 지금은 **그림 없이 글자만** 뜬다.
//   그림이 있는 링크와 없는 링크는 눌리는 비율이 크게 다르다.
//
//   ⚠️ **가게 사진을 쓰지 않는다.** 구글 지도·관광공사 사진은 앱 안에서 출처를 달아 보여
//      주는 것과, 남의 서버(카카오·페이스북)가 퍼 가서 저장하는 것이 다른 문제다.
//      저작권 선을 넘지 않는다(CLAUDE.md: 타사 사진은 쓰지 않는다).
//      → **우리 로고**로 만든다. 안전하고, 어느 페이지에서 공유해도 말이 된다.
//
//   ⚠️ 글자를 SVG로 그리지 않는다 — 이 컨테이너에 한글 글꼴이 있다는 보장이 없어
//      빈 칸으로 나올 수 있다. **이미 있는 로고 PNG를 키워서** 얹는다.
//
//   실행:  npm i sharp --no-save && node scripts/make-og-image.mjs
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUB = path.join(__dirname, "..", "public");
const W = 1200, H = 630;                    // 공유 카드 표준 크기(1.91:1)

// 로고를 가로 620px로 키운다. 원본이 290×84라 2.1배 — 또렷함이 남는 선이다.
const logo = await sharp(path.join(PUB, "logo-h28@3x.png"))
  .resize({ width: 620 }).toBuffer();
const emblem = await sharp(path.join(PUB, "emblem-w46@3x.png"))
  .resize({ width: 180 }).toBuffer();

await sharp({ create: { width: W, height: H, channels: 4, background: "#FFFFFF" } })
  .composite([
    { input: emblem, top: 150, left: Math.round((W - 180) / 2) },
    { input: logo, top: 330, left: Math.round((W - 620) / 2) },
  ])
  .png({ compressionLevel: 9 })
  .toFile(path.join(PUB, "og-default.png"));

const m = await sharp(path.join(PUB, "og-default.png")).metadata();
console.log(`✅ public/og-default.png — ${m.width}×${m.height}`);
