// 20판을 사람 수 2~6명으로 늘려 가며 무작위로 돌려 보는 검사.
//
// e2e.mjs 는 "이 버튼을 누르면 이렇게 된다"를 하나씩 확인한다.
// 여기서는 반대로, 실제로 쓰는 것처럼 마구 눌러 보고
// **화면에 보이는 것이 계산과 어긋나는 순간**을 잡는다.
//
//   npm run build && npm run test:sim
//
// 씨앗을 고정하면 같은 순서가 다시 나온다: SIM_SEED=12345 npm run test:sim
// 판 수를 바꾸려면: SIM_GAMES=50 npm run test:sim
// 크로미움이 다른 곳에 있으면: PW_CHROMIUM=/경로/chrome npm run test:sim
//
// 여기 있는 replay()는 앱의 engine.ts를 **일부러 다시 쓴 것**이다.
// 같은 코드를 불러다 쓰면 둘이 같이 틀려도 못 잡는다.

import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 4174;
const BASE = `http://localhost:${PORT}`;
const PHONE = { width: 390, height: 844 };
const LAND = { width: 844, height: 390 };

const GAMES = Number(process.env.SIM_GAMES || 20);
const SEED = Number(process.env.SIM_SEED || 20260808);

/** 씨앗을 주면 늘 같은 순서가 나온다. 버그를 찾으면 그 씨앗으로 다시 재현할 수 있다. */
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const rand = rng(SEED);
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const int = (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1));

const NAMES = ['하윤', '서연', '민준', '지호', '수아', '도윤'];
// 이름 칸은 8자까지다. 긴 이름·한 글자 이름도 섞어서 화면이 깨지는지 본다.
const LONG_NAMES = ['김하윤사랑해', '서', '민준이형아빠', '지호', '수아공주님', '도'];
const PRESETS = ['free', 'uno', 'rummikub', 'sixnimmt', 'halligalli', 'splendor', 'catan'];
const LOW_WINS = new Set(['sixnimmt']);

/* ---------- 앱과 따로 만든 계산기 ---------- */

/** moves: [{kind:'add'|'set', who, value} | {kind:'turn'}] */
function replay(moves, names) {
  const scores = Object.fromEntries(names.map((n) => [n, 0]));
  let turnIndex = 0;
  let round = 1;
  for (const m of moves) {
    if (m.kind === 'turn') {
      turnIndex += 1;
      if (turnIndex >= names.length) {
        turnIndex = 0;
        round += 1;
      }
      continue;
    }
    if (m.kind === 'set') scores[m.who] = m.value;
    else scores[m.who] += m.value;
  }
  return { scores, round, turnIndex };
}

/* ---------- 검사 서버 ---------- */

const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], {
  cwd: ROOT,
  stdio: 'ignore',
  shell: process.platform === 'win32',
});

