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
const regress = args.includes("--regress");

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
    // 🎯 **실제 청구 분이 있으면 그걸 쓴다** (2026-09-11).
    //    벽시계(updated_at − created_at)는 큐에서 기다린 시간까지 세어 실제보다 길다.
    //    GitHub의 `/timing` API는 **진짜 청구되는 밀리초**를 준다 — 있으면 그게 참값이다.
    //    없으면 예전처럼 벽시계로 어림잡는다(늦게 알리는 것보다 일찍 알리는 게 낫다).
    const wall = (new Date(r.updated_at) - new Date(r.created_at)) / 60000;
    const billed = Number(r.billable_ms) > 0 ? Number(r.billable_ms) / 60000 : null;
    const min = billed != null ? billed : wall;
    const rec = { at: r.created_at, min: Math.round(min * 100) / 100, name: r.name || "" };
    if (billed != null) rec.billed = true;    // 어림값인지 참값인지 장부에 남긴다
    if (led.runs[r.id]) { if (led.runs[r.id].min !== rec.min) updated++; } else added++;
    led.runs[r.id] = rec;
  }
  save();
  if (!asJson) console.log(`📥 새로 담은 실행 ${added}개 (고쳐 담은 것 ${updated}개) · 장부 총 ${Object.keys(led.runs).length}개\n`);
}

