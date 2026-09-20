#!/usr/bin/env node
/**
 * 붙여넣기로 역대 당첨번호 넣기 — 공식 사이트가 막혔을 때의 우회로.
 *
 *   node scripts/lotto/lotto-import.mjs 붙여넣기.txt            (맛보기 — 안 저장함)
 *   node scripts/lotto/lotto-import.mjs 붙여넣기.txt --apply     (진짜 저장)
 *
 * 어느 사이트에서 복사했든 상관없다. 줄마다 숫자를 훑어
 * "오름차순 6개(1~45) + 보너스 1개" 꼴을 찾고, 그 앞의 숫자를 회차로 본다.
 * HTML을 통째로 붙여넣어도 태그는 걷어낸다.
 *
 * ⚠️ 1순위는 언제나 동행복권 공식 자료(lotto-history.mjs)다.
 *    이건 공식이 막혔을 때만 쓴다. 이미 공식으로 받아 둔 회차와 값이 다르면
 *    덮어쓰지 않고 '어긋남'으로 보고한다 — 어느 쪽이 맞는지는 사람이 판단할 일이다.
 */
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.join(process.cwd(), 'data', 'lotto', '역대당첨번호.json');
const pad = (n) => String(n).padStart(2, '0');

const argv = process.argv.slice(2);
const apply = argv.includes('--apply');
const file = argv.find((a) => !a.startsWith('--'));

if (!file) {
  console.error('사용법: node scripts/lotto/lotto-import.mjs <붙여넣은파일> [--apply]');
  console.error('');
  console.error('  1. 사이트의 표를 마우스로 긁어 복사합니다.');
  console.error('  2. 메모장에 붙여넣고 파일로 저장합니다 (예: 붙여넣기.txt).');
  console.error('  3. 이 명령을 돌립니다. --apply 없이 먼저 돌려 확인하세요.');
  console.error('');
  process.exit(1);
}
if (!fs.existsSync(file)) {
  console.error(`❌ 파일이 없습니다: ${file}`);
  console.error('   파일 이름과 위치를 다시 확인해 주세요.\n');
  process.exit(1);
}

const raw = fs.readFileSync(file, 'utf8');
/**
 * HTML이면 태그를 걷어낸다.
 * ⚠️ 모든 태그를 줄바꿈으로 바꾸면 <td> 하나마다 줄이 쪼개져 한 줄에 숫자가 하나만 남는다
 *    (실제로 겪었다). 줄이 끝나는 태그만 줄바꿈으로 하고, 나머지는 띄어쓰기로 바꾼다.
 */
function HTML벗기기(html) {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<\/(tr|div|p|li|h[1-6]|table|tbody|thead)\s*>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ');
}

const text = /<\w+[\s>]/.test(raw) ? HTML벗기기(raw) : raw;

/**
 * 줄에서 당첨번호와 헷갈릴 숫자를 먼저 걷어낸다.
 * ⚠️ 이게 없으면 날짜의 '일'이 당첨번호 앞에 붙는다 —
 *    "2026.09.05  7 11 12 29 33 44" 가 "05 07 11 12 29 33"으로 읽혔다(실제로 겪은 버그).
 */
function 군더더기제거(line) {
  return line
    // 날짜: 2026.09.12 / 2026-09-12 / 2026/09/12 / 2026년 9월 12일
    .replace(/\d{4}\s*[.\-/]\s*\d{1,2}\s*[.\-/]\s*\d{1,2}/g, ' ')
    .replace(/\d{4}\s*년\s*\d{1,2}\s*월\s*\d{1,2}\s*일?/g, ' ')
    // 금액처럼 세 자리마다 쉼표가 찍힌 수: 2,141,234,567
    .replace(/\d{1,3}(?:,\d{3})+/g, ' ');
}