async function waitForServer() {
  for (let i = 0; i < 80; i++) {
    try {
      const res = await fetch(BASE);
      if (res.ok) return;
    } catch {
      /* 아직 안 떴다 */
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error('preview 서버가 뜨지 않았습니다. 먼저 npm run build 를 하세요.');
}

/* ---------- 찾은 것 모으기 ---------- */

const found = [];
function report(kind, where, message) {
  const key = `${kind}|${message}`;
  const hit = found.find((f) => f.key === key);
  if (hit) {
    hit.count += 1;
    hit.where.add(where);
    return;
  }
  found.push({ key, kind, where: new Set([where]), message, count: 1 });
  console.log(`\n  ${kind === '버그' ? '✗' : '△'} ${where} — ${message}`);
}

async function main() {
  await waitForServer();

  const browser = await chromium.launch(
    process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}
  );
  const page = await browser.newPage({ viewport: PHONE, hasTouch: true });

  let where = '시작';
  // 어디서 멈췄는지 알려면 마지막으로 누른 것을 남겨 둬야 한다
  let lastClick = '';
  const origClick = page.click.bind(page);
  page.click = (sel, opts) => {
    lastClick = sel;
    return origClick(sel, opts);
  };
  page.on('console', (m) => {
    if (m.type() === 'error') report('버그', where, '콘솔 오류: ' + m.text().slice(0, 160));
  });
  page.on('pageerror', (e) => report('버그', where, '화면이 죽었다: ' + e.message.slice(0, 160)));
  page.on('dialog', (d) => d.accept());

  await page.goto(BASE, { waitUntil: 'networkidle' });

  /* ---------- 화면 읽기 ---------- */

  // 화면을 **한 번에** 통째로 읽는다.
  // 나눠 읽으면 그 사이에 결과 화면으로 넘어가서 검사가 헛다리를 짚는다.
  const snapshot = () =>
    page.evaluate(() => ({
      cards: [...document.querySelectorAll('.pcard')].map((c) => ({
        name: c.getAttribute('data-player'),
        score: Number(c.querySelector('.pcard__score').textContent),
        crown: !!c.querySelector('.pcard__crown'),
        turn: c.classList.contains('pcard--turn'),
      })),
      round: document.querySelector('.board__round')
        ? Number(document.querySelector('.board__round').textContent.replace('R', ''))
        : null,
      turn: document.querySelector('.turnbar__name')
        ? document.querySelector('.turnbar__name').textContent.trim()
        : null,
      result: !!document.querySelector('.result'),
      toast: document.querySelector('.toast')?.textContent ?? '',
    }));
  /** 그 자리를 실제로 누르면 무엇이 눌리나. 버튼 위에 뭐가 덮여 있으면 여기서 잡힌다. */
  const whatCovers = (sel) =>
    page.evaluate((s) => {
      const el = document.querySelector(s);
      if (!el) return '없음';
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return '크기가 0';
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      if (cy < 0 || cy > innerHeight || cx < 0 || cx > innerWidth) return '화면 밖';
      const top = document.elementFromPoint(cx, cy);
      if (!top) return '아무것도 없음';
      if (el.contains(top) || top.contains(el)) return null; // 안 가려짐
      const path = [];
      for (let n = top; n && n !== document.body; n = n.parentElement) {
        path.push(n.className ? `${n.tagName.toLowerCase()}.${String(n.className).split(' ')[0]}` : n.tagName.toLowerCase());
        if (path.length > 3) break;
      }
      return path.join(' < ');
    }, sel);

  const boardScores = async () => (await snapshot()).cards;
  const roundOf = async () => (await snapshot()).round;
  const onBoard = async () => (await snapshot()).cards.length > 0;
  const onResult = async () => (await snapshot()).result;

  /* ---------- 한 판 ---------- */

  async function playOne(gameNo, playerCount, presetId) {
    where = `${gameNo}판 ${playerCount}명 ${presetId}`;
    // 세 판에 한 번은 긴 이름·한 글자 이름으로 돌려 본다
    const names = (gameNo % 3 === 0 ? LONG_NAMES : NAMES).slice(0, playerCount);
    const lowWins = LOW_WINS.has(presetId);

    await page.goto(BASE + '#/', { waitUntil: 'domcontentloaded' });
    await page.click('text=방 만들기');
    await page.waitForSelector('.roomcode');
    await page.click(`[data-preset="${presetId}"]`);

    for (let i = 2; i < playerCount; i++) await page.click('text=＋ 자리 늘리기');
    for (let i = 0; i < playerCount; i++) await page.fill(`[data-name-index="${i}"]`, names[i]);

    // 목표 점수 — 절반은 프리셋 기본값, 절반은 낮게 바꿔 빨리 끝나게
    let target = null;
    const chips = await page.$$eval('[data-target]', (els) =>
      els.map((e) => ({ v: Number(e.dataset.target), on: e.getAttribute('aria-pressed') === 'true' }))
    );
    if (rand() < 0.5) {
      const t = pick([10, 30, 50]);
      await page.click(`[data-target="${t}"]`);
      if ((await page.locator(`[data-target="${t}"]`).getAttribute('aria-pressed')) !== 'true') {
        await page.click(`[data-target="${t}"]`);
      }
      target = t;
    } else {
      target = chips.find((c) => c.on)?.v ?? null;
    }

    await page.click('text=시작!');
    await page.waitForSelector('.pcard', { timeout: 5000 });

    /** 앱과 별개로 우리가 들고 있는 조작 목록 */
    const moves = [];
    let ended = false;
    /** 목표에 닿은 사람 수. 이 수가 늘면 앱이 결과 화면으로 넘어간다. */
    let reachedBefore = 0;
    const reachedNow = (scores) =>
      target === null ? 0 : names.filter((n) => scores[n] >= target).length;

    /** 화면이 우리 계산과 맞나. 틀리면 false */
    const check = async (label) => {
      const { scores, round, turnIndex } = replay(moves, names);
      // 목표에 닿으면 앱이 결과로 넘긴다. 한 번에 읽어야
      // 넘어가는 순간을 "카드가 사라졌다"로 잘못 읽지 않는다.
      let snap = await snapshot();
      if (snap.cards.length === 0 && !snap.result) {
        await page.waitForTimeout(80);
        snap = await snapshot();
      }
      // 목표에 닿은 사람이 늘었으면 앱이 곧 결과로 넘어간다.
      // 화면이 바뀔 때까지 기다려 줘야, 사라진 단추를 누르려다 멈추지 않는다.
      const nowReached = reachedNow(scores);
      if (nowReached > reachedBefore) {
        for (let i = 0; i < 20 && !snap.result; i++) {
          await page.waitForTimeout(25);
          snap = await snapshot();
        }
        if (!snap.result) {
          report('버그', where, `누가 목표(${target})에 닿았는데 결과가 안 열린다 — ${label}`);
          return false;
        }
      }
      reachedBefore = nowReached;

      const rows = snap.cards;
      if (rows.length === 0) {
        if (snap.result) {
          if (nowReached === 0) {
            report('버그', where, `아무도 목표(${target})에 안 닿았는데 결과로 넘어갔다 — ${label}`);
            return false;
          }
          ended = true;
          return true;
        }
        report('버그', where, `점수판이 사라졌다 — ${label}`);
        return false;
      }

      if (snap.result) {
        ended = true;
        return true;
      }
      if (rows.length !== playerCount) {
        report('버그', where, `카드가 ${rows.length}장, ${playerCount}장이어야 한다 — ${label}`);
        return false;
      }
      for (const r of rows) {
        if (r.score !== scores[r.name]) {
          report('버그', where, `${r.name} 점수 화면 ${r.score} ≠ 계산 ${scores[r.name]} — ${label}`);
          return false;
        }
      }

      // 왕관 — 다 0점이면 아무도 안 쓴다. 젝스님트는 최저점이 쓴다.
      const vals = rows.map((r) => r.score);
      const allZero = vals.every((v) => v === 0);
      const best = lowWins ? Math.min(...vals) : Math.max(...vals);
      for (const r of rows) {
        const should = !allZero && r.score === best;
        if (r.crown !== should) {
          report(
            '버그',
            where,
            `왕관이 ${r.crown ? '잘못 붙었다' : '빠졌다'} — ${r.name} ${r.score}점, ${
              lowWins ? '낮은 점수 승' : '높은 점수 승'
            } — ${label}`
          );
          return false;
        }
      }

      // 차례
      const marked = rows.filter((r) => r.turn);
      const bar = snap.turn;
      if (marked.length !== 1) {
        report('버그', where, `차례 표시가 ${marked.length}장 — ${label}`);
        return false;
      }
      if (marked[0].name !== names[turnIndex]) {
        report('버그', where, `차례가 카드 "${marked[0].name}" ≠ 계산 "${names[turnIndex]}" — ${label}`);
        return false;
      }
      if (bar !== names[turnIndex]) {
        report('버그', where, `차례 칸이 "${bar}" ≠ 계산 "${names[turnIndex]}" — ${label}`);
        return false;
      }

      // 라운드
      const gotRound = snap.round;
      if (gotRound !== round) {
        report('버그', where, `라운드 화면 ${gotRound} ≠ 계산 ${round} — ${label}`);
        return false;
      }
      return true;
    };

    if (!(await check('시작'))) return;

    const ACTIONS = int(30, 70);
    for (let a = 0; a < ACTIONS && !ended; a++) {
      if (!(await onBoard())) {
        ended = true;
        break;
      }
      const who = pick(names);
      const roll = rand();

      if (roll < 0.3) {
        await page.click(`.pcard[data-player="${who}"] .pcard__btn--plus`);
        moves.push({ kind: 'add', who, value: 1 });
        if (!(await check(`${who} ＋1`))) return;
      } else if (roll < 0.38) {
        await page.click(`.pcard[data-player="${who}"] .pcard__btn--minus`);
        moves.push({ kind: 'add', who, value: -1 });
        if (!(await check(`${who} −1`))) return;
      } else if (roll < 0.56) {
        const mode = rand() < 0.75 ? 'add' : 'sub';
        // 가끔 아주 큰 점수를 넣어 본다 — 숫자가 카드 밖으로 넘치지 않는지
        const value = rand() < 0.1 ? int(1000, 99999) : int(1, 30);
        const sel = `.pcard[data-player="${who}"] .pcard__score`;
        const cover = await whatCovers(sel);
        if (cover) report('버그', where, `${who} 점수 버튼이 "${cover}"에 가려서 안 눌린다`);
        await page.click(sel);
        await page.waitForSelector('.pad__grid');
        if (mode === 'sub') await page.click('.pad__modes >> text=빼기');
        for (const d of String(value)) await page.click(`.pad__key:has-text("${d}") >> nth=0`);
        await page.click(`text=${mode === 'sub' ? '−' : '+'}${value} 넣기`);
        await page.waitForSelector('.pad__grid', { state: 'detached' });
        moves.push({ kind: 'add', who, value: mode === 'sub' ? -value : value });
        if (!(await check(`${who} 숫자판 ${mode === 'sub' ? '−' : '+'}${value}`))) return;
      } else if (roll < 0.63) {
        const value = int(0, 40);
        const sel = `.pcard[data-player="${who}"] .pcard__score`;
        const cover = await whatCovers(sel);
        if (cover) report('버그', where, `${who} 점수 버튼이 "${cover}"에 가려서 안 눌린다`);
        await page.click(sel);
        await page.waitForSelector('.pad__grid');
        await page.click('.pad__modes >> text=바로 설정');
        for (const d of String(value)) await page.click(`.pad__key:has-text("${d}") >> nth=0`);
        await page.click(`text=${value}점으로 정하기`);
        await page.waitForSelector('.pad__grid', { state: 'detached' });
        moves.push({ kind: 'set', who, value });
        if (!(await check(`${who} ${value}점으로 설정`))) return;
      } else if (roll < 0.76) {
        await page.click('text=다음 ▶');
        moves.push({ kind: 'turn' });
        if (!(await check('다음 차례'))) return;
      } else if (roll < 0.86) {
        // 되돌리기 — 우리도 마지막 하나를 뺀다
        await page.click('[aria-label="되돌리기"]');
        await page.waitForTimeout(20);
        if (moves.length === 0) {
          const t = (await snapshot()).toast;
          if (!t.includes('되돌릴 것이 없')) {
            report('불편', where, `되돌릴 게 없는데 안내가 "${t}"`);
          }
        } else {
          moves.pop();
        }
        if (!(await check('되돌리기'))) return;
      } else if (roll < 0.95) {
        // 기록시트에서 가운데 줄 하나 지우기 — 이 앱에서 제일 위험한 기능
        const scoreMoves = moves.filter((m) => m.kind !== 'turn');
        if (scoreMoves.length < 2) continue;
        await page.click('[aria-label="점수 기록"]');
        await page.waitForSelector('.sheet');
        const lines = await page.locator('.log__row').count();
        if (lines !== scoreMoves.length) {
          report('버그', where, `기록시트 줄이 ${lines}개, 넣은 점수는 ${scoreMoves.length}개`);
          await page.click('[aria-label="닫기"]');
          return;
        }
        // 화면은 최신이 위. 위에서 i번째 = 뒤에서 i번째 점수 조작.
        const i = int(0, lines - 1);
        await page.locator('.log__row').nth(i).locator('button').click();
        await page.waitForTimeout(20);
        const targetMove = scoreMoves[scoreMoves.length - 1 - i];
        moves.splice(moves.indexOf(targetMove), 1);
        await page.click('[aria-label="닫기"]');
        await page.waitForSelector('.sheet', { state: 'detached' });
        if (!(await check(`기록시트에서 위 ${i + 1}번째 줄 지우기`))) return;
      } else if (roll < 0.98) {
        await page.setViewportSize(LAND);
        await page.waitForTimeout(40);
        if (!(await page.locator('[aria-label="되돌리기"]').isVisible())) {
          report('불편', where, '가로로 눕히면 되돌리기 버튼이 사라진다');
        }
        await page.setViewportSize(PHONE);
        await page.waitForTimeout(40);
        if (!(await check('가로↔세로'))) return;
      } else {
        // 앱을 껐다 켜기 — 하던 판이 그대로 있어야 한다(스토어 설명에 적어 둔 약속)
        await page.reload({ waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(120);
        if (!(await onBoard())) {
          report('버그', where, '앱을 새로고침하니 하던 판이 사라졌다');
          return;
        }
        if (!(await check('새로고침 뒤'))) return;
      }
    }

    /* ---------- 결과 화면 ---------- */

    if (await onBoard()) await page.click('[aria-label="끝내기"]');
    if (!(await page.waitForSelector('.result', { timeout: 5000 }).catch(() => null))) {
      report('버그', where, '끝내기를 눌러도 결과가 안 열린다');
      return;
    }

    const { scores } = replay(moves, names);
    const rows = await page.$$eval('.rankrow', (els) =>
      els.map((e) => ({
        name: e.querySelector('.rankrow__name').textContent.trim(),
        score: Number(e.querySelector('.rankrow__score').textContent),
        first: e.classList.contains('rankrow--first'),
      }))
    );
    if (rows.length !== playerCount) {
      report('버그', where, `결과가 ${rows.length}명, ${playerCount}명이어야 한다`);
    }
    for (const r of rows) {
      if (r.score !== scores[r.name]) {
        report('버그', where, `결과에서 ${r.name} 점수 ${r.score} ≠ 계산 ${scores[r.name]}`);
      }
    }
    const vals = names.map((n) => scores[n]);
    const best = lowWins ? Math.min(...vals) : Math.max(...vals);
    for (const r of rows) {
      if (r.first !== (r.score === best)) {
        report(
          '버그',
          where,
          `결과 1등이 틀렸다 — ${r.name} ${r.score}점이 ${r.first ? '1등' : '1등 아님'} (${
            lowWins ? '낮은 점수 승' : '높은 점수 승'
          })`
        );
      }
    }
    const winnerText = await page.locator('.result__winner').textContent();
    for (const n of names.filter((n) => scores[n] === best)) {
      if (!winnerText.includes(n)) report('버그', where, `우승자 칸에 ${n}(${scores[n]}점)이 빠졌다`);
    }

    // 절반은 '한 판 더'로 이어서 확인
    if (rand() < 0.4) {
      await page.click('text=🔄 한 판 더');
      if (!(await page.waitForSelector('.pcard', { timeout: 5000 }).catch(() => null))) {
        report('버그', where, '한 판 더를 눌러도 점수판이 안 열린다');
        return;
      }
      for (const r of await boardScores()) {
        if (r.score !== 0) report('버그', where, `한 판 더인데 ${r.name} 점수가 ${r.score}로 남아 있다`);
        if (r.crown) report('버그', where, `한 판 더인데 ${r.name}에게 왕관이 남아 있다`);
      }
      if ((await roundOf()) !== 1) report('버그', where, '한 판 더인데 1R부터 시작하지 않는다');
      await page.click('[aria-label="끝내기"]');
      await page.waitForSelector('.result');
    }

    await page.click('text=저장하고 끝');
    if (!(await page.waitForSelector('text=방 만들기', { timeout: 5000 }).catch(() => null))) {
      report('버그', where, '저장하고 끝을 눌러도 홈으로 안 간다');
    }
  }

  /* ---------- 돌리기 ---------- */

  console.log(`씨앗 ${SEED} · ${GAMES}판\n`);
  let saved = 0;
  for (let g = 1; g <= GAMES; g++) {
    const playerCount = 2 + ((g - 1) % 5);
    const presetId = PRESETS[(g - 1) % PRESETS.length];
    process.stdout.write(`${String(g).padStart(2)}판 ${playerCount}명 ${presetId.padEnd(11)}`);
    const before = found.length;
    try {
      await playOne(g, playerCount, presetId);
      saved += 1;
    } catch (err) {
      if (process.env.SIM_DEBUG) {
        console.log('\n--- 멈춘 자리 ---\n' + err.message.slice(0, 2000));
        await page.screenshot({ path: `sim-fail-${gameNo}.png`, fullPage: true }).catch(() => {});
      }
      report(
        '버그',
        where,
        `검사가 멈췄다(마지막 클릭: ${lastClick}): ` +
          err.message.split('\n').slice(0, 2).join(' / ').slice(0, 200)
      );
    }
    console.log(found.length === before ? ' ✓' : '');
  }

  /* ---------- 기록 화면 ---------- */

  where = '기록';
  await page.goto(BASE + '#/records', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(300);
  const recCount = await page.locator('.record').count();
  if (recCount === 0) {
    report('버그', where, `${saved}판을 저장했는데 기록이 하나도 안 보인다`);
  }
  const winRows = await page.locator('.wins tbody tr').count();
  if (recCount > 0 && winRows === 0) {
    report('버그', where, '지난 게임은 있는데 누적 승수 표가 비어 있다');
  }

  await browser.close();

  /* ---------- 결과 ---------- */

  console.log('\n' + '─'.repeat(64));
  const bugs = found.filter((f) => f.kind === '버그');
  const nits = found.filter((f) => f.kind === '불편');
  if (found.length === 0) {
    console.log(`${GAMES}판 모두 이상 없음 ✓`);
  } else {
    console.log(`버그 ${bugs.length}가지 · 불편 ${nits.length}가지\n`);
    for (const f of found) {
      console.log(`[${f.kind}] ${f.count}번 — ${f.message}`);
      console.log(`        어디서: ${[...f.where].slice(0, 4).join(', ')}`);
    }
  }
  console.log(`\n다시 재현하려면: SIM_SEED=${SEED} npm run test:sim`);

  process.exitCode = bugs.length ? 1 : 0;
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => server.kill());
