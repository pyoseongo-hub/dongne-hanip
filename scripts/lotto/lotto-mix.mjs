#!/usr/bin/env node
/**
 * 짬뽕 추천 — 세상에 도는 로또 번호 이론을 한데 모아 교집합으로 번호를 뽑는다.
 *
 *   node scripts/lotto/lotto-mix.mjs                          교집합 방식, 5줄
 *   node scripts/lotto/lotto-mix.mjs --mode 합산 --games 10
 *   node scripts/lotto/lotto-mix.mjs --mode 투표 --seed 1243
 *   node scripts/lotto/lotto-mix.mjs --only 핫넘버,이월수,AC값     고른 이론만
 *   node scripts/lotto/lotto-mix.mjs --skip 콜드넘버              뺄 이론
 *   node scripts/lotto/lotto-mix.mjs --weight 핫넘버=2,이월수=0.5  가중치 조절
 *   node scripts/lotto/lotto-mix.mjs --list                     이론 목록만
 *   node scripts/lotto/lotto-mix.mjs --explain                  번호별 능력치표까지
 *
 * 흐름
 *   ① 번호 이론 — 1~45 번호마다 점수(0~1)를 준다.
 *   ② 결합(--mode) — 교집합(여러 이론에 동시에 뽑힌 번호) · 합산(가중합) · 투표(보르다)로 후보 풀을 만든다.
 *   ③ 풀에서 6개씩 수천 개 조합을 뽑는다(점수 가중 무작위, 씨앗 지원).
 *   ④ 조합 이론 — 6개 조합 전체를 보고 통과/탈락을 매겨 통과 수가 많은 순으로 N줄을 낸다.
 *
 * 이론 목록 (출처)
 *   [번호 · 역대자료 필요]
 *     핫넘버 · 콜드넘버 · 최근가중 · 장기미출현 · 이월수 · 궁합수 · 상극수 · 이웃수   (한국 커뮤니티)
 *     자리별빈도 · 주기성 · 최장미출현갱신                                        (한국 통계 사이트)
 *     마르코프 전이                                                              (확률론)
 *     보너스이월                                                                 (한국 커뮤니티)
 *   [번호 · 자료 없이도 됨]
 *     언파퓰러(생일 효과)  (해외 연구, Cox 등)      용지위치  (이스라엘 로또 용지 연구)
 *     델타시스템           (해외 Delta Lotto)        소수 · 3·5·7배수 · 피보나치  (한국·해외 커뮤니티)
 *   [조합]
 *     AC값 · 총합 · 홀짝비 · 저고비 · 끝수합 · 연속번호 · 동형끝수 · 구간분포 · 색상분포 · 소수개수 ·
 *     3배수개수 · 직전겹침 · 역대1등 · 델타 · 등차등비 · 대칭패턴 · 장부회피 · 최근3회 · 폭 ·
 *     저중고 · 끝수종류 · 쌍수 · 궁합짝 · 용지줄                                  (한국 통계 사이트 · 해외 커뮤니티 · 조합론)
 *
 * 역대 자료(data/lotto/역대당첨번호.json)가 없으면 자료가 필요한 이론은 "자료 없음 — 건너뜀"으로
 * 표시하고 나머지로만 결과를 낸다. 파일이 있으면 전부 켠다.
 */
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { spawnSync } from 'node:child_process';

const HIST = path.join(process.cwd(), 'data', 'lotto', '역대당첨번호.json');
const MINE = path.join(process.cwd(), 'data', 'lotto', '내번호.json');
const pad = (n) => String(n).padStart(2, '0');
const 번호들 = [...Array(45).keys()].map((i) => i + 1);

// ── 입력 ─────────────────────────────────────────────────────
const argv = process.argv.slice(2);
const opt = (name, 기본) => {
  const i = argv.indexOf(name);
  return i === -1 ? 기본 : argv[i + 1];
};
const 모드별칭 = { '교집합': '교집합', 'intersect': '교집합', '합산': '합산', 'sum': '합산', '투표': '투표', 'vote': '투표', 'borda': '투표' };
const modeRaw = String(opt('--mode', '교집합'));
const mode = 모드별칭[modeRaw.toLowerCase()];
const games = Math.max(1, Math.min(20, Number(opt('--games', 5)) || 5));
const seedArg = opt('--seed', null);
const 상위K = Math.max(3, Math.min(45, Number(opt('--top', 15)) || 15));      // 교집합: 이론마다 뽑는 개수
const 풀크기 = Math.max(8, Math.min(30, Number(opt('--pool', 18)) || 18));    // 합산·투표: 풀 크기
const 시도수 = Math.max(200, Math.min(50000, Number(opt('--tries', 4000)) || 4000));
const explain = argv.includes('--explain');
const listOnly = argv.includes('--list');
const onlyArg = opt('--only', null);
const skipArg = opt('--skip', null);
const weightArg = opt('--weight', null);
const roundArg = opt('--round', null);

if (!mode) {
  console.error(`❌ 모르는 방식입니다: "${modeRaw}"`);
  console.error('   쓸 수 있는 것: 교집합 (기본) · 합산 · 투표\n');
  process.exit(1);
}
if (seedArg !== null && !Number.isFinite(Number(seedArg))) {
  console.error('❌ --seed 뒤에는 숫자를 적어 주세요.');
  process.exit(1);
}
if (roundArg !== null && !(Number.isInteger(Number(roundArg)) && Number(roundArg) > 0)) {
  console.error('❌ --round 뒤에는 회차 번호(1 이상의 정수)를 적어 주세요.');
  process.exit(1);
}

// ── 씨앗 있는 난수 (lotto-pick.mjs 와 같은 것) ────────────────
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const seed = seedArg !== null ? Number(seedArg) : (Date.now() ^ (Math.random() * 1e9)) | 0;
const rand = mulberry32(seed);