/** 한 줄에서 "오름차순 6개 + 보너스" 꼴을 찾는다. 오름차순을 요구해 날짜·금액에 덜 속는다. */
function 뽑기(line) {
  const 회차후보 = (line.match(/\d+/g) || [])[0];
  const nums = (군더더기제거(line).match(/\d+/g) || []).map(Number);
  if (nums.length < 8) return null;   // 회차 + 6개 + 보너스 = 최소 8개
  for (let i = 1; i + 6 < nums.length; i++) {
    const six = nums.slice(i, i + 6);
    if (six.some((n) => n < 1 || n > 45)) continue;
    let 오름차순 = true;
    for (let k = 1; k < 6; k++) if (six[k] <= six[k - 1]) { 오름차순 = false; break; }
    if (!오름차순) continue;
    const bonus = nums[i + 6];
    if (bonus < 1 || bonus > 45 || six.includes(bonus)) continue;
    // 🚨 쪽번호(1 2 3 4 5 6 7 8 9 10)나 번호 고르기 칸(1 2 … 45)이 "당첨번호"로 읽히는 것을 막는다.
    //    여섯 수가 전부 연속이면(2 3 4 5 6 7) 당첨번호가 아니라 그런 목록이다 — 역대에 그런 회차는 없다.
    if (six[5] - six[0] === 5) continue;
    const 회차 = Number(회차후보);
    if (!Number.isInteger(회차) || 회차 < 1 || 회차 > 9999) continue;
    // 뒤에서 또 다른 꼴이 잡히면 애매한 줄이다. 조용히 넘기지 않고 세어 둔다.
    let 애매 = false;
    for (let j = i + 1; j + 6 < nums.length; j++) {
      const s2 = nums.slice(j, j + 6);
      if (s2.some((n) => n < 1 || n > 45)) continue;
      let asc = true;
      for (let k = 1; k < 6; k++) if (s2[k] <= s2[k - 1]) { asc = false; break; }
      const b2 = nums[j + 6];
      if (asc && b2 >= 1 && b2 <= 45 && !s2.includes(b2)) { 애매 = true; break; }
    }
    return { 회차, 번호: six, 보너스: bonus, 애매 };
  }
  return null;
}

const 찾은것 = [];
const 건너뜀 = [];
for (const line of text.split(/\r?\n/)) {
  if (!/\d/.test(line)) continue;
  const r = 뽑기(line);
  if (r) 찾은것.push(r);
  else if ((line.match(/\d+/g) || []).length >= 8) 건너뜀.push(line.trim().slice(0, 60));
}

if (찾은것.length === 0) {
  console.error('\n❌ 당첨번호로 보이는 줄을 하나도 못 찾았습니다.\n');
  console.error('   한 줄에 [회차] [번호 6개 오름차순] [보너스] 가 다 있어야 합니다.');
  console.error('   표를 복사할 때 머리글만 잡혔거나, 줄이 뭉개졌을 수 있어요.');
  console.error('   파일 앞부분 몇 줄을 저에게 보여 주시면 봐 드릴게요.\n');
  process.exit(1);
}

// 같은 회차가 여러 번 나오면 첫 번째를 쓰되, 값이 다르면 세어 둔다 — 조용히 넘기지 않는다.
const 정리 = new Map();
const 충돌 = [];
for (const r of 찾은것) {
  const 기존 = 정리.get(r.회차);
  if (!기존) { 정리.set(r.회차, r); continue; }
  if (기존.번호.join(',') !== r.번호.join(',') || 기존.보너스 !== r.보너스) 충돌.push(r.회차);
}
const 회차목록 = [...정리.keys()].sort((a, b) => a - b);

// ── 기존 자료와 대조 ─────────────────────────────────────────
const db = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : { 받은날: null, 회차: {} };
db.회차 ||= {};
const 새것 = [], 같음 = [], 어긋남 = [];
for (const 회 of 회차목록) {
  const r = 정리.get(회);
  const 기존 = db.회차[String(회)];
  if (!기존) { 새것.push(회); continue; }
  const 같은가 = 기존.번호.join(',') === r.번호.join(',') && Number(기존.보너스) === r.보너스;
  (같은가 ? 같음 : 어긋남).push(회);
}

// ── 보여주기 ─────────────────────────────────────────────────
const 보기 = (회) => {
  const r = 정리.get(회);
  return `  ${String(회).padStart(4)}회   ${r.번호.map(pad).join('  ')}   + ${pad(r.보너스)}`;
};

