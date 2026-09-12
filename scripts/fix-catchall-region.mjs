// 🏘️ **임시 칸에 갇힌 곳을 제 동네로 옮긴다** (2026-09-12 신설).
//
// 무엇이 문제인가:
//   REGION_TREE에는 시·군마다 **"동네를 못 가른 것"을 담는 임시 칸**이 있다 —
//   칸 이름이 시 이름 그대로다(안동시의 "안동", 인천 부평구의 "부평").
//   발굴 때 지번에서 동네를 못 뽑으면 여기로 떨어진다.
//   전국 100개 시·군에 **4,339곳**이 이 칸에 갇혀 있어 앱에서 동네별로 안 찾아진다.
//
//   ⚠️ 왜 못 뽑았나 — 두 가지가 겹쳤다 (안동시로 확인):
//     ① 주소는 "삼산동"인데 칸 이름은 **"삼산동(경상북도)"** — 괄호 때문에 안 맞았다
//     ② 옥동·태화동처럼 **칸 자체가 없는** 동네가 있다 (이건 여기서 못 고친다)
//
// 왜 검색이 필요 없나:
//   `data/candidates-*.json`에 발굴 당시 **지번 주소가 그대로 남아 있다.**
//   206개 파일에 37만 건이다. 그걸 다시 읽어 맞추면 API를 한 번도 안 부른다.
//
// 🚨 **가장 큰 위험은 '같은 이름의 다른 가게'다.** "김밥천국"은 전국에 널려 있다.
//    그래서 **시·군 + 상호**를 열쇠로 쓰고, 그 안에서도 **동네가 갈리면 건너뛴다.**
//    빈 칸이 틀린 동네보다 낫다 (CLAUDE.md 정확도 기준).
//
// 쓰는 법:
//   node scripts/fix-catchall-region.mjs            맛보기 (파일을 안 고친다)
//   node scripts/fix-catchall-region.mjs --apply    실제로 고친다
//   node scripts/fix-catchall-region.mjs --city 안동시   한 시·군만
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SEED_RESTAURANTS } from "../server/seed.js";
import { REGION_TREE } from "./lib/app-consts.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const APPLY = args.includes("--apply");
const ONLY = args.includes("--city") ? args[args.indexOf("--city") + 1] : null;
const VERBOSE = args.includes("--verbose");
const SEED_FILE = path.join(__dirname, "..", "server", "seed.js");
const squeeze = (s) => String(s || "").replace(/\s+/g, "");
const bare = (s) => String(s || "").replace(/\(.*?\)/g, "").trim();

// ── ① 임시 칸이 어디에 있나 ─────────────────────────────────────────────────
const catchAll = new Map();      // 임시 칸 이름 → { sido, gu, dongs }
for (const p of REGION_TREE) {
  for (const d of p.districts || []) {
    const cityBare = d.name.replace(/(시|군|구)$/, "");
    if ((d.dongs || []).includes(cityBare)) catchAll.set(cityBare, { sido: p.name, gu: d.name, dongs: d.dongs });
  }
}

// ── ② 후보 파일에서 '시·군 + 상호 → 주소'를 만든다 ──────────────────────────
//    같은 시·군 안에서 같은 상호가 **다른 주소**로 두 번 나오면 그 열쇠는 버린다.
const addrOf = new Map();        // "안동시|까치구멍집" → 주소 (또는 null = 애매함)
let ambiguous = 0;
const dataDir = path.join(__dirname, "..", "data");
for (const f of fs.readdirSync(dataDir)) {
  if (!/^candidates-.*\.json$/.test(f)) continue;
  let j;
  try { j = JSON.parse(fs.readFileSync(path.join(dataDir, f), "utf8")); } catch { continue; }
  const city = j.city || "";
  for (const c of j.candidates || []) {
    if (!c.name || !c.address) continue;
    const key = `${city}|${squeeze(c.name)}`;
    const prev = addrOf.get(key);
    if (prev === undefined) addrOf.set(key, c.address);
    else if (prev !== null && prev !== c.address) { addrOf.set(key, null); ambiguous++; }
  }
}