// ── 공통 도구 ─────────────────────────────────────────────────
const 소수집합 = new Set([2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43]);
const 피보나치집합 = new Set([1, 2, 3, 5, 8, 13, 21, 34]);
const 쌍수집합 = new Set([11, 22, 33, 44]);
const 용지행 = (n) => Math.ceil(n / 7);          // 1~7 (한국 용지: 한 줄에 7칸)
const 용지열 = (n) => ((n - 1) % 7) + 1;         // 1~7
const 구간 = (n) => Math.min(4, Math.floor((n - 1) / 10));   // 0:1-10 1:11-20 2:21-30 3:31-40 4:41-45
const 합 = (g) => g.reduce((a, b) => a + b, 0);
const 끝수합 = (g) => g.reduce((a, b) => a + (b % 10), 0);
const 몫 = (arr, q) => arr[Math.min(arr.length - 1, Math.floor(arr.length * q))];
const 겹침 = (a, bSet) => a.filter((n) => bSet.has(n)).length;
const 기대짝수 = (N) => N * 15 / 990;             // 한 짝(두 번호)이 같은 회차에 나올 기대 횟수 = N × C(6,2)/C(45,2)

/** 1~45 점수를 0~1로 편다. 전부 같으면 0.5. */
function 정규화(raw) {
  const out = new Float64Array(46);
  let lo = Infinity, hi = -Infinity;
  for (const n of 번호들) { lo = Math.min(lo, raw[n]); hi = Math.max(hi, raw[n]); }
  for (const n of 번호들) out[n] = hi > lo ? (raw[n] - lo) / (hi - lo) : 0.5;
  return out;
}

/** AC값: 6개에서 두 수의 차 15개 중 서로 다른 값의 개수 − 5 */
function AC값(g) {
  const 차 = new Set();
  for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) 차.add(Math.abs(g[i] - g[j]));
  return 차.size - 5;
}
function 연속쌍(g) { let c = 0; for (let i = 1; i < 6; i++) if (g[i] === g[i - 1] + 1) c++; return c; }
function 최대연속(g) {
  let 연속 = 1, 최대 = 1;
  for (let i = 1; i < 6; i++) { 연속 = g[i] === g[i - 1] + 1 ? 연속 + 1 : 1; 최대 = Math.max(최대, 연속); }
  return 최대;
}
function 최다끝수(g) {
  const c = new Array(10).fill(0);
  for (const n of g) c[n % 10]++;
  return Math.max(...c);
}
function 구간별개수(g) {
  const c = new Array(5).fill(0);
  for (const n of g) c[구간(n)]++;
  return c;
}

// ── 역대 자료 읽기 ────────────────────────────────────────────
let 역대 = null;      // 없으면 null
let 역대문제 = null;
if (fs.existsSync(HIST)) {
  try {
    const db = JSON.parse(fs.readFileSync(HIST, 'utf8'));
    역대 = 역대분석(db);
    if (역대.N < 2) { 역대 = null; 역대문제 = '회차가 2개도 안 됩니다'; }
  } catch (err) {
    역대 = null;
    역대문제 = `파일을 읽지 못했습니다 (${err.message.split('\n')[0]})`;
  }
}

function 역대분석(db) {
  const 회차 = db && db.회차 && typeof db.회차 === 'object' ? db.회차 : {};
  const draws = [];
  let 버림 = 0;
  for (const k of Object.keys(회차).map(Number).filter(Number.isInteger).sort((a, b) => a - b)) {
    const e = 회차[String(k)];
    const 번호 = Array.isArray(e && e.번호) ? e.번호.map(Number) : null;
    if (!번호 || 번호.length !== 6 || 번호.some((n) => !Number.isInteger(n) || n < 1 || n > 45) || new Set(번호).size !== 6) { 버림++; continue; }
    const 보너스 = Number.isInteger(Number(e.보너스)) && e.보너스 >= 1 && e.보너스 <= 45 ? Number(e.보너스) : null;
    draws.push({ 회: k, 번호: 번호.slice().sort((a, b) => a - b), 보너스 });
  }
  const N = draws.length;
  if (N < 2) return { N, 버림 };
  const 첫회 = draws[0].회, 끝회 = draws[N - 1].회;

  const 출현 = new Array(46).fill(0);
  const 첫등장 = new Array(46).fill(null);
  const 마지막등장 = new Array(46).fill(null);
  const 최장미출현 = new Array(46).fill(0);
  const 최근가중 = new Array(46).fill(0);
  const 동반 = Array.from({ length: 46 }, () => new Array(46).fill(0));
  const 자리 = Array.from({ length: 6 }, () => new Array(46).fill(0));
  const 전이 = Array.from({ length: 46 }, () => new Array(46).fill(0));
  const 반감기 = 50;

  draws.forEach((d, i) => {
    const w = Math.pow(0.5, (끝회 - d.회) / 반감기);
    d.번호.forEach((n, p) => {
      출현[n]++;
      최근가중[n] += w;
      자리[p][n]++;
      if (첫등장[n] === null) { 첫등장[n] = d.회; 최장미출현[n] = d.회 - 첫회; }
      else 최장미출현[n] = Math.max(최장미출현[n], d.회 - 마지막등장[n]);
      마지막등장[n] = d.회;
    });
    for (const a of d.번호) for (const b of d.번호) if (a !== b) 동반[a][b]++;
    if (i > 0) for (const a of draws[i - 1].번호) for (const b of d.번호) 전이[a][b]++;
  });

  const 미출현 = 번호들.map((n) => (마지막등장[n] === null ? 끝회 - 첫회 + 1 : 끝회 - 마지막등장[n]));
  미출현.unshift(0);
  const 평균간격 = 번호들.map((n) => (출현[n] >= 2 ? (마지막등장[n] - 첫등장[n]) / (출현[n] - 1) : N));
  평균간격.unshift(0);

  const 합계들 = draws.map((d) => 합(d.번호)).sort((a, b) => a - b);
  const 끝수합들 = draws.map((d) => 끝수합(d.번호)).sort((a, b) => a - b);
  const 폭들 = draws.map((d) => d.번호[5] - d.번호[0]).sort((a, b) => a - b);
  const 역대키 = new Set(draws.map((d) => d.번호.join(',')));
  const 직전 = draws[N - 1];
  const 직전집합 = new Set(직전.번호);
  const 최근3회 = new Set(draws.slice(-3).flatMap((d) => d.번호));
  const 최근보너스 = draws.slice(-3).reverse().map((d) => d.보너스);   // [직전, 그 전, 그 전전]

  return {
    N, 버림, 첫회, 끝회, draws, 출현, 마지막등장, 최장미출현, 최근가중, 동반, 자리, 전이, 미출현, 평균간격,
    합계범위: [몫(합계들, 0.1), 몫(합계들, 0.9)],
    끝수합범위: [몫(끝수합들, 0.1), 몫(끝수합들, 0.9)],
    폭범위: [몫(폭들, 0.1), 몫(폭들, 0.9)],
    역대키, 직전, 직전집합, 최근3회, 최근보너스, 기대짝: 기대짝수(N),
  };
}

