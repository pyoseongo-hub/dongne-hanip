// 📸 언어를 바꿔 가며 화면을 찍고, **찍는 동안 생기는 오류를 같이 잡는다.**
//   사용자 지시 2026-09-16: "그냥 돌려서는 못찾는것 많아".
//   그래서 눈으로 볼 사진과 **기계가 읽는 증거**를 함께 남긴다:
//     · 콘솔 오류 · 페이지 예외 · 실패한 네트워크 요청
//     · 번역이 안 된 칸(키 이름이 그대로 보이는 것) · 글자가 잘린 칸
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.BASE || "http://localhost:3120";
const OUT = process.env.OUT || "./shots";
const LANGS = (process.env.LANGS || "ko,en,ja,zh,zhTW,vi,es,fr,de,ru,id,th").split(",");
const ONLY = process.env.ONLY || "";
fs.mkdirSync(OUT, { recursive: true });

// 돌아볼 화면. sel 은 '이 화면이 실제로 떴다'는 증거 — 안 뜨면 실패로 적는다.
const SCREENS = [
  { key: "home",    go: (l) => `/?hl=${l}` },
  { key: "detail",  go: (l) => `/?hl=${l}&place=113` },   // 수원 가보정 — 링크가 다 맞는 곳
  { key: "detail2", go: (l) => `/?hl=${l}&place=83` },    // 대구 서문시장 — 틀린 링크를 뺀 곳
  { key: "rank",    go: (l) => `/how-we-rank?hl=${l}` },
];

const findings = [];
const note = (lang, screen, kind, msg) => {
  findings.push({ lang, screen, kind, msg: String(msg).slice(0, 260) });
};

// 🌐 이 환경에는 크로미움이 이미 깔려 있다(/opt/pw-browsers). 저장소의 playwright 판이
//   더 새것이라 없는 판을 찾으므로, **있는 것을 직접 가리킨다** — 새로 받지 않는다.
const EXE = process.env.PW_EXE || "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const browser = await chromium.launch({ executablePath: fs.existsSync(EXE) ? EXE : undefined });
for (const lang of LANGS) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  const seen = new Set();
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    const t = m.text();
    // 바깥 자원이 막혀서 나는 것은 위와 같은 이유로 뺀다.
    if (/Failed to load resource|ERR_TUNNEL|ERR_CERT|net::ERR_/.test(t)) return;
    if (seen.has(t)) return; seen.add(t);
    note(lang, page.__screen || "?", "콘솔오류", t);
  });
  page.on("pageerror", (e) => note(lang, page.__screen || "?", "페이지예외", e.message));
  // 🌐 **바깥 인터넷은 이 환경에서 막혀 있다** — 구글 폰트·유튜브 썸네일·구글 사진이
  //   전부 ERR_TUNNEL_CONNECTION_FAILED 로 실패한다. **앱 문제가 아니다**(실제 서비스에서는 뜬다).
  //   잡음이 수백 건이라 진짜 문제가 파묻힌다 → 우리 서버(localhost)가 준 것만 본다.
  const ours = (u) => u.startsWith(BASE);
  page.on("requestfailed", (r) => {
    const u = r.url();
    if (u.startsWith("data:") || !ours(u)) return;
    note(lang, page.__screen || "?", "요청실패", `${u} — ${(r.failure() || {}).errorText}`);
  });
  page.on("response", (r) => {
    if (r.status() >= 400 && ours(r.url())) note(lang, page.__screen || "?", "응답" + r.status(), r.url());
  });

  for (const sc of SCREENS) {
    if (ONLY && sc.key !== ONLY) continue;
    page.__screen = sc.key;
    try {
      await page.goto(BASE + sc.go(lang), { waitUntil: "networkidle", timeout: 45000 });
    } catch (e) { note(lang, sc.key, "열기실패", e.message); continue; }
    await page.waitForTimeout(1200);

    // 🔤 번역이 안 된 칸 — 화면에 열쇠 이름(yukhoe 같은 것)이 그대로 보이면 이름표가 빠진 것이다.
    const raw = await page.evaluate(() => {
      const bad = [];
      for (const el of document.querySelectorAll("button, a, h1, h2, h3, span, div")) {
        if (el.children.length) continue;
        const t = (el.textContent || "").trim();
        if (/^(yukhoe|everything|krmeal|jokbal|nakgopsae|dakhanmari|seolleongtang|undefined|null|NaN)$/.test(t)) bad.push(t);
      }
      return [...new Set(bad)];
    });
    for (const t of raw) note(lang, sc.key, "번역없음", `화면에 열쇠가 그대로: "${t}"`);

    // ✂️ 글자가 잘린 칸 — 넘치는데 감춰져 있으면 읽을 수가 없다.
    const clipped = await page.evaluate(() => {
      const bad = [];
      for (const el of document.querySelectorAll("button, .chip, [class*=cat], [class*=tile]")) {
        const cs = getComputedStyle(el);
        if (cs.overflow === "visible" || !el.offsetWidth) continue;
        if (el.scrollWidth > el.offsetWidth + 6 && (el.textContent || "").trim())
          bad.push((el.textContent || "").trim().slice(0, 24) + ` (${el.scrollWidth}>${el.offsetWidth})`);
      }
      return [...new Set(bad)].slice(0, 6);
    });
    for (const t of clipped) note(lang, sc.key, "글자잘림", t);

    // ↔️ 가로 스크롤 — 몸통이 옆으로 밀리면 화면이 깨진 것이다.
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (over > 4) note(lang, sc.key, "가로밀림", `${over}px 넘침`);

    await page.screenshot({ path: path.join(OUT, `${sc.key}-${lang}.png`), fullPage: false });
  }
  await ctx.close();
}
await browser.close();

fs.writeFileSync(path.join(OUT, "findings.json"), JSON.stringify(findings, null, 2));
const by = {};
for (const f of findings) by[f.kind] = (by[f.kind] || 0) + 1;
console.log("=== 찾은 것 ===");
if (!findings.length) console.log("(없음)");
for (const [k, v] of Object.entries(by).sort((a, b) => b[1] - a[1])) console.log(`  ${k}: ${v}건`);
console.log(`\n사진 ${fs.readdirSync(OUT).filter((f) => f.endsWith(".png")).length}장 · ${OUT}`);
