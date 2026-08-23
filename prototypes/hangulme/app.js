import { pickLang, store, langBar, showCard, registerSW } from '../_kit/kit.js';
import { toHangul } from './translit.js';

const T = {
  en: { tag: 'Your name in Hangul', ph: 'Type your name…', empty: 'Type a name above.',
        copy: 'Copy', copied: 'Copied', save: 'Save as image', show: 'Show a Korean speaker', close: 'Close',
        note: 'This is how your name would most likely be *sounded out* in Korean — not a Korean name, and not an official spelling. English spelling hides a lot of sound, so treat it as a good first guess.',
        foot: 'Runs entirely on your phone. Nothing is sent anywhere.',
        sub: (n) => `${n} — written the Korean way` },
  ko: { tag: '이름을 한글로', ph: '이름을 넣어 보세요…', empty: '위에 이름을 넣어 주세요.',
        copy: '복사', copied: '복사했어요', save: '그림으로 저장', show: '한국 사람에게 보여 주기', close: '닫기',
        note: '한국어로 *소리 나는 대로* 옮긴 것이에요. 한국 이름도 아니고 공식 표기도 아닙니다. 영어 철자는 소리를 다 담지 못하니 첫 어림값으로 보세요.',
        foot: '전부 폰 안에서 돌아갑니다. 아무 데도 보내지 않아요.',
        sub: (n) => `${n} — 한글로 쓰면` },
  ja: { tag: '名前をハングルで', ph: '名前を入力…', empty: '上に名前を入力してください。',
        copy: 'コピー', copied: 'コピーしました', save: '画像で保存', show: '韓国の人に見せる', close: '閉じる',
        note: '韓国語で*音をなぞった*ものです。韓国名でも公式表記でもありません。目安としてご覧ください。',
        foot: 'すべて端末内で動きます。どこにも送信しません。',
        sub: (n) => `${n} — ハングルで書くと` },
  zh: { tag: '你的名字，用韩文写', ph: '输入你的名字…', empty: '请在上面输入名字。',
        copy: '复制', copied: '已复制', save: '保存为图片', show: '给韩国人看', close: '关闭',
        note: '这是按韩语*读音*转写的结果，不是韩国名字，也不是官方写法，仅供参考。',
        foot: '全部在你的设备上运行，不会上传任何内容。',
        sub: (n) => `${n} — 用韩文写` },
};

let lang = pickLang();
const $ = (id) => document.getElementById(id);

function render() {
  const t = T[lang];
  const raw = $('q').value.trim();
  const out = $('out');
  out.innerHTML = '';
  if (!raw) { const p = document.createElement('p'); p.className = 'empty'; p.textContent = t.empty; out.append(p); return; }

  const ko = toHangul(raw);
  const big = document.createElement('p'); big.className = 'big'; big.lang = 'ko'; big.textContent = ko || '…';
  const lat = document.createElement('p'); lat.className = 'lat'; lat.textContent = raw;
  out.append(big, lat);

  const syl = document.createElement('div'); syl.className = 'syl';
  for (const ch of [...ko]) {
    if (!/[가-힣]/.test(ch)) continue;
    const s = document.createElement('span'); s.lang = 'ko'; s.textContent = ch; syl.append(s);
  }
  if (syl.childElementCount > 1) out.append(syl);

  const acts = document.createElement('div'); acts.className = 'acts';
  const copy = document.createElement('button'); copy.className = 'btn'; copy.textContent = t.copy;
  copy.onclick = async () => {
    try { await navigator.clipboard.writeText(ko); copy.textContent = t.copied; setTimeout(() => { copy.textContent = t.copy; }, 1400); }
    catch { /* 클립보드를 막아 둔 브라우저도 있다 — 조용히 넘긴다 */ }
  };
  const show = document.createElement('button'); show.className = 'btn'; show.textContent = t.show;
  show.onclick = () => showCard(ko, t.sub(raw), t.close);
  const save = document.createElement('button'); save.className = 'btn primary'; save.textContent = t.save;
  save.onclick = () => saveCard(ko, raw);
  acts.append(show, copy, save);
  out.append(acts);
}

// 나눠 볼 만한 카드 한 장 — 캔버스로 그려 파일로 내려받는다
function saveCard(ko, latin) {
  const W = 1080, H = 1350;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#15130f'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#2b4bc8';
  g.beginPath(); g.arc(W * 0.5, H * 0.42, 330, 0, Math.PI * 2); g.fill();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const face = '"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif';
  let size = 190;
  g.font = `800 ${size}px ${face}`;
  while (g.measureText(ko).width > W - 220 && size > 60) { size -= 8; g.font = `800 ${size}px ${face}`; }
  g.fillStyle = '#fff'; g.fillText(ko, W / 2, H * 0.42);
  g.font = `500 44px ${face}`; g.fillStyle = '#c9c2b6';
  g.fillText(latin, W / 2, H * 0.42 + 260);
  g.font = `500 30px ${face}`; g.fillStyle = '#7d766a';
  g.fillText('Hangul Me · sounded out, not official', W / 2, H - 90);
  c.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `hangul-${latin.replace(/[^A-Za-z0-9]+/g, '-').toLowerCase() || 'name'}.png`;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }, 'image/png');
}

function paint() {
  const t = T[lang];
  document.documentElement.lang = lang;
  $('tag').textContent = t.tag;
  $('q').placeholder = t.ph;
  $('note').textContent = t.note.replace(/\*/g, '');
  $('foot').textContent = t.foot;
  langBar($('lang'), lang, (l) => { lang = l; paint(); });
  render();
}

$('q').addEventListener('input', render);
$('q').value = store.get('hangulme.last') || '';
$('q').addEventListener('change', () => store.set('hangulme.last', $('q').value));
paint();
registerSW();
