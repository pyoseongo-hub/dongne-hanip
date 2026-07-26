// 공유 카드(og:image)와 홈 화면 아이콘을 만든다.
//
// 왜 스크립트로 만드나:
//   - 링크를 카톡·페북·X에 붙였을 때 뜨는 썸네일(og:image)은 SVG를 못 쓴다.
//     서버가 그려 주는 /img/... 는 SVG라서 여기엔 쓸 수 없고, 실제 PNG 파일이 필요하다.
//   - 손으로 만든 PNG는 문구를 고칠 때마다 다시 그려야 한다. 이 스크립트로 만들면
//     아래 HTML 문구만 고치고 다시 돌리면 된다.
//
// 실행: node scripts/make-share-images.mjs
//   (필요할 때만 손으로 돌린다. 결과 PNG는 저장소에 함께 넣어 두므로 배포 때는 안 돌아간다.)
//
// ⚠️ 이 컨테이너에는 한글 폰트가 없다. 그래서 카드 안 글자는 전부 영어로만 쓴다.
//    한글 브랜딩은 logo.png 그림이 대신한다. (한글을 넣으면 □□□로 나온다.)
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import zlib from "node:zlib";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { SEED_RESTAURANTS } from "../server/seed.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(__dirname, "..", "public");
const CHROME = process.env.CHROME_PATH || "/opt/pw-browsers/chromium";
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "kfood-og-"));

// 숫자는 추정하지 않고 실제 데이터에서 센다.
const PLACE_COUNT = SEED_RESTAURANTS.length;
const LANG_COUNT = 12;

const BRAND = {
  bg: "#FCF9F8",
  ink: "#1C1B1B",
  red: "#DA291C",
  green: "#2D4A3E",
  gray: "#7C7370",
  line: "#ECE4E1",
};

const logoUrl = "file://" + path.join(PUBLIC, "logo.png");
const FONT = '"Liberation Sans", Arial, Helvetica, sans-serif';