console.log(`\n${'═'.repeat(58)}`);
console.log(`  ${apply ? '붙여넣기 반영' : '붙여넣기 맛보기 — 아직 저장하지 않습니다'}`);
console.log(`${'═'.repeat(58)}`);
console.log(`  파일: ${file}`);
console.log(`  읽어낸 회차: ${정리.size}개  (${회차목록[0]}회 ~ ${회차목록[회차목록.length - 1]}회)`);
if (건너뜀.length) console.log(`  건너뛴 줄: ${건너뜀.length}줄 (숫자는 있지만 당첨번호 꼴이 아님)`);
if (충돌.length) {
  console.log(`  ⚠️ 같은 회차가 다른 값으로 두 번 이상 나온 것: ${충돌.length}개 (예: ${[...new Set(충돌)].slice(0, 6).join(', ')}회)`);
  console.log('    → 첫 번째 것을 썼습니다. 그 회차는 사이트 표와 눈으로 맞춰 보세요.');
}
const 애매수 = [...정리.values()].filter((r) => r.애매).length;
if (애매수) {
  console.log(`  ⚠️ 읽는 방법이 둘 이상인 줄: ${애매수}줄`);
  console.log('    → 그 줄은 숫자가 너무 많습니다. 아래 예시가 표와 맞는지 꼭 눈으로 보세요.');
}
console.log(`${'─'.repeat(58)}`);
console.log('  맨 앞 3줄');
회차목록.slice(0, 3).forEach((회) => console.log(보기(회)));
console.log('  맨 뒤 3줄');
회차목록.slice(-3).forEach((회) => console.log(보기(회)));
console.log(`${'─'.repeat(58)}`);
console.log(`  새로 들어갈 회차 : ${새것.length}개`);
console.log(`  이미 있고 같음   : ${같음.length}개`);
console.log(`  이미 있는데 다름 : ${어긋남.length}개`);

// 빠진 회차 알려 주기 — 표를 한 쪽만 긁었을 때 바로 드러난다.
const 빠짐 = [];
for (let 회 = 회차목록[0]; 회 <= 회차목록[회차목록.length - 1]; 회++) if (!정리.has(회)) 빠짐.push(회);
if (빠짐.length) {
  console.log(`  중간에 빠진 회차 : ${빠짐.length}개 (예: ${빠짐.slice(0, 8).join(', ')}${빠짐.length > 8 ? ' …' : ''})`);
  console.log('    → 표가 여러 쪽으로 나뉘어 있으면 쪽마다 복사해 다시 돌리면 채워집니다.');
}

if (어긋남.length) {
  console.log(`${'─'.repeat(58)}`);
  console.log('  ⚠️ 이미 있는 값과 어긋나는 회차가 있습니다. 덮어쓰지 않습니다.');
  for (const 회 of 어긋남.slice(0, 5)) {
    const 기 = db.회차[String(회)], r = 정리.get(회);
    console.log(`   ${회}회`);
    console.log(`     기존(공식) ${기.번호.map(pad).join(' ')} + ${pad(기.보너스)}`);
    console.log(`     붙여넣기   ${r.번호.map(pad).join(' ')} + ${pad(r.보너스)}`);
  }
  if (어긋남.length > 5) console.log(`   … 외 ${어긋남.length - 5}개`);
  console.log('  → 공식 자료가 이미 있다면 그쪽이 맞습니다. 복사한 표를 다시 확인해 주세요.');
}

console.log(`${'═'.repeat(58)}`);

if (!apply) {
  console.log('\n  아직 아무것도 저장하지 않았습니다. 위 내용이 맞으면 --apply 를 붙여 다시 돌리세요:');
  console.log(`  node scripts/lotto/lotto-import.mjs ${file} --apply\n`);
  process.exit(0);
}

for (const 회 of 새것) {
  const r = 정리.get(회);
  db.회차[String(회)] = { 번호: r.번호, 보너스: r.보너스, 출처: '붙여넣기' };
}
fs.mkdirSync(path.dirname(OUT), { recursive: true });
db.받은날 = new Date().toISOString().slice(0, 10);
db.회차수 = Object.keys(db.회차).length;
fs.writeFileSync(OUT, JSON.stringify(db, null, 1) + '\n', 'utf8');

console.log(`\n✅ ${새것.length}개 회차를 넣었습니다. 전체 ${db.회차수}개.`);
console.log(`   파일: data/lotto/역대당첨번호.json`);
console.log(`\n   다음: node scripts/lotto/lotto-stats.mjs\n`);