// ── ③ 옮길 수 있는 곳을 고른다 ──────────────────────────────────────────────
const moves = [];                // { id, name, from, to, address }
const noAddr = [], noCell = [], ambig = [];
const missingCells = new Map();  // 칸이 없어 못 옮긴 동네 이름 → 건수
for (const r of SEED_RESTAURANTS) {
  if (!r || !catchAll.has(r.region)) continue;
  const info = catchAll.get(r.region);
  if (ONLY && info.gu !== ONLY) continue;

  const addr = addrOf.get(`${info.gu}|${squeeze(r.name)}`);
  if (addr === undefined) { noAddr.push(r); continue; }
  if (addr === null) { ambig.push(r); continue; }        // 같은 이름이 여러 주소 — 건너뛴다

  // 주소에서 시·군 바로 뒤의 한 단위를 뽑는다 ("경북 안동시 풍천면 갈전리 1422" → 풍천면)
  // ⚠️ **구가 있는 시는 한 단계 더 들어가야 한다** (2026-09-12에 맛보기로 잡았다).
  //    안양시·성남시·고양시처럼 시 아래 구가 있으면 "경기 안양시 만안구 안양동 …"이 되어
  //    바로 뒤 단위가 **"만안구"**로 잡힌다 — 그건 동네가 아니다(957건이 그랬다).
  //    구로 끝나면 그 다음 단위를 본다.
  const m = new RegExp(`${info.gu.replace(/(시|군|구)$/, "")}[시군구]?\\s+(\\S+)(?:\\s+(\\S+))?`).exec(addr);
  if (!m) { noCell.push(r); continue; }
  const unit = (/구$/.test(m[1]) && m[2]) ? m[2] : m[1];

  // 칸 목록에서 찾는다 — 괄호를 뗀 이름끼리도 맞춰 본다("삼산동" ↔ "삼산동(경상북도)")
  const hit = info.dongs.find((x) => x === unit) || info.dongs.find((x) => bare(x) === unit);
  if (!hit) { noCell.push(r); missingCells.set(unit, (missingCells.get(unit) || 0) + 1); continue; }
  if (hit === r.region) continue;                         // 이미 제자리
  moves.push({ id: r.id, name: r.name, from: r.region, to: hit, address: addr });
}

// ── ④ 보고 ─────────────────────────────────────────────────────────────────
const stuck = SEED_RESTAURANTS.filter((r) => r && catchAll.has(r.region) && (!ONLY || catchAll.get(r.region).gu === ONLY)).length;
console.log(`🏘️  임시 칸에 갇힌 곳 ${stuck.toLocaleString()}곳${ONLY ? ` (${ONLY})` : " (전국)"}\n`);
console.log(`   ✅ 옮길 수 있다        ${moves.length.toLocaleString()}곳`);
console.log(`   ⏭️  후보 파일에 없다    ${noAddr.length.toLocaleString()}곳  (발굴 전에 손으로 넣은 곳)`);
console.log(`   ⏭️  칸이 없다          ${noCell.length.toLocaleString()}곳  (REGION_TREE에 그 동네 칸을 먼저 만들어야 한다)`);
console.log(`   ⏭️  이름이 겹쳐 애매하다 ${ambig.length.toLocaleString()}곳  (같은 시·군에 같은 상호가 여러 주소 — 일부러 건드리지 않는다)`);

const byGu = {};
for (const m of moves) { const g = catchAll.get(m.from).gu; byGu[g] = (byGu[g] || 0) + 1; }
console.log(`\n── 시·군별로 옮길 수 ──`);
for (const [g, n] of Object.entries(byGu).sort((a, b) => b[1] - a[1]).slice(0, VERBOSE ? 999 : 12))
  console.log(`   ${String(n).padStart(5)}곳  ${g}`);