// ── 공유 카드 (1200×630) ─────────────────────────────────────────────
const ogHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
  * { margin:0; padding:0; box-sizing:border-box; }
  body { width:1200px; height:630px; background:${BRAND.bg}; font-family:${FONT};
         color:${BRAND.ink}; overflow:hidden; }
  .card { width:1200px; height:630px; padding:56px 72px; display:flex; flex-direction:column;
          justify-content:space-between; position:relative; overflow:hidden; }
  /* 오른쪽 아래 모서리로 흘려보내는 고춧가루 레드 원 — 브랜드 색을 옅게 깔아 준다 */
  .blob { position:absolute; right:-130px; bottom:-150px; width:470px; height:470px;
          border-radius:50%; background:${BRAND.red}; opacity:.08; }
  .top { display:flex; align-items:center; justify-content:space-between; gap:24px; }
  .brand { display:flex; align-items:center; gap:20px; }
  .brand img { height:64px; width:auto; display:block; }
  .pill { font-size:17px; letter-spacing:.14em; text-transform:uppercase;
          color:${BRAND.green}; border:2px solid ${BRAND.green}; border-radius:999px;
          padding:6px 15px; font-weight:bold; white-space:nowrap; }
  .grades { display:flex; flex-direction:column; gap:11px; align-items:flex-end; }
  .grades div { display:flex; align-items:center; gap:9px; font-size:18px; color:${BRAND.gray};
                white-space:nowrap; }
  .grades i { width:12px; height:12px; border-radius:50%; display:block; }
  h1 { font-size:66px; line-height:1.08; letter-spacing:-.025em; font-weight:bold;
       max-width:17ch; position:relative; }
  h1 em { font-style:normal; color:${BRAND.red}; }
  p.sub { font-size:25px; line-height:1.44; color:${BRAND.gray}; max-width:33ch;
          margin-top:20px; position:relative; }
  .foot { display:flex; align-items:center; gap:16px; font-size:21px; color:${BRAND.ink};
          position:relative; white-space:nowrap; }
  .foot .dot { width:6px; height:6px; border-radius:50%; background:#D6CBC7; flex:none; }
  .foot .url { color:${BRAND.red}; font-weight:bold; }
</style></head><body>
  <div class="card">
    <div class="blob"></div>
    <div class="top">
      <div class="brand">
        <img src="${logoUrl}" alt="">
        <span class="pill">No ads</span>
      </div>
      <div class="grades">
        <div><span>Highly recommended</span><i style="background:${BRAND.red}"></i></div>
        <div><span>Recommended</span><i style="background:#2E7D46"></i></div>
        <div><span>Less known</span><i style="background:#3A3A3A"></i></div>
      </div>
    </div>
    <div>
      <h1>Korean food people <em>actually</em> talk about.</h1>
      <p class="sub">Ranked only by how often real blogs and YouTube mention them &mdash;
         sponsored posts filtered out.</p>
    </div>
    <div class="foot">
      <span><b>${PLACE_COUNT.toLocaleString("en-US")}</b> places</span><span class="dot"></span>
      <span><b>${LANG_COUNT}</b> languages</span><span class="dot"></span>
      <span>No install</span><span class="dot"></span>
      <span class="url">kfood-t493.onrender.com</span>
    </div>
  </div>
</body></html>`;

// ── 홈 화면 아이콘 ───────────────────────────────────────────────────
// maskable 아이콘은 가장자리가 잘릴 수 있어서(원형·둥근네모로 깎임)
// 로고를 가운데 60% 안에만 둔다 — 어떻게 깎여도 로고가 살아남는 크기.
const iconHtml = (size) => `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
  * { margin:0; padding:0; }
  body { width:${size}px; height:${size}px; background:${BRAND.bg};
         display:flex; align-items:center; justify-content:center; overflow:hidden; }
  img { width:${Math.round(size * 0.6)}px; height:auto; display:block; }
</style></head><body><img src="${logoUrl}" alt=""></body></html>`;

// ── 왜 크게 찍고 잘라내나 ────────────────────────────────────────────
// chromium에 --window-size=1200,630을 주면 **그림판은 630이지만 화면(viewport)은 543**이다.
// (이 컨테이너에서 재 봤다: window 630 → innerHeight 543, 87px 차이.)
// 화면 밖에 놓인 것은 그려지지 않으므로, 그대로 찍으면 카드 아래 87px이 빈 채로 나온다.
// 처음에 푸터(식당 수·언어 수·주소)가 사라진 이유가 이것이었다.
//
// 87을 그대로 상수로 박으면 다른 환경에서 값이 다를 때 또 조용히 잘린다.
// 그래서 **넉넉하게 크게 찍고 아래를 정확히 잘라낸다** — 차이가 200px 안이면 무조건 맞는다.
const PAD = 200;

// PNG 아래쪽 잘라내기. 아래만 자르는 경우는 특별히 간단하다 —
// PNG의 각 줄은 "앞 줄"을 참고해 압축되므로, 앞줄을 그대로 두고 뒷줄만 버리면
// 압축을 되돌릴 필요 없이 줄 단위로 truncate하면 된다.
function crc32(buf) {
  if (typeof zlib.crc32 === "function") return zlib.crc32(buf) >>> 0;
  let c = ~0;
  for (const b of buf) {
    c ^= b;
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "latin1"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
function cropBottom(png, newHeight) {
  const SIG = png.subarray(0, 8);
  let pos = 8, ihdr = null;
  const idat = [];
  while (pos < png.length) {
    const len = png.readUInt32BE(pos);
    const type = png.toString("latin1", pos + 4, pos + 8);
    const data = png.subarray(pos + 8, pos + 8 + len);
    if (type === "IHDR") ihdr = Buffer.from(data);
    else if (type === "IDAT") idat.push(data);
    pos += 12 + len;
  }
  if (!ihdr) throw new Error("PNG에 IHDR이 없습니다.");
  const width = ihdr.readUInt32BE(0);
  const height = ihdr.readUInt32BE(4);
  const bitDepth = ihdr[8], colorType = ihdr[9], interlace = ihdr[12];
  if (interlace !== 0) throw new Error("인터레이스 PNG는 자를 수 없습니다.");
  if (bitDepth !== 8) throw new Error(`8비트 PNG만 자를 수 있습니다 (받은 값: ${bitDepth}).`);
  if (newHeight > height) throw new Error(`원본(${height}px)보다 큰 높이(${newHeight}px)로는 자를 수 없습니다.`);
  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[colorType];
  if (!channels) throw new Error(`지원하지 않는 colorType: ${colorType}`);
  const stride = 1 + width * channels;
  const raw = zlib.inflateSync(Buffer.concat(idat));
  if (raw.length < newHeight * stride) throw new Error("PNG 데이터가 예상보다 짧습니다.");
  ihdr.writeUInt32BE(newHeight, 4);
  return Buffer.concat([
    SIG,
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw.subarray(0, newHeight * stride), { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function shoot(name, html, w, h) {
  const inFile = path.join(tmp, name + ".html");
  const rawFile = path.join(tmp, name + ".raw.png");
  const outFile = path.join(PUBLIC, name + ".png");
  fs.writeFileSync(inFile, html);
  execFileSync(CHROME, [
    "--headless",
    "--no-sandbox",
    "--disable-gpu",
    "--hide-scrollbars",
    "--force-device-scale-factor=1",
    `--window-size=${w},${h + PAD}`,
    `--screenshot=${rawFile}`,
    "file://" + inFile,
  ], { stdio: ["ignore", "ignore", "pipe"] });
  const cropped = cropBottom(fs.readFileSync(rawFile), h);
  fs.writeFileSync(outFile, cropped);
  // 실제로 원하는 크기가 나왔는지 확인한다 (조용히 틀리는 것을 막는다).
  const gotW = cropped.readUInt32BE(16), gotH = cropped.readUInt32BE(20);
  if (gotW !== w || gotH !== h) throw new Error(`${name}: ${w}×${h}를 기대했는데 ${gotW}×${gotH}가 나왔습니다.`);
  const kb = Math.round(cropped.length / 1024);
  console.log(`  ✓ public/${name}.png  ${gotW}×${gotH}  ${kb}KB`);
}

console.log(`공유 이미지 생성 (식당 ${PLACE_COUNT}곳 기준)`);
shoot("og-card", ogHtml, 1200, 630);
shoot("icon-512", iconHtml(512), 512, 512);
shoot("icon-192", iconHtml(192), 192, 192);
shoot("apple-touch-icon", iconHtml(180), 180, 180);
fs.rmSync(tmp, { recursive: true, force: true });
console.log("완료. 문구를 바꾸려면 이 스크립트의 HTML을 고치고 다시 실행하세요.");
