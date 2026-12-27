#!/usr/bin/env node
/**
 * 양자 방식 번호뽑기 — 짬뽕(lotto-mix)과는 완전히 다른 길.
 *
 *   node scripts/lotto/lotto-quantum.mjs            5줄
 *   node scripts/lotto/lotto-quantum.mjs --ask      뽑고 장부에 넣을지 묻기
 *   node scripts/lotto/lotto-quantum.mjs --games 10
 *
 * 1) 번호 45개를 큐비트 45개로 흉내 낸다. 큐비트의 각도 θ 가 뽑힐 확률 sin²θ 를 정한다.
 * 2) 양자 영감 진화 알고리즘(QIEA, Han & Kim 2002): 관측 → 점수 → 좋은 답 쪽으로 각도 회전.
 *    ⚠️ 양자컴퓨터에서 도는 것이 아니라 그 수식을 보통 PC 에서 계산하는 것이다.
 * 3) 마지막 "측정"(번호 확정)에는 ANU 의 진짜 양자 난수를 쓴다. 못 받으면 PC 난수를 쓰고 그렇게 적는다.
 *    키가 있으면  set ANU_QRNG_KEY=키  를 먼저 실행한다.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import readline from 'node:readline';
import { spawnSync } from 'node:child_process';

const HIST = path.join(process.cwd(), 'data', 'lotto', '역대당첨번호.json');
const pad = (n) => String(n).padStart(2, '0');
const 선 = (c = '─') => console.log(c.repeat(62));
const argv = process.argv.slice(2);
const opt = (name, 기본) => { const i = argv.indexOf(name); return i === -1 ? 기본 : argv[i + 1]; };
const games = Math.max(1, Math.min(20, Number(opt('--games', 5)) || 5));

if (!fs.existsSync(HIST)) {
  console.error('❌ 역대 당첨번호 파일(data/lotto/역대당첨번호.json)이 없습니다.');
  console.error('   프로젝트 폴더에서 실행했는지 확인해 주세요.');
  process.exit(1);
}
const db = JSON.parse(fs.readFileSync(HIST, 'utf8'));
const draws = Object.keys(db.회차).map(Number).sort((a, b) => a - b).map((n) => ({ 회: n, 번호: db.회차[n].번호 }));
const 끝회 = draws[draws.length - 1].회;

// ── 이번에 살 회차: 날짜로 센다 (1242회 = 2026-09-19 토 20:45) ──
const 기준 = Date.parse('2026-09-19T20:45:00+09:00');
const 다음회 = 1242 + Math.floor((Date.now() - 기준) / (7 * 24 * 3600 * 1000)) + 1;
const round = String(Number(opt('--round', 다음회)));

// ── 난수 ─────────────────────────────────────────────────────
async function 양자난수(개수) {
  const key = process.env.ANU_QRNG_KEY;
  const url = key
    ? `https://api.quantumnumbers.anu.edu.au?length=${개수}&type=uint16`
    : `https://qrng.anu.edu.au/API/jsonI.php?length=${개수}&type=uint16`;
  try {
    const res = await fetch(url, { headers: key ? { 'x-api-key': key } : {}, signal: AbortSignal.timeout(8000) });
    const j = await res.json();
    if (j.success && Array.isArray(j.data) && j.data.length) return j.data;
  } catch { /* 아래에서 PC 난수로 */ }
  return null;
}
const pc난수 = () => crypto.randomInt(0, 2 ** 32) / 2 ** 32;

// ── 점수: 베이즈 빈도 + 짝 궁합 + 남과 덜 겹치기 ─────────────
const 빈도 = new Array(46).fill(0);
const 짝 = Array.from({ length: 46 }, () => new Array(46).fill(0));
let 총무게 = 0;
for (const d of draws) {
  const w = Math.pow(0.5, (끝회 - d.회) / 200);          // 200회 지나면 절반만 센다
  총무게 += w;
  for (const a of d.번호) {
    빈도[a] += w;
    for (const b of d.번호) if (a !== b) 짝[a][b] += w;
  }
}
const α = 5;                                              // 사전 믿음(모두 같다) 5회분
const 번호점수 = 빈도.map((f, n) => (n ? Math.log((f + α) / (총무게 * 6 / 45 + α)) : 0));
const 짝기대 = 총무게 * (6 * 5) / (45 * 44);
const 짝점수 = 짝.map((행) => 행.map((v) => Math.log((v + α) / (짝기대 + α))));

function 점수(g) {
  let 빈 = 0, 궁 = 0, 연속 = 0;
  for (let i = 0; i < 6; i++) {
    빈 += 번호점수[g[i]];
    for (let j = i + 1; j < 6; j++) 궁 += 짝점수[g[i]][g[j]];
    if (i && g[i] === g[i - 1] + 1) 연속++;
  }
  const 높은 = g.filter((n) => n > 31).length;             // 생일 범위 밖 = 덜 나눠 갖는다
  return 빈 / 6 + 궁 / 15 + 0.05 * Math.min(높은, 3) - 0.05 * Math.max(0, 연속 - 1);
}