console.log(`\n── 표본 8곳 ──`);
for (const m of moves.slice(0, 8)) console.log(`   ${String(m.id).padEnd(7)} ${m.name.padEnd(18)} ${m.from} → ${m.to}    (${m.address})`);

if (missingCells.size) {
  console.log(`\n── 칸이 없어 못 옮긴 동네 상위 10 (REGION_TREE에 추가하면 풀린다) ──`);
  for (const [k, v] of [...missingCells].sort((a, b) => b[1] - a[1]).slice(0, 10)) console.log(`   ${String(v).padStart(5)}건  ${k}`);
}

if (!APPLY) { console.log(`\n(보기만 했습니다. 실제로 옮기려면 --apply)`); process.exit(0); }

// ── ⑤ seed.js를 고친다 ─────────────────────────────────────────────────────
//    ⚡ 곳마다 indexOf로 훑으면 86MB × 곳 수가 된다(감사 B9가 그 병으로 71분을 먹었다).
//       **한 번만 훑어 목차를 만들고 마지막에 한 번만 이어 붙인다.**
const src = fs.readFileSync(SEED_FILE, "utf8");
const spans = new Map();
{
  const head = /\n {2}\{/g;
  const starts = [], ids = [];
  let m;
  while ((m = head.exec(src))) {
    const st = m.index + 1;
    const idm = /id:\s*(\d+),/.exec(src.slice(st, st + 200)) || /id:\s*(\d+),/.exec(src.slice(st, st + 4000));
    starts.push(st); ids.push(idm ? Number(idm[1]) : null);
  }
  for (let i = 0; i < starts.length; i++)
    if (ids[i] != null) spans.set(ids[i], [starts[i], i + 1 < starts.length ? starts[i + 1] : src.length]);
}

const edits = [];
let changed = 0;
const missed = [];
for (const mv of moves) {
  const span = spans.get(mv.id);
  if (!span) { missed.push(mv.id); continue; }
  const chunk = src.slice(span[0], span[1]);
  // ⚠️ **들여쓰기 4칸 이하 = 가게 자신의 칸.** 메뉴 안에도 비슷한 칸이 있을 수 있다(감사 B9 교훈).
  //    🕳️ 정규식으로 `\n + 들여쓰기 + region:`을 찾았더니 **한 곳도 못 찾았다**(2026-09-12).
  //       seed.js는 `  { id: 1, grade: "red", region: "성수동", …` 꼴이라 region이
  //       **항목의 첫 줄**에 있고, 덩어리를 자르면 그 앞의 줄바꿈이 사라진다.
  //       그래서 정규식 대신 **줄의 들여쓰기를 직접 잰다.**
  const needle = `region: "${mv.from}"`;
  let at = chunk.indexOf(needle), hit = -1;
  while (at >= 0) {
    const lineStart = chunk.lastIndexOf("\n", at) + 1;        // 0이면 덩어리 첫 줄
    const indent = (chunk.slice(lineStart).match(/^ */) || [""])[0].length;
    if (indent <= 4) { hit = at; break; }                     // 가게 자신의 칸
    at = chunk.indexOf(needle, at + 1);
  }
  if (hit < 0) { missed.push(mv.id); continue; }
  edits.push([span[0], span[1], chunk.slice(0, hit) + `region: "${mv.to}"` + chunk.slice(hit + needle.length)]);
  changed++;
}

edits.sort((a, b) => a[0] - b[0]);
const out = [];
let cur = 0;
for (const [s, e, chunk] of edits) { if (s < cur) continue; out.push(src.slice(cur, s), chunk); cur = e; }
out.push(src.slice(cur));
fs.writeFileSync(SEED_FILE, out.join(""));

console.log(`\n✅ ${changed.toLocaleString()}곳을 옮겼습니다.`);
if (missed.length) console.log(`⚠️ ${missed.length}곳은 자리를 못 찾아 건너뛰었습니다: ${missed.slice(0, 5).join(", ")}`);
console.log(`→ 이어서 반드시: node scripts/audit-seed.mjs  (❌ 0건 확인)`);
