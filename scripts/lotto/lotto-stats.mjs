#!/usr/bin/env node
/**
 * 확률 계산 — 역대 당첨번호를 실제로 따져 본다.
 *
 *   node scripts/lotto/lotto-stats.mjs
 *
 * 두 종류가 섞여 있으니 구분해서 볼 것:
 *   [수학]  조합으로 딱 떨어지는 값. 바뀌지 않는다.
 *   [관측]  역대 자료를 센 값. 다음 회차를 예측하지 못한다.
 *   [검정]  관측된 치우침이 우연 범위인지 따진 것. 이게 이 파일의 핵심이다.
 */
import fs from 'node:fs';
import path from 'node:path';

const FILE = path.join(process.cwd(), 'data', 'lotto', '역대당첨번호.json');
const pad = (n) => String(n).padStart(2, '0');
const 줄 = (c = '─') => console.log(c.repeat(66));
const 제목 = (t) => { console.log(''); 줄('━'); console.log('  ' + t); 줄('━'); };

if (!fs.existsSync(FILE)) {
  console.error('❌ 역대 당첨번호 파일이 없습니다.');
  console.error('   먼저 받아 오세요:  node scripts/lotto/lotto-history.mjs\n');
  process.exit(1);
}

const db = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const 회차들 = Object.keys(db.회차).map(Number).sort((a, b) => a - b);
const draws = 회차들.map((n) => ({ 회: n, ...db.회차[String(n)] }));
const N = draws.length;

if (N < 30) {
  console.error(`❌ 회차가 ${N}개뿐입니다. 통계를 내려면 더 받아야 합니다.`);
  console.error('   node scripts/lotto/lotto-history.mjs\n');
  process.exit(1);
}

// ── [수학] 조합 확률 ─────────────────────────────────────────
const C = (n, r) => { let x = 1; for (let i = 0; i < r; i++) x = x * (n - i) / (i + 1); return Math.round(x); };
const 전체 = C(45, 6);
const 등수경우 = {
  1: C(6, 6) * C(39, 0),
  2: C(6, 5) * 1,
  3: C(6, 5) * C(38, 1),
  4: C(6, 4) * C(39, 2),
  5: C(6, 3) * C(39, 3),
};
const 고정상금 = { 4: '5만원 (고정)', 5: '5천원 (고정)' };

제목('[수학] 한 줄을 샀을 때의 당첨 확률 — 역대 자료와 무관하게 늘 같다');
console.log(`  45개에서 6개를 뽑는 경우의 수 = ${전체.toLocaleString('ko-KR')}가지\n`);
console.log('   등수   맞는 방식            경우의 수        확률');
줄();
const 방식 = { 1: '6개 전부', 2: '5개 + 보너스', 3: '5개', 4: '4개', 5: '3개' };
let 합 = 0;
for (const 등 of [1, 2, 3, 4, 5]) {
  const c = 등수경우[등];
  합 += c;
  console.log(`   ${등}등    ${방식[등].padEnd(18)} ${String(c.toLocaleString('ko-KR')).padStart(10)}     1 / ${Math.round(전체 / c).toLocaleString('ko-KR')}`);
}
줄();
console.log(`   아무 등수라도 당첨   ${String(합.toLocaleString('ko-KR')).padStart(21)}     1 / ${(전체 / 합).toFixed(1)}  (${(100 * 합 / 전체).toFixed(2)}%)`);
console.log(`\n  💡 5,000원(5줄)을 사면 5등이라도 걸릴 확률이 약 ${(100 * (1 - Math.pow(1 - 합 / 전체, 5))).toFixed(1)}%입니다.`);
console.log(`     1등은 5줄을 사도 ${Math.round(전체 / 5).toLocaleString('ko-KR')}분의 1입니다.`);

// ── [수학+자료] 기댓값 ────────────────────────────────────────
제목('[수학+자료] 1,000원을 내면 평균 얼마가 돌아오나');
console.log('  「복권 및 복권기금법」에 따라 판매액의 약 50%가 당첨금으로 돌아갑니다.');
console.log('  나머지는 복권기금(약 42%)과 운영비(약 8%)로 갑니다.');
console.log('  👉 그러니 한 줄 1,000원의 기댓값은 어떤 번호를 고르든 약 500원입니다.\n');

