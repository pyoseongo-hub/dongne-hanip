#!/usr/bin/env node
/**
 * 휠링(wheeling / covering design) — 고른 번호들로 "보장"이 붙은 줄 묶음을 만든다.
 *
 *   node scripts/lotto/lotto-wheel.mjs --numbers "3 7 12 19 25 31 38 44"
 *   node scripts/lotto/lotto-wheel.mjs --numbers "…" --if 4 --match 3
 *   node scripts/lotto/lotto-wheel.mjs --numbers "…" --full      (전체 조합)
 *
 * 보장의 뜻: "내가 고른 번호 중 t개가 실제로 뽑히면, 만든 줄 가운데 최소 하나는 m개를 맞힌다."
 *
 * 🚨 이건 당첨 확률을 올리지 않는다. 같은 줄 수를 무작위로 사도 1등 확률은 똑같다.
 *    바뀌는 것은 '흩어짐'이다 — 내 번호가 좀 맞았을 때 아무것도 못 건지는 일을 없앤다.
 *    근거: 휠은 조합론의 covering design 이고, 보장은 이 스크립트가 전수 검사로 확인한다.
 */

const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(n); return i === -1 ? d : argv[i + 1]; };
const pad = (x) => String(x).padStart(2, '0');

const raw = opt('--numbers', null);
const t = Number(opt('--if', 5));      // 내 번호 중 몇 개가 뽑혔을 때
const m = Number(opt('--match', 3));   // 최소 몇 개를 맞히도록 보장할까
const full = argv.includes('--full');

if (!raw) {
  console.error('사용법: node scripts/lotto/lotto-wheel.mjs --numbers "3 7 12 19 25 31 38 44"');
  console.error('');
  console.error('  --numbers  고를 번호 7~14개 (많을수록 줄 수가 확 늘어납니다)');
  console.error('  --if N     내 번호 중 N개가 뽑혔을 때를 가정 (기본 5)');
  console.error('  --match M  그때 최소 M개를 맞히도록 보장 (기본 3 = 5등)');
  console.error('  --full     보장 없이 전체 조합을 다 만듭니다');
  console.error('');
  process.exit(1);
}

const nums = [...new Set(raw.split(/[^0-9]+/).filter(Boolean).map(Number))].sort((a, b) => a - b);
const k = nums.length;

if (nums.some((n) => n < 1 || n > 45)) { console.error('❌ 1~45 밖의 번호가 있습니다.'); process.exit(1); }
if (k < 7) { console.error(`❌ 번호가 ${k}개입니다. 휠링은 7개 이상이어야 뜻이 있습니다 (6개면 그냥 한 줄이에요).`); process.exit(1); }
if (k > 14) { console.error(`❌ 번호가 ${k}개입니다. 계산이 너무 오래 걸려 14개까지만 됩니다.`); process.exit(1); }
if (!Number.isInteger(t) || t < m || t > 6) { console.error('❌ --if 는 --match 이상 6 이하의 정수여야 합니다.'); process.exit(1); }
if (!Number.isInteger(m) || m < 2 || m > 6) { console.error('❌ --match 는 2~6 사이의 정수여야 합니다.'); process.exit(1); }

// ── 조합 만들기 (자리번호 0..k-1 을 비트로 다룬다) ─────────────
function 조합(k, r) {
  const out = [];
  const idx = [];
  (function rec(start) {
    if (idx.length === r) { out.push(idx.slice()); return; }
    for (let i = start; i < k; i++) { idx.push(i); rec(i + 1); idx.pop(); }
  })(0);
  return out;
}
const 비트 = (arr) => arr.reduce((a, i) => a | (1 << i), 0);
const 센다 = (x) => { let c = 0; while (x) { x &= x - 1; c++; } return c; };

const 후보 = 조합(k, 6).map(비트);                 // 살 수 있는 줄
const 과녁 = 조합(k, t).map(비트);                 // "이런 일이 생기면" 의 경우들

