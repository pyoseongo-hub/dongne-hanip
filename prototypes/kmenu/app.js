import { pickLang, store, langBar, chips, showCard, registerSW } from '../_kit/kit.js';

const T = {
  en: { tag: 'Korean food words, offline', ph: 'Type or paste a Korean word…', all: 'Common', spicy: 'Spicy',
        pork: 'Pork', beef: 'Beef', chicken: 'Chicken', seafood: 'Seafood', raw: 'Raw / uncooked',
        none: 'Nothing found. Try a shorter word — signs often stack two words together.',
        note: 'Tags come only from the name itself. Broth and side dishes can still contain other things — ask the shop.',
        ask: 'Ask the shop', close: 'Close', foot: 'Built from Kfood’s food-name data. No prices here — prices change.',
        seen: (n) => `seen at ${n.toLocaleString()} places`, seen1: 'rare dish' },
  ko: { tag: '한국 음식 낱말, 오프라인', ph: '간판·차림표에 있는 낱말을 넣어 보세요…', all: '자주 나오는 것', spicy: '매운 것',
        pork: '돼지', beef: '소', chicken: '닭', seafood: '해물', raw: '날것',
        none: '못 찾았어요. 낱말을 짧게 끊어 보세요 — 간판은 두 낱말을 붙여 쓰는 일이 많아요.',
        note: '재료 표시는 이름에 그 재료가 들어 있는 것만 붙였어요. 국물·반찬은 다를 수 있으니 가게에 물어보세요.',
        ask: '가게에 물어보기', close: '닫기', foot: 'Kfood 음식 이름 자료에서 뽑았어요. 값은 담지 않았습니다 — 값은 바뀌니까요.',
        seen: (n) => `${n.toLocaleString()}곳에서 봤어요`, seen1: '드문 음식' },
  ja: { tag: '韓国の料理名、オフラインで', ph: '看板やメニューの言葉を入力…', all: 'よく見る', spicy: '辛い',
        pork: '豚', beef: '牛', chicken: '鶏', seafood: '魚介', raw: '生もの',
        none: '見つかりません。短く区切ってみてください。',
        note: '材料の表示は名前に入っているものだけです。スープや副菜は違うことがあります — お店で確認を。',
        ask: 'お店に聞く', close: '閉じる', foot: 'Kfood の料理名データから。価格は載せていません。',
        seen: (n) => `${n.toLocaleString()}店で確認`, seen1: '珍しい料理' },
  zh: { tag: '韩国菜名，离线可用', ph: '输入招牌或菜单上的词…', all: '常见', spicy: '辣',
        pork: '猪肉', beef: '牛肉', chicken: '鸡肉', seafood: '海鲜', raw: '生食',
        none: '没找到。试试拆短一点。',
        note: '标签只来自名称本身。汤底和小菜可能不同 — 请向店家确认。',
        ask: '问店家', close: '关闭', foot: '取自 Kfood 的菜名数据。不含价格。',
        seen: (n) => `${n.toLocaleString()} 家店出现`, seen1: '少见' },
};
// 가게에 내미는 물음 카드 — 여기서 K-Card 앱과 같은 말을 쓴다
const ASK = {
  pork: ['이 음식에 돼지고기가 들어가나요?', 'Does this contain pork?'],
  beef: ['이 음식에 소고기가 들어가나요?', 'Does this contain beef?'],
  chicken: ['이 음식에 닭고기가 들어가나요?', 'Does this contain chicken?'],
  seafood: ['이 음식에 해산물이 들어가나요?', 'Does this contain seafood?'],
  raw: ['이거 익힌 건가요, 날것인가요?', 'Is this cooked or raw?'],
  spicy: ['안 맵게 해 주실 수 있나요?', 'Can you make it not spicy?'],
};
const TAG_ORDER = ['spicy', 'pork', 'beef', 'chicken', 'seafood', 'raw'];

let lang = pickLang(), rows = [], filter = 'all', term = '';
const $ = (id) => document.getElementById(id);

const norm = (s) => (s || '').normalize('NFC').toLowerCase().trim();

function match(r, q) {
  if (!q) return true;
  return norm(r.ko).includes(q) || norm(r.ro).includes(q) ||
    norm(r.en).includes(q) || norm(r.ja).includes(q) || norm(r.zh).includes(q);
}

function meaning(r) {
  return (lang === 'ja' && r.ja) || (lang === 'zh' && r.zh) || r.en || r.ko;
}

function render() {
  const t = T[lang], q = norm(term);
  let list = rows.filter((r) => match(r, q));
  if (filter !== 'all') list = list.filter((r) => (r.t || []).includes(filter));
  const out = $('out');
  out.innerHTML = '';
  const note = document.createElement('p'); note.className = 'note'; note.textContent = t.note;
  out.append(note);
  if (!list.length) {
    const e = document.createElement('p'); e.className = 'empty'; e.textContent = t.none; out.append(e); return;
  }
  for (const r of list.slice(0, 120)) {
    const c = document.createElement('article'); c.className = 'card';
    const h = document.createElement('p'); h.className = 'ko'; h.lang = 'ko'; h.textContent = r.ko;
    const ro = document.createElement('p'); ro.className = 'ro'; ro.textContent = r.ro;
    const m = document.createElement('p'); m.className = 'mean'; m.textContent = meaning(r);
    c.append(h, ro, m);
    const tags = document.createElement('div'); tags.className = 'tags';
    for (const tg of TAG_ORDER) {
      if (!(r.t || []).includes(tg)) continue;
      const b = document.createElement('button');
      b.className = 'tag' + (tg === 'spicy' ? ' hot' : '');
      b.type = 'button';
      b.textContent = t[tg];
      b.title = t.ask;
      b.onclick = () => showCard(ASK[tg][0], ASK[tg][1], t.close);
      tags.append(b);
    }
    const seen = document.createElement('span'); seen.className = 'tag';
    seen.textContent = r.n > 1 ? t.seen(r.n) : t.seen1;
    tags.append(seen);
    c.append(tags);
    out.append(c);
  }
}

function paint() {
  const t = T[lang];
  document.documentElement.lang = lang;
  $('tag').textContent = t.tag;
  $('q').placeholder = t.ph;
  $('foot').textContent = t.foot;
  langBar($('lang'), lang, (l) => { lang = l; paint(); });
  chips($('chips'), [['all', t.all], ...TAG_ORDER.map((k) => [k, t[k]])], filter,
    (k) => { filter = k; paint(); });
  render();
}

$('q').addEventListener('input', (e) => { term = e.target.value; render(); });

fetch('./dict.json').then((r) => r.json()).then((d) => { rows = d.rows; paint(); })
  .catch(() => { $('out').innerHTML = '<p class="empty">Could not load the dictionary.</p>'; });
paint();
registerSW();
