#!/usr/bin/env node
/**
 * 역대 당첨번호 수집 — 1회부터 가장 최근 회차까지 동행복권 공식 자료를 받아 온다.
 *
 *   node scripts/lotto/lotto-history.mjs
 *   node scripts/lotto/lotto-history.mjs --from 1200   (특정 회차부터 다시)
 *
 * 이미 받아 둔 회차는 건너뛴다. 중간에 끊겨도 다시 돌리면 이어서 받는다.
 * 1등 당첨자 수와 당첨금도 같이 받는다 — "생일 번호가 많이 나온 회차는
 * 당첨자가 더 많았나"를 실제 자료로 따져 보기 위해서다(lotto-stats.mjs).
 */
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.join(process.cwd(), 'data', 'lotto', '역대당첨번호.json');
const API = (n) => `https://www.dhlottery.co.kr/common.do?method=getLottoNumber&drwNo=${n}`;
const 동시에 = 5;        // 한 번에 부르는 개수. 너무 올리면 상대 서버에 무례하다.
const 쉬는시간 = 150;    // 묶음 사이에 쉬는 밀리초

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function load() {
  if (!fs.existsSync(OUT)) return { 받은날: null, 회차: {} };
  return JSON.parse(fs.readFileSync(OUT, 'utf8'));
}

function save(db) {
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  db.받은날 = new Date().toISOString().slice(0, 10);
  db.회차수 = Object.keys(db.회차).length;
  fs.writeFileSync(OUT, JSON.stringify(db, null, 1) + '\n', 'utf8');
}

async function fetchRound(n) {
  const res = await fetch(API(n), { headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const d = await res.json();
  if (d.returnValue !== 'success') return null;   // 아직 없는 회차
  return {
    번호: [d.drwtNo1, d.drwtNo2, d.drwtNo3, d.drwtNo4, d.drwtNo5, d.drwtNo6].sort((a, b) => a - b),
    보너스: d.bnusNo,
    추첨일: d.drwNoDate,
    '1등당첨수': d.firstPrzwnerCo,
    '1등당첨금': d.firstWinamnt,
    총판매액: d.totSellamnt,
  };
}

const argv = process.argv.slice(2);
const fi = argv.indexOf('--from');
const db = load();
const 이미있음 = Object.keys(db.회차).map(Number);
let round = fi !== -1 ? Number(argv[fi + 1]) : (이미있음.length ? Math.max(...이미있음) + 1 : 1);

if (!Number.isInteger(round) || round < 1) {
  console.error('❌ --from 뒤에는 1 이상의 회차 번호를 적어 주세요.');
  process.exit(1);
}

console.log(`\n📥 역대 당첨번호 받기 — ${round}회차부터 시작합니다.`);
if (이미있음.length) console.log(`   이미 받아 둔 회차: ${이미있음.length}개 (1 ~ ${Math.max(...이미있음)})`);
console.log(`   ※ 1,000회가 넘으면 몇 분 걸립니다. 창을 닫지 마세요.\n`);

let 새로받음 = 0;
let 끝났나 = false;

try {
  while (!끝났나) {
    const 묶음 = Array.from({ length: 동시에 }, (_, i) => round + i);
    const 결과 = await Promise.all(묶음.map(async (n) => {
      try { return { n, data: await fetchRound(n) }; }
      catch (err) { return { n, err }; }
    }));

    for (const r of 결과) {
      if (r.err) throw new Error(`${r.n}회차를 받다가 멈췄습니다: ${r.err.message}`);
      if (r.data === null) { 끝났나 = true; continue; }
      if (끝났나) continue;              // 없는 회차 뒤는 버린다
      db.회차[String(r.n)] = r.data;
      새로받음++;
    }

    round += 동시에;
    if (새로받음 && 새로받음 % 100 < 동시에) {
      save(db);
      process.stdout.write(`   … ${새로받음}회차 받음 (${round - 1}회까지)\n`);
    }
    if (!끝났나) await sleep(쉬는시간);
  }
} catch (err) {
  save(db);
  console.error(`\n❌ ${err.message}`);
  console.error(`   여기까지 받은 ${Object.keys(db.회차).length}개는 저장했습니다.`);
  console.error(`   인터넷을 확인하고 같은 명령을 다시 돌리면 이어서 받습니다.\n`);
  process.exit(1);
}

save(db);

const 회차들 = Object.keys(db.회차).map(Number).sort((a, b) => a - b);
const 마지막 = db.회차[String(회차들[회차들.length - 1])];
console.log(`\n✅ 다 받았습니다.`);
console.log(`   새로 받은 회차: ${새로받음}개`);
console.log(`   전체: ${회차들.length}개 (${회차들[0]}회 ~ ${회차들[회차들.length - 1]}회)`);
console.log(`   가장 최근 추첨: ${마지막.추첨일}`);
console.log(`   파일: data/lotto/역대당첨번호.json`);
console.log(`\n   다음: node scripts/lotto/lotto-stats.mjs\n`);
