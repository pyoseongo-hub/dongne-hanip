#!/usr/bin/env node
/**
 * 번호 추천 — 다만 "잘 맞는 번호"는 세상에 없다.
 *
 *   node scripts/lotto/lotto-pick.mjs                    무작위 5줄 (기본, 가장 정직)
 *   node scripts/lotto/lotto-pick.mjs --mode spread      덜 나눠 갖는 쪽으로 5줄
 *   node scripts/lotto/lotto-pick.mjs --mode hot --games 3   재미용(역대 자료 필요)
 *   node scripts/lotto/lotto-pick.mjs --seed 1242        같은 씨앗 = 늘 같은 결과
 *
 * 무엇이 근거 있는 조작이고 무엇이 아닌지:
 *   random  균등 무작위.            확률 1/8,145,060. 이보다 나은 건 없다.
 *   spread  32~45를 섞는다.         확률은 그대로. 당첨 시 나눠 갖는 인원이 준다.
 *   hot/cold 많이·적게 나온 번호.   확률 안 바뀜. 재미로만.
 */
import fs from 'node:fs';
import path from 'node:path';

const HIST = path.join(process.cwd(), 'data', 'lotto', '역대당첨번호.json');
const pad = (n) => String(n).padStart(2, '0');

// ── 입력 ─────────────────────────────────────────────────────
const argv = process.argv.slice(2);
const opt = (name, 기본) => {
  const i = argv.indexOf(name);
  return i === -1 ? 기본 : argv[i + 1];
};
const mode = String(opt('--mode', 'random')).toLowerCase();
const games = Math.max(1, Math.min(20, Number(opt('--games', 5)) || 5));
const seedArg = opt('--seed', null);
const 모양다듬기 = !argv.includes('--no-filter');

if (!['random', 'spread', 'hot', 'cold'].includes(mode)) {
  console.error(`❌ 모르는 방식입니다: "${mode}"`);
  console.error('   쓸 수 있는 것: random (기본) · spread · hot · cold\n');
  process.exit(1);
}

// ── 씨앗 있는 난수 (같은 씨앗 = 같은 결과) ────────────────────
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const seed = seedArg !== null ? Number(seedArg) : (Date.now() ^ (Math.random() * 1e9)) | 0;
if (seedArg !== null && !Number.isFinite(Number(seedArg))) {
  console.error('❌ --seed 뒤에는 숫자를 적어 주세요.');
  process.exit(1);
}
const rand = mulberry32(seed);

// ── 가중치 정하기 ────────────────────────────────────────────
let 가중 = new Array(46).fill(1);
let 근거 = '';

if (mode === 'spread') {
  // 생일(1~31)에 표가 몰린다. 특히 1~12는 '월'로도 쓰여 더 몰린다.
  // 확률은 그대로지만, 당첨 시 나눠 갖는 인원이 줄어든다.
  for (let n = 1; n <= 45; n++) 가중[n] = n <= 12 ? 0.55 : n <= 31 ? 0.75 : 1.6;
  근거 = '근거 있음 — 당첨 확률은 그대로, 당첨 시 나눠 갖는 인원을 줄입니다';
} else if (mode === 'hot' || mode === 'cold') {
  if (!fs.existsSync(HIST)) {
    console.error('❌ 역대 당첨번호 파일이 없습니다. hot·cold 는 그 자료가 필요합니다.');
    console.error('   node scripts/lotto/lotto-history.mjs\n');
    process.exit(1);
  }
  const db = JSON.parse(fs.readFileSync(HIST, 'utf8'));
  const 출현 = new Array(46).fill(0);
  let N = 0;
  for (const k of Object.keys(db.회차)) { N++; for (const n of db.회차[k].번호) 출현[n]++; }
  const 기대 = N * 6 / 45;
  for (let n = 1; n <= 45; n++) {
    const 비 = 출현[n] / 기대;
    가중[n] = mode === 'hot' ? Math.pow(비, 3) : Math.pow(1 / 비, 3);
  }
  근거 = '⚠️ 근거 없음 — 재미용입니다. 당첨 확률은 1도 안 바뀝니다';
} else {
  근거 = '가장 정직함 — 45개 공이 실제로 뽑히는 방식과 똑같습니다';
}