const 판매있음 = draws.filter((d) => Number(d.총판매액) > 0);
if (판매있음.length >= 30) {
  let 판매합 = 0, 일등합 = 0;
  for (const d of 판매있음) {
    판매합 += Number(d.총판매액);
    일등합 += Number(d['1등당첨금'] || 0) * Number(d['1등당첨수'] || 0);
  }
  console.log(`  실제 자료로 1등 배당만 따로 계산 (${판매있음.length}회차):`);
  console.log(`   · 총 판매액   ${(판매합 / 1e12).toFixed(1)}조원`);
  console.log(`   · 1등 지급액  ${(일등합 / 1e12).toFixed(1)}조원  = 판매액의 ${(100 * 일등합 / 판매합).toFixed(1)}%`);
  console.log('     (나머지 2~5등까지 더하면 약 50%가 됩니다)');
} else {
  console.log('  ※ 판매액 자료가 모자라 실제 배당률은 계산하지 않았습니다.');
}
console.log('\n  ⚠️ 그래서 "기댓값이 양수가 되는 회차"를 노리는 전략은 한국 로또에 안 통합니다.');
console.log('     미국 Cash WinFall 은 1등이 안 나오면 상금이 아래 등수로 쏟아지는');
console.log('     구조라 특정 회차에 기댓값이 1장 값을 넘었고, 그래서 MIT 팀이 이겼습니다.');
console.log('     한국 로또에는 그런 구간이 없습니다 — 환급률이 늘 약 50%로 고정입니다.');

// ── [관측] 번호별 출현 ────────────────────────────────────────
const 출현 = new Array(46).fill(0);
const 마지막등장 = new Array(46).fill(null);
for (const d of draws) for (const n of d.번호) { 출현[n]++; 마지막등장[n] = d.회; }

const p = 6 / 45;
const 기대 = N * p;
const 표준편차 = Math.sqrt(N * p * (1 - p));
const z = (n) => (출현[n] - 기대) / 표준편차;

제목(`[관측] 번호별로 몇 번 나왔나 — ${회차들[0]}회 ~ ${회차들[N - 1]}회, 총 ${N}회차`);
console.log(`  한 번호의 기대 출현 = ${기대.toFixed(1)}회, 우연에 의한 흔들림(표준편차) = ±${표준편차.toFixed(1)}회\n`);

const 순위 = [...Array(45).keys()].map((i) => i + 1).sort((a, b) => 출현[b] - 출현[a]);
const 보이기 = (list, label) => {
  console.log(`  ${label}`);
  console.log('     번호   나온 횟수   기대보다   우연 범위?');
  for (const n of list) {
    const diff = 출현[n] - 기대;
    const zz = z(n);
    const 판정 = Math.abs(zz) < 2 ? '예 (평범)' : Math.abs(zz) < 3 ? '조금 튐' : '많이 튐';
    console.log(`      ${pad(n)}      ${String(출현[n]).padStart(4)}회    ${(diff >= 0 ? '+' : '') + diff.toFixed(0).padStart(4)}회    ${판정}  (${zz >= 0 ? '+' : ''}${zz.toFixed(2)}σ)`);
  }
  console.log('');
};
보이기(순위.slice(0, 7), '▲ 가장 많이 나온 번호');
보이기(순위.slice(-7).reverse(), '▼ 가장 적게 나온 번호');

// ── [검정] 그 치우침이 우연인가 ───────────────────────────────
const 튄개수 = [...Array(45).keys()].map((i) => i + 1).filter((n) => Math.abs(z(n)) >= 2).length;
const 우연예상 = 45 * 0.0455;   // |z|>=2 는 약 4.55%
let 카이 = 0;
for (let n = 1; n <= 45; n++) 카이 += Math.pow(출현[n] - 기대, 2) / (기대 * (1 - p));

제목('[검정] ★ 가장 중요한 부분 — 그 치우침은 우연인가?');
console.log('  동전을 100번 던지면 앞면이 딱 50번 나오지 않습니다. 55번도 흔하죠.');
console.log('  로또도 같습니다. "많이 나온 번호"가 있는 것 자체는 당연합니다.');
console.log('  문제는 그 차이가 "우연치고는 너무 큰가"입니다.\n');
console.log(`  · 우연 범위를 벗어난(±2σ) 번호: 실제 ${튄개수}개  /  우연이라도 예상되는 수 약 ${우연예상.toFixed(1)}개`);
console.log(`  · 카이제곱 통계량: ${카이.toFixed(1)}  (자유도 44, 완전 무작위라면 44 근처)\n`);
const 평결 = 튄개수 <= Math.ceil(우연예상 * 2) && 카이 < 65;
if (평결) {
  console.log('  ✅ 판정: 기계가 공정하다는 것과 어긋나지 않습니다.');
  console.log('     즉 "자주 나온 번호"는 우연히 앞선 것뿐이고,');
  console.log('     👉 다음 회차에 더 나올 이유가 없습니다.');
} else {
  console.log('  ⚠️ 판정: 치우침이 우연치고 큽니다. 자료를 다시 확인해 보세요.');
  console.log('     (회차가 적거나 파일이 일부만 받아진 경우가 대부분입니다)');
}
console.log('\n  ※ 그래서 이 도구는 "많이 나온 번호"를 추천의 근거로 삼지 않습니다.');

