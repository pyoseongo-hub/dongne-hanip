#!/usr/bin/env node
// 🧭 **한도를 날마다 재고 「며칠 뒤 터지나」를 센다.**
//
// 사장님 (2026-10-11): *"매일 감시해서 필요없이 돈 나가는거 막어 /
// 왜 자꾸 이런 일이 일어나는지 찾아서 / 계속 이러면 계획을 다시 잡아야 해"*
//
// ── 🔑 네 번 겪고 찾은 원인 ─────────────────────────────────────────────
//   문턱(보관일 7일 · 예산 $40 · 무료 5GB · 메모리 2GB)은 전부 **그때의 속도**로
//   정한 값이다. 속도가 변하면 문턱은 저절로 틀려진다 —
//     · Audit seed 1초 → 74분 (곳 수 242 → 190,512)
//     · 아티팩트 (하루 배포 10번 → 28번)
//     · 대역폭 (봇이 긁어 감)
//   그런데 **속도를 재는 자리가 하나도 없었다.** 그래서 매번 터진 뒤에 알았다.
//
// ── 📏 그래서 이 글이 재는 네 가지 ──────────────────────────────────────
//   ① 저장소 무게   — 5GB 에 닿으면 **푸시가 막혀 배포가 멈춘다** (돈보다 나쁘다)
//   ② 서버 메모리   — 2,048MB 를 넘으면 다음 요금제는 $85
//   ③ Actions 요금  — 예산 대비
//   ④ 대역폭        — 무료 5GB 대비 (※ 우리 계량기는 서버가 켜진 동안만 센다)
//
// 🚫 **잔량으로 울리지 않는다.** 「지금 70%」는 안심하게 만들고,
//    「사흘 뒤 꽉 참」은 움직이게 만든다. 이레 안에 닿을 속도면 빨간불이다.
//
//   GH_TOKEN=... node scripts/watch-limits.mjs [--repo owner/name] [--days 7]

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const 장부길 = join(ROOT, "data", "limits-ledger.json");
const arg = (n, d) => {
  const i = process.argv.indexOf(`--${n}`);
  return i >= 0 ? process.argv[i + 1] : d;
};
const REPO = arg("repo", "pyoseongo-hub/dongne-hanip");
const 울문턱 = Number(arg("days", 7)); // 며칠 안에 닿으면 빨간불
const TOKEN = process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
const 오늘 = new Date().toISOString().slice(0, 10);

const 읽기 = (p, 기본) => { try { return JSON.parse(readFileSync(p, "utf8")); } catch { return 기본; } };

// ── 지금 값을 모은다 ────────────────────────────────────────────────────
const 지금 = {};

// ① 저장소 무게 (MB) — 깃허브가 말하는 값. 5GB 가 천장이다.
if (TOKEN) {
  try {
    const r = await fetch(`https://api.github.com/repos/${REPO}`, {
      headers: { Authorization: `Bearer ${TOKEN}`, Accept: "application/vnd.github+json" },
    });
    if (r.ok) 지금.저장소MB = Math.round((await r.json()).size / 1024);
  } catch { /* 못 재면 그 줄만 빈다 — 다른 줄까지 버리지 않는다 */ }
}

// ② 서버 메모리 — 계량기(/_bytes)가 같이 내준다.
try {
  const r = await fetch("https://kfood-t493.onrender.com/_bytes", { signal: AbortSignal.timeout(20000) });
  if (r.ok) {
    const j = await r.json();
    // 🧠 **최고치를 쓴다.** 「지금」은 한가한 때의 값이라 안심하게 만든다 —
    //    천장에 닿는 것은 붐빌 때다. 최고치가 없으면 그때만 지금 값으로 버틴다.
    const mem = j?.메모리;
    if (mem) 지금.메모리MB = mem.최고rssMB || mem.rssMB || undefined;
  }
} catch { /* 서버가 자고 있을 수 있다 */ }