// ── 사용자 장부 (참고만 — 건드리지 않는다) ───────────────────
let 장부회차 = roundArg !== null ? String(Number(roundArg)) : null;
let 장부줄 = new Set();
if (fs.existsSync(MINE)) {
  try {
    const mine = JSON.parse(fs.readFileSync(MINE, 'utf8'));
    const 있는회차 = Object.keys(mine.회차 || {}).map(Number).filter(Number.isInteger);
    if (장부회차 === null && 있는회차.length) 장부회차 = String(Math.max(...있는회차));
    const e = 장부회차 !== null ? (mine.회차 || {})[장부회차] : null;
    for (const g of (e && e.게임) || []) if (Array.isArray(g.번호)) 장부줄.add(g.번호.slice().sort((a, b) => a - b).join(','));
  } catch { /* 장부가 깨져 있어도 추천은 낸다 */ }
}

// ── 이론 등록부 ──────────────────────────────────────────────
// 번호 이론 fn(ctx) → 길이 46 배열(원점수, 클수록 선호). 자동으로 0~1로 편다.
// 조합 이론 fn(g, ctx) → true(통과) / false(탈락).  g 는 오름차순 6개.
const 이론들 = [
  // ── 번호 · 역대자료 필요 ──
  { key: '핫넘버', 약칭: '핫넘', 계열: '번호', 자료필요: true, 기본가중: 1, 출처: '한국 커뮤니티',
    설명: '역대 출현 빈도가 높은 번호일수록 점수',
    fn: (h) => 번호들.map((n) => h.출현[n]) },
  { key: '콜드넘버', 약칭: '콜드', 계열: '번호', 자료필요: true, 기본가중: 1, 출처: '한국 커뮤니티',
    설명: '역대 출현 빈도가 낮은 번호일수록 점수',
    fn: (h) => 번호들.map((n) => -h.출현[n]) },
  { key: '최근가중', 약칭: '최근', 계열: '번호', 자료필요: true, 기본가중: 1, 출처: '한국 통계 사이트',
    설명: '최근 회차일수록 크게 세는 빈도 (지수 감쇠, 반감기 50회)',
    fn: (h) => 번호들.map((n) => h.최근가중[n]) },
  { key: '장기미출현', 약칭: '미출', 계열: '번호', 자료필요: true, 기본가중: 1, 출처: '한국 커뮤니티',
    설명: '마지막 출현 뒤 지난 회차 수가 길수록 점수',
    fn: (h) => 번호들.map((n) => h.미출현[n]) },
  { key: '이월수', 약칭: '이월', 계열: '번호', 자료필요: true, 기본가중: 1, 출처: '한국 커뮤니티',
    설명: '직전 회차 당첨번호(+보너스)에 점수',
    fn: (h) => 번호들.map((n) => (h.직전집합.has(n) ? 1 : n === h.직전.보너스 ? 0.6 : 0)) },
  { key: '궁합수', 약칭: '궁합', 계열: '번호', 자료필요: true, 기본가중: 1, 출처: '한국 커뮤니티',
    설명: '직전 회차 번호들과 역대 동반 출현이 잦은 번호에 점수',
    fn: (h) => 번호들.map((n) => h.직전.번호.reduce((s, m) => s + h.동반[n][m], 0)) },
  { key: '상극수', 약칭: '상극', 계열: '번호', 자료필요: true, 기본가중: 1, 출처: '한국 커뮤니티',
    설명: '직전 회차 번호들과 동반 출현이 기대치보다 드문 번호는 감점',
    fn: (h) => 번호들.map((n) => Math.min(1, h.직전.번호.reduce((s, m) => s + h.동반[n][m], 0) / (6 * h.기대짝))) },
  { key: '이웃수', 약칭: '이웃', 계열: '번호', 자료필요: true, 기본가중: 0.7, 출처: '한국 커뮤니티',
    설명: '직전 회차 번호의 ±1 이웃에 점수',
    fn: (h) => 번호들.map((n) => (h.직전집합.has(n - 1) || h.직전집합.has(n + 1) ? 1 : 0.3)) },
  { key: '자리별빈도', 약칭: '자리', 계열: '번호', 자료필요: true, 기본가중: 1, 출처: '한국 통계 사이트',
    설명: '오름차순 1~6번째 자리마다 잘 나온 번호 (가장 잘 맞는 자리 기준)',
    fn: (h) => 번호들.map((n) => Math.max(...h.자리.map((row) => row[n] / Math.max(1, Math.max(...row))))) },
  { key: '마르코프', 약칭: '마르', 계열: '번호', 자료필요: true, 기본가중: 1, 출처: '확률론 (마르코프 연쇄)',
    설명: '회차 t 번호 → t+1 번호 전이 빈도. 직전 번호들 다음에 잘 온 번호',
    fn: (h) => 번호들.map((n) => h.직전.번호.reduce((s, a) => s + h.전이[a][n], 0)) },
  { key: '주기성', 약칭: '주기', 계열: '번호', 자료필요: true, 기본가중: 1, 출처: '한국 통계 사이트',
    설명: '평균 출현 간격을 재서 "다음 예정" 시점이 가까운 번호',
    fn: (h) => 번호들.map((n) => 1 - Math.min(1, Math.abs(h.미출현[n] - h.평균간격[n]) / Math.max(1, h.평균간격[n]))) },
  { key: '보너스이월', 약칭: '보너', 계열: '번호', 자료필요: true, 기본가중: 0.7, 출처: '한국 커뮤니티',
    설명: '직전 보너스 번호(그 전 회차는 절반씩 줄여서)',
    fn: (h) => 번호들.map((n) => h.최근보너스.reduce((s, b, i) => s + (b === n ? Math.pow(0.5, i) : 0), 0)) },
  { key: '최장미출현갱신', 약칭: '최장', 계열: '번호', 자료필요: true, 기본가중: 1, 출처: '한국 통계 사이트',
    설명: '자기 역대 최장 미출현 기록에 가까워진 번호',
    fn: (h) => 번호들.map((n) => Math.min(1, h.미출현[n] / Math.max(1, h.최장미출현[n]))) },

  // ── 번호 · 자료 없이도 됨 ──
  { key: '언파퓰러', 약칭: '언파', 계열: '번호', 자료필요: false, 기본가중: 1, 출처: '해외 연구 (생일 효과, Cox 등)',
    설명: '32~45 가중, 1~12 감점, 13 소폭 가중',
    fn: () => 번호들.map((n) => (n <= 12 ? 0.2 : n === 13 ? 0.7 : n <= 31 ? 0.5 : 1)) },
  { key: '용지위치', 약칭: '용지', 계열: '번호', 자료필요: false, 기본가중: 1, 출처: '이스라엘 로또 용지 위치 연구',
    설명: '7칸씩 7줄 용지에서 첫 줄·첫 열은 인기, 아래 줄일수록 비인기 자리 가중',
    fn: () => 번호들.map((n) => (용지행(n) - 1) / 6 - (용지열(n) === 1 ? 0.2 : 0) - (용지행(n) === 1 ? 0.1 : 0)) },
  { key: '델타시스템', 약칭: '델타', 계열: '번호', 자료필요: false, 기본가중: 0.5, 출처: '해외 Delta Lotto',
    설명: '인접 차이가 작은 조합이 나오도록 중간대 번호 소폭 가중',
    fn: () => 번호들.map((n) => 1 - 0.4 * Math.abs(n - 23) / 22) },
  { key: '소수', 약칭: '소수', 계열: '번호', 자료필요: false, 기본가중: 0.5, 출처: '한국·해외 커뮤니티',
    설명: '소수(2,3,5,…,43) 소폭 가중',
    fn: () => 번호들.map((n) => (소수집합.has(n) ? 1 : 0.4)) },
  { key: '배수', 약칭: '배수', 계열: '번호', 자료필요: false, 기본가중: 0.5, 출처: '한국 커뮤니티',
    설명: '3·5·7의 배수 소폭 가중 (여러 개의 배수면 더)',
    fn: () => 번호들.map((n) => [3, 5, 7].filter((k) => n % k === 0).length) },
  { key: '피보나치', 약칭: '피보', 계열: '번호', 자료필요: false, 기본가중: 0.3, 출처: '해외 커뮤니티',
    설명: '피보나치 수(1,2,3,5,8,13,21,34) 소폭 가중',
    fn: () => 번호들.map((n) => (피보나치집합.has(n) ? 1 : 0.5)) },

  // ── 조합 ──
  { key: 'AC값', 계열: '조합', 자료필요: false, 기본가중: 1, 출처: '한국 통계 사이트',
    설명: 'AC값(두 수의 차 15개 중 서로 다른 값 − 5) 7 이상',
    fn: (g) => AC값(g) >= 7 },
  { key: '총합', 계열: '조합', 자료필요: false, 기본가중: 1, 출처: '한국 통계 사이트',
    설명: '여섯 수의 합이 역대 가운데 80% 구간 (자료 없으면 100~175)',
    fn: (g, h) => { const [lo, hi] = h ? h.합계범위 : [100, 175]; const s = 합(g); return s >= lo && s <= hi; } },
  { key: '홀짝비', 계열: '조합', 자료필요: false, 기본가중: 1, 출처: '한국 통계 사이트',
    설명: '홀:짝 2:4 · 3:3 · 4:2 만 통과',
    fn: (g) => { const 홀 = g.filter((n) => n % 2 === 1).length; return 홀 >= 2 && 홀 <= 4; } },
  { key: '저고비', 계열: '조합', 자료필요: false, 기본가중: 1, 출처: '한국 통계 사이트',
    설명: '저(1~22):고(23~45) 2:4 · 3:3 · 4:2 만 통과',
    fn: (g) => { const 저 = g.filter((n) => n <= 22).length; return 저 >= 2 && 저 <= 4; } },
  { key: '끝수합', 계열: '조합', 자료필요: false, 기본가중: 1, 출처: '한국 커뮤니티',
    설명: '일의 자리 합이 역대 가운데 80% 구간 (자료 없으면 15~35)',
    fn: (g, h) => { const [lo, hi] = h ? h.끝수합범위 : [15, 35]; const s = 끝수합(g); return s >= lo && s <= hi; } },
  { key: '연속번호', 계열: '조합', 자료필요: false, 기본가중: 1, 출처: '한국 통계 사이트',
    설명: '연속 쌍 최대 1개 (3연속 금지, 연속 쌍 2개 금지)',
    fn: (g) => 연속쌍(g) <= 1 && 최대연속(g) <= 2 },
  { key: '동형끝수', 계열: '조합', 자료필요: false, 기본가중: 1, 출처: '한국 커뮤니티',
    설명: '같은 끝수 3개 이상 금지',
    fn: (g) => 최다끝수(g) <= 2 },
  { key: '구간분포', 계열: '조합', 자료필요: false, 기본가중: 1, 출처: '한국 통계 사이트',
    설명: '10단위 5구간 중 3구간 이상, 한 구간에 4개 이상 금지',
    fn: (g) => { const c = 구간별개수(g); return c.filter((x) => x > 0).length >= 3 && Math.max(...c) <= 3; } },
  { key: '색상분포', 계열: '조합', 자료필요: false, 기본가중: 1, 출처: '한국 커뮤니티 (공 색깔)',
    설명: '노(1-10)·파(11-20)·빨(21-30)·회(31-40)·초(41-45) 중 최소 3색',
    fn: (g) => 구간별개수(g).filter((x) => x > 0).length >= 3 },
  { key: '소수개수', 계열: '조합', 자료필요: false, 기본가중: 1, 출처: '한국 커뮤니티',
    설명: '소수 1~3개',
    fn: (g) => { const c = g.filter((n) => 소수집합.has(n)).length; return c >= 1 && c <= 3; } },
  { key: '3배수개수', 계열: '조합', 자료필요: false, 기본가중: 1, 출처: '한국 커뮤니티',
    설명: '3의 배수 1~3개',
    fn: (g) => { const c = g.filter((n) => n % 3 === 0).length; return c >= 1 && c <= 3; } },
  { key: '직전겹침', 계열: '조합', 자료필요: true, 기본가중: 1, 출처: '한국 커뮤니티 (이월수)',
    설명: '직전 회차 번호와 0~2개 겹칠 것',
    fn: (g, h) => 겹침(g, h.직전집합) <= 2 },
  { key: '역대1등', 계열: '조합', 자료필요: true, 기본가중: 1, 출처: '한국 커뮤니티',
    설명: '역대 1등 조합과 완전 일치 금지, 5개 이상 겹침 금지',
    fn: (g, h) => {
      if (h.역대키.has(g.join(','))) return false;
      const s = new Set(g);
      for (const d of h.draws) { let c = 0; for (const n of d.번호) if (s.has(n)) c++; if (c >= 5) return false; }
      return true;
    } },
  { key: '델타', 계열: '조합', 자료필요: false, 기본가중: 1, 출처: '해외 Delta Lotto',
    설명: '인접 차이(델타) 최대 20 이하, 델타 절반 이상이 1~15, 델타 합 45 이하',
    fn: (g) => {
      const d = g.map((n, i) => (i === 0 ? n : n - g[i - 1]));
      return Math.max(...d) <= 20 && d.filter((x) => x <= 15).length >= 3 && 합(d) <= 45;
    } },
  { key: '등차등비', 계열: '조합', 자료필요: false, 기본가중: 1, 출처: '한국 커뮤니티',
    설명: '6개가 등차수열·등비수열 꼴이면 탈락',
    fn: (g) => {
      const 등차 = g.every((n, i) => i === 0 || n - g[i - 1] === g[1] - g[0]);
      const 등비 = g[0] > 0 && g.every((n, i) => i === 0 || n * g[0] === g[i - 1] * g[1]);
      return !등차 && !등비;
    } },
  { key: '대칭패턴', 계열: '조합', 자료필요: false, 기본가중: 1, 출처: '한국 커뮤니티',
    설명: '같은 십의 자리·같은 끝수·용지 한 줄·23 기준 대칭 같은 눈에 띄는 꼴 탈락',
    fn: (g) => {
      if (new Set(g.map((n) => Math.floor(n / 10))).size === 1) return false;
      if (new Set(g.map((n) => n % 10)).size === 1) return false;
      if (new Set(g.map(용지행)).size === 1 || new Set(g.map(용지열)).size === 1) return false;
      if (g.every((n, i) => n + g[5 - i] === 46)) return false;
      return true;
    } },
  { key: '장부회피', 계열: '조합', 자료필요: false, 기본가중: 1, 출처: '이 저장소 (내번호.json)',
    설명: '장부에 이번 회차로 이미 넣어 둔 줄과 같으면 탈락 (--round 로 회차 지정)',
    fn: (g) => !장부줄.has(g.join(',')) },
  { key: '최근3회', 계열: '조합', 자료필요: true, 기본가중: 1, 출처: '한국 커뮤니티',
    설명: '최근 3회차에 나온 번호를 1~3개 포함',
    fn: (g, h) => { const c = 겹침(g, h.최근3회); return c >= 1 && c <= 3; } },
  { key: '폭', 계열: '조합', 자료필요: false, 기본가중: 1, 출처: '한국 커뮤니티',
    설명: '최대−최소 폭이 역대 가운데 80% 구간 (자료 없으면 20~40)',
    fn: (g, h) => { const [lo, hi] = h ? h.폭범위 : [20, 40]; const s = g[5] - g[0]; return s >= lo && s <= hi; } },
  { key: '저중고', 계열: '조합', 자료필요: false, 기본가중: 1, 출처: '해외 커뮤니티 (low-mid-high)',
    설명: '1~15 · 16~30 · 31~45 세 구간에 각각 1개 이상',
    fn: (g) => g.some((n) => n <= 15) && g.some((n) => n >= 16 && n <= 30) && g.some((n) => n >= 31) },
  { key: '끝수종류', 계열: '조합', 자료필요: false, 기본가중: 1, 출처: '한국 커뮤니티',
    설명: '서로 다른 끝수가 4가지 이상',
    fn: (g) => new Set(g.map((n) => n % 10)).size >= 4 },
  { key: '쌍수', 계열: '조합', 자료필요: false, 기본가중: 1, 출처: '한국 커뮤니티',
    설명: '쌍수(11·22·33·44) 최대 1개',
    fn: (g) => g.filter((n) => 쌍수집합.has(n)).length <= 1 },
  { key: '궁합짝', 계열: '조합', 자료필요: true, 기본가중: 1, 출처: '한국 커뮤니티',
    설명: '여섯 수가 이루는 15짝의 역대 동반 출현 합이 기대치 이상',
    fn: (g, h) => {
      let s = 0;
      for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) s += h.동반[g[i]][g[j]];
      return s >= 15 * h.기대짝;
    } },
  { key: '용지줄', 계열: '조합', 자료필요: false, 기본가중: 1, 출처: '이스라엘 로또 용지 위치 연구',
    설명: '용지의 같은 가로줄·같은 세로줄에 4개 이상 금지',
    fn: (g) => {
      const 행 = new Array(8).fill(0), 열 = new Array(8).fill(0);
      for (const n of g) { 행[용지행(n)]++; 열[용지열(n)]++; }
      return Math.max(...행) <= 3 && Math.max(...열) <= 3;
    } },
];