let 고른줄;
if (full) {
  고른줄 = 후보.slice();
} else {
  // 탐욕법 covering design: 아직 안 덮인 과녁을 가장 많이 덮는 줄을 하나씩 고른다.
  const 남은과녁 = 과녁.slice();
  const 덮음 = new Uint8Array(과녁.length);
  let 남은수 = 과녁.length;
  고른줄 = [];
  while (남은수 > 0) {
    let 최고 = -1, 최고수 = -1;
    for (let c = 0; c < 후보.length; c++) {
      let 수 = 0;
      const T = 후보[c];
      for (let g = 0; g < 남은과녁.length; g++) {
        if (덮음[g]) continue;
        if (센다(T & 남은과녁[g]) >= m) 수++;
      }
      if (수 > 최고수) { 최고수 = 수; 최고 = c; }
    }
    if (최고수 <= 0) break;                        // 더는 못 덮는다 (있을 수 없지만 방어)
    const T = 후보[최고];
    고른줄.push(T);
    for (let g = 0; g < 남은과녁.length; g++) {
      if (!덮음[g] && 센다(T & 남은과녁[g]) >= m) { 덮음[g] = 1; 남은수--; }
    }
  }
}

// ── 보장 전수 검사 — 주장하지 말고 확인한다 ────────────────────
let 확인됨 = true;
let 못덮은예 = null;
for (const S of 과녁) {
  if (!고른줄.some((T) => 센다(T & S) >= m)) { 확인됨 = false; 못덮은예 = S; break; }
}

// ── 확률 ────────────────────────────────────────────────────
const C = (n, r) => { if (r < 0 || r > n) return 0; let x = 1; for (let i = 0; i < r; i++) x = x * (n - i) / (i + 1); return Math.round(x); };
const 전체 = C(45, 6);
const t개뽑힐확률 = C(k, t) * C(45 - k, 6 - t) / 전체;

// ── 보여주기 ────────────────────────────────────────────────
const 줄s = 고른줄.map((T) => {
  const g = [];
  for (let i = 0; i < k; i++) if (T & (1 << i)) g.push(nums[i]);
  return g;
});

console.log(`\n${'═'.repeat(62)}`);
console.log(`  휠링 — 고른 번호 ${k}개로 ${줄s.length}줄`);
console.log(`${'═'.repeat(62)}`);
console.log(`  고른 번호: ${nums.map(pad).join('  ')}`);
if (full) {
  console.log(`  방식: 전체 조합 (${k}개에서 6개를 뽑는 모든 경우)`);
} else {
  console.log(`  보장: 내 번호 중 ${t}개가 뽑히면, ${줄s.length}줄 중 최소 하나가 ${m}개를 맞힘`);
}
console.log(`  값: ${(줄s.length * 1000).toLocaleString('ko-KR')}원 (${줄s.length}줄 × 1,000원)`);
console.log(`${'─'.repeat(62)}`);
줄s.forEach((g, i) => console.log(`  ${String(i + 1).padStart(3)})  ${g.map(pad).join('  ')}`));
console.log(`${'─'.repeat(62)}`);

if (full) {
  console.log('  ✅ 전체 조합이므로 보장은 자동으로 성립합니다.');
} else if (확인됨) {
  console.log(`  ✅ 보장 확인: ${과녁.length}가지 경우를 전부 검사했고 빠짐이 없습니다.`);
  console.log('     (주장이 아니라 이 스크립트가 방금 하나하나 확인한 것입니다)');
} else {
  console.log('  ❌ 보장이 성립하지 않습니다. 이건 프로그램의 잘못이니 알려 주세요.');
}

console.log(`${'─'.repeat(62)}`);
console.log('  🚨 그런데 이게 확률을 올려 주지는 않습니다.');
console.log(`     · 내 번호 ${k}개 중 ${t}개가 실제로 뽑힐 확률: ${(100 * t개뽑힐확률).toFixed(4)}%  (약 ${Math.round(1 / t개뽑힐확률).toLocaleString('ko-KR')}번에 한 번)`);
console.log(`     · ${줄s.length}줄을 아무렇게나 사도 1등 확률은 1 / ${Math.round(전체 / 줄s.length).toLocaleString('ko-KR')} 로 똑같습니다.`);
console.log('     휠링이 바꾸는 것은 확률이 아니라 결과의 흩어짐입니다 —');
console.log('     "번호는 꽤 맞았는데 한 줄도 못 건졌다"를 없애 주는 것뿐입니다.');
console.log(`${'═'.repeat(62)}`);
console.log('');
console.log('  이 줄들을 장부에 넣으려면 (회차 번호는 바꿔서):');
console.log(`  node scripts/lotto/lotto-add.mjs 1243 "${줄s.map((g) => g.map(pad).join(' ')).join(' / ')}"`);
console.log('');
