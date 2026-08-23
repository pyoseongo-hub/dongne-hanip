import { pickLang, store, langBar, chips, showCard, registerSW } from '../_kit/kit.js';

const T = {
  en: { tag: 'Hand your phone over', ph: 'Search a situation…', all: 'All', fav: '★ Saved',
        none: 'Nothing here yet.', close: 'Close', show: 'Show this',
        foot: 'Tap a card, then turn the phone around. Works with no signal.',
        sos: 'Emergency in Korea: 112 police · 119 fire & ambulance · 1330 travel helpline (24h, many languages)' },
  ko: { tag: '폰을 돌려서 보여 주세요', ph: '상황을 찾아보세요…', all: '전체', fav: '★ 저장한 것',
        none: '아직 없어요.', close: '닫기', show: '보여 주기',
        foot: '카드를 누르고 폰을 상대에게 돌려 주세요. 인터넷이 없어도 됩니다.',
        sos: '급할 때: 112 경찰 · 119 소방·구급 · 1330 관광통역안내(24시간)' },
  ja: { tag: 'スマホを見せるだけ', ph: '場面を検索…', all: 'すべて', fav: '★ 保存',
        none: 'まだありません。', close: '閉じる', show: '見せる',
        foot: 'カードを押して、スマホを相手に向けてください。通信がなくても使えます。',
        sos: '緊急時: 112 警察 · 119 消防・救急 · 1330 観光案内（24時間・多言語）' },
  zh: { tag: '把手机转给对方看', ph: '搜索场景…', all: '全部', fav: '★ 收藏',
        none: '暂时没有。', close: '关闭', show: '出示',
        foot: '点一下卡片，把手机转给对方。没有网络也能用。',
        sos: '紧急电话：112 警察 · 119 消防急救 · 1330 旅游咨询（24小时・多语种）' },
};

let lang = pickLang(), data = { cats: [], rows: [] }, cat = 'all', term = '';
let favs = new Set(store.json('kcard.favs', []));
const $ = (id) => document.getElementById(id);
const norm = (s) => (s || '').normalize('NFC').toLowerCase().trim();
const key = (r) => r.ko;

function saveFavs() { store.setJson('kcard.favs', [...favs]); }

function render() {
  const t = T[lang], q = norm(term);
  let list = data.rows;
  if (cat === 'fav') list = list.filter((r) => favs.has(key(r)));
  else if (cat !== 'all') list = list.filter((r) => r.c === cat);
  if (q) list = list.filter((r) => norm(r.ko).includes(q) || norm(r.ro).includes(q) ||
    norm(r.en).includes(q) || norm(r.ja).includes(q) || norm(r.zh).includes(q));
  const out = $('out'); out.innerHTML = '';
  if (!list.length) {
    const e = document.createElement('p'); e.className = 'empty'; e.textContent = t.none; out.append(e); return;
  }
  for (const r of list) {
    const c = document.createElement('article'); c.className = 'card';
    const mine = r[lang] || r.en;
    const head = document.createElement('button');
    head.className = 'btn primary'; head.type = 'button';
    head.style.cssText = 'width:100%;text-align:left;border-radius:12px;padding:12px 14px;font-size:16px';
    head.lang = 'ko'; head.textContent = r.ko;
    head.setAttribute('aria-label', t.show + ': ' + mine);
    head.onclick = () => showCard(r.ko, mine, t.close);
    const ro = document.createElement('p'); ro.className = 'ro'; ro.textContent = r.ro;
    const m = document.createElement('p'); m.className = 'mean'; m.textContent = mine;
    const row = document.createElement('div'); row.className = 'tags';
    const star = document.createElement('button');
    star.className = 'tag'; star.type = 'button';
    const paintStar = () => { star.textContent = favs.has(key(r)) ? '★' : '☆'; star.setAttribute('aria-pressed', String(favs.has(key(r)))); };
    star.onclick = () => { favs.has(key(r)) ? favs.delete(key(r)) : favs.add(key(r)); saveFavs(); paintStar(); };
    paintStar();
    row.append(star);
    c.append(head, ro, m, row);
    out.append(c);
  }
}

function paint() {
  const t = T[lang];
  document.documentElement.lang = lang;
  $('tag').textContent = t.tag; $('q').placeholder = t.ph;
  $('foot').textContent = t.foot; $('sos').textContent = t.sos;
  langBar($('lang'), lang, (l) => { lang = l; paint(); });
  chips($('chips'), [['all', t.all], ['fav', t.fav], ...data.cats.map((c) => [c.k, c[lang] || c.en])], cat,
    (k) => { cat = k; paint(); });
  render();
}

$('q').addEventListener('input', (e) => { term = e.target.value; render(); });

fetch('./phrases.json').then((r) => r.json()).then((d) => { data = d; paint(); })
  .catch(() => { $('out').innerHTML = '<p class="empty">Could not load the cards.</p>'; });
paint();
registerSW();