const 키목록 = 이론들.map((t) => t.key);
/** 화면 폭: 한글·전각은 2칸, 나머지는 1칸 (표를 맞추기 위해) */
const 표시폭 = (s) => [...String(s)].reduce((w, ch) => w + (/[ᄀ-ᇿ　-〿가-힯＀-￯]/.test(ch) ? 2 : 1), 0);
const 맞춤 = (s, w) => String(s) + ' '.repeat(Math.max(0, w - 표시폭(s)));
const 이름찾기 = (s) => {
  const q = String(s).trim();
  return 이론들.find((t) => t.key === q || t.약칭 === q);
};

// ── --list ───────────────────────────────────────────────────
if (listOnly) {
  console.log(`\n${'═'.repeat(100)}`);
  console.log(`  짬뽕 추천에 들어 있는 이론 ${이론들.length}개 — 번호 이론 ${이론들.filter((t) => t.계열 === '번호').length}개 · 조합 이론 ${이론들.filter((t) => t.계열 === '조합').length}개`);
  console.log(`${'═'.repeat(100)}`);
  console.log(`   번호  계열  ${맞춤('이름', 16)} 자료  가중  ${맞춤('출처', 30)} 설명`);
  console.log(`${'─'.repeat(100)}`);
  이론들.forEach((t, i) => {
    console.log(`   ${String(i + 1).padStart(2)}    ${t.계열}  ${맞춤(t.key, 16)} ${t.자료필요 ? '역대' : ' - '}   ${String(t.기본가중).padStart(3)}   ${맞춤(t.출처, 30)} ${t.설명}`);
  });
  console.log(`${'─'.repeat(100)}`);
  console.log('  --only 이름,이름 / --skip 이름 / --weight 이름=배수 에 위 "이름"을 쓴다.');
  console.log('  "역대" 표시는 data/lotto/역대당첨번호.json 이 있어야 켜진다.\n');
  process.exit(0);
}

