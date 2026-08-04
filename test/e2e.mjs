// 브라우저로 한 판을 끝까지 해 보는 검사. 서버는 이 스크립트가 직접 띄운다.
//
//   npx playwright install chromium   (처음 한 번)
//   npm run test:e2e
//
// 크로미움이 다른 곳에 있으면: PW_CHROMIUM=/경로/chrome npm run test:e2e

import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = process.env.PORT || 3100;
const BASE = `http://localhost:${PORT}`;

/* ---------- 서버 띄우기 ---------- */

const server = spawn(process.execPath, [path.join(ROOT, 'server', 'index.js')], {
  env: { ...process.env, PORT: String(PORT) },
  stdio: 'ignore',
});

async function waitForServer() {
  for (let i = 0; i < 50; i++) {
    try {
      const res = await fetch(`${BASE}/healthz`);
      if (res.ok) return;
    } catch {
      /* 아직 안 떴다 */
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('서버가 뜨지 않았습니다');
}

/* ---------- 검사 ---------- */

const errors = [];
let failed = 0;

async function main() {
  await waitForServer();

  const browser = await chromium.launch(
    process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}
  );
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));

  const step = async (label, fn) => {
    try {
      await fn();
      console.log('✓', label);
    } catch (err) {
      failed += 1;
      console.log('✗', label, '—', err.message);
    }
  };

  const totals = () => page.locator('tfoot td[data-total-for]').allTextContents();
  const cells = () => page.locator('.cell-input');

  await page.goto(BASE, { waitUntil: 'networkidle' });

  await step('홈이 열린다', async () => {
    await page.waitForSelector('[data-action="new-game"]');
  });

  await step('게임 이름을 고른다', async () => {
    await page.click('[data-action="new-game"]');
    await page.waitForSelector('#gameName');
    await page.click('.chip[data-name="루미큐브"]');
    if ((await page.getAttribute('.chip[data-name="루미큐브"]', 'aria-pressed')) !== 'true')
      throw new Error('선택 표시가 안 됨');
  });

  await step('플레이어를 3명 넣는다', async () => {
    await page.click('[data-action="add-player"]');
    const inputs = page.locator('[data-player-index]');
    if ((await inputs.count()) !== 3) throw new Error('칸이 3개가 아님');
    await inputs.nth(0).fill('민수');
    await inputs.nth(1).fill('지연');
    await inputs.nth(2).fill('현우');
  });

  await step('같은 이름 둘은 막는다', async () => {
    await page.locator('[data-player-index]').nth(2).fill('민수');
    await page.click('[data-action="start-game"]');
    const toast = await page.textContent('#toast');
    if (!toast.includes('같은 이름')) throw new Error('그냥 통과함: ' + toast);
    await page.locator('[data-player-index]').nth(2).fill('현우');
  });

  await step('게임이 시작된다', async () => {
    await page.click('[data-action="start-game"]');
    await page.waitForSelector('.cell-input');
    if ((await cells().count()) !== 3) throw new Error('1라운드 칸이 3개가 아님');
    if ((await page.textContent('#topTitle')) !== '루미큐브') throw new Error('제목이 다름');
  });

  await step('점수를 넣으면 합계와 순위가 바로 바뀐다', async () => {
    await cells().nth(0).fill('10');
    await cells().nth(1).fill('25');
    await cells().nth(2).fill('-5');
    const t = (await totals()).join(',');
    if (t !== '10,25,-5') throw new Error('합계가 틀림: ' + t);
    const first = await page.locator('#rankBox .rank').first().textContent();
    if (!first.includes('지연')) throw new Error('1위가 틀림: ' + first);
  });

  await step('라운드를 더하면 점수가 쌓인다', async () => {
    await page.click('[data-action="add-round"]');
    await page.waitForFunction(() => document.querySelectorAll('.cell-input').length === 6);
    await cells().nth(3).fill('40');
    await cells().nth(4).fill('1');
    await cells().nth(5).fill('7');
    const t = (await totals()).join(',');
    if (t !== '50,26,2') throw new Error('누적이 틀림: ' + t);
  });

  await step('숫자가 아닌 글자는 걸러진다', async () => {
    await cells().nth(0).fill('ab12');
    if ((await cells().nth(0).inputValue()) !== '12') throw new Error('글자가 남음');
  });

  await step('되돌리기가 된다', async () => {
    await page.click('[data-action="undo"]');
    const v = await cells().nth(0).inputValue();
    if (v !== '10') throw new Error('안 돌아옴: ' + v);
  });

  await step('새로고침해도 점수가 남는다', async () => {
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForSelector('.cell-input');
    const t = (await totals()).join(',');
    if (t !== '50,26,2') throw new Error('사라짐: ' + t);
  });

  await step('라운드를 지우고 되돌린다', async () => {
    page.once('dialog', (d) => d.accept());
    await page.click('[data-action="delete-round"]');
    await page.waitForFunction(() => document.querySelectorAll('.cell-input').length === 3);
    const t = (await totals()).join(',');
    if (t !== '40,1,7') throw new Error('지운 뒤 합계가 틀림: ' + t);
    await page.click('[data-action="undo"]');
    await page.waitForFunction(() => document.querySelectorAll('.cell-input').length === 6);
  });

  await step('이름을 바꾼다', async () => {
    page.once('dialog', (d) => d.accept('민수형'));
    await page.click('[data-action="rename"]');
    if (!(await page.textContent('#rankBox')).includes('민수형')) throw new Error('안 바뀜');
  });

  await step('끝내면 기록으로 넘어간다', async () => {
    page.once('dialog', (d) => d.accept());
    await page.click('[data-action="finish"]');
    await page.waitForSelector('[data-action="delete-history"]');
    const rank = await page.locator('#app .rank').first().textContent();
    if (!rank.includes('민수형') || !rank.includes('50')) throw new Error('기록 순위가 틀림: ' + rank);
  });

  await step('전적이 쌓인다', async () => {
    await page.goto(`${BASE}/#/stats`);
    await page.waitForSelector('.stat-table');
    const row = await page.locator('.stat-table tbody tr').first().textContent();
    if (!row.includes('민수형') || !row.includes('100%')) throw new Error('전적이 틀림: ' + row);
  });

  await step('낮은 점수 승도 제대로 센다', async () => {
    await page.goto(`${BASE}/#/`);
    await page.click('[data-action="new-game"]');
    await page.fill('#gameName', '골프');
    await page.click('[data-action="scoring"][data-value="low"]');
    await page.locator('[data-player-index]').nth(0).fill('가');
    await page.locator('[data-player-index]').nth(1).fill('나');
    await page.click('[data-action="start-game"]');
    await page.waitForSelector('.cell-input');
    await cells().nth(0).fill('30');
    await cells().nth(1).fill('12');
    const first = await page.locator('#rankBox .rank').first().textContent();
    if (!first.includes('나')) throw new Error('1위가 틀림: ' + first);
  });

  await step('전에 같이 한 사람을 다시 부른다', async () => {
    page.once('dialog', (d) => d.accept());
    await page.goto(`${BASE}/#/`);
    await page.click('[data-action="new-game"]');
    await page.waitForSelector('#gameName');
    await page.waitForTimeout(200);
    const known = page.locator('[data-action="add-known"]');
    if ((await known.count()) === 0) throw new Error('목록이 비었음');
    await known.first().click();
    if (!(await page.locator('[data-player-index]').first().inputValue()))
      throw new Error('이름이 안 채워짐');
  });

  await step('게임에 쓴 이름이 사람 목록에 저장된다', async () => {
    await page.goto(`${BASE}/#/people`);
    await page.waitForSelector('.person');
    const names = await page.locator('.person .list-item__title').allTextContents();
    for (const n of ['민수형', '지연', '현우', '가', '나'])
      if (!names.includes(n)) throw new Error(`${n}이(가) 없음: ` + names);
  });

  await step('사람 목록에 전적이 함께 보인다', async () => {
    const row = await page
      .locator('.person', { has: page.getByText('민수형', { exact: true }) })
      .textContent();
    if (!row.includes('1판') || !row.includes('1승')) throw new Error('전적이 안 보임: ' + row);
  });

  await step('이름을 직접 추가한다', async () => {
    await page.fill('#newPersonName', '동생');
    await page.click('[data-action="add-person"]');
    await page.waitForFunction(() =>
      [...document.querySelectorAll('.person .list-item__title')].some((e) => e.textContent === '동생')
    );
    if ((await page.locator('#newPersonName').inputValue()) !== '')
      throw new Error('입력칸이 안 비워짐');
  });

  await step('같은 이름은 두 번 안 들어간다', async () => {
    await page.fill('#newPersonName', ' 동생 ');
    await page.click('[data-action="add-person"]');
    const toast = await page.textContent('#toast');
    if (!toast.includes('이미 있는')) throw new Error('그냥 들어감: ' + toast);
    const count = await page
      .locator('.person .list-item__title')
      .filter({ hasText: /^동생$/ })
      .count();
    if (count !== 1) throw new Error('중복으로 들어감: ' + count);
  });

  await step('이미 있는 이름으로는 못 바꾼다', async () => {
    const row = page.locator('.person', { has: page.getByText('지연', { exact: true }) });
    page.once('dialog', (d) => d.accept('동생'));
    await row.locator('[data-action="rename-person"]').click();
    const toast = await page.textContent('#toast');
    if (!toast.includes('이미 있는')) throw new Error('그냥 바뀜: ' + toast);
    if ((await page.locator('.person', { hasText: '지연' }).count()) === 0)
      throw new Error('옛 이름이 사라짐');
  });

  await step('목록 이름을 바꾸면 지난 기록도 함께 바뀐다', async () => {
    const row = page.locator('.person', { has: page.getByText('민수형', { exact: true }) });
    // 대화상자가 둘 연달아 뜬다(이름 입력 → 기록도 바꿀지). once를 두 번 걸면
    // 둘 다 첫 번째 것에 반응하므로 하나로 받아 순서대로 답한다.
    const asked = [];
    const onDialog = (d) => {
      asked.push(d.message());
      if (d.type() === 'prompt') d.accept('민수형님');
      else d.accept();
    };
    page.on('dialog', onDialog);
    await row.locator('[data-action="rename-person"]').click();
    await page.waitForFunction(() =>
      [...document.querySelectorAll('.person .list-item__title')].some(
        (e) => e.textContent === '민수형님'
      )
    );
    page.off('dialog', onDialog);
    if (!asked.some((m) => m.includes('지난 기록'))) throw new Error('기록도 바꿀지 안 물음');
    await page.goto(`${BASE}/#/stats`);
    await page.waitForSelector('.stat-table');
    const names = await page.locator('.stat-table tbody td:first-child').allTextContents();
    if (names.includes('민수형')) throw new Error('지난 기록에 옛 이름이 남음: ' + names);
    if (!names.includes('민수형님')) throw new Error('바뀐 이름이 전적에 없음: ' + names);
  });

  await step('목록에서 빼도 전적은 남는다', async () => {
    await page.goto(`${BASE}/#/people`);
    const row = page.locator('.person', { has: page.getByText('민수형님', { exact: true }) });
    page.once('dialog', (d) => d.accept());
    await row.locator('[data-action="delete-person"]').click();
    await page.waitForFunction(
      () =>
        ![...document.querySelectorAll('.person .list-item__title')].some(
          (e) => e.textContent === '민수형님'
        )
    );
    await page.goto(`${BASE}/#/stats`);
    await page.waitForSelector('.stat-table');
    const names = await page.locator('.stat-table tbody td:first-child').allTextContents();
    if (!names.includes('민수형님')) throw new Error('전적까지 사라짐: ' + names);
  });

  await step('새 게임 화면에서 저장된 이름을 부른다', async () => {
    await page.goto(`${BASE}/#/`);
    await page.click('[data-action="new-game"]');
    await page.waitForSelector('#gameName');
    const chip = page.locator('[data-action="add-known"][data-name="동생"]');
    if ((await chip.count()) === 0) throw new Error('저장한 이름이 안 보임');
    await chip.click();
    if ((await page.locator('[data-player-index]').first().inputValue()) !== '동생')
      throw new Error('이름이 안 채워짐');
  });

  await step('기록을 지운다', async () => {
    await page.goto(`${BASE}/#/history`);
    await page.click('.list-item');
    page.once('dialog', (d) => d.accept());
    await page.click('[data-action="delete-history"]');
    await page.waitForSelector('.empty');
  });

  await step('이름에 태그를 넣어도 화면이 안 깨진다', async () => {
    page.once('dialog', (d) => d.accept());
    await page.goto(`${BASE}/#/`);
    await page.click('[data-action="new-game"]');
    await page.locator('[data-player-index]').nth(0).fill('<img src=x onerror=alert(1)>');
    await page.locator('[data-player-index]').nth(1).fill('나');
    await page.click('[data-action="start-game"]');
    await page.waitForSelector('.cell-input');
    if ((await page.locator('#app img').count()) !== 0) throw new Error('HTML이 그대로 들어감');
  });

  await step('밝기 전환이 남는다', async () => {
    const before = await page.getAttribute('html', 'data-theme');
    await page.click('#themeBtn');
    const after = await page.getAttribute('html', 'data-theme');
    if (!after || after === before) throw new Error(`안 바뀜: ${before} → ${after}`);
    await page.reload({ waitUntil: 'networkidle' });
    if ((await page.getAttribute('html', 'data-theme')) !== after)
      throw new Error('새로고침 뒤 되돌아감');
  });

  await step('폰 너비에서 가로로 넘치지 않는다', async () => {
    await page.goto(`${BASE}/#/play`);
    await page.waitForSelector('.cell-input');
    const over = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    if (over) throw new Error('가로 스크롤이 생김');
  });

  await step('옛 형식(v1)으로 저장된 기록도 읽는다', async () => {
    await page.evaluate(() => {
      localStorage.setItem(
        'bgs.v1',
        JSON.stringify({
          version: 1,
          theme: null,
          current: null,
          history: [],
          recentPlayers: ['옛사람', '옛친구'],
        })
      );
    });
    await page.goto(`${BASE}/#/people`);
    await page.reload({ waitUntil: 'networkidle' }); // 해시만 바꾸면 문서를 다시 읽지 않는다
    await page.waitForSelector('.person');
    const names = await page.locator('.person .list-item__title').allTextContents();
    if (names.join(',') !== '옛사람,옛친구') throw new Error('옮겨지지 않음: ' + names);
    const version = await page.evaluate(() => window.__scoreboard.store.getState().version);
    if (version !== 2) throw new Error('형식 번호가 안 올라감: ' + version);
  });

  await browser.close();
}

try {
  await main();
} catch (err) {
  console.error('검사를 끝내지 못했습니다:', err.message);
  failed += 1;
} finally {
  server.kill();
}

if (errors.length) {
  console.log('\n콘솔 오류:');
  for (const e of errors) console.log(' -', e);
}
console.log(failed || errors.length ? `\n실패 ${failed}건` : '\n전부 통과');
process.exit(failed || errors.length ? 1 : 0);
