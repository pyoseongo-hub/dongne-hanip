// 💵 Actions 요금 장부 — "10달러 다 써 가면 알려 줘" (2026-08-10 사용자 지시)
//
// 왜 장부가 필요한가:
//   GitHub 청구 API는 이 환경에서 닿지 않는다(curl 차단). 볼 수 있는 건 MCP로 받아 오는
//   **워크플로 실행 목록**뿐이고, 그건 최근 것부터 30~40개씩만 온다. 그래서 매일 새로 온
//   실행만 골라 여기에 쌓아 둔다. **id를 열쇠로** 담으므로 같은 걸 두 번 넣어도 안 겹친다.
//
// 🚨 **분을 다 합쳐서 요율만 곱하면 크게 틀린다** (2026-08-10에 그렇게 했다가 $16.87이 나왔다).
//    실제 청구 화면은 그때 **$1.02**였다. 차이가 16배다. 이유는 두 가지 —
//      ① 달마다 **무료 포함분**(2,000분)이 먼저 깎인다. 그 안쪽은 0원이다
//      ② 벽시계는 큐에서 기다린 시간까지 세므로 실제 청구 분보다 길다
//    그래서 **합계가 아니라 '마지막으로 확인한 실제 금액 + 그 뒤에 돈 분'으로 잰다.**
//
// 값 잡는 법:
//   · 기준점(calibration) = 사용자가 청구 화면을 보여 준 마지막 시각과 금액.
//     **사용자가 새 화면을 보여 줄 때마다 --calibrate로 다시 맞춘다** — 그게 유일한 진짜 값이다.
//   · 그 뒤로는 새로 돈 실행의 분 × 요율만 더한다.
//   · 분 = updated_at − created_at (벽시계). 실제보다 길게 나오는데,
//     경보용으로는 그쪽이 안전하다(늦게 알리는 것보다 일찍 알리는 게 낫다).
//   · 요율 = 분당 $0.008 (비공개 저장소 Linux 2-core, 2026-08 기준)
//
//   ⚠️ 기준점 시각은 **넉넉히 앞으로** 잡는다. 8/9 낮에 본 화면이면 8/9 00:00로 적는다 —
//      그날 이미 반영돼 있던 실행을 한 번 더 세게 되지만, 그래야 늦게 알리지 않는다.
//
// 쓰는 법:
//   node scripts/actions-spend.mjs --add <실행목록.json>   MCP 결과 파일에서 새 실행을 담는다
//   node scripts/actions-spend.mjs                          지금 얼마 썼나
//   node scripts/actions-spend.mjs --budget 20              한도를 바꾼다
//   node scripts/actions-spend.mjs --calibrate 1.02 --at 2026-08-09T00:00:00Z
//                                                          청구 화면에서 본 진짜 금액으로 맞춘다
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LEDGER = path.join(__dirname, "..", "data", "actions-spend.json");

const RATE = 0.008;   // $/분
const WARN_AT = 0.9;  // 한도의 90%($100 기준 $90)를 넘으면 알린다 (사용자 지시 2026-08-16)

const args = process.argv.slice(2);
const addFile = args.includes("--add") ? args[args.indexOf("--add") + 1] : null;
const newBudget = args.includes("--budget") ? Number(args[args.indexOf("--budget") + 1]) : null;
const calSpent = args.includes("--calibrate") ? Number(args[args.indexOf("--calibrate") + 1]) : null;
const calAt = args.includes("--at") ? args[args.indexOf("--at") + 1] : null;
const asJson = args.includes("--json");

const led = fs.existsSync(LEDGER)
  ? JSON.parse(fs.readFileSync(LEDGER, "utf8"))
  : { budget: 10, rate: RATE, calibration: null, runs: {} };

// 🚨 **고친 것은 그 자리에서 저장한다** (2026-08-10에 당했다).
//    처음 판은 저장을 `--add` 안에만 뒀다. `--calibrate`로 기준점을 맞추면 **화면에는 제대로
//    나오는데 파일에는 안 남았다.** 다음 회차가 "기준점이 없습니다"로 멈췄다 —
//    화면이 맞다고 저장된 게 아니다.
const save = () => {
  fs.mkdirSync(path.dirname(LEDGER), { recursive: true });
  fs.writeFileSync(LEDGER, JSON.stringify(led, null, 2) + "\n");
};

if (newBudget) { led.budget = newBudget; save(); }
if (calSpent != null) {
  if (!calAt) { console.error("❌ --calibrate 에는 --at <ISO시각>도 함께 주세요 (청구 화면을 본 시각)."); process.exit(1); }
  led.calibration = { at: calAt, spent: calSpent };
  save();
}

if (addFile) {
  // MCP 결과 파일은 앞에 설명이 붙어 오므로 첫 '{'부터 잘라 읽는다
  const raw = fs.readFileSync(addFile, "utf8");
  const data = JSON.parse(raw.slice(raw.indexOf("{")));
  const runs = data.workflow_runs || data.runs || [];
  let added = 0, updated = 0;
  for (const r of runs) {
    // ⏳ 아직 도는 것은 담지 않는다 — 지금 재면 실제보다 짧게 박힌다.
    //    id가 열쇠라 다음 날 끝난 뒤에 다시 담으면 그때 제대로 들어간다.
    if (r.status !== "completed") continue;
    const min = (new Date(r.updated_at) - new Date(r.created_at)) / 60000;
    const rec = { at: r.created_at, min: Math.round(min * 100) / 100, name: r.name || "" };
    if (led.runs[r.id]) { if (led.runs[r.id].min !== rec.min) updated++; } else added++;
    led.runs[r.id] = rec;
  }
  save();
  if (!asJson) console.log(`📥 새로 담은 실행 ${added}개 (고쳐 담은 것 ${updated}개) · 장부 총 ${Object.keys(led.runs).length}개\n`);
}