// ── 이론 고르기 (--only / --skip / --weight) ──────────────────
function 목록파싱(raw, 무엇) {
  if (raw === null || raw === undefined) return null;
  const out = [];
  for (const s of String(raw).split(',').map((x) => x.trim()).filter(Boolean)) {
    const t = 이름찾기(s);
    if (!t) {
      console.error(`❌ ${무엇}에 모르는 이론 이름이 있습니다: "${s}"`);
      console.error(`   쓸 수 있는 이름: ${키목록.join(' · ')}`);
      console.error('   (node scripts/lotto/lotto-mix.mjs --list 로 설명을 볼 수 있습니다)\n');
      process.exit(1);
    }
    out.push(t.key);
  }
  return out;
}
const only = 목록파싱(onlyArg, '--only');
const skip = 목록파싱(skipArg, '--skip') || [];
const 가중치 = {};
for (const t of 이론들) 가중치[t.key] = t.기본가중;
if (weightArg !== null) {
  for (const s of String(weightArg).split(',').map((x) => x.trim()).filter(Boolean)) {
    const [이름, 값] = s.split('=');
    const t = 이름찾기(이름);
    const w = Number(값);
    if (!t || !Number.isFinite(w) || w < 0) {
      console.error(`❌ --weight 는 "이름=배수" 꼴로 적어 주세요 (예: 핫넘버=2,이월수=0.5). 문제: "${s}"`);
      process.exit(1);
    }
    가중치[t.key] = w;
  }
}

