// 📥 GitHub에서 워크플로 실행 기록을 받아 장부가 먹을 수 있는 꼴로 적어 둔다.
//
// 왜 만들었나 (2026-09-11) — 요금이 예산의 97%($175/$180)까지 갔다.
//   장부(scripts/actions-spend.mjs)는 **이미 있었다.** 그런데 9/8 이후 3일치가
//   하나도 안 담겨 있었다. 사람이 손으로 `--add` 해야만 채워지는 구조였기 때문이다.
//   그래서 장부는 "$120"이라고 말하고 있는데 실제로는 $175였다.
//   → **검사는 사람 손을 기다리면 안 된다.** 이 스크립트가 Actions 안에서 매일 돈다.
//
// ✅ Actions 안에서는 `gh`와 GITHUB_TOKEN이 있어 청구 API에 닿는다
//    (이 개발 환경에서는 바깥 인터넷이 막혀 있어 안 된다 — 그래서 그동안 손으로 했다).
//
// 쓰는 법: node scripts/pull-actions-runs.mjs --out runs.json [--pages 3]
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const OUT = args.includes("--out") ? args[args.indexOf("--out") + 1] : "runs.json";
const PAGES = Number(args.includes("--pages") ? args[args.indexOf("--pages") + 1] : 3);
const REPO = process.env.GITHUB_REPOSITORY;
if (!REPO) { console.error("❌ GITHUB_REPOSITORY가 없습니다 (Actions 안에서만 돕니다)."); process.exit(1); }

const gh = (p) => JSON.parse(execFileSync("gh", ["api", p], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }));

// 장부에 이미 **진짜 청구 분**으로 담긴 것은 다시 안 묻는다 (호출을 아낀다).
let known = new Set();
try {
  const led = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "actions-spend.json"), "utf8"));
  known = new Set(Object.entries(led.runs || {}).filter(([, r]) => r.billed).map(([id]) => String(id)));
} catch { /* 장부가 없으면 전부 새로 받는다 */ }

const runs = [];
for (let page = 1; page <= PAGES; page++) {
  let res;
  try { res = gh(`repos/${REPO}/actions/runs?per_page=100&page=${page}`); }
  catch (e) { console.error(`⚠️ ${page}쪽을 못 받았습니다: ${String(e.message).slice(0, 120)}`); break; }
  const list = res.workflow_runs || [];
  if (!list.length) break;
  runs.push(...list);
}

let timed = 0, failed = 0;
for (const r of runs) {
  if (r.status !== "completed" || known.has(String(r.id))) continue;
  try {
    const t = gh(`repos/${REPO}/actions/runs/${r.id}/timing`);
    // billable은 {UBUNTU:{total_ms}, WINDOWS:{…}} 꼴이다 — 다 더한다.
    const total = Object.values(t.billable || {}).reduce((s, v) => s + (Number(v.total_ms) || 0), 0);
    if (total > 0) { r.billable_ms = total; timed++; }
  } catch { failed++; }
}

fs.writeFileSync(OUT, JSON.stringify({ workflow_runs: runs }, null, 0));
console.log(`📥 실행 ${runs.length}개를 받았습니다 (실제 청구 분을 새로 잰 것 ${timed}개${failed ? `, 못 잰 것 ${failed}개` : ""}) → ${OUT}`);
