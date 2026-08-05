// 만든 앱을 HTML 파일 하나로 합친다.
// 글꼴·CSS·자바스크립트를 전부 그 안에 넣어서, 링크만 있으면 아무 데서나 열린다
// (설치도 서버도 필요 없다). 아이들에게 먼저 보여 줄 때 쓰는 길.
//
//   npm run build && npm run single
//   → dist-single/같이-점수판.html

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const OUT_DIR = path.join(ROOT, 'dist-single');
const OUT = path.join(OUT_DIR, '같이-점수판.html');

const MIME = {
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
};

function dataUri(file) {
  const ext = path.extname(file).toLowerCase();
  const mime = MIME[ext] ?? 'application/octet-stream';
  const body = fs.readFileSync(file);
  const encoded = ext === '.svg' ? encodeURIComponent(body.toString('utf8')) : body.toString('base64');
  return ext === '.svg' ? `data:${mime},${encoded}` : `data:${mime};base64,${encoded}`;
}

/** 요즘 브라우저는 woff2만 있으면 된다. 옛 woff까지 담으면 파일이 2MB 더 무거워진다. */
function dropLegacyWoff(css) {
  return css.replace(/,\s*url\([^)]+\.woff\)\s*format\(['"]woff['"]\)/g, '');
}

/** CSS 안의 url(...)을 전부 파일 내용으로 바꾼다 */
function inlineCssUrls(css, cssDir) {
  return css.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (whole, _q, ref) => {
    if (ref.startsWith('data:') || ref.startsWith('http')) return whole;
    const file = path.resolve(cssDir, ref.split('?')[0]);
    if (!fs.existsSync(file)) {
      console.warn('  못 찾음:', ref);
      return whole;
    }
    return `url(${dataUri(file)})`;
  });
}

if (!fs.existsSync(DIST)) {
  console.error('dist 폴더가 없습니다. 먼저 npm run build 를 하세요.');
  process.exit(1);
}

let html = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');

// 1) <link rel="stylesheet"> → <style>
html = html.replace(
  /<link[^>]+rel=["']stylesheet["'][^>]*href=["']([^"']+)["'][^>]*>/g,
  (_whole, href) => {
    const file = path.join(DIST, href.replace(/^\.?\//, ''));
    const css = inlineCssUrls(dropLegacyWoff(fs.readFileSync(file, 'utf8')), path.dirname(file));
    return `<style>${css}</style>`;
  }
);

// 2) <script src> → <script>
html = html.replace(
  /<script([^>]*)\ssrc=["']([^"']+)["']([^>]*)><\/script>/g,
  (_whole, before, src, after) => {
    const file = path.join(DIST, src.replace(/^\.?\//, ''));
    const js = fs.readFileSync(file, 'utf8');
    return `<script${before}${after}>${js}</script>`;
  }
);

// 3) 아이콘 같은 나머지 파일 참조
html = html.replace(/(href|src)=["'](\.\/[^"']+\.(svg|png|jpg))["']/g, (whole, attr, ref) => {
  const file = path.join(DIST, ref.replace(/^\.?\//, ''));
  return fs.existsSync(file) ? `${attr}="${dataUri(file)}"` : whole;
});

const left = [...html.matchAll(/(?:src|href)=["'](\.\/assets\/[^"']+)["']/g)].map((m) => m[1]);
if (left.length) console.warn('아직 바깥 파일을 가리키는 곳:', left);

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(OUT, html);

console.log(`만들었습니다: ${path.relative(ROOT, OUT)}`);
console.log(`크기: ${(Buffer.byteLength(html) / 1024 / 1024).toFixed(2)} MB`);