// ── 🐢 갑자기 느려진 워크플로 찾기 (--regress) ───────────────────────────────
//
//   왜 필요한가 (2026-09-11, 실제로 크게 데였다):
//     장부의 마지막 기록(9/2)에서 「Audit seed」 평균은 **8.4분**이었다.
//     9/11에 다시 재 보니 **74.6분** — **9배**로 뛰어 있었다. 그동안 1,231번이 돌아
//     $175를 태웠는데 **아무도 안 보고 있었다.** 사용자가 청구 화면을 보고서야 알았다.
//
//   ⚠️ **합계만 보면 늦는다.** 합계는 "많이 썼네" 정도로만 보이고, 어느 워크플로가
//      언제부터 느려졌는지는 안 보인다. 그래서 **워크플로별로 요즘 대 예전을 견준다.**
//
//   ⚠️ 시끄러우면 아무도 안 본다(감사가 예전 항목 1,000건에 묻혔던 것과 같은 실수).
//      그래서 세 조건을 **다 만족할 때만** 짚는다 —
//        ① 요즘 평균이 예전 평균의 JUMP배 이상   ② 요즘 평균이 MIN_MIN분 이상
//        ③ 양쪽에 표본이 MIN_RUNS개 이상 (한두 번 튄 것은 우연이다)
if (regress) {
  // ⚠️ **첫 판은 "요즘 대 바로 앞 21일"로 견줬는데, 정작 잡으라고 만든 문제를 놓쳤다.**
  //    진짜 자료로 재 보니 Audit seed가 **2.3배**로 나와 문턱(2.5배)을 아슬아슬하게 비껴갔다.
  //    이유는 **서서히 느려졌기 때문**이다 — '바로 앞 21일'에 이미 망가진 회차가 섞여 있어
  //    비교 기준 자체가 오염돼 있었다. 서서히 삶아지는 개구리와 같다.
  //
  // → 그래서 기준을 **"이 워크플로가 가장 빨랐던 날"**로 바꿨다. 그게 '건강할 때의 값'이다.
  //    같은 자료로 다시 재니 **90.6배**가 나왔다. 문턱 5배에서 18배 여유로 잡힌다.
  //
  //    참고로 같은 잣대에서 Discover local은 3.6배다 — 도시마다 동네 수가 달라 원래 들쭉날쭉한
  //    작업이라 **경보는 안 울리고 표에만 보여 준다.** 시끄러우면 아무도 안 본다.
  const JUMP = 5;          // 가장 빨랐던 날의 몇 배부터 짚나
  const MIN_MIN = 5;       // 요즘 평균이 이보다 짧으면 짚지 않는다 (몇 초짜리는 배수가 잘 튄다)
  const MIN_RUNS = 3;      // 요즘 이만큼은 돌아 있어야 견준다
  const MIN_PER_DAY = 2;   // 기준이 될 '좋았던 날'은 2번 이상 돈 날만 (한 번 튄 것은 우연이다)
  const RECENT_DAYS = 3;   // '요즘'의 길이

  const recentCut = new Date(Date.now() - RECENT_DAYS * 86400000).toISOString().slice(0, 10);
  const byWf = new Map();
  for (const [, r] of Object.entries(led.runs || {})) {
    const day = String(r.at || "").slice(0, 10);
    if (!day) continue;
    const name = r.name || "(이름 없음)";
    if (!byWf.has(name)) byWf.set(name, { days: new Map(), recent: [] });
    const w = byWf.get(name);
    if (day >= recentCut) w.recent.push(r.min);
    else {
      if (!w.days.has(day)) w.days.set(day, []);
      w.days.get(day).push(r.min);
    }
  }

  const avg = (a) => a.reduce((s, x) => s + x, 0) / a.length;
  const rows = [], hits = [];
  for (const [name, { days, recent }] of byWf) {
    if (recent.length < MIN_RUNS) continue;
    const dayAvgs = [...days.values()].filter((v) => v.length >= MIN_PER_DAY).map(avg);
    if (!dayAvgs.length) continue;
    const best = Math.min(...dayAvgs);     // 가장 빨랐던 날 = 건강할 때의 값
    const now = avg(recent);
    if (!(best > 0)) continue;
    const x = now / best;
    rows.push({ name, best, now, x, n: recent.length });
    if (now >= MIN_MIN && x >= JUMP) hits.push({ name, best, now, x });
  }

  if (asJson) {
    console.log(JSON.stringify({ regress: hits.map((h) => ({ name: h.name, recentMin: +h.now.toFixed(1), bestMin: +h.best.toFixed(1), times: +h.x.toFixed(1) })), compared: rows.length }));
  } else {
    console.log(`🐢 갑자기 느려진 워크플로 찾기 — 요즘 ${RECENT_DAYS}일 대 **가장 빨랐던 날**\n`);
    if (!rows.length) {
      console.log("   견줄 자료가 모자랍니다 (요즘 3번 이상 돌고, 예전에 하루 2번 이상 돈 날이 있어야 합니다).");
      console.log("   → 장부가 매일 채워지면 며칠 뒤부터 보입니다. 정상입니다.");
    } else {
      for (const r of rows.sort((a, b) => b.x - a.x))
        console.log(`   ${r.name.padEnd(24)} 가장 빨랐을 때 ${r.best.toFixed(1).padStart(6)}분 → 요즘 ${r.now.toFixed(1).padStart(6)}분  (${r.x.toFixed(1)}배, ${r.n}회)`);
    }
    if (hits.length) {
      console.log(`\n🚨 **${hits.length}개가 느려졌습니다** (가장 빨랐던 날의 ${JUMP}배 넘음).`);
      for (const h of hits) console.log(`   · ${h.name} — ${h.best.toFixed(1)}분 → ${h.now.toFixed(1)}분 (${h.x.toFixed(1)}배)`);
      console.log("\n   데이터가 늘면서 '데이터 × 데이터' 꼴이 된 자리일 수 있습니다.");
      console.log("   큰 배열을 도는 루프 안에서 indexOf·find·filter를 부르고 있지 않은지 보세요.");
      console.log("   (2026-09-11: Audit seed가 0.8분 → 70.7분이 되도록 아무도 몰랐습니다. HANDOFF §25)");
    } else if (rows.length) {
      console.log(`\n✅ ${JUMP}배 넘게 느려진 워크플로는 없습니다.`);
    }
  }
  process.exit(hits.length ? 1 : 0);
}

