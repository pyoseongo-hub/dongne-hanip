#!/usr/bin/env node
/**
 * 당첨번호 비교 — 저장해 둔 내 번호를 그 회차 당첨번호와 맞춰 본다.
 *
 *   node scripts/lotto/lotto-check.mjs 1242
 *   node scripts/lotto/lotto-check.mjs            (가장 최근 회차)
 *   node scripts/lotto/lotto-check.mjs 1242 --winning "1 2 3 4 5 6 + 7"   (손으로 넣기)
 *
 * 기본은 동행복권 공식 자료를 직접 받아 온다. 인터넷이 막힌 곳에서는
 * --winning 으로 손으로 넣으면 된다. 받아 온 당첨번호는 파일에 적어 두므로
 * 두 번째부터는 인터넷 없이도 다시 볼 수 있다.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fetchWinning, 못받음 } from './lib-dhlottery.mjs';

const FILE = path.join(process.cwd(), 'data', 'lotto', '내번호.json');
const HIST = path.join(process.cwd(), 'data', 'lotto', '역대당첨번호.json');

const pad = (n) => String(n).padStart(2, '0');

function load() {
  if (!fs.existsSync(FILE)) {
    console.error('❌ 저장된 번호가 없습니다. 먼저 번호를 넣어 주세요:');
    console.error('   node scripts/lotto/lotto-add.mjs 1242 "08 18 21 26 28 31"');
    process.exit(1);
  }
  return JSON.parse(fs.readFileSync(FILE, 'utf8'));
}

function save(db) {
  fs.writeFileSync(FILE, JSON.stringify(db, null, 2) + '\n', 'utf8');
}

/** "1 2 3 4 5 6 + 7" 또는 "1,2,3,4,5,6,7" -> {번호:[...6개], 보너스:7} */
function parseWinning(raw) {
  const nums = raw.split(/[^0-9]+/).filter(Boolean).map(Number);
  if (nums.length !== 7) throw new Error(`당첨번호는 숫자 7개(당첨 6 + 보너스 1)여야 합니다. 받은 개수: ${nums.length}`);
  for (const n of nums) {
    if (!Number.isInteger(n) || n < 1 || n > 45) throw new Error(`1~45 밖의 번호입니다: ${n}`);
  }
  if (new Set(nums).size !== 7) throw new Error('같은 번호가 두 번 나옵니다.');
  return { 번호: nums.slice(0, 6).sort((a, b) => a - b), 보너스: nums[6] };
}

/** 맞은 개수 -> 등수. 2등은 5개 + 보너스. */
function rank(hit, bonusHit) {
  if (hit === 6) return { 등수: 1, 이름: '🥇 1등' };
  if (hit === 5 && bonusHit) return { 등수: 2, 이름: '🥈 2등 (5개 + 보너스)' };
  if (hit === 5) return { 등수: 3, 이름: '🥉 3등' };
  if (hit === 4) return { 등수: 4, 이름: '🎫 4등 (5만원)' };
  if (hit === 3) return { 등수: 5, 이름: '🎟️  5등 (5천원)' };
  return { 등수: 0, 이름: '  —' };
}

// ── 입력 읽기 ────────────────────────────────────────────────
const argv = process.argv.slice(2);
let manual = null;
const wi = argv.findIndex((a) => a === '--winning' || a === '--수동');
if (wi !== -1) {
  manual = argv[wi + 1];
  if (!manual) {
    console.error('❌ --winning 뒤에 당첨번호를 적어 주세요. 예: --winning "1 2 3 4 5 6 + 7"');
    process.exit(1);
  }
  argv.splice(wi, 2);
}

const db = load();
const rounds = Object.keys(db.회차 || {}).map(Number).sort((a, b) => a - b);
if (rounds.length === 0) {
  console.error('❌ 저장된 회차가 없습니다. 먼저 lotto-add.mjs 로 번호를 넣어 주세요.');
  process.exit(1);
}

const round = argv[0] ? String(Number(argv[0])) : String(rounds[rounds.length - 1]);
const entry = db.회차[round];
if (!entry) {
  console.error(`❌ ${round}회차로 저장해 둔 번호가 없습니다. 저장된 회차: ${rounds.join(', ')}`);
  process.exit(1);
}