// ── 집계 ────────────────────────────────────────────────────────────────────
if (!led.calibration) {
  console.error("❌ 기준점이 없습니다. 청구 화면(Settings → Billing)의 금액으로 먼저 맞추세요:");
  console.error("   node scripts/actions-spend.mjs --calibrate <금액> --at <ISO시각>");
  process.exit(1);
}
const since = led.calibration.at;
const after = Object.entries(led.runs).filter(([, r]) => r.at > since);
const minutes = after.reduce((a, [, r]) => a + r.min, 0);
const spent = led.calibration.spent + minutes * (led.rate || RATE);
const pct = led.budget ? (spent / led.budget) * 100 : 0;

// ⏳ **언제 바닥나나** (2026-08-13 사용자 지시: "소진 3일전부터 알림").
//
//   퍼센트만 보면 늦는다. 80%에서 알려도 하루에 20%를 태우면 그날 끝이다.
//   그래서 **최근에 얼마씩 쓰고 있나(하루 소진)**를 재서 남은 날짜로 바꾼다.
//   · 최근 7일만 본다 — 옛날 느린 회차까지 섞으면 지금 속도가 안 보인다.
//   · 하루도 안 쓴 날은 셈에서 빼지 않는다(그날도 달력에서는 하루다).
//   · 3일 이하로 남으면 🚨를 띄운다. 사장님이 예산을 올릴 시간을 벌기 위한 값이다.
const WARN_DAYS = 3;
const DAY = 86400000;
const now = Date.now();
const recent = after.filter(([, r]) => now - new Date(r.at).getTime() <= 7 * DAY);
const recentSpend = recent.reduce((a, [, r]) => a + r.min, 0) * (led.rate || RATE);
// 장부에 담긴 가장 오래된 최근-실행부터 지금까지를 '며칠'로 본다(최소 1일).
const oldestRecent = recent.length ? Math.min(...recent.map(([, r]) => new Date(r.at).getTime())) : now;
const spanDays = Math.max(1, (now - oldestRecent) / DAY);
const perDay = recentSpend / spanDays;
const left = Math.max(0, led.budget - spent);
const daysLeft = perDay > 0 ? left / perDay : Infinity;
const emptyOn = Number.isFinite(daysLeft)
  ? new Date(now + daysLeft * DAY).toISOString().slice(0, 10) : null;

// 워크플로별로 갈라 본다 — 어디에 새는지 봐야 줄일 수 있다
const byName = {};
for (const [, r] of after) byName[r.name] = (byName[r.name] || 0) + r.min;

if (asJson) {
  console.log(JSON.stringify({ since, minutes: Math.round(minutes), spent: +spent.toFixed(2),
    budget: led.budget, pct: +pct.toFixed(1), perDay: +perDay.toFixed(2),
    daysLeft: Number.isFinite(daysLeft) ? +daysLeft.toFixed(1) : null, emptyOn,
    warn: pct >= WARN_AT * 100 || daysLeft <= WARN_DAYS }));
} else {
  const BAR = 24;
  const on = Math.max(0, Math.min(BAR, Math.round((pct / 100) * BAR)));
  console.log(`💵 GitHub Actions — 기준점 ${since.slice(0, 10)} $${led.calibration.spent.toFixed(2)} + 그 뒤 실행 ${after.length}개\n`);
  console.log(`   ${"█".repeat(on)}${"░".repeat(BAR - on)}  ${pct.toFixed(0)}%   약 $${spent.toFixed(2)} / $${led.budget}   (기준점 뒤 ${Math.round(minutes).toLocaleString()}분)`);
  if (after.length) {
    console.log(`\n── 기준점 뒤, 워크플로별 ─────────────────────────`);
    for (const [n, m] of Object.entries(byName).sort((a, b) => b[1] - a[1]))
      console.log(`   ${(n || "(이름 없음)").padEnd(22)} ${String(Math.round(m)).padStart(5)}분  $${(m * RATE).toFixed(2)}`);
  }
  console.log(`\n── 언제 바닥나나 ───────────────────────────────`);
  if (perDay > 0) {
    console.log(`   요즘 하루 $${perDay.toFixed(2)}씩 쓰고 있습니다 (최근 ${spanDays.toFixed(1)}일 기준)`);
    console.log(`   남은 돈 $${left.toFixed(2)} → **약 ${daysLeft.toFixed(0)}일 뒤 (${emptyOn})** 바닥납니다`);
  } else {
    console.log(`   최근 7일에 쓴 게 없어 하루 소진을 못 잽니다 — 남은 돈 $${left.toFixed(2)}`);
  }

  if (daysLeft <= WARN_DAYS)
    console.log(`\n🚨 **${daysLeft.toFixed(0)}일 뒤면 바닥입니다 — 사용자에게 지금 알릴 것.** (사용자 지시: 소진 3일 전부터)`);
  else if (pct >= WARN_AT * 100)
    console.log(`\n🚨 한도의 ${pct.toFixed(0)}%를 썼습니다 — 사용자에게 알릴 것.`);
  console.log(`   ⚠️ 어림값입니다. 청구 화면을 보시면 --calibrate로 다시 맞춰 주세요.`);
}
