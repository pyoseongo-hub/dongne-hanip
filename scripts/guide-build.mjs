// 그림 설명서(출시 길잡이 웹페이지)를 한 장짜리 HTML로 굽는다.
//
//   npm run build && npm run store:assets && npm run guide
//
// 하는 일
//   1. docs/출시-길잡이.tpl.html 을 읽는다
//   2. {{FONT_*}} 자리에 앱이 쓰는 Jua 글꼴을 base64로 심는다
//   3. {{IMG_*}} 자리에 store/ 의 그림을 작게 줄여서 심는다
//      (원본은 1080×1920이라 그대로 넣으면 페이지가 무거워진다)
//   4. 결과를 한 장짜리 HTML로 내보낸다
//
// 인터넷에서 아무것도 안 받아 오는 페이지가 된다 — 링크로 열어도 그대로 보인다.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const TPL = path.join(ROOT, 'docs', '출시-길잡이.tpl.html');
const OUT = process.argv[2] || path.join(ROOT, 'dist-single', '출시-길잡이.html');

/** dist/assets 에서 이름이 이렇게 시작하는 파일 하나 */
function findAsset(prefix, ext) {
  const dir = path.join(ROOT, 'dist', 'assets');
  const hit = fs
    .readdirSync(dir)
    .find((f) => f.startsWith(prefix) && f.endsWith(ext));
  if (!hit) throw new Error(`${prefix}*${ext} 를 찾지 못했습니다. 먼저 npm run build 를 하세요.`);
  return path.join(dir, hit);
}

const b64 = (file) => fs.readFileSync(file).toString('base64');

/** PNG를 가로 maxW 로 줄여서 data URI 로 (브라우저 캔버스를 쓴다 — 이미지 도구가 없는 환경이라) */
async function shrink(page, file, maxW, quality) {
  const src = `data:image/png;base64,${b64(file)}`;
  return page.evaluate(
    async ([src, maxW, quality]) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      const scale = Math.min(1, maxW / img.width);
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', quality);
    },
    [src, maxW, quality]
  );
}

async function main() {
  if (!fs.existsSync(TPL)) throw new Error(`틀 파일이 없습니다: ${TPL}`);
  let html = fs.readFileSync(TPL, 'utf8');

  const browser = await chromium.launch(
    process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}
  );
  const page = await browser.newPage();
  await page.goto('about:blank');

  const S = (n) => path.join(ROOT, 'store', n);
  const imgs = {
    IMG_FEATURE: await shrink(page, S('feature-1024x500.png'), 900, 0.86),
    IMG_ICON: await shrink(page, S('icon-512.png'), 200, 0.92),
    IMG_SHOT1: await shrink(page, S('screenshot-1.png'), 400, 0.8),
    IMG_SHOT3: await shrink(page, S('screenshot-3.png'), 400, 0.8),
    IMG_SHOT5: await shrink(page, S('screenshot-5.png'), 400, 0.8),
    IMG_SHOT6: await shrink(page, S('screenshot-6.png'), 400, 0.8),
  };
  await browser.close();

  const fonts = {
    FONT_JUA_KR: b64(findAsset('jua-korean-400-normal', '.woff2')),
    FONT_JUA_LATIN: b64(findAsset('jua-latin-400-normal', '.woff2')),
  };

  for (const [k, v] of Object.entries({ ...fonts, ...imgs })) {
    if (!html.includes(`{{${k}}}`)) console.warn(`  ! 틀에 {{${k}}} 자리가 없습니다`);
    html = html.replaceAll(`{{${k}}}`, v);
  }

  const left = html.match(/\{\{[A-Z_]+\}\}/g);
  if (left) throw new Error(`채우지 못한 자리가 있습니다: ${[...new Set(left)].join(', ')}`);

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, html);
  console.log(`✓ ${path.relative(ROOT, OUT)}  (${(html.length / 1024 / 1024).toFixed(2)} MB)`);
}

main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
