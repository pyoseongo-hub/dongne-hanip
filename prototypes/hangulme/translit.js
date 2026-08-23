// 로마자 이름 → 한글. **어림값이다.**
// 영어 철자는 소리를 그대로 담지 않는다(Sean·Bough·Colonel…). 그래서 이 앱은
// "이렇게 읽힐 거예요"까지만 말하고, 확정은 사람이 하도록 화면에 적어 둔다.

const CHO = ['ㄱ','ㄲ','ㄴ','ㄷ','ㄸ','ㄹ','ㅁ','ㅂ','ㅃ','ㅅ','ㅆ','ㅇ','ㅈ','ㅉ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
const JUNG = ['ㅏ','ㅐ','ㅑ','ㅒ','ㅓ','ㅔ','ㅕ','ㅖ','ㅗ','ㅘ','ㅙ','ㅚ','ㅛ','ㅜ','ㅝ','ㅞ','ㅟ','ㅠ','ㅡ','ㅢ','ㅣ'];
const JONG = ['','ㄱ','ㄲ','ㄳ','ㄴ','ㄵ','ㄶ','ㄷ','ㄹ','ㄺ','ㄻ','ㄼ','ㄽ','ㄾ','ㄿ','ㅀ','ㅁ','ㅂ','ㅄ','ㅅ','ㅆ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];

function compose(cho, jung, jong) {
  const a = CHO.indexOf(cho), b = JUNG.indexOf(jung), c = Math.max(0, JONG.indexOf(jong || ''));
  if (a < 0 || b < 0) return '';
  return String.fromCodePoint(0xac00 + (a * 21 + b) * 28 + c);
}

// 자음 — jamo: 초성 소리 · fill: 혼자 한 글자가 될 때 붙는 모음 · coda: 받침이 될 수 있으면 그 받침
const CONS = {
  b: { jamo: 'ㅂ', fill: 'ㅡ' }, c: { jamo: 'ㅋ', fill: 'ㅡ' }, d: { jamo: 'ㄷ', fill: 'ㅡ' },
  f: { jamo: 'ㅍ', fill: 'ㅡ' }, g: { jamo: 'ㄱ', fill: 'ㅡ' }, h: { jamo: 'ㅎ', fill: 'ㅡ' },
  j: { jamo: 'ㅈ', fill: 'ㅣ' }, k: { jamo: 'ㅋ', fill: 'ㅡ' },
  l: { jamo: 'ㄹ', fill: 'ㅡ', coda: 'ㄹ' }, m: { jamo: 'ㅁ', fill: 'ㅡ', coda: 'ㅁ' },
  n: { jamo: 'ㄴ', fill: 'ㅡ', coda: 'ㄴ' }, p: { jamo: 'ㅍ', fill: 'ㅡ' },
  r: { jamo: 'ㄹ', fill: 'ㅡ', coda: 'ㄹ' }, s: { jamo: 'ㅅ', fill: 'ㅡ' },
  t: { jamo: 'ㅌ', fill: 'ㅡ' }, v: { jamo: 'ㅂ', fill: 'ㅡ' }, z: { jamo: 'ㅈ', fill: 'ㅡ' },
  C: { jamo: 'ㅊ', fill: 'ㅣ' },   // ch
  S: { jamo: 'ㅅ', fill: 'ㅣ' },   // sh
  T: { jamo: 'ㅅ', fill: 'ㅡ' },   // th
  N: { jamo: 'ㅇ', fill: 'ㅡ', coda: 'ㅇ' }, // ng
  K: { jamo: 'ㅋ', fill: 'ㅡ', coda: 'ㄱ' }, // x 의 앞소리 — Alex → 알렉스
};

// 모음 — 두 글자로 나뉘는 소리는 배열로. 첫 칸이 그 음절의 중성, 나머지는 뒤에 붙는 홑 글자.
const VOW = {
  a: ['ㅏ'], e: ['ㅔ'], i: ['ㅣ'], o: ['ㅗ'], u: ['ㅓ'], y: ['ㅣ'],
  A: ['ㅔ', 'ㅣ'], I: ['ㅏ', 'ㅣ'], O: ['ㅗ'], U: ['ㅜ'], E: ['ㅣ'], // 끝의 소리 안 나는 e
  R: ['ㅓ'],   // 끝의 -er/-or/-ir/-ur — Peter 피터 · Oliver 올리버
};

// 여러 글자를 한 소리로 묶는다. 순서가 곧 우선순위 — 긴 것부터.
const DIGRAPH = [
  ['tch', 'C'], ['sch', 'S'], ['ch', 'C'], ['sh', 'S'], ['ph', 'f'],
  ['wh', 'w'], ['ck', 'k'], ['qu', 'kw'], ['q', 'k'], ['x', 'Ks'], ['ng', 'N'], ['ss', 's'],
];
const VDIGRAPH = [
  ['eau', ['ㅗ']], ['ieu', ['ㅠ']],
  ['aa', ['ㅏ']], ['ae', ['ㅐ']], ['ai', ['ㅔ', 'ㅣ']], ['au', ['ㅗ']], ['aw', ['ㅗ']], ['ay', ['ㅔ', 'ㅣ']],
  ['ea', ['ㅣ']], ['ee', ['ㅣ']], ['ei', ['ㅔ', 'ㅣ']], ['eu', ['ㅠ']], ['ew', ['ㅠ']], ['ey', ['ㅣ']],
  ['oa', ['ㅗ']], ['oe', ['ㅗ']], ['oi', ['ㅗ', 'ㅣ']], ['oo', ['ㅜ']],
  ['ou', ['ㅏ', 'ㅜ']], ['ow', ['ㅗ']], ['oy', ['ㅗ', 'ㅣ']],
  ['ue', ['ㅜ']], ['ui', ['ㅜ', 'ㅣ']], ['uy', ['ㅏ', 'ㅣ']],
];
// 반모음이 앞에 붙을 때
const GLIDE = {
  'yㅏ': 'ㅑ', 'yㅐ': 'ㅒ', 'yㅔ': 'ㅖ', 'yㅓ': 'ㅕ', 'yㅗ': 'ㅛ', 'yㅜ': 'ㅠ', 'yㅣ': 'ㅣ',
  'wㅏ': 'ㅘ', 'wㅐ': 'ㅙ', 'wㅔ': 'ㅞ', 'wㅓ': 'ㅝ', 'wㅗ': 'ㅗ', 'wㅜ': 'ㅜ', 'wㅣ': 'ㅟ',
};

function prep(raw) {
  let w = raw.toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return '';
  w = w.replace(/^kn/, 'n').replace(/^wr/, 'r').replace(/^ps/, 's').replace(/^gn/, 'n');
  w = w.replace(/gh/g, '');
  // 부드러운 c·g — Grace 그레이스 · Angela 안젤라. 겹글자를 묶기 전에 해야 한다.
  w = w.replace(/c(?=[eiy])/g, 's').replace(/g(?=[eiy])/g, 'j');
  // th — 낱말 첫머리는 ㅌ(Thomas 토마스), 그 밖은 ㅅ(Smith 스미스)
  w = w.replace(/^th/, 't').replace(/th/g, 'T');
  w = w.replace(/ch(?=[rl])/g, 'k');   // Chris 크리스 · Chloe 클로에
  for (const [from, to] of DIGRAPH) w = w.split(from).join(to);
  // 소리 안 나는 h — John 존 · Sarah 사라. 'Noah' 처럼 모음 둘 사이면 가운뎃점으로 갈라 둔다
  // (안 그러면 남은 'oa' 가 한 소리로 붙어 '노' 가 된다)
  w = w.replace(/([aeiouy])([aeiouy])h$/, '$1·$2').replace(/([aeiouy])h(?![aeiouy])/g, '$1');
  // 끝의 소리 안 나는 e — Mike 마이크 · Kate 케이트 · James 제임스
  w = w.replace(/([aeiouy])([bcdfgklmnprstvzC])e(s?)$/,
    (_, v, c, s2) => ({ a: 'A', i: 'I', o: 'O', u: 'U', e: 'E', y: 'I' }[v] + c + s2));
  w = w.replace(/ie$/, 'E');
  // 끝의 -er/-or/-ir/-ur 은 '어', -ar 은 '아'
  w = w.replace(/[eoiu]r$/, 'R').replace(/ar$/, 'a');
  // 열린 소리마디의 u 는 'ㅜ' — Julie 줄리 · Ruby 루비. 닫히면 'ㅓ' 로 둔다(Justin 저스틴)
  w = w.replace(/u(?=[bcdfgjklmnprstvzCSTNKZ][aeiouyAIOUER])/g, 'U');
  // 모음 사이의 l 은 두 번 난다 — Alex 알렉스 · Oliver 올리버 · Julie 줄리
  w = w.replace(/([aeiouyAIOUER])l([aeiouyAIOUER])/g, '$1ll$2');
  // 겹글자: 끝에서는 하나로, 모음 사이의 l·m·n 은 받침+초성으로 살린다(Emma 엠마 · Anna 안나)
  w = w.replace(/([a-z])\1$/, '$1').replace(/([bcdfgjkprstvz])\1/g, '$1').replace(/rr/g, 'r');
  // 모음이 하나뿐이고 a 로 닫히면 'ㅐ' — Sam 샘 · Dan 댄
  w = w.replace(/^([^aeiouyAIOUER]*)a((?!.*N)[^aeiouyAIOUER]+)$/, '$1ae$2');
  return w;
}

function isVowelStart(w, i) {
  if (i >= w.length) return false;
  if (VOW[w[i]]) return true;
  return VDIGRAPH.some(([pat]) => w.startsWith(pat, i));
}

function tokenize(w) {
  const out = [];
  for (let i = 0; i < w.length;) {
    let hit = false;
    for (const [pat, v] of VDIGRAPH) {
      if (w.startsWith(pat, i)) { out.push({ v }); i += pat.length; hit = true; break; }
    }
    if (hit) continue;
    const ch = w[i];
    // y·w 가 모음 앞에 오면 반모음이다 — Yuki 유키 · Wang 왕. 그 밖에는 제 소리를 낸다(Amy 에이미)
    if ((ch === 'y' || ch === 'w') && isVowelStart(w, i + 1)) { out.push({ g: ch }); i++; continue; }
    if (CONS[ch]) { out.push({ c: ch }); i++; continue; }
    if (VOW[ch]) { out.push({ v: VOW[ch] }); i++; continue; }
    if (ch === 'w') { out.push({ v: ['ㅜ'] }); i++; continue; }
    i++;
  }
  return out;
}

// 반모음 + 모음을 한 중성으로 합친다
function glide(g, next) {
  const base = next && next.v ? next.v : ['ㅣ'];
  const head = GLIDE[g + base[0]] || base[0];
  return [head, ...base.slice(1)];
}

function transWord(raw) {
  const ts = tokenize(prep(raw));
  const sylls = [];   // { cho, jung, jong }
  const push = (cho, vowels) => { for (let i = 0; i < vowels.length; i++) sylls.push({ cho: i ? 'ㅇ' : cho, jung: vowels[i], jong: '' }); };

  for (let i = 0; i < ts.length; i++) {
    const t = ts[i];
    if (t.v) { push('ㅇ', t.v); continue; }
    if (t.g) { const v = glide(t.g, ts[i + 1]); if (ts[i + 1] && ts[i + 1].v) i++; push('ㅇ', v); continue; }
    const info = CONS[t.c];
    const nx = ts[i + 1];
    if (nx && nx.v) { push(info.jamo, nx.v); i++; continue; }
    if (nx && nx.g) { const v = glide(nx.g, ts[i + 2]); if (ts[i + 2] && ts[i + 2].v) i++; i++; push(info.jamo, v); continue; }
    // 뒤에 모음이 없다 — 받침이 되거나 제 글자를 갖는다
    const last = sylls[sylls.length - 1];
    if (info.coda && last && !last.jong) { last.jong = info.coda; continue; }
    push(info.jamo, [info.fill]);
  }
  return sylls.map((s) => compose(s.cho, s.jung, s.jong)).join('');
}

/** 이름 한 줄을 한글로. 공백·하이픈은 그대로 둔다. */
export function toHangul(name) {
  return String(name || '')
    .split(/([^A-Za-z]+)/)
    .map((part) => (/[A-Za-z]/.test(part) ? transWord(part) : part))
    .join('');
}
