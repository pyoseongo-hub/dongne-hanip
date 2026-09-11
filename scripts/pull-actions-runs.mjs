// 📥 GitHub에서 워크플로 실행 기록을 받아 장부가 먹을 수 있는 꼴로 적어 둔다.
//
// 왜 만들었나 (2026-09-11) — 요금이 예산의 97%($175/$180)까지 갔다.
//   장부(scripts/actions-spend.mjs)는 **이미 있었다.** 그런데 9/2 이후가 하나도 안 담겨
//   있었다. 사람이 손으로 `--add` 해야만 채워지는 구조였기 때문이다. 장부는 "$120"이라
//   말하는데 실제는 $175였다.
//   → **검사는 사람 손을 기다리면 안 된다.** 이 스크립트가 Actions 안에서 매일 돈다.
//
// ⚠️ **`gh` 명령을 쓰지 않는다** (2026-09-11에 한 번 데였다).
//    처음 판은 실행 하나마다 `gh api`를 불렀다. 300개면 **프로그램을 300번 새로 띄우는 꼴**이라
//    7분이 지나도 안 끝났다(천장 10분). 지금은 fetch로 **한꺼번에 여러 개씩** 받는다.
//    같은 병이다 — '한 건마다 처음부터 다시'가 비싸다.
//
// 쓰는 법 (Actions 안에서만):
//   GH_TOKEN=... GITHUB_REPOSITORY=owner/repo node scripts/pull-actions-runs.mjs --out runs.json
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const OUT = args.includes("--out") ? args[args.indexOf("--out") + 1] : "runs.json";
const PAGES = Number(args.includes("--pages") ? args[args.indexOf("--pages") + 1] : 3);
const CONCURRENCY = 10;          // 한꺼번에 몇 개씩 물어보나
const TIMING_CAP = 250;          // 한 회차에 새로 잴 실행 수 천장 (나머지는 다음 날)

const REPO = process.env.GITHUB_REPOSITORY;
const TOKEN = process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
if (!REPO) { console.error("❌ GITHUB_REPOSITORY가 없습니다 (Actions 안에서만 돕니다)."); process.exit(1); }
if (!TOKEN) { console.error("❌ GH_TOKEN(또는 GITHUB_TOKEN)이 없습니다."); process.exit(1); }

const api = async (p) => {
  const res = await fetch(`https://api.github.com/${p}`, {
    headers: { Authorization: `Bearer ${TOKEN}`, Accept: "application/vnd.github+json", "User-Agent": "kfood-spend-watch" },
  });
  if (!res.ok) throw new Error(`${res.status} ${p}`);
  return res.json();
};

// 장부에 이미 **진짜 청구 분**으로 담긴 것은 다시 안 묻는다 (호출을 아낀다).
let known = new Set();
try {
  const led = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "actions-spend.json"), "utf8"));
  known = new Set(Object.entries(led.runs || {}).filter(([, r]) => r.billed).map(([id]) => String(id)));
} catch { /* 장부가 없으면 전부 새로 받는다 */ }

const runs = [];
for (let page = 1; page <= PAGES; page++) {
  let res;
  try { res = await api(`repos/${REPO}/actions/runs?per_page=100&page=${page}`); }
  catch (e) { console.error(`⚠️ ${page}쪽을 못 받았습니다: ${String(e.message).slice(0, 120)}`); break; }
  const list = res.workflow_runs || [];
  if (!list.length) break;
  runs.push(...list);
}
console.log(`📄 실행 목록 ${runs.length}개를 받았습니다.`);

// 아직 실제 청구 분을 모르는 것만 고른다.
const need = runs.filter((r) => r.status === "completed" && !known.has(String(r.id))).slice(0, TIMING_CAP);
let timed = 0, failed = 0;

// 여러 개를 한꺼번에 물어본다 — 하나씩 물으면 300개에 7분이 넘는다.
let cursor = 0;
await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
  while (cursor < need.length) {
    const r = need[cursor++];
    try {
      const t = await api(`repos/${REPO}/actions/runs/${r.id}/timing`);
      // billable은 {UBUNTU:{total_ms}, WINDOWS:{…}} 꼴이다 — 다 더한다.
      const total = Object.values(t.billable || {}).reduce((s, v) => s + (Number(v.total_ms) || 0), 0);
      if (total > 0) { r.billable_ms = total; timed++; }
    } catch { failed++; }
  }
}));

fs.writeFileSync(OUT, JSON.stringify({ workflow_runs: runs }, null, 0));
const rest = runs.filter((r) => r.status === "completed" && !known.has(String(r.id))).length - need.length;
console.log(`📥 실제 청구 분을 새로 잰 것 ${timed}개${failed ? ` · 못 잰 것 ${failed}개` : ""}${rest > 0 ? ` · 다음 회차로 미룬 것 ${rest}개` : ""} → ${OUT}`);