const 켠이론 = [];       // 실제로 도는 것
const 건너뜀 = [];       // 자료가 없어서
const 뺀이론 = [];       // 사용자가 --only/--skip 으로
for (const t of 이론들) {
  if ((only && !only.includes(t.key)) || skip.includes(t.key) || 가중치[t.key] === 0) { 뺀이론.push(t); continue; }
  if (t.자료필요 && !역대) { 건너뜀.push(t); continue; }
  켠이론.push(t);
}
const 번호이론 = 켠이론.filter((t) => t.계열 === '번호');
const 조합이론 = 켠이론.filter((t) => t.계열 === '조합');

// ── ① 번호 점수표 ────────────────────────────────────────────
const 점수표 = {};                 // key → Float64Array(46), 0~1
for (const t of 번호이론) {
  const raw = t.fn(역대);
  raw.unshift(0);                  // 1~45 를 인덱스 그대로 쓰기 위해 0번 자리를 채운다
  점수표[t.key] = 정규화(raw);
}

// ── ② 결합 → 후보 풀 ─────────────────────────────────────────
const 합산점수 = new Float64Array(46);
for (const t of 번호이론) for (const n of 번호들) 합산점수[n] += 가중치[t.key] * 점수표[t.key][n];

const 순위비교 = (t) => (a, b) => 점수표[t.key][b] - 점수표[t.key][a] || a - b;
const 든횟수 = new Float64Array(46);          // 교집합: 몇 개 이론의 상위 K에 들었나 (가중)
const 든이론 = Array.from({ length: 46 }, () => []);
const 보르다 = new Float64Array(46);          // 투표
for (const t of 번호이론) {
  const 순서 = 번호들.slice().sort(순위비교(t));
  순서.forEach((n, r) => {
    if (r < 상위K) { 든횟수[n] += 가중치[t.key]; 든이론[n].push(t.약칭); }
    보르다[n] += 가중치[t.key] * (44 - r);
  });
}

