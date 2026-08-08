// 만든 그대로(dist)를 브라우저로 한 판 돌려 보는 검사.
// 안드로이드에 담기는 것과 같은 파일을 검사한다.
//
//   npm run build
//   npx playwright install chromium   (처음 한 번)
//   npm run test:e2e
//
// 크로미움이 다른 곳에 있으면: PW_CHROMIUM=/경로/chrome npm run test:e2e

import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 4173;
const BASE = `http://localhost:${PORT}`;
const PHONE = { width: 390, height: 844 };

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

const errors = [];
let failed = 0;

async function main() {
  await waitForServer();

  const browser = await chromium.launch(
    process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}
  );
  const page = await browser.newPage({ viewport: PHONE, hasTouch: true });
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));
  page.on('dialog', (d) => d.accept());

  const step = async (label, fn) => {
    try {
      await fn();
      console.log('✓', label);
    } catch (err) {
      failed += 1;
      console.log('✗', label, '—', err.message);
    }
  };

  /** 이름으로 카드를 찾아 지금 점수를 읽는다 */
  const scoreOf = async (name) =>
    Number(await page.locator(`.pcard[data-player="${name}"] .pcard__score`).textContent());

  const plus = (name) => page.locator(`.pcard[data-player="${name}"] .pcard__btn--plus`);
  const minus = (name) => page.locator(`.pcard[data-player="${name}"] .pcard__btn--minus`);

  await page.goto(BASE, { waitUntil: 'networkidle' });

  await step('홈이 열린다', async () => {
    await page.waitForSelector('text=같이 점수판');
    if (!(await page.locator('text=방 만들기').isVisible())) throw new Error('방 만들기가 없음');
  });

  await step('코드 참여는 아직 안 된다고 알려 준다', async () => {
    await page.click('text=코드로 참여');
    const toast = await page.locator('.toast').textContent();
    if (!toast.includes('한 폰 모드')) throw new Error('안내가 다름: ' + toast);
  });

  let code = '';
  await step('방을 만들면 코드 4자리가 뜬다', async () => {
    await page.click('text=방 만들기');
    await page.waitForSelector('.roomcode');
    code = (await page.locator('.roomcode').first().textContent()).trim();
    if (!/^\d{4}$/.test(code)) throw new Error('코드가 4자리가 아님: ' + code);
  });

  await step('두 명 미만이면 시작할 수 없다', async () => {
    await page.locator('[data-name-index="0"]').fill('서연');
    await page.click('text=시작!');
    const toast = await page.locator('.toast').textContent();
    if (!toast.includes('두 명')) throw new Error('막지 않음: ' + toast);
  });

  await step('세 명과 목표 30점을 고른다', async () => {
    await page.locator('[data-name-index="1"]').fill('민준');
    await page.click('text=자리 늘리기');
    await page.locator('[data-name-index="2"]').fill('하윤');
    await page.click('[data-target="30"]');
    if ((await page.getAttribute('[data-target="30"]', 'aria-pressed')) !== 'true')
      throw new Error('목표가 안 골라짐');
  });

  await step('시작하면 점수판이 열린다', async () => {
    await page.click('text=시작!');
    await page.waitForSelector('.pcard');
    if ((await page.locator('.pcard').count()) !== 3) throw new Error('카드가 3장이 아님');
    const shown = (await page.locator('.board__top .roomcode').textContent()).trim();
    if (shown !== code) throw new Error(`방 코드가 다름: 대기실 ${code} / 점수판 ${shown}`);
    if ((await page.locator('.board__round').textContent()) !== '1R') throw new Error('1라운드가 아님');
  });

  await step('＋를 누르면 점수가 오른다', async () => {
    await plus('서연').click();
    await plus('서연').click();
    if ((await scoreOf('서연')) !== 2) throw new Error('점수가 안 오름');
    if ((await scoreOf('민준')) !== 0) throw new Error('다른 사람 점수가 바뀜');
  });

  await step('길게 누르면 점점 빨라진다', async () => {
    const box = await plus('민준').boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(1500);
    await page.mouse.up();
    const got = await scoreOf('민준');
    if (got < 5) throw new Error(`가속이 안 됨(1.5초에 ${got}점)`);
  });

  await step('−를 누르면 내려간다', async () => {
    const before = await scoreOf('민준');
    await minus('민준').click();
    if ((await scoreOf('민준')) !== before - 1) throw new Error('안 내려감');
  });

  await step('점수를 누르면 숫자판이 열린다', async () => {
    await page.locator('.pcard[data-player="하윤"] .pcard__score').click();
    await page.waitForSelector('.pad__grid');
    if (!(await page.locator('.sheet').textContent()).includes('하윤'))
      throw new Error('다른 사람 숫자판');
  });

  await step('숫자판으로 더한다', async () => {
    await page.click('.pad__grid >> text="1"');
    await page.click('.pad__grid >> text="2"');
    await page.click('text=+12 넣기');
    if ((await scoreOf('하윤')) !== 12) throw new Error('12점이 안 들어감');
  });

  await step('빠른 버튼(+10)이 바로 들어간다', async () => {
    await page.locator('.pcard[data-player="하윤"] .pcard__score').click();
    await page.waitForSelector('.pad__quick');
    await page.click('.pad__quick >> text="+10"');
    if ((await scoreOf('하윤')) !== 22) throw new Error('빠른 버튼이 안 먹음');
  });

  await step('빼기 모드로 뺀다', async () => {
    await page.locator('.pcard[data-player="하윤"] .pcard__score').click();
    await page.click('.pad__modes >> text=빼기');
    await page.click('.pad__quick >> text="−5"');
    if ((await scoreOf('하윤')) !== 17) throw new Error('빼기가 안 먹음');
  });

  await step('바로 설정으로 점수를 정한다', async () => {
    await page.locator('.pcard[data-player="하윤"] .pcard__score').click();
    await page.click('.pad__modes >> text=바로 설정');
    await page.click('.pad__grid >> text="8"');
    await page.click('text=8점으로 정하기');
    if ((await scoreOf('하윤')) !== 8) throw new Error('설정이 안 먹음');
  });

  await step('되돌리기로 마지막 변경을 무른다', async () => {
    await page.click('[aria-label="되돌리기"]');
    if ((await scoreOf('하윤')) !== 17) throw new Error('안 돌아옴');
  });

  await step('기록시트에서 줄 하나만 무른다', async () => {
    await page.click('[aria-label="점수 기록"]');
    await page.waitForSelector('.log__row');
    const rows = await page.locator('.log__row').allTextContents();
    if (!rows[0].includes('하윤') || !rows[0].includes('방금'))
      throw new Error('기록 줄이 이상함: ' + rows[0]);
    // 맨 위(가장 최근) 줄 = 하윤 −5 → 취소하면 22로 돌아온다
    await page.locator('.log__row').first().locator('text=취소').click();
    await page.click('[aria-label="닫기"]');
    if ((await scoreOf('하윤')) !== 22) throw new Error('줄 취소가 안 먹음');
  });

  await step('차례가 넘어가고 한 바퀴 돌면 라운드가 오른다', async () => {
    const first = await page.locator('.turnbar__name').textContent();
    if (first !== '서연') throw new Error('첫 차례가 다름: ' + first);
    await page.click('text=다음 ▶');
    if ((await page.locator('.turnbar__name').textContent()) !== '민준') throw new Error('차례가 안 넘어감');
    await page.click('text=다음 ▶');
    await page.click('text=다음 ▶');
    if ((await page.locator('.turnbar__name').textContent()) !== '서연') throw new Error('한 바퀴가 안 돎');
    if ((await page.locator('.board__round').textContent()) !== '2R') throw new Error('라운드가 안 오름');
  });

  await step('앱을 껐다 켜도 점수가 그대로다', async () => {
    const before = await scoreOf('하윤');
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForSelector('.pcard');
    if ((await scoreOf('하윤')) !== before) throw new Error('점수가 사라짐');
    if ((await page.locator('.board__round').textContent()) !== '2R') throw new Error('라운드가 사라짐');
  });

  await step('목표 점수에 닿으면 결과가 열린다', async () => {
    await page.locator('.pcard[data-player="하윤"] .pcard__score').click();
    await page.click('.pad__modes >> text=바로 설정');
    await page.click('.pad__grid >> text="3"');
    await page.click('.pad__grid >> text="0"');
    await page.click('text=30점으로 정하기');
    await page.waitForSelector('.result__winner', { timeout: 3000 });
    const winner = await page.locator('.result__winner').textContent();
    if (!winner.includes('하윤')) throw new Error('우승자가 다름: ' + winner);
  });

  await step('계속 이어 하기로 돌아가도 결과로 튕기지 않는다', async () => {
    await page.click('text=계속 이어 하기');
    await page.waitForSelector('.pcard');
    await page.waitForTimeout(500);
    if (page.url().includes('result')) throw new Error('결과로 다시 튕김');
  });

  await step('한 판 더 하면 점수만 0으로 돌아온다', async () => {
    await page.click('[aria-label="끝내기"]');
    await page.waitForSelector('.result__winner');
    await page.click('text=한 판 더');
    await page.waitForSelector('.pcard');
    if ((await scoreOf('하윤')) !== 0) throw new Error('점수가 안 비워짐');
    if ((await page.locator('.pcard').count()) !== 3) throw new Error('사람이 안 넘어옴');
    if ((await page.locator('.board__round').textContent()) !== '1R') throw new Error('라운드가 1R이 아님');
  });

  await step('저장하고 끝내면 홈으로 간다', async () => {
    await plus('서연').click();
    await page.click('[aria-label="끝내기"]');
    await page.waitForSelector('.result__winner');
    await page.click('text=저장하고 끝');
    await page.waitForSelector('text=방 만들기');
    if (await page.locator('.resume').count()) throw new Error('진행 중 카드가 남음');
  });

  await step('기록에 두 판과 누적 승수가 쌓인다', async () => {
    await page.click('text=📚 기록');
    await page.waitForSelector('.wins');
    const rows = await page.locator('.wins tbody tr').allTextContents();
    if (rows.length !== 3) throw new Error('사람 수가 다름: ' + rows.length);
    if ((await page.locator('.record').count()) !== 2) throw new Error('지난 게임이 2판이 아님');
    const champ = await page.locator('.record__champ').first().textContent();
    if (!champ.includes('서연')) throw new Error('마지막 판 우승자가 다름: ' + champ);
  });

  await step('자주 하는 친구가 대기실에 남는다', async () => {
    await page.goto(`${BASE}#/lobby`);
    await page.waitForSelector('[data-friend]');
    const names = await page.locator('[data-friend]').allTextContents();
    for (const n of ['서연', '민준', '하윤'])
      if (!names.some((t) => t.includes(n))) throw new Error(`${n}이(가) 없음: ` + names);
    await page.locator('[data-friend="하윤"]').click();
    if ((await page.locator('[data-name-index="0"]').inputValue()) !== '하윤')
      throw new Error('이름이 안 채워짐');
  });

  await step('설정 토글이 저장된다', async () => {
    await page.goto(`${BASE}#/settings`);
    await page.waitForSelector('[role="switch"]');
    const sound = page.locator('[aria-label="소리"]');
    await sound.click();
    if ((await sound.getAttribute('aria-checked')) !== 'false') throw new Error('안 꺼짐');
    await page.reload({ waitUntil: 'networkidle' });
    if ((await page.locator('[aria-label="소리"]').getAttribute('aria-checked')) !== 'false')
      throw new Error('새로고침 뒤 되돌아감');
    await page.locator('[aria-label="소리"]').click();
  });

  await step('기록 지우기가 된다', async () => {
    await page.click('text=지난 기록 지우기');
    await page.waitForTimeout(300);
    await page.goto(`${BASE}#/records`);
    await page.waitForSelector('.empty');
  });

  await step('이름에 태그를 넣어도 화면이 안 깨진다', async () => {
    await page.goto(`${BASE}#/lobby`);
    await page.locator('[data-name-index="0"]').fill('<img src=x>');
    await page.locator('[data-name-index="1"]').fill('나');
    await page.click('text=시작!');
    await page.waitForSelector('.pcard');
    if ((await page.locator('.pcard img').count()) !== 0) throw new Error('HTML이 그대로 들어감');
  });

  await step('세로에서 가로로 넘치지 않는다', async () => {
    const over = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    if (over) throw new Error('가로 스크롤이 생김');
  });

  await step('폰을 눕히면 전광판이 된다', async () => {
    await page.setViewportSize({ width: PHONE.height, height: PHONE.width });
    await page.waitForTimeout(200);
    if (await page.locator('.board__tools').isVisible())
      throw new Error('가로에서는 주사위·타이머를 접어야 함');
    if (!(await page.locator('[aria-label="되돌리기"]').isVisible()))
      throw new Error('되돌리기는 가로에서도 있어야 함');
    const cards = await page.locator('.pcard').all();
    const tops = await Promise.all(cards.map(async (c) => (await c.boundingBox()).y));
    if (new Set(tops).size !== 1) throw new Error('카드가 한 줄이 아님');
    await page.setViewportSize(PHONE);
  });

  /* ── 게임별 점수 규칙 ─────────────────────────────────── */

  await step('게임을 고르면 목표 점수가 그 게임에 맞춰진다', async () => {
    await page.evaluate(() => localStorage.clear());
    await page.goto(BASE + '#/lobby', { waitUntil: 'networkidle' });
    await page.reload({ waitUntil: 'networkidle' });
    await page.click('[data-preset="uno"]');
    if ((await page.getAttribute('[data-target="500"]', 'aria-pressed')) !== 'true')
      throw new Error('우노를 골랐는데 목표가 500이 아님');
    const hint = await page.locator('[data-preset-hint]').textContent();
    if (!hint.includes('500')) throw new Error('안내가 다름: ' + hint);
  });

  await step('규칙 보기를 열면 그 게임의 점수 규칙이 나온다', async () => {
    await page.click('text=📖 규칙 보기');
    const rule = await page.locator('[data-rule]').textContent();
    if (!rule.includes('20점') || !rule.includes('50점'))
      throw new Error('우노 카드 점수가 안 보임: ' + rule);
    await page.click('text=규칙 접기');
  });

  await step('규칙 글에 마크다운 기호가 그대로 찍히지 않는다', async () => {
    // rule 은 그냥 글이라 **굵게** 같은 표시가 화면에 그대로 나온다.
    for (const id of ['free', 'uno', 'rummikub', 'sixnimmt', 'halligalli', 'splendor', 'catan']) {
      await page.click(`[data-preset="${id}"]`);
      await page.click('text=📖 규칙 보기');
      const rule = await page.locator('[data-rule]').textContent();
      if (rule.includes('**') || rule.includes('__'))
        throw new Error(`${id} 규칙에 마크다운 기호가 남음: ${rule}`);
      await page.click('text=규칙 접기');
    }
  });

  await step('낮은 점수가 이기는 게임은 미리 알려 준다', async () => {
    await page.click('[data-preset="sixnimmt"]');
    if (!(await page.locator('.lobby__lowwins').isVisible()))
      throw new Error('젝스님트인데 경고가 없음');
    if ((await page.getAttribute('[data-target="66"]', 'aria-pressed')) !== 'true')
      throw new Error('목표가 66이 아님');
  });

  await step('숫자판 빠른 버튼이 그 게임 것으로 바뀐다', async () => {
    await page.locator('[data-name-index="0"]').fill('서연');
    await page.locator('[data-name-index="1"]').fill('민준');
    await page.click('text=시작!');
    await page.waitForSelector('.pcard');
    await page.locator('.pcard[data-player="서연"] .pcard__score').click();
    await page.waitForSelector('.pad__quick');
    const quick = (await page.locator('.pad__quick').textContent()).replace(/\s/g, '');
    if (!quick.includes('+1') || !quick.includes('+2') || !quick.includes('+3'))
      throw new Error('젝스님트 소머리 버튼이 아님: ' + quick);
    if (quick.includes('+100')) throw new Error('자유 모드 버튼이 그대로임: ' + quick);
    await page.click('[aria-label="닫기"]');
  });

  await step('젝스님트는 점수가 낮은 사람이 이긴다', async () => {
    // 서연 70점(66 넘김 = 판 끝), 민준 10점 → 민준이 우승이어야 한다
    await page.locator('.pcard[data-player="민준"] .pcard__score').click();
    await page.waitForSelector('.pad__grid');
    await page.click('.pad__grid >> text="1"');
    await page.click('.pad__grid >> text="0"');
    await page.click('text=+10 넣기');

    await page.locator('.pcard[data-player="서연"] .pcard__score').click();
    await page.waitForSelector('.pad__grid');
    await page.click('.pad__modes >> text=바로 설정');
    await page.click('.pad__grid >> text="7"');
    await page.click('.pad__grid >> text="0"');
    await page.click('text=70점으로 정하기');

    await page.waitForSelector('.result__winner', { timeout: 4000 });
    const winner = await page.locator('.result__winner').textContent();
    if (!winner.includes('민준')) throw new Error('낮은 점수가 이겨야 하는데 우승자가 ' + winner);
    if (winner.includes('서연')) throw new Error('66을 넘긴 사람이 이겨 버림: ' + winner);
    const why = await page.locator('.result__why').textContent();
    if (!why.includes('낮아서')) throw new Error('이유 설명이 없음: ' + why);
  });

  await step('낮은 점수 게임도 1등이 맨 위에 온다', async () => {
    const first = await page.locator('.rankrow').first().textContent();
    if (!first.includes('민준')) throw new Error('1등 줄이 민준이 아님: ' + first);
  });

  await step('옛 저장 형식(v1)을 읽어도 기록이 안 사라진다', async () => {
    // 게임 종류가 없던 시절의 기록을 그대로 넣어 본다.
    await page.evaluate(() => {
      localStorage.setItem(
        'gachi.v1',
        JSON.stringify({
          version: 1,
          current: null,
          friends: [],
          settings: { sound: true, vibrate: true, keepAwake: true },
          records: [
            {
              id: 'g_old',
              code: '1234',
              startedAt: 1750000000000,
              endedAt: 1750000600000,
              target: 30,
              players: [
                { id: 'p1', name: '옛서연', color: 0 },
                { id: 'p2', name: '옛민준', color: 1 },
              ],
              rounds: 3,
              ranking: [
                { playerId: 'p1', name: '옛서연', score: 30, rank: 1 },
                { playerId: 'p2', name: '옛민준', score: 12, rank: 2 },
              ],
            },
          ],
        })
      );
    });
    await page.goto(BASE + '#/records', { waitUntil: 'networkidle' });
    await page.reload({ waitUntil: 'networkidle' });
    const body = await page.locator('.screen').textContent();
    if (!body.includes('옛서연')) throw new Error('옛 기록이 사라짐');
    if (!body.includes('30')) throw new Error('옛 점수가 사라짐');
    const ver = await page.evaluate(() => JSON.parse(localStorage.getItem('gachi.v1')).version);
    if (ver !== 2) throw new Error('버전이 안 올라감: ' + ver);
  });

  await step('내용이 길어져도 아래 단추가 화면 밖으로 안 나간다', async () => {
    // .screen 을 min-height 로 두면 안쪽이 스크롤되는 대신 화면 전체가 늘어나서
    // 대기실의 '시작!' 단추가 화면 밖(y=1462, 창 844)으로 밀려났었다.
    await page.evaluate(() => localStorage.clear());
    await page.goto(BASE + '#/lobby', { waitUntil: 'networkidle' });
    await page.reload({ waitUntil: 'networkidle' });
    for (const n of ['가', '나', '다', '라', '마', '바', '사', '아']) {
      await page.fill('[placeholder="친구 이름 저장"]', n);
      await page.click('button:has-text("저장")');
    }
    for (let i = 2; i < 6; i++) await page.click('text=＋ 자리 늘리기');
    await page.click('text=📖 규칙 보기');
    const box = await page.locator('button:has-text("시작!")').boundingBox();
    if (box.y + box.height > PHONE.height) {
      throw new Error(`시작! 단추가 화면 밖에 있음 (y=${Math.round(box.y)}, 창 ${PHONE.height})`);
    }
    const scrolls = await page.evaluate(() => {
      const s = document.querySelector('.screen__scroll');
      return s.scrollHeight > s.clientHeight + 1;
    });
    if (!scrolls) throw new Error('안쪽이 스크롤되지 않음 — 화면 전체가 늘어난 것');
  });

  await step('점수가 다섯 자리여도 카드 밖으로 안 넘친다', async () => {
    await page.fill('[data-name-index="0"]', '하윤');
    await page.fill('[data-name-index="1"]', '서연');
    await page.click('button:has-text("시작!")');
    await page.waitForSelector('.pcard');
    await page.click('.pcard[data-player="하윤"] .pcard__score');
    await page.waitForSelector('.pad__grid');
    await page.click('.pad__modes >> text=바로 설정');
    for (const d of '99999') await page.click(`.pad__grid >> text="${d}" >> nth=0`);
    await page.click('text=99999점으로 정하기');
    const over = await page.evaluate(() => {
      const el = document.querySelector('.pcard[data-player="하윤"] .pcard__score');
      return { w: el.scrollWidth, box: el.clientWidth };
    });
    if (over.w > over.box + 1) throw new Error(`숫자가 칸을 넘침 (글자 ${over.w}px, 칸 ${over.box}px)`);
  });

  await step('판을 하다가 이름을 고칠 수 있다', async () => {
    await page.click('.pcard[data-player="서연"] .pcard__name');
    await page.waitForSelector('[data-rename-input]');
    await page.fill('[data-rename-input]', '서연이');
    await page.click('text=바꾸기');
    await page.waitForSelector('.pcard[data-player="서연이"]');
    const score = await scoreOf('하윤');
    if (score !== 99999) throw new Error('이름을 고쳤더니 점수가 바뀜: ' + score);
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
