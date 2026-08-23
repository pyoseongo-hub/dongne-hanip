#!/usr/bin/env node
// 네 번째 앱을 한 줄로 찍어 낸다 — 이게 이 실험의 진짜 결과물이다.
//   node prototypes/new-app.mjs --key subway --name "K-Subway" --emoji 🚇 --color '#3f7a3f'
// 만들어지는 것: index.html · app.js · manifest · sw.js · icon.svg  (모두 _kit 을 갖다 쓴다)
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const args = Object.fromEntries(process.argv.slice(2).join(' ')
  .split(/\s+--/).filter(Boolean).map((s) => s.replace(/^--/, ''))
  .map((s) => { const i = s.indexOf(' '); return i < 0 ? [s, 'true'] : [s.slice(0, i), s.slice(i + 1).replace(/^['"]|['"]$/g, '')]; }));

const key = args.key;
if (!key || !/^[a-z][a-z0-9-]*$/.test(key)) {
  console.error('--key 를 소문자로 주세요.  예: node prototypes/new-app.mjs --key subway --name "K-Subway" --emoji 🚇');
  process.exit(1);
}
const name = args.name || key;
const emoji = args.emoji || '🧩';
const color = args.color || '#c8442b';
const dir = fileURLToPath(new URL(`./${key}/`, import.meta.url));
if (existsSync(dir)) { console.error(`${key}/ 가 이미 있어요. 지우거나 다른 이름을 주세요.`); process.exit(1); }
mkdirSync(dir, { recursive: true });

const w = (f, s) => writeFileSync(dir + f, s);

w('index.html', `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${name}</title>
<meta name="theme-color" content="${color}">
<link rel="manifest" href="./manifest.webmanifest">
<link rel="icon" href="./icon.svg">
<link rel="stylesheet" href="../_kit/kit.css">
</head>
<body>
<header class="top"><div class="wrap"><div class="brand">
  <b>${name}</b><span id="tag"></span><div class="lang" id="lang" aria-label="Language"></div>
</div></div></header>
<main class="wrap">
  <p style="margin:14px 0 8px"><input class="q" id="q" autocomplete="off" spellcheck="false"></p>
  <div class="chips" id="chips"></div>
  <div id="out"></div>
</main>
<footer class="foot"><div class="wrap"><p id="foot"></p></div></footer>
<script type="module" src="./app.js"></script>
</body>
</html>
`);

w('app.js', `import { pickLang, store, langBar, chips, showCard, registerSW } from '../_kit/kit.js';

// 화면에 나오는 말은 전부 여기 모아 둔다 — 언어를 늘릴 때 한 곳만 고치면 된다
const T = {
  en: { tag: 'one line about ${name}', ph: 'Search…', all: 'All', none: 'Nothing yet.', foot: '' },
  ko: { tag: '${name} 한 줄 설명', ph: '찾아보기…', all: '전체', none: '아직 없어요.', foot: '' },
  ja: { tag: '', ph: '検索…', all: 'すべて', none: 'まだありません。', foot: '' },
  zh: { tag: '', ph: '搜索…', all: '全部', none: '暂时没有。', foot: '' },
};

let lang = pickLang(), rows = [], term = '';
const $ = (id) => document.getElementById(id);
const norm = (s) => (s || '').normalize('NFC').toLowerCase().trim();

function render() {
  const t = T[lang], q = norm(term);
  const list = rows.filter((r) => !q || norm(JSON.stringify(r)).includes(q));
  const out = $('out'); out.innerHTML = '';
  if (!list.length) { out.innerHTML = '<p class="empty">' + t.none + '</p>'; return; }
  for (const r of list.slice(0, 120)) {
    const c = document.createElement('article'); c.className = 'card';
    const h = document.createElement('p'); h.className = 'ko'; h.textContent = r.title || '';
    const m = document.createElement('p'); m.className = 'mean'; m.textContent = r[lang] || r.en || '';
    c.append(h, m); out.append(c);
  }
}

function paint() {
  const t = T[lang];
  document.documentElement.lang = lang;
  $('tag').textContent = t.tag; $('q').placeholder = t.ph; $('foot').textContent = t.foot;
  langBar($('lang'), lang, (l) => { lang = l; paint(); });
  chips($('chips'), [['all', t.all]], 'all', () => {});
  render();
}

$('q').addEventListener('input', (e) => { term = e.target.value; render(); });

fetch('./data.json').then((r) => r.json()).then((d) => { rows = d.rows || []; paint(); }).catch(() => paint());
paint();
registerSW();
`);

w('data.json', JSON.stringify({ built: new Date().toISOString().slice(0, 10), rows: [] }, null, 2) + '\n');

w('manifest.webmanifest', JSON.stringify({
  name, short_name: name, start_url: './', scope: './', display: 'standalone',
  background_color: '#fbfaf8', theme_color: color,
  icons: [{ src: './icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
}, null, 2) + '\n');

w('icon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" role="img" aria-label="${name}">
<rect width="512" height="512" rx="112" fill="${color}"/>
<text x="256" y="340" font-size="240" text-anchor="middle">${emoji}</text>
</svg>
`);

const tpl = readFileSync(fileURLToPath(new URL('./_kit/sw-template.js', import.meta.url)), 'utf8');
w('sw.js', tpl.replace('__CACHE__', `${key}-v1`).replace('__FILES__', JSON.stringify(
  ['./', './index.html', './app.js', './data.json', './icon.svg', './manifest.webmanifest',
    '../_kit/kit.css', '../_kit/kit.js'])));

console.log(`prototypes/${key}/ 를 만들었어요.

다음 순서:
  1. data.json 에 자료를 넣는다 (또는 scripts/ 에 만드는 스크립트를 쓴다)
  2. app.js 의 T 에서 화면 문구를 고친다
  3. node prototypes/serve.mjs  →  http://localhost:5173/${key}/
  4. prototypes/index.html 에 한 줄 넣는다`);