// ── 집계 ────────────────────────────────────────────────────────────────────
if (!led.calibration) {
  console.error("❌ 기준점이 없습니다. 청구 화면(Settings → Billing)의 금액으로 먼저 맞추세요:");
  console.error("   node scripts/actions-spend.mjs --calibrate <금액> --at <ISO시각>");
  process.exit(1);
}
// 📅 **달로 끊어 센다 — 깃허브가 그렇게 청구하기 때문이다** (2026-10-09에 고쳤다).
//
//   그 전에는 「기준점(9/11 $175.17) + 그 뒤 전부」를 **쭉 더하기만** 했다.
//   그래서 10월이 되어 9월분 $185가 **이미 결제되어 끝났는데도** 장부는
//   「$188 / $200 = 94%」라고 말하고 있었다. 10월에 실제로 쓴 돈은 **$1.58**이다.
//
//   🚨 이게 왜 위험한가 — 눈금이 **천장에 붙어 버린다.**
//      ① 몇 달 뒤 평범한 달에도 99%를 넘겨 **거짓 경보**가 매일 울린다.
//         거짓 경보가 한 번 울리면 다음부터 아무도 그 경보를 안 믿는다 — 그게 제일 비싸다.
//      ② 반대로 **"이번 달 얼마 나가나"를 아예 못 알려 준다.** 그걸 알려고 만든 장부인데.
//
//   그래서 눈금을 **이번 달**로 바꾼다. 달이 바뀌면 저절로 0에서 다시 시작한다 —
//   사람이 달마다 손으로 맞출 일이 없다(그렇게 만들면 결국 아무도 안 한다. 9/11의 교훈).
const MONTH = new Date().toISOString().slice(0, 7); // UTC 기준 "2026-10"
const calAtThisMonth =
  led.calibration && led.calibration.at.slice(0, 7) === MONTH ? led.calibration : null;
// 기준점(청구 화면에서 본 진짜 금액)이 **이 달 안에 있을 때만** 그 금액부터 센다.
// 지난달 기준점은 이미 결제가 끝난 돈이라 이 달과 상관이 없다.
const since = calAtThisMonth ? calAtThisMonth.at : `${MONTH}-01T00:00:00Z`;
const after = Object.entries(led.runs).filter(
  ([, r]) => r.at.slice(0, 7) === MONTH && r.at > since,
);
const minutes = after.reduce((a, [, r]) => a + r.min, 0);
const spent = (calAtThisMonth ? calAtThisMonth.spent : 0) + minutes * (led.rate || RATE);
const pct = led.budget ? (spent / led.budget) * 100 : 0;

// 📈 **이번 달 예상 착지액** — 사장님이 제일 먼저 묻는 것이 이것이다.
//    지금까지 쓴 속도로 달 끝까지 갔을 때 얼마가 되나.
const 달시작 = new Date(`${MONTH}-01T00:00:00Z`).getTime();
const 달끝 = new Date(Date.UTC(Number(MONTH.slice(0, 4)), Number(MONTH.slice(5, 7)), 1)).getTime();
const 지난날 = Math.max(0.5, (Date.now() - 달시작) / 86400000);
const 남은날 = Math.max(0, (달끝 - Date.now()) / 86400000);
const 예상착지 = spent + (spent / 지난날) * 남은날;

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

// 💥 **"한 번만 더 돌면 넘는다"** — 이게 퍼센트보다 쓸모 있는 신호다 (2026-09-11 신설).
//   왜 필요한가: 한도의 97%를 썼어도 요즘 하루 $0.03만 쓰고 있으면 **137일이 남는다.**
//   그런데 예전 규칙(90% 넘으면 경보)은 그런 날에도 **매일 빨간 X를 띄운다.**
//   ⚠️ 매일 빨갛게 뜨는 경보는 **아무도 안 본다** — 감사가 예전 항목 1,000건에 묻혔던 것과 같다.
//   그래서 '가장 비싼 1회'를 재서, 남은 돈이 그보다 적을 때만 짚는다.
//   (역 채우기 1회가 330분 = $2.64다. 남은 돈이 그보다 적으면 다음 한 번에 넘는다.)
const BIG_DAYS = 30;
const bigRuns = Object.entries(led.runs || {})
  .filter(([, r]) => now - new Date(r.at).getTime() <= BIG_DAYS * DAY);
const biggest = bigRuns.length ? Math.max(...bigRuns.map(([, r]) => r.min)) * (led.rate || RATE) : 0;
const biggestName = bigRuns.length
  ? (bigRuns.reduce((a, b) => (a[1].min > b[1].min ? a : b))[1].name || "(이름 없음)") : "";
const oneMoreBlows = biggest > 0 && left < biggest;