// ── 당첨번호 구하기 ──────────────────────────────────────────
let win;
let 출처;
if (manual) {
  try {
    win = parseWinning(manual);
    출처 = '손으로 넣은 값';
  } catch (err) {
    console.error('❌ ' + err.message);
    process.exit(1);
  }
} else if (entry.당첨번호) {
  win = entry.당첨번호;
  출처 = '저장해 둔 값 (전에 받아 둠)';
} else if (fs.existsSync(HIST) && JSON.parse(fs.readFileSync(HIST, 'utf8')).회차?.[round]) {
  // 역대 당첨번호를 이미 받아 뒀으면 인터넷을 다시 부르지 않는다.
  win = JSON.parse(fs.readFileSync(HIST, 'utf8')).회차[round];
  출처 = '역대 당첨번호 파일 (동행복권 공식 자료)';
} else {
  try {
    const 받음 = await fetchWinning(round);
    if (받음 === null) {
      console.error(`\n⏳ ${round}회차는 아직 추첨 전입니다.`);
      console.error('   로또 추첨은 토요일 밤 8시 45분이고, 자료는 9시쯤 올라옵니다.');
      console.error('   그때 같은 명령을 다시 돌리면 됩니다.\n');
      process.exit(0);
    }
    win = 받음;
    출처 = '동행복권 공식 자료';
  } catch (err) {
    console.error(`\n❌ 당첨번호를 못 받았습니다.`);
    console.error(`   이유: ${err.message}`);
    if (err instanceof 못받음 && err.힌트) console.error('\n   ' + err.힌트.split('\n').join('\n   '));
    console.error('');
    console.error('   되는 길은 두 가지입니다.');
    console.error('   1) ⭐ 당첨번호를 손으로 넣기 — 가장 확실합니다. 인터넷이 필요 없습니다:');
    console.error(`      node scripts/lotto/lotto-check.mjs ${round} --winning "1 2 3 4 5 6 + 7"`);
    console.error('      (따옴표 안 숫자만 실제 당첨번호로. 맨 뒤가 보너스입니다)');
    console.error('');
    console.error('   2) 역대 당첨번호를 표에서 복사해 붙여넣기:');
    console.error('      어느 사이트든 당첨번호 표를 긁어 메모장에 붙여넣고 파일로 저장한 뒤');
    console.error('      node scripts/lotto/lotto-import.mjs 붙여넣기.txt');
    console.error('');
    process.exit(1);
  }
}

entry.당첨번호 = win;
save(db);

// ── 비교 ────────────────────────────────────────────────────
const winSet = new Set(win.번호);
const results = entry.게임.map((g, i) => {
  const 맞은번호 = g.번호.filter((n) => winSet.has(n));
  const bonusHit = g.번호.includes(win.보너스);
  return { 줄: i + 1, 번호: g.번호, 맞은번호, bonusHit, ...rank(맞은번호.length, bonusHit) };
});

// ── 보여주기 ────────────────────────────────────────────────
console.log(`\n${'═'.repeat(58)}`);
console.log(`  제 ${round} 회 당첨번호${win.추첨일 ? `  (추첨일 ${win.추첨일})` : ''}`);
console.log(`${'═'.repeat(58)}`);
console.log(`  ${win.번호.map(pad).join('  ')}   +  보너스 ${pad(win.보너스)}`);
console.log(`  출처: ${출처}`);
if (win['1등당첨금']) {
  console.log(`  1등 ${win['1등당첨수']}명 / 1인당 ${Number(win['1등당첨금']).toLocaleString('ko-KR')}원`);
}
console.log(`${'─'.repeat(58)}`);
console.log(`  내 번호 ${results.length}줄 비교 (★ = 맞은 번호, ⊕ = 보너스)`);
console.log(`${'─'.repeat(58)}`);

for (const r of results) {
  const 표시 = r.번호
    .map((n) => {
      if (winSet.has(n)) return `★${pad(n)}`;
      if (n === win.보너스) return `⊕${pad(n)}`;
      return ` ${pad(n)}`;
    })
    .join(' ');
  console.log(`  ${String(r.줄).padStart(2)}) ${표시}   ${String(r.맞은번호.length)}개  ${r.이름}`);
}

console.log(`${'─'.repeat(58)}`);
const 당첨 = results.filter((r) => r.등수 > 0);
if (당첨.length === 0) {
  console.log('  이번엔 당첨된 줄이 없습니다. 다음 주에 또 해요 🍀');
} else {
  const 요약 = {};
  for (const r of 당첨) 요약[r.등수] = (요약[r.등수] || 0) + 1;
  const 말 = Object.keys(요약).sort().map((k) => `${k}등 ${요약[k]}줄`).join(', ');
  console.log(`  🎉 당첨! ${말}`);
  console.log('  ※ 실제 당첨 여부와 금액은 반드시 판매점·동행복권에서 다시 확인하세요.');
}
console.log(`${'═'.repeat(58)}\n`);