// ③ Actions 요금 — 이미 쌓고 있는 장부에서 이 달 치를 센다.
{
  const sp = 읽기(join(ROOT, "data", "actions-spend.json"), null);
  if (sp?.runs) {
    const 달 = 오늘.slice(0, 7);
    let 분 = 0;
    for (const v of Object.values(sp.runs)) if (String(v.at).slice(0, 7) === 달) 분 += v.min ?? 0;
    지금.요금 = Number((분 * (sp.rate ?? 0.0092)).toFixed(2));
    지금.예산 = sp.budget ?? 40;
  }
}

// ④ 대역폭 — 대역폭 장부의 이 달 합계(GB).
{
  const bw = 읽기(join(ROOT, "data", "bandwidth.json"), null);
  const 칸 = bw?.달?.[오늘.slice(0, 7)];
  if (칸?.합계) 지금.대역폭GB = Number((칸.합계 / 1024 ** 3).toFixed(2));
}

// ── 장부에 적는다 ───────────────────────────────────────────────────────
const 장부 = 읽기(장부길, {
  _읽어보세요: [
    "🧭 날마다 잰 한도. 기계가 적는다 — 손으로 고치지 말 것.",
    "보는 것은 잔량이 아니라 **늘어나는 속도**다 — 지금 속도면 며칠 뒤 천장에 닿는지.",
    "docs/돈-새는-구멍.md (K-Street 저장소) 에 왜 이렇게 보는지 적어 뒀다.",
  ],
  날: {},
});
장부.날 ??= {};
장부.날[오늘] = { ...(장부.날[오늘] ?? {}), ...지금 };
for (const k of Object.keys(장부.날).sort().slice(0, -90)) delete 장부.날[k];
mkdirSync(dirname(장부길), { recursive: true });
writeFileSync(장부길, JSON.stringify(장부, null, 2) + "\n");

// ── 속도를 보고 판정한다 ────────────────────────────────────────────────
const 날들 = Object.keys(장부.날).sort();
const 천장 = { 저장소MB: 5120, 메모리MB: 2048, 요금: 지금.예산 ?? 40, 대역폭GB: 5 };
const 이름 = { 저장소MB: "저장소 무게(MB)", 메모리MB: "서버 메모리(MB)", 요금: "Actions 요금($)", 대역폭GB: "대역폭(GB)" };
let 빨강 = 0;

console.log(`🧭 ${오늘} — 한도 점검\n`);
for (const k of Object.keys(천장)) {
  const 값 = 장부.날[오늘][k];
  if (값 == null) { console.log(`   ⬜ ${이름[k]} — 못 쟀다`); continue; }
  const 한 = 천장[k];
  const 퍼 = (값 / 한) * 100;
  // 🚦 값이 있는 가장 오래된 날(최대 7일 전)과 견준다.
  const 과거 = 날들.filter((d) => d < 오늘 && 장부.날[d]?.[k] != null).slice(-7)[0];
  let 꼬리 = "";
  if (과거) {
    const 일수 = Math.max(1, (Date.parse(오늘) - Date.parse(과거)) / 86400000);
    const 하루 = (값 - 장부.날[과거][k]) / 일수;
    if (하루 > 0) {
      const 남은 = (한 - 값) / 하루;
      꼬리 = ` · 하루 +${하루.toFixed(1)} → **${남은 < 0 ? 0 :남은.toFixed(0)}일 남음**`;
      if (남은 <= 울문턱) 빨강++;
    } else 꼬리 = ` · 하루 ${하루.toFixed(1)} (안 는다)`;
  } else 꼬리 = " · (어제 값이 없어 속도를 못 잰다)";
  const 불 = 퍼 >= 100 ? "🔴" : 퍼 >= 80 ? "🟠" : "🟢";
  if (퍼 >= 100) 빨강++;
  console.log(`   ${불} ${이름[k]} ${값} / ${한} (${퍼.toFixed(0)}%)${꼬리}`);
}

console.log(`\n📝 data/limits-ledger.json`);
if (빨강) {
  console.log(`\n🚨 **${빨강}군데가 ${울문턱}일 안에 천장에 닿거나 이미 넘었다.**`);
  console.log(`   저장소가 5GB 에 닿으면 **푸시가 막혀 배포가 멈춘다** — 돈보다 나쁘다.`);
  process.exit(1);
}
console.log("\n✅ 네 군데 다 여유가 있다.");