// ── 한 줄 뽑기 ───────────────────────────────────────────────
function 한줄() {
  const 남은 = [];
  for (let n = 1; n <= 45; n++) 남은.push(n);
  const 고른것 = [];
  let w = 남은.map((n) => 가중[n]);
  for (let k = 0; k < 6; k++) {
    const 총합 = w.reduce((a, b) => a + b, 0);
    let r = rand() * 총합;
    let i = 0;
    while (i < 남은.length - 1 && (r -= w[i]) > 0) i++;
    고른것.push(남은[i]);
    남은.splice(i, 1);
    w.splice(i, 1);
  }
  return 고른것.sort((a, b) => a - b);
}

/** 사람이 보기에 "있을 법한" 모양인가. 확률과는 무관하다 — 눈에 이상해 보이는 줄만 거른다. */
function 모양이상한가(g) {
  const 합 = g.reduce((a, b) => a + b, 0);
  if (합 < 90 || 합 > 186) return true;                       // 역대 가운데 90% 바깥
  const 홀 = g.filter((n) => n % 2 === 1).length;
  if (홀 === 0 || 홀 === 6) return true;                       // 전부 홀 / 전부 짝
  let 연속 = 1, 최대연속 = 1;
  for (let i = 1; i < 6; i++) {
    연속 = g[i] === g[i - 1] + 1 ? 연속 + 1 : 1;
    최대연속 = Math.max(최대연속, 연속);
  }
  if (최대연속 >= 3) return true;                              // 3연속 이상
  if (mode === 'spread' && g.filter((n) => n >= 32).length < 2) return true;
  return false;
}

const 뽑은줄 = [];
const 본것 = new Set();
let 시도 = 0;
while (뽑은줄.length < games && 시도 < 20000) {
  시도++;
  const g = 한줄();
  const key = g.join(',');
  if (본것.has(key)) continue;
  if (모양다듬기 && 모양이상한가(g)) continue;
  본것.add(key);
  뽑은줄.push(g);
}

if (뽑은줄.length < games) {
  console.error(`❌ 조건이 너무 빡빡해 ${games}줄을 못 만들었습니다 (${뽑은줄.length}줄).`);
  console.error('   --no-filter 를 붙여 모양 다듬기를 끄고 다시 해 보세요.\n');
  process.exit(1);
}

// ── 보여주기 ─────────────────────────────────────────────────
const 이름 = { random: '균등 무작위', spread: '나눠갖기 줄이기', hot: '많이 나온 번호 (재미용)', cold: '적게 나온 번호 (재미용)' };
console.log(`\n${'═'.repeat(60)}`);
console.log(`  추천 번호 ${games}줄 — ${이름[mode]}`);
console.log(`${'═'.repeat(60)}`);
console.log(`  ${근거}`);
console.log(`  씨앗 ${seed}  (같은 값을 --seed 로 주면 이 결과가 그대로 다시 나옵니다)`);
console.log(`${'─'.repeat(60)}`);
뽑은줄.forEach((g, i) => {
  const 합 = g.reduce((a, b) => a + b, 0);
  const 홀 = g.filter((n) => n % 2 === 1).length;
  const 높은 = g.filter((n) => n >= 32).length;
  console.log(`  ${String.fromCharCode(65 + i)})  ${g.map(pad).join('  ')}    합 ${String(합).padStart(3)} · 홀${홀}짝${6 - 홀}${mode === 'spread' ? ` · 32↑ ${높은}개` : ''}`);
});
console.log(`${'─'.repeat(60)}`);
console.log(`  이 ${games}줄 중 하나라도 1등일 확률: 1 / ${Math.round(8145060 / games).toLocaleString('ko-KR')}`);
console.log(`  ${games}줄 중 하나라도 5등 이상일 확률: 약 ${(100 * (1 - Math.pow(1 - 194130 / 8145060, games))).toFixed(1)}%`);
console.log(`${'═'.repeat(60)}`);
console.log('  ⚠️ 어떤 번호를 고르든 1등 확률은 8,145,060분의 1로 같습니다.');
console.log('     이 도구는 확률을 올려 주지 않습니다. 잃어도 괜찮은 돈으로만 사세요.');
console.log('');
console.log(`  이 번호를 장부에 넣으려면 (회차 번호는 바꿔서):`);
console.log(`  node scripts/lotto/lotto-add.mjs 1243 "${뽑은줄.map((g) => g.map(pad).join(' ')).join(' / ')}"`);
console.log('');
