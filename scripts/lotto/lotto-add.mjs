#!/usr/bin/env node
/**
 * 로또 번호 수집 — 사 놓은 번호를 회차별로 적어 둔다.
 *
 *   node scripts/lotto/lotto-add.mjs 1242 "08 18 21 26 28 31 / 02 05 13 15 20 34"
 *
 * 게임(줄)은 " / " 로 나눈다. 용지 한 장에 5줄이면 5개를 한 번에 넣으면 된다.
 * 같은 회차에 이미 있는 번호는 건너뛴다 — 두 번 넣어도 안전하다.
 */
import fs from 'node:fs';
import path from 'node:path';

const FILE = path.join(process.cwd(), 'data', 'lotto', '내번호.json');

function load() {
  if (!fs.existsSync(FILE)) return { 회차: {} };
  return JSON.parse(fs.readFileSync(FILE, 'utf8'));
}

function save(db) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(db, null, 2) + '\n', 'utf8');
}

/** "08 18 21 26 28 31" -> [8,18,21,26,28,31]. 쉼표·점도 구분자로 본다. */
function parseGame(raw) {
  const nums = raw.split(/[^0-9]+/).filter(Boolean).map(Number);
  if (nums.length !== 6) throw new Error(`번호가 6개가 아닙니다 (${nums.length}개): "${raw.trim()}"`);
  for (const n of nums) {
    if (!Number.isInteger(n) || n < 1 || n > 45) throw new Error(`1~45 밖의 번호입니다: ${n} ("${raw.trim()}")`);
  }
  if (new Set(nums).size !== 6) throw new Error(`같은 번호가 두 번 나옵니다: "${raw.trim()}"`);
  return nums.sort((a, b) => a - b);
}

const [roundArg, ...rest] = process.argv.slice(2);
const body = rest.join(' ').trim();

// --show [회차]: 장부에 넣어 둔 줄을 보여 주기만 한다.
if (roundArg === '--show') {
  const db = load();
  const 있는 = Object.keys(db.회차 || {}).map(Number).filter(Number.isInteger).sort((a, b) => a - b);
  if (!있는.length) { console.log('\n📒 장부가 비어 있습니다.\n'); process.exit(0); }
  const r = rest[0] ? String(Number(rest[0])) : String(있는[있는.length - 1]);
  const e = db.회차[r];
  if (!e) { console.log(`\n❌ ${r}회차는 장부에 없습니다. 있는 회차: ${있는.join(', ')}\n`); process.exit(1); }
  const pad2 = (n) => String(n).padStart(2, '0');
  console.log(`\n📒 ${r}회차 — ${e.게임.length}줄${e.결과 ? `   (${e.결과})` : ''}`);
  if (e.당첨번호) console.log(`   당첨번호: ${e.당첨번호.번호.map(pad2).join('  ')}  + ${pad2(e.당첨번호.보너스)}`);
  console.log('');
  e.게임.forEach((g, i) => console.log(`   ${String(i + 1).padStart(2)}) ${g.번호.map(pad2).join('  ')}`));
  console.log(`\n   다른 회차: ${있는.join(', ')}\n`);
  process.exit(0);
}

if (!roundArg || !body) {
  console.error('사용법: node scripts/lotto/lotto-add.mjs <회차> "번호 6개 / 번호 6개 / ..."');
  console.error('예시  : node scripts/lotto/lotto-add.mjs 1242 "08 18 21 26 28 31 / 02 05 13 15 20 34"');
  process.exit(1);
}

const round = String(Number(roundArg));
if (!/^\d+$/.test(round) || Number(round) < 1) {
  console.error(`회차가 숫자가 아닙니다: "${roundArg}"`);
  process.exit(1);
}

let games;
try {
  games = body.split('/').map((s) => s.trim()).filter(Boolean).map(parseGame);
} catch (err) {
  console.error('❌ ' + err.message);
  process.exit(1);
}

const db = load();
db.회차 ||= {};
const entry = (db.회차[round] ||= { 게임: [] });
entry.게임 ||= [];

let added = 0;
let skipped = 0;
for (const g of games) {
  const key = g.join(',');
  if (entry.게임.some((x) => x.번호.join(',') === key)) {
    skipped++;
    continue;
  }
  entry.게임.push({ 번호: g, 넣은날: new Date().toISOString().slice(0, 10) });
  added++;
}

save(db);

const pad = (n) => String(n).padStart(2, '0');
console.log(`\n📒 ${round}회차 — 새로 ${added}줄 저장${skipped ? `, 이미 있어서 ${skipped}줄 건너뜀` : ''}`);
console.log(`   지금 ${round}회차에 저장된 줄: 총 ${entry.게임.length}줄\n`);
entry.게임.forEach((g, i) => {
  console.log(`   ${String(i + 1).padStart(2)}) ${g.번호.map(pad).join('  ')}`);
});
console.log(`\n   파일: data/lotto/내번호.json`);
console.log(`   다음: node scripts/lotto/lotto-check.mjs ${round}\n`);
