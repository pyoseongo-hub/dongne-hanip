// 🧭 "다음에 어느 구를, 어느 동네 범위로 돌아야 하나"를 기계가 답한다.
//
// 왜 만들었나 (2026-07-31):
//   서울 25개 구를 돌면서 회차마다 **사람이 다음 예약을 손으로 걸고 있었다.**
//   그러면 세션이 끊기거나 깨어나지 못하는 순간 **사슬이 통째로 멈춘다.**
//   실제로 예약 목록을 보니 살아 있는 건 하나뿐이었고 나머지는 전부 발사 완료였다.
//
//   이 앱이 지금까지 사고를 줄여 온 방식은 늘 같았다 —
//   **사람 기억에 있던 규칙을 기계로 옮기는 것.**(감사 W9, 무소속 검사, 이어붙이기)
//   '다음에 뭘 할지'도 같은 자리에 있다. 그래서 옮긴다.
//
// 무엇을 보나:
//   · REGION_TREE의 서울 25개 구 × 각 구의 법정동
//   · seed에 등록된 곳 수 → **빈 동네 비율**
//   · `data/seoul-progress.json` → 그 구를 몇 회차까지 돌았나
//
// 어떻게 고르나:
//   ① 아직 안 끝난 구(빈 동네 비율이 문턱 이상) 중에서
//   ② **동네가 많은 구부터** — 큰 구를 먼저 끝내야 뒤가 빨라진다(사용자와 정한 순서)
//   ③ 그 구의 다음 회차 동네 범위를 30개씩 끊어서 알려 준다
//
// 실행:
//   node scripts/next-district.mjs            사람이 읽는 표
//   node scripts/next-district.mjs --json     예약 루틴이 그대로 쓰는 값
//   node scripts/next-district.mjs --done 용산구   그 구의 회차를 1 올린다(등록 끝난 뒤)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SEED_RESTAURANTS } from "../server/seed.js";
import { REGION_TREE } from "./lib/app-consts.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROGRESS = path.join(__dirname, "..", "data", "seoul-progress.json");
const CHUNK = 30; // 한 회차에 도는 동네 수 (30 × 131메뉴 × 정렬2 ≈ 7,860회)

// 빈 동네가 이 비율을 넘으면 "아직 안 끝난 구"로 본다.
//   실측 근거 — 끝낸 구: 종로 4/90(4%) · 중구 11/80(14%) · 성북 6/40(15%)
//              안 한 구: 용산 31/39(79%) · 영등포 33/36(92%)
//   30%면 둘이 확실히 갈린다. (모든 칸을 채울 필요는 없다 — 사무·상가 전용 구역이 있다)
const EMPTY_LIMIT = 0.30;

const args = process.argv.slice(2);
const asJson = args.includes("--json");
const doneArg = args.includes("--done") ? args[args.indexOf("--done") + 1] : null;

let progress = {};
try { progress = JSON.parse(fs.readFileSync(PROGRESS, "utf8")); } catch { /* 처음이면 빈 값 */ }

// --done: 등록까지 끝난 뒤 회차를 1 올린다
if (doneArg) {
  progress[doneArg] = { rounds: (progress[doneArg]?.rounds || 0) + 1, at: new Date().toISOString().slice(0, 10) };
  fs.writeFileSync(PROGRESS, JSON.stringify(progress, null, 2) + "\n");
  console.log(`✅ ${doneArg} ${progress[doneArg].rounds}회차 완료로 기록했습니다.`);
  process.exit(0);
}

const cnt = {};
for (const r of SEED_RESTAURANTS.filter(Boolean)) cnt[r.region] = (cnt[r.region] || 0) + 1;

const seoul = REGION_TREE.find((p) => p.key === "seoul");
const rows = seoul.districts.map((d) => {
  const dongs = d.dongs || [];
  const places = dongs.reduce((a, x) => a + (cnt[x] || 0), 0);
  const empty = dongs.filter((x) => !(cnt[x] || 0)).length;
  const rounds = progress[d.name]?.rounds || 0;
  const emptyRatio = dongs.length ? empty / dongs.length : 1;
  return { name: d.name, dongs: dongs.length, places, empty, emptyRatio, rounds,
    done: emptyRatio < EMPTY_LIMIT,
    totalRounds: Math.ceil(dongs.length / CHUNK) };
});

// 안 끝난 구 중 **동네가 많은 순** — 큰 구를 먼저 끝낸다
const todo = rows.filter((r) => !r.done).sort((a, b) => b.dongs - a.dongs);
const next = todo[0] || null;

let plan = null;
if (next) {
  const from = next.rounds * CHUNK + 1;
  const to = Math.min(next.dongs, (next.rounds + 1) * CHUNK);
  if (from <= next.dongs) {
    plan = { city: next.name, dongs: `${from}-${to}`, round: next.rounds + 1,
      totalRounds: next.totalRounds, dongCount: to - from + 1,
      searches: (to - from + 1) * 131 * 2,
      lastRound: to >= next.dongs };
  }
}

if (asJson) { console.log(JSON.stringify({ plan, remaining: todo.length }, null, 2)); process.exit(0); }

console.log(`\n🧭 서울 진행 상황 — 25개 구 중 **${rows.filter((r) => r.done).length}개 완료**\n`);
console.log("     곳수    동  빈동네   회차   구");
for (const r of rows.sort((a, b) => (a.done === b.done ? b.dongs - a.dongs : a.done ? -1 : 1))) {
  const mark = r.done ? "✅" : r.rounds ? "🔸" : "  ";
  console.log(`  ${mark} ${String(r.places).padStart(5)} ${String(r.dongs).padStart(4)} ${String(r.empty).padStart(4)}(${String(Math.round(r.emptyRatio * 100)).padStart(3)}%) ${String(r.rounds)}/${r.totalRounds}   ${r.name}`);
}

if (!plan) { console.log(`\n🎉 서울 25개 구를 모두 끝냈습니다.\n`); process.exit(0); }
console.log(`\n▶️ 다음: **${plan.city}** ${plan.round}/${plan.totalRounds}회차 · dongs \`${plan.dongs}\` (${plan.dongCount}개 동)`);
console.log(`   검색 약 ${plan.searches.toLocaleString()}회${plan.lastRound ? " · **이 구의 마지막 회차**" : ""}`);
console.log(`   남은 구 ${todo.length}개\n`);