// ── [관측] 당첨번호의 모양 ────────────────────────────────────
const 합계들 = draws.map((d) => d.번호.reduce((a, b) => a + b, 0)).sort((a, b) => a - b);
const 홀수들 = draws.map((d) => d.번호.filter((n) => n % 2 === 1).length);
const 연속들 = draws.map((d) => { let c = 0; for (let i = 1; i < 6; i++) if (d.번호[i] === d.번호[i - 1] + 1) c++; return c; });
const 몫 = (arr, q) => arr[Math.floor(arr.length * q)];

제목('[관측] 당첨번호 6개는 보통 어떤 모양이었나');
console.log(`  · 여섯 수의 합: 가운데 80%가 ${몫(합계들, 0.1)} ~ ${몫(합계들, 0.9)}  (평균 ${(합계들.reduce((a, b) => a + b, 0) / N).toFixed(0)}, 이론 평균 138)`);
const 홀분포 = [0, 0, 0, 0, 0, 0, 0];
홀수들.forEach((k) => 홀분포[k]++);
console.log(`  · 홀수 개수:  ${홀분포.map((c, i) => `${i}개 ${(100 * c / N).toFixed(0)}%`).join('  ')}`);
console.log(`  · 연속된 번호가 하나도 없던 회차: ${(100 * 연속들.filter((c) => c === 0).length / N).toFixed(0)}%  (즉 ${(100 * 연속들.filter((c) => c > 0).length / N).toFixed(0)}%는 연속이 있었다)`);
console.log('\n  ⚠️ 이건 "이렇게 생긴 조합이 많다"는 뜻이지 "이렇게 고르면 유리하다"가 아닙니다.');
console.log('     합이 138 근처인 조합이 원래 많기 때문에 당첨 조합도 그럴 뿐입니다.');

// ── [검정] 생일 번호 효과 — 진짜로 쓸모 있는 계산 ─────────────
const 유효 = draws.filter((d) => Number(d['1등당첨수']) > 0 && d['1등당첨수'] != null);
if (유효.length >= 50) {
  const 낮음 = [], 높음 = [];
  for (const d of 유효) {
    const 생일칸 = d.번호.filter((n) => n <= 31).length;
    (생일칸 >= 5 ? 낮음 : 생일칸 <= 3 ? 높음 : null)?.push(Number(d['1등당첨수']));
  }
  const 평균 = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  제목('[검정] ★ 진짜로 쓸모 있는 계산 — 생일 번호를 피하면 덜 나눠 갖는가');
  console.log('  많은 사람이 생일로 번호를 고릅니다. 그래서 1~31에 표가 몰립니다.');
  console.log('  당첨 확률은 그대로지만, 1등이 됐을 때 "몇 명과 나눠 갖느냐"는 달라집니다.\n');
  console.log(`  · 당첨번호 6개 중 5개 이상이 1~31이던 회차 (${낮음.length}회): 1등 평균 ${평균(낮음).toFixed(1)}명`);
  console.log(`  · 당첨번호 6개 중 3개 이하가 1~31이던 회차 (${높음.length}회): 1등 평균 ${평균(높음).toFixed(1)}명`);
  const 배수 = 평균(낮음) / 평균(높음);
  console.log('');
  if (배수 > 1.15) {
    console.log(`  ✅ 낮은 번호가 몰린 회차에 당첨자가 약 ${배수.toFixed(2)}배 많았습니다.`);
    console.log('     👉 32~45를 섞으면, 당첨 확률은 그대로지만 당첨 시 몫이 커집니다.');
    console.log('        lotto-pick.mjs 의 --mode spread 가 이걸 합니다.');
  } else {
    console.log(`  ➖ 차이가 ${배수.toFixed(2)}배로 뚜렷하지 않습니다.`);
    console.log('     한국은 자동(기계 무작위) 구매 비중이 높아 효과가 옅어집니다.');
    console.log('     손님 용지도 열 줄 전부 "자 동"이었죠. 그래도 손해는 아닙니다.');
  }
} 

제목('요약');
console.log('  1. 당첨 확률은 어떤 번호를 고르든 똑같습니다.  [수학]');
console.log('  2. "자주 나온 번호"는 우연입니다. 예측력이 없습니다.  [검정]');
console.log('  3. 바꿀 수 있는 건 확률이 아니라 "당첨 시 나눠 갖는 인원"뿐입니다.  [검정]');
console.log('');
console.log('  다음: node scripts/lotto/lotto-pick.mjs');
console.log('');