/** 확률 p 에 따라 서로 다른 번호 6개를 관측한다. */
function 관측(p, rnd) {
  const w = p.slice();
  const out = [];
  for (let k = 0; k < 6; k++) {
    let 합 = 0;
    for (let n = 1; n <= 45; n++) 합 += w[n];
    let r = rnd() * 합, n = 1;
    while (n < 45 && (r -= w[n]) >= 0) n++;
    while (!w[n]) n--;
    out.push(n);
    w[n] = 0;
  }
  return out.sort((a, b) => a - b);
}

// ── 양자 영감 진화 ───────────────────────────────────────────
function 진화() {
  const θ0 = Math.asin(Math.sqrt(6 / 45));
  const Δ = 0.01 * Math.PI, ε = 0.02;
  const 낮 = Math.asin(Math.sqrt(ε)), 높 = Math.asin(Math.sqrt(1 - ε));
  const 무리 = Array.from({ length: 20 }, () => new Array(46).fill(θ0));
  let 최고 = null, 최고점 = -Infinity;
  for (let 세대 = 0; 세대 < 60; 세대++) {
    const 본 = 무리.map((θ) => 관측(θ.map((t, n) => (n ? Math.sin(t) ** 2 : 0)), pc난수));
    for (const g of 본) { const s = 점수(g); if (s > 최고점) { 최고점 = s; 최고 = g; } }
    무리.forEach((θ, i) => {
      for (let n = 1; n <= 45; n++) {
        const 목표 = 최고.includes(n), 지금 = 본[i].includes(n);
        if (목표 !== 지금) θ[n] = Math.min(높, Math.max(낮, θ[n] + (목표 ? Δ : -Δ)));
      }
    });
  }
  return new Array(46).fill(0).map((_, n) => (n ? 무리.reduce((s, θ) => s + Math.sin(θ[n]) ** 2, 0) / 무리.length : 0));
}

// 서로 다른 8번의 진화를 겹쳐 하나의 "중첩 상태"를 만든다
const 상태 = new Array(46).fill(0);
for (let i = 0; i < 8; i++) 진화().forEach((v, n) => { 상태[n] += v / 8; });

const 받은 = await 양자난수(1024);
let 쓴양자 = 0;
const 측정난수 = () => (받은 && 쓴양자 < 받은.length ? 받은[쓴양자++] / 65536 : pc난수());

const 지난 = new Set(draws.map((d) => d.번호.join(',')));
const 줄 = [];
for (let 시도 = 0; 시도 < 5000 && 줄.length < games; 시도++) {
  const g = 관측(상태, 측정난수);
  if (지난.has(g.join(','))) continue;
  if (줄.some((x) => x.filter((n) => g.includes(n)).length >= (games > 7 ? 5 : 3))) continue;
  줄.push(g);
}

console.log('');
선('═');
console.log(`  ⚛  양자 방식 — ${round}회차용`);
선('═');
console.log(`  자료: 1회~${끝회}회`);
if (Number(round) - 끝회 > 1) console.log(`  ⚠️  자료가 ${Number(round) - 끝회 - 1}회 뒤처져 있습니다 (최신 당첨번호를 못 받은 상태).`);
console.log(받은
  ? `  측정 난수: ANU 진짜 양자 난수 ${쓴양자}개 사용`
  : '  측정 난수: PC 난수 (ANU 양자 난수를 받지 못했습니다)');
선();
console.log('  큐비트 상태 — 확률이 높은 번호 12개');
const 순 = [...Array(45).keys()].map((i) => i + 1).sort((a, b) => 상태[b] - 상태[a]).slice(0, 12);
for (const n of 순) console.log(`   ${pad(n)}  ${'█'.repeat(Math.max(1, Math.round(상태[n] / 상태[순[0]] * 30))).padEnd(30)} ${(100 * 상태[n]).toFixed(1)}%`);
선();
줄.forEach((g, i) => console.log(`  ${String.fromCharCode(65 + i)})  ${g.map(pad).join('  ')}`));
선();

const 문자열 = 줄.map((g) => g.map(pad).join(' ')).join(' / ');
function 넣기() {
  const r = spawnSync(process.execPath, [path.join(process.cwd(), 'scripts', 'lotto', 'lotto-add.mjs'), round, 문자열], { stdio: 'inherit' });
  if (r.status !== 0) console.log('  ❌ 장부에 넣지 못했습니다. 위 메시지를 보세요.');
}
if (argv.includes('--ask')) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  rl.question(`  ${round}회차 장부에 넣을까요?  y + Enter = 넣기 / 그냥 Enter = 안 넣기 : `, (답) => {
    rl.close();
    if (/^y/i.test(답.trim())) 넣기();
    else console.log('  넣지 않았습니다.');
    console.log('  ※ 잃어도 괜찮은 돈으로만.\n');
  });
} else {
  console.log('  ※ 잃어도 괜찮은 돈으로만.\n');
}
