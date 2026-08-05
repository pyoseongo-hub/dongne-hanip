// 구글 플레이에 올릴 그림을 만든다.
//
//   npm run build && npm run store:assets
//
// 나오는 것 (store/ 폴더):
//   icon-512.png              앱 아이콘 (플레이 콘솔 필수, 512×512)
//   feature-1024x500.png      큰 그래픽 (플레이 콘솔 필수, 1024×500)
//   screenshot-1..6.png       폰 스크린샷 (플레이 콘솔 필수 2장 이상, 1080×1920)
//
// 스크린샷은 진짜 앱을 브라우저로 돌려서 찍는다. 그린 그림이 아니다.
// 크로미움이 다른 곳에 있으면: PW_CHROMIUM=/경로/chrome npm run store:assets

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'store');
const PORT = 4174;
const BASE = `http://localhost:${PORT}`;

// 앱을 찍는 창. 9:16 — 플레이가 가장 무난하게 받는 비율이다.
const SHOT = { width: 432, height: 768 };

const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], {
  cwd: ROOT,
  stdio: 'ignore',
  shell: process.platform === 'win32',
});

async function waitForServer() {
  for (let i = 0; i < 80; i++) {
    try {
      if ((await fetch(BASE)).ok) return;
    } catch {
      /* 아직 안 떴다 */
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error('preview 서버가 뜨지 않았습니다. 먼저 npm run build 를 하세요.');
}

/** 캡션을 얹은 1080×1920 스토어용 그림으로 감싼다 */
function dress(pngBase64, caption, sub) {
  return `
<div style="width:1080px;height:1920px;background:
      radial-gradient(120% 80% at 50% 0%, #2C3A63 0%, #1A2138 55%, #141A2C 100%);
      display:flex;flex-direction:column;align-items:center;
      font-family:'Jua',system-ui,sans-serif;overflow:hidden;">
  <div style="margin-top:78px;text-align:center;padding:0 60px;">
    <div style="font-size:62px;line-height:1.15;color:#FFD600;letter-spacing:-1px;">${caption}</div>
    <div style="font-size:33px;line-height:1.4;color:#AFBAD8;margin-top:18px;
                font-family:'Noto Sans KR',system-ui,sans-serif;">${sub}</div>
  </div>
  <div style="margin-top:52px;width:872px;border-radius:38px;overflow:hidden;
              border:8px solid #39456B;box-shadow:0 34px 70px rgba(0,0,0,.55);">
    <img src="data:image/png;base64,${pngBase64}" style="display:block;width:100%;" />
  </div>
</div>`;
}

/** 페이지 안에 HTML 한 덩이를 띄우고 그것만 찍는다 (앱 글꼴을 그대로 쓰려고 앱 문서 안에서 한다) */
async function shotOfMarkup(page, html, file, size) {
  await page.setViewportSize(size);
  await page.evaluate((h) => {
    document.body.innerHTML = `<div id="__shot" style="position:fixed;inset:0;z-index:99999;">${h}</div>`;
    document.body.style.margin = '0';
    document.body.style.background = '#1A2138';
  }, html);
  await page.waitForTimeout(320);
  await page.locator('#__shot > *').first().screenshot({ path: path.join(OUT, file) });
  console.log('✓', file);
}

async function main() {
  await waitForServer();
  fs.mkdirSync(OUT, { recursive: true });

  const browser = await chromium.launch(
    process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}
  );

  // ── 1) 앱 화면을 순서대로 찍는다 ────────────────────────────────
  const page = await browser.newPage({
    viewport: SHOT,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  page.on('dialog', (d) => d.accept());
  await page.goto(BASE, { waitUntil: 'networkidle' });

  const raw = async () => (await page.screenshot()).toString('base64');
  const frames = [];
  const take = async (caption, sub) => {
    frames.push({ png: await raw(), caption, sub });
    console.log(`  · 찍음 ${frames.length}/6 — ${caption}`);
  };
  const step = (m) => console.log('  …', m);

  await page.waitForSelector('text=같이 점수판');
  await take('종이와 연필은 이제 그만', '보드게임 점수를 폰이 대신 세어 줍니다');

  step('방 만들기 누름');
  await page.click('text=방 만들기');
  await page.waitForSelector('.roomcode');
  await page.locator('[data-name-index="0"]').fill('서연');
  await page.locator('[data-name-index="1"]').fill('민준');
  await page.click('text=자리 늘리기');
  await page.locator('[data-name-index="2"]').fill('하윤');
  await page.click('text=자리 늘리기');
  await page.locator('[data-name-index="3"]').fill('아빠');
  step('목표 30점');
  await page.click('[data-target="30"]');
  await page.waitForTimeout(250);
  await take('이름만 넣으면 준비 끝', '최대 여덟 명 · 목표 점수도 함께 고릅니다');

  step('시작 누름');
  await page.click('text=시작!');
  await page.waitForSelector('.pcard');
  const plus = (n) => page.locator(`.pcard[data-player="${n}"] .pcard__btn--plus`);
  step('점수 넣는 중');
  for (let i = 0; i < 12; i++) await plus('서연').click();
  for (let i = 0; i < 7; i++) await plus('민준').click();
  for (let i = 0; i < 19; i++) await plus('하윤').click();
  for (let i = 0; i < 4; i++) await plus('아빠').click();
  await page.waitForTimeout(250);
  await take('＋ 한 번이면 1점', '길게 누르면 점점 빨라져요 · 라운드와 차례도 알아서');

  step('숫자판 열기');
  await page.locator('.pcard[data-player="민준"] .pcard__score').click();
  await page.waitForSelector('.pad__grid');
  await page.click('.pad__grid >> text="2"');
  await page.click('.pad__grid >> text="5"');
  await page.waitForTimeout(250);
  await take('큰 점수는 숫자판으로', '더하기 · 빼기 · 바로 설정 · +5 +10 +50 +100');

  await page.click('[aria-label="닫기"]').catch(() => {});
  await page.waitForTimeout(200);
  step('기록시트 열기');
  await page.click('[aria-label="점수 기록"]');
  await page.waitForSelector('.log__row');
  await page.waitForTimeout(300);
  await take('잘못 눌러도 괜찮아요', '↩ 되돌리기 · 기록에서 그 줄만 콕 집어 취소');

  await page.click('[aria-label="닫기"]');
  await page.waitForTimeout(200);
  // 목표에 닿는 순간 점수판이 사라진다. 카드가 없어지면 바로 멈춘다.
  step('결승점까지 올리는 중');
  // 마지막 한 번은 누르는 도중에 카드가 사라지므로 click 자체가 실패한다 — 그건 성공 신호다.
  for (let i = 0; i < 14; i++) {
    if ((await plus('하윤').count()) === 0) break;
    try {
      await plus('하윤').click({ timeout: 2500 });
    } catch {
      break;
    }
  }
  await page.waitForSelector('.result, .confetti', { timeout: 6000 }).catch(() => {});
  await page.waitForTimeout(450); // 폭죽이 아직 떠 있을 때 찍는다 (오래 기다리면 다 떨어진다)
  await take('마지막엔 폭죽까지', '누가 이겼는지 한눈에 · 판마다 기록이 쌓입니다');

  // ── 2) 캡션을 얹어 1080×1920으로 다시 찍는다 ───────────────────
  const dresser = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  await dresser.goto(BASE, { waitUntil: 'networkidle' });
  for (const [i, f] of frames.entries()) {
    await shotOfMarkup(dresser, dress(f.png, f.caption, f.sub), `screenshot-${i + 1}.png`, {
      width: 1080,
      height: 1920,
    });
  }

  // ── 3) 아이콘 512×512 ─────────────────────────────────────────
  // 플레이는 모서리를 알아서 깎으므로 여기서는 네모를 꽉 채운다.
  const icon = `
<div style="width:512px;height:512px;background:#1A2138;position:relative;">
  <svg viewBox="0 0 512 512" width="512" height="512">
    <rect x="104" y="128" width="180" height="180" rx="40" fill="#FFD600"/>
    <g fill="#1A2138">
      <circle cx="152" cy="176" r="20"/><circle cx="236" cy="176" r="20"/>
      <circle cx="194" cy="218" r="20"/>
      <circle cx="152" cy="260" r="20"/><circle cx="236" cy="260" r="20"/>
    </g>
    <rect x="236" y="212" width="172" height="172" rx="38" fill="#3E8BFF"
          stroke="#1A2138" stroke-width="16"/>
    <g fill="#FFFFFF">
      <circle cx="288" cy="264" r="18"/><circle cx="356" cy="264" r="18"/>
      <circle cx="288" cy="332" r="18"/><circle cx="356" cy="332" r="18"/>
    </g>
  </svg>
</div>`;
  await shotOfMarkup(dresser, icon, 'icon-512.png', { width: 512, height: 512 });

  // ── 4) 큰 그래픽 1024×500 ─────────────────────────────────────
  const feature = `
<div style="width:1024px;height:500px;position:relative;overflow:hidden;
     background:radial-gradient(95% 150% at 74% 50%, #2E3C66 0%, #1A2138 62%, #151B2E 100%);
     display:flex;align-items:center;
     font-family:'Jua',system-ui,sans-serif;">
  <div style="position:absolute;right:-90px;top:-120px;width:520px;height:520px;border-radius:50%;
              background:rgba(62,139,255,.16);"></div>
  <div style="position:absolute;right:120px;bottom:-150px;width:340px;height:340px;border-radius:50%;
              background:rgba(255,214,0,.10);"></div>

  <div style="padding-left:74px;z-index:2;">
    <div style="font-size:74px;color:#FFD600;letter-spacing:-2px;line-height:1;">같이 점수판</div>
    <div style="font-size:33px;color:#E8ECF7;margin-top:22px;line-height:1.45;
                font-family:'Noto Sans KR',system-ui,sans-serif;font-weight:700;">
      보드게임 점수, 폰 하나면 끝
    </div>
    <div style="font-size:25px;color:#9FAAC9;margin-top:12px;line-height:1.5;
                font-family:'Noto Sans KR',system-ui,sans-serif;">
      되돌리기 · 주사위 · 타이머 · 기록<br/>인터넷 없이, 광고 없이
    </div>
  </div>

  <svg viewBox="0 0 512 512" width="330" height="330"
       style="position:absolute;right:66px;top:50%;transform:translateY(-50%) rotate(-8deg);
              filter:drop-shadow(0 22px 40px rgba(0,0,0,.5));">
    <rect x="104" y="128" width="180" height="180" rx="40" fill="#FFD600"/>
    <g fill="#1A2138">
      <circle cx="152" cy="176" r="20"/><circle cx="236" cy="176" r="20"/>
      <circle cx="194" cy="218" r="20"/>
      <circle cx="152" cy="260" r="20"/><circle cx="236" cy="260" r="20"/>
    </g>
    <rect x="236" y="212" width="172" height="172" rx="38" fill="#3E8BFF"
          stroke="#1A2138" stroke-width="16"/>
    <g fill="#FFFFFF">
      <circle cx="288" cy="264" r="18"/><circle cx="356" cy="264" r="18"/>
      <circle cx="288" cy="332" r="18"/><circle cx="356" cy="332" r="18"/>
    </g>
  </svg>
</div>`;
  await shotOfMarkup(dresser, feature, 'feature-1024x500.png', { width: 1024, height: 500 });

  await browser.close();
  console.log(`\n스토어 그림을 ${path.relative(ROOT, OUT)}/ 에 넣었습니다.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => server.kill());