let 풀 = [];              // [{ n, 무게, 표시 }]
let 풀설명 = '';
if (번호이론.length === 0) {
  풀 = 번호들.map((n) => ({ n, 무게: 1, 표시: '' }));
  풀설명 = '켜진 번호 이론이 없어 1~45 전부를 같은 무게로';
} else if (mode === '교집합') {
  const 순서 = 번호들.slice().sort((a, b) => 든횟수[b] - 든횟수[a] || 합산점수[b] - 합산점수[a] || a - b);
  const 문턱후보 = [...new Set(순서.map((n) => 든횟수[n]))].sort((a, b) => b - a);
  let 문턱 = 문턱후보[문턱후보.length - 1];
  for (const t of 문턱후보) { if (순서.filter((n) => 든횟수[n] >= t).length >= 12) { 문턱 = t; break; } }
  let 뽑힘 = 순서.filter((n) => 든횟수[n] >= 문턱);
  if (뽑힘.length > 20) 뽑힘 = 뽑힘.slice(0, 20);
  풀 = 뽑힘.map((n) => ({ n, 무게: Math.max(0.5, 든횟수[n]) + 0.1 * 합산점수[n], 표시: `${Number(든횟수[n].toFixed(1))}` }));
  풀설명 = `이론마다 상위 ${상위K}개를 뽑아 ${Number(문턱.toFixed(1))}개 이론 이상에 든 번호 (괄호: 든 이론 수)`;
} else if (mode === '합산') {
  const 순서 = 번호들.slice().sort((a, b) => 합산점수[b] - 합산점수[a] || a - b).slice(0, 풀크기);
  풀 = 순서.map((n) => ({ n, 무게: Math.max(0.05, 합산점수[n]), 표시: 합산점수[n].toFixed(1) }));
  풀설명 = `정규화 점수의 가중합 상위 ${풀크기}개 (괄호: 합산 점수)`;
} else {
  const 순서 = 번호들.slice().sort((a, b) => 보르다[b] - 보르다[a] || a - b).slice(0, 풀크기);
  풀 = 순서.map((n) => ({ n, 무게: Math.max(1, 보르다[n]), 표시: String(Math.round(보르다[n])) }));
  풀설명 = `보르다 카운트(순위 점수) 상위 ${풀크기}개 (괄호: 득표)`;
}
풀.sort((a, b) => a.n - b.n);

// ── ③ 풀에서 조합 만들기 (점수 가중 무작위) ───────────────────
// 풀 밖 번호도 작은 무게(풀 전체의 1/4)로 섞는다 — 조합 이론(총합·저고비 등)이 풀만으로는
// 안 맞을 때 채워 넣기 위해서다. 순위는 풀 무게 합이 큰 줄이 앞서므로 풀 번호가 우선이다.
const 풀집합 = new Set(풀.map((p) => p.n));
const 바깥 = 번호들.filter((n) => !풀집합.has(n));
const 풀무게합 = 풀.reduce((s, p) => s + p.무게, 0);
const 합산최대 = Math.max(1e-9, ...번호들.map((m) => 합산점수[m]));
const 바깥원점 = 바깥.map((n) => 0.5 + 합산점수[n] / 합산최대);
const 바깥원점합 = 바깥원점.reduce((s, x) => s + x, 0);
const 뽑을거리 = [
  ...풀.map((p) => ({ n: p.n, 무게: p.무게 })),
  ...바깥.map((n, i) => ({ n, 무게: (풀무게합 * 0.25) * 바깥원점[i] / 바깥원점합 })),
];