// 언제 알리나 — 셋 중 하나면 알린다.
//   ① 3일 안에 바닥난다   ② 99%를 넘었다(속도와 무관하게 한 번은 알려야 한다)
//   ③ 가장 비싼 작업을 한 번만 더 돌려도 넘는다
const WARN_HARD = 99;
// 📈 ④ **이 달 예상 착지액이 한 달 한도를 넘는다.** 이것이 9월 사고를 막았을 신호다 —
//    9/11에 이미 하루 $12씩 태우고 있었으니 착지는 $300이 넘게 나왔을 것이다.
//    퍼센트는 "지금까지"만 말하고, 이건 "이대로 가면"을 말한다.
// ⚠️ **월초에는 추정이 사납다.** 1일에 $2를 쓰면 "30배 하면 $60"이 되어 멀쩡한 달에도
//    경보가 울린다. 그래서 **바닥선**을 둔다 — 이 달에 이미 한도의 20%를 쓴 뒤에만 본다.
//    9월로 되돌려 틀어 봤다: 9/1 하루에 $21(한도 $40의 52%)을 썼으므로 **바닥선을 넘고도
//    9월 1일에 울린다.** 반대로 평범한 10월(9일에 $1.8)은 바닥선에 못 미쳐 조용하다.
const 착지바닥 = led.budget * 0.2;
const 착지초과 = spent >= 착지바닥 && 예상착지 > led.budget;
const shouldWarn = daysLeft <= WARN_DAYS || pct >= WARN_HARD || oneMoreBlows || 착지초과;

if (asJson) {
  console.log(JSON.stringify({ month: MONTH, forecast: +예상착지.toFixed(2),
    since, minutes: Math.round(minutes), spent: +spent.toFixed(2),
    budget: led.budget, pct: +pct.toFixed(1), perDay: +perDay.toFixed(2),
    daysLeft: Number.isFinite(daysLeft) ? +daysLeft.toFixed(1) : null, emptyOn,
    warn: shouldWarn, biggestRun: +biggest.toFixed(2), biggestName, left: +left.toFixed(2) }));
} else {
  const BAR = 24;
  const on = Math.max(0, Math.min(BAR, Math.round((pct / 100) * BAR)));
  console.log(`💵 GitHub Actions — **${MONTH}** 한 달치 (실행 ${after.length}개)\n`);
  console.log(`   ${"█".repeat(on)}${"░".repeat(BAR - on)}  ${pct.toFixed(0)}%   약 $${spent.toFixed(2)} / 한 달 한도 $${led.budget}   (${Math.round(minutes).toLocaleString()}분)`);
  console.log(`   📈 이대로 가면 이 달 끝에 **약 $${예상착지.toFixed(2)}** (${지난날.toFixed(0)}일 썼고 ${남은날.toFixed(0)}일 남음)`);
  if (after.length) {
    console.log(`\n── 이 달, 워크플로별 ─────────────────────────────`);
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

  if (biggest > 0)
    console.log(`\n   가장 비싼 1회는 ${biggestName} $${biggest.toFixed(2)}입니다 (최근 ${BIG_DAYS}일).`);

  if (daysLeft <= WARN_DAYS)
    console.log(`\n🚨 **${daysLeft.toFixed(0)}일 뒤면 바닥입니다 — 사용자에게 지금 알릴 것.** (사용자 지시: 소진 3일 전부터)`);
  else if (oneMoreBlows)
    console.log(`\n🚨 **남은 돈 $${left.toFixed(2)}이 '${biggestName}' 1회($${biggest.toFixed(2)})보다 적습니다 — 한 번만 더 돌면 넘습니다.**`);
  else if (pct >= WARN_HARD)
    console.log(`\n🚨 한도의 ${pct.toFixed(0)}%를 썼습니다 — 사용자에게 알릴 것.`);
  else if (착지초과)
    console.log(`\n🚨 **이대로 가면 이 달 $${예상착지.toFixed(2)}로 한도($${led.budget})를 넘습니다 — 지금 줄일 것.**`);
  else if (pct >= WARN_AT * 100)
    console.log(`\n📌 한도의 ${pct.toFixed(0)}%를 썼지만 **요즘 쓰는 속도로는 ${daysLeft.toFixed(0)}일이 남습니다.**`
      + `\n   경보는 울리지 않습니다 — 매일 빨갛게 뜨면 아무도 안 보기 때문입니다.`);
  console.log(`   ⚠️ 어림값입니다. 청구 화면을 보시면 --calibrate로 다시 맞춰 주세요.`);
}