function 한줄() {
  const 남은 = 뽑을거리.map((p) => p.n);
  const w = 뽑을거리.map((p) => p.무게);
  const 고른것 = [];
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

const 후보 = [];
const 본것 = new Set();
for (let 시도 = 0; 시도 < 시도수; 시도++) {
  const g = 한줄();
  const key = g.join(',');
  if (본것.has(key)) continue;
  본것.add(key);
  후보.push(g);
}

// ── ④ 조합 이론으로 점수 매기기 ──────────────────────────────
const 조합총가중 = 조합이론.reduce((s, t) => s + 가중치[t.key], 0);
const 풀무게 = new Float64Array(46);
for (const p of 풀) 풀무게[p.n] = p.무게;

const 평가 = 후보.map((g, i) => {
  const 통과 = [], 실패 = [];
  let 가중통과 = 0;
  for (const t of 조합이론) {
    if (t.fn(g, 역대)) { 통과.push(t.key); 가중통과 += 가중치[t.key]; }
    else 실패.push(t.key);
  }
  return { g, 통과, 실패, 가중통과, 번호점수: g.reduce((s, n) => s + 풀무게[n], 0), 순번: i };
});
평가.sort((a, b) => b.가중통과 - a.가중통과 || b.번호점수 - a.번호점수 || a.순번 - b.순번);

// 상위부터 고르되 서로 너무 닮은 줄(4개 이상 겹침)은 피한다. 못 채우면 기준을 늦춘다.
let 고른줄 = [];
for (const 허용겹침 of [3, 4, 5, 6]) {
  고른줄 = [];
  for (const e of 평가) {
    const s = new Set(e.g);
    if (고른줄.some((x) => 겹침(x.g, s) > 허용겹침)) continue;
    고른줄.push(e);
    if (고른줄.length >= games) break;
  }
  if (고른줄.length >= games) break;
}

// ── 보여주기 ─────────────────────────────────────────────────
const 선 = (c = '─') => console.log(c.repeat(70));
console.log('');
선('═');
console.log(`  짬뽕 추천 — ${mode} 방식 · 이론 ${켠이론.length}개 켬${건너뜀.length ? ` (자료 없음 ${건너뜀.length}개 건너뜀)` : ''}${뺀이론.length ? ` (뺀 것 ${뺀이론.length}개)` : ''}`);
선('═');
if (역대) {
  console.log(`  역대 자료: ${역대.N}회 (${역대.첫회}회~${역대.끝회}회)${역대.버림 ? ` · 모양이 이상해 뺀 회차 ${역대.버림}개` : ''}   씨앗 ${seed}`);
  console.log(`  직전 ${역대.끝회}회: ${역대.직전.번호.map(pad).join(' ')} + 보너스 ${역대.직전.보너스 === null ? '-' : pad(역대.직전.보너스)}`);
} else {
  console.log(`  역대 자료: 없음${역대문제 ? ` (${역대문제})` : ''} — 자료 없이 되는 이론만 켰습니다   씨앗 ${seed}`);
  console.log('  역대 자료를 넣으려면: node scripts/lotto/lotto-import.mjs 붙여넣기.txt --apply');
}
if (건너뜀.length) console.log(`  자료 없음 — 건너뜀: ${건너뜀.map((t) => t.key).join(' · ')}`);
if (only) console.log(`  --only 로 고른 이론: ${only.join(' · ')}`);
else if (뺀이론.length) console.log(`  뺀 이론: ${뺀이론.map((t) => t.key).join(' · ')}`);
console.log(`  장부 회피: ${장부회차 ? `${장부회차}회차 ${장부줄.size}줄` : '장부에 회차가 없어 건너뜀'}`);
선();
console.log(`  후보 풀 (${풀.length}개) — ${풀설명}`);
{
  const 조각 = 풀.map((p) => (p.표시 ? `${pad(p.n)}(${p.표시})` : pad(p.n)));
  let 줄 = '  ';
  for (const c of 조각) {
    if (줄.length + c.length + 1 > 70) { console.log(줄); 줄 = '  '; }
    줄 += c + ' ';
  }
  if (줄.trim()) console.log(줄);
}
console.log(`  만든 조합 ${후보.length}개를 조합 이론 ${조합이론.length}개로 걸렀습니다. (풀 밖 번호도 작은 무게로 섞임 → "풀밖 n")`);
선();
고른줄.forEach((e, i) => {
  const g = e.g;
  const 홀 = g.filter((n) => n % 2 === 1).length;
  const 저 = g.filter((n) => n <= 22).length;
  const 풀밖 = g.filter((n) => !풀집합.has(n)).length;
  console.log(`  ${String.fromCharCode(65 + i)})  ${g.map(pad).join('  ')}   통과 ${String(e.통과.length).padStart(2)}/${조합이론.length}   AC ${AC값(g)} · 합 ${합(g)} · 홀${홀}짝${6 - 홀} · 저${저}고${6 - 저} · 끝수합 ${끝수합(g)}${풀밖 ? ` · 풀밖 ${풀밖}` : ''}`);
  if (explain) {
    console.log(`        통과: ${e.통과.join(' · ') || '-'}`);
    console.log(`        실패: ${e.실패.join(' · ') || '-'}`);
    console.log(`        번호 능력치(풀 무게 합): ${e.번호점수.toFixed(2)}`);
  }
});
if (고른줄.length < games) console.log(`  (풀이 작아 서로 다른 줄을 ${고른줄.length}개까지만 만들었습니다 — --pool 이나 --top 을 키워 보세요)`);
선();

if (explain && 번호이론.length) {
  console.log('  번호별 능력치표 (이론마다 0~100, 오른쪽 끝은 가중합 · 교집합에 든 이론 수)');
  const 머리 = '  번호 ' + 번호이론.map((t) => t.약칭.padStart(4)).join(' ') + '   합산  든수';
  console.log(머리);
  for (const n of 번호들) {
    const 칸 = 번호이론.map((t) => String(Math.round(100 * 점수표[t.key][n])).padStart(4)).join(' ');
    console.log(`   ${pad(n)}  ${칸}   ${합산점수[n].toFixed(1).padStart(5)}  ${String(Number(든횟수[n].toFixed(1))).padStart(4)}`);
  }
  console.log('  약칭: ' + 번호이론.map((t) => `${t.약칭}=${t.key}`).join(' · '));
  선();
}

const 줄문자열 = 고른줄.map((e) => e.g.map(pad).join(' ')).join(' / ');
// 저장할 회차: --round > 역대 마지막 회차 + 1 (다음 추첨) > 장부 최신 회차
const 저장회차 = roundArg !== null ? String(Number(roundArg))
  : 역대 ? String(역대.끝회 + 1)
  : 장부회차;
const 묻기 = argv.includes('--ask');
const 바로저장 = argv.includes('--save');

function 장부에넣기() {
  if (!저장회차) {
    console.log('  ❌ 몇 회차에 넣을지 모르겠습니다. --round 1243 처럼 회차를 적어 주세요.');
    return;
  }
  const r = spawnSync(process.execPath, [path.join(process.cwd(), 'scripts', 'lotto', 'lotto-add.mjs'), 저장회차, 줄문자열], { stdio: 'inherit' });
  if (r.status !== 0) console.log('  ❌ 장부에 넣다가 문제가 생겼습니다. 위 메시지를 보세요.');
}

if (바로저장) {
  장부에넣기();
} else if (묻기) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  rl.question(`  이 ${고른줄.length}줄을 ${저장회차 ?? '?'}회차 장부에 넣을까요?  y 누르고 Enter = 넣기 / 그냥 Enter = 안 넣기 : `, (답) => {
    rl.close();
    if (/^y/i.test(답.trim())) {
      장부에넣기();
      console.log(`  💾 넣었습니다. 살 때 이 번호를 그대로 적으세요. 토요일에 「당첨확인」을 더블클릭하면 맞춰 봅니다.`);
    } else {
      console.log('  넣지 않았습니다. 다시 뽑으려면 창을 닫고 또 더블클릭하세요.');
    }
    console.log('  ※ 잃어도 괜찮은 돈으로만.');
    console.log('');
  });
} else {
  console.log('  이 줄들을 장부에 넣으려면:');
  console.log(`  node scripts/lotto/lotto-add.mjs ${저장회차 ?? '<회차>'} "${줄문자열}"`);
  console.log('  ※ 잃어도 괜찮은 돈으로만.');
  console.log('');
}
