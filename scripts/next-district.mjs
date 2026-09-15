// 🧭 "다음에 어느 시·도 · 어느 구를, 어느 동네 범위로 돌아야 하나"를 기계가 답한다.
//
// 왜 만들었나 (2026-07-31):
//   서울 25개 구를 돌면서 회차마다 **사람이 다음 예약을 손으로 걸고 있었다.**
//   그러면 세션이 끊기거나 깨어나지 못하는 순간 **사슬이 통째로 멈춘다.**
//
//   이 앱이 지금까지 사고를 줄여 온 방식은 늘 같았다 —
//   **사람 기억에 있던 규칙을 기계로 옮기는 것.**(감사 W9, 무소속 검사, 이어붙이기)
//
// 🌏 2026-08-10에 **전국으로 넓혔다** (사용자 지시: "전국 끝날때 까지 자동 진행").
//   서울만 보던 판은 서울이 끝나자 `plan: null`을 돌려줬다 — 자동 진행이 **거기서 멈춘다.**
//   이제 17개 시·도를 정해진 차례대로 훑는다. 서울이 끝나면 스스로 부산으로 넘어간다.
//
// 무엇을 보나:
//   · REGION_TREE의 시·도 × 시·군·구 × 법정동
//   · seed에 등록된 곳 수 → **빈 동네 비율**
//   · `data/seoul-progress.json` → 그 구를 몇 회차까지 돌았나 (이름은 옛날 것 그대로 둔다)
//   · `data/법정동-전체.json` → **칸이 다 만들어져 있나**(안 만들었으면 발굴부터 하면 안 된다)
//
// 어떻게 고르나:
//   ① 차례(PROVINCE_ORDER)대로 시·도를 본다 — 사용자와 정한 순서다
//   ② 그 시·도의 칸이 덜 만들어졌으면 **add-city-dongs를 먼저 돌리라고** 답한다
//   ③ 안 끝난 구 중 **동네가 많은 구부터** — 큰 구를 먼저 끝내야 뒤가 빨라진다
//   ④ 그 구의 다음 회차 동네 범위를 30개씩 끊어서 알려 준다
//
// 실행:
//   node scripts/next-district.mjs            사람이 읽는 표
//   node scripts/next-district.mjs --json     예약 루틴이 그대로 쓰는 값
//   node scripts/next-district.mjs --done 중구 --sido daejeon   그 구의 회차를 1 올린다
//        ⚠️ 이름이 여러 시·도에 겹치면 --sido 가 **필수**다 (중구는 6곳에 있다)
//   node scripts/next-district.mjs --sido busan   그 시·도만 표로 본다
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SEED_RESTAURANTS } from "../server/seed.js";
import { REGION_TREE } from "./lib/app-consts.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROGRESS = path.join(__dirname, "..", "data", "seoul-progress.json");
const DONG_FILE = path.join(__dirname, "..", "data", "법정동-전체.json");
// 🔀 한 회차에 도는 동네 수. **2026-09-15에 30 → 50으로 올렸다.**
//   30은 네이버 시절 숫자다(30 × 131메뉴 × 정렬2 ≈ 7,860회, 하루 한도 25,000 안에서).
//   발굴이 카카오로 바뀌면서 한도가 하루 10만 회가 됐다 — 50동이면 19,800회뿐이고,
//   시간도 50 × 1.5분 = 75분이라 Actions 6시간 상한에 한참 못 미친다.
//   50으로 맞추면 실제 운용과도 떨어지지 않는다:
//     · 사천(36동)·김해(42)·진주(49)는 **한 번에 다 돌았는데** 30 기준으로는
//       "2회차 중 1회차"로 남아 끝난 줄을 못 읽었다
//     · 창원(198동)은 정확히 4조각 — 넷을 나란히 띄우면 75분이다
const CHUNK = 50;

// 🗺️ 시·도 차례 — 사용자와 정한 순서(docs/전국-확장-계획.md §6).
//    관광객이 실제로 가는 곳부터다. 도(道)는 뒤로 뺐다 — 읍·면이 많아 품이 크다.
const PROVINCE_ORDER = [
  "seoul", "busan", "incheon", "jeju", "daegu", "daejeon", "gwangju", "ulsan", "sejong",
  "gyeonggi", "gangwon", "chungbuk", "chungnam", "jeonbuk", "jeonnam", "gyeongbuk", "gyeongnam",
];

// ⚠️ **열쇠(key)로 잇는다. 이름으로 이으면 틀린다** — 행정표준코드는 `강원특별자치도`인데
//    REGION_TREE는 `강원도`다. 이름으로 이었다가 강원·전북·제주가 0%로 찍힌 적이 있다.
const SIDO_BY_KEY = {
  seoul: "서울특별시", busan: "부산광역시", daegu: "대구광역시", incheon: "인천광역시",
  gwangju: "광주광역시", daejeon: "대전광역시", ulsan: "울산광역시", sejong: "세종특별자치시",
  gyeonggi: "경기도", gangwon: "강원특별자치도", chungbuk: "충청북도", chungnam: "충청남도",
  jeonbuk: "전북특별자치도", jeonnam: "전라남도", gyeongbuk: "경상북도", gyeongnam: "경상남도",
  jeju: "제주특별자치도",
};

// 빈 동네가 이 비율을 넘으면 "아직 안 끝난 구"로 본다.
//   실측 근거 — 끝낸 구: 종로 4/90(4%) · 중구 11/80(14%) · 성북 6/40(15%)
//              안 한 구: 용산 31/39(79%) · 영등포 33/36(92%)
//   30%면 둘이 확실히 갈린다. (모든 칸을 채울 필요는 없다 — 사무·상가 전용 구역이 있다)
const EMPTY_LIMIT = 0.30;

// 칸(REGION_TREE의 dongs)이 법정동의 이 비율보다 적으면 **아직 칸을 안 만든 것**으로 본다.
//   서울은 467개를 다 등록했고, 부산도 187개를 다 등록했다. 반쯤 있는 상태는 없다 —
//   add-city-dongs는 한 번에 그 시·도 전체를 채우기 때문이다.
//   0.6으로 둔 이유: REGION_TREE에 '해운대'처럼 법정동이 아닌 별칭이 섞여 있어 딱 맞진 않는다.
const CELL_LIMIT = 0.6;

const args = process.argv.slice(2);
const asJson = args.includes("--json");
const doneArg = args.includes("--done") ? args[args.indexOf("--done") + 1] : null;
const onlySido = args.includes("--sido") ? args[args.indexOf("--sido") + 1] : null;

// ── 법정동 자료: 시·군·구별 도시형 동 수 ────────────────────────────────────
const rows法 = fs.readFileSync(DONG_FILE, "utf8").trim().split("\n").map((l) => JSON.parse(l));
const officialDongs = {};   // "시·도 시군구" → 도시형 동 수
for (const r of rows法) {
  if (!/(동|가)$/.test(r.umd)) continue;
  const k = `${r.sido} ${r.sigungu}`;
  officialDongs[k] = (officialDongs[k] || 0) + 1;
}

let progress = {};
try { progress = JSON.parse(fs.readFileSync(PROGRESS, "utf8")); } catch { /* 처음이면 빈 값 */ }

// 🔑 회차 열쇠는 **`시도키:구이름`**이다.
//    맨 이름으로 두면 '남구'가 부산·대구·광주·울산에 다 있어 **한 구를 돌면 넷 다 끝난 걸로 찍힌다.**
//    옛 파일은 서울 구 이름만 들어 있으므로 그건 서울 것으로 읽어 준다.
const keyOf = (provKey, name) => `${provKey}:${name}`;
const roundsOf = (provKey, name) =>
  progress[keyOf(provKey, name)]?.rounds ?? (provKey === "seoul" ? progress[name]?.rounds || 0 : 0);

const cnt = {};
for (const r of SEED_RESTAURANTS.filter(Boolean)) cnt[r.region] = (cnt[r.region] || 0) + 1;

// ── 시·도 하나를 훑어 상태를 낸다 ───────────────────────────────────────────
function scan(provKey) {
  const prov = REGION_TREE.find((p) => p.key === provKey);
  if (!prov) return null;
  const sido = SIDO_BY_KEY[provKey] || prov.name;

  const rows = (prov.districts || []).map((d) => {
    const dongs = d.dongs || [];
    const places = dongs.reduce((a, x) => a + (cnt[x] || 0), 0);
    const empty = dongs.filter((x) => !(cnt[x] || 0)).length;
    const rounds = roundsOf(provKey, d.name);
    const emptyRatio = dongs.length ? empty / dongs.length : 1;
    const totalRounds = Math.ceil(dongs.length / CHUNK);
    const official = officialDongs[`${sido} ${d.name}`] ?? 0;
    // 🚨 **빈 동네 비율만으로 '끝났다'고 보면 뒤쪽 회차를 통째로 건너뛴다** (2026-07-31에 당했다).
    //   용산구 1회차(동 1~30)를 넣자마자 빈 동네가 31/39 → 3/39(8%)이 되어 이 스크립트가
    //   "용산 끝, 다음은 영등포"라고 답했다. 하지만 **동 31~39는 검색어로 한 번도 안 쓰였다.**
    //   그 칸들이 차 있던 건 1~30을 검색하다 지번이 그쪽으로 떨어진 가게가 딸려 왔기 때문이다.
    //   **시 이름만으로 검색하면 외곽이 빠진다**(CLAUDE.md)와 같은 사고다.
    //
    //   그래서 판정을 둘로 가른다:
    //     · 한 번도 시작 안 한 구(rounds 0) — 빈 동네 비율로 본다. 이 루틴이 생기기 전에
    //       손으로 끝낸 종로·중구·성북을 다시 돌지 않으려면 이 길이 있어야 한다.
    //     · 시작한 구 — **회차를 다 돌아야** 끝이다. 비율은 보지 않는다.
    const done = rounds === 0 ? emptyRatio < EMPTY_LIMIT : rounds >= totalRounds;
    return { name: d.name, dongs: dongs.length, official, places, empty, emptyRatio,
      rounds, done, totalRounds };
  });

  // 칸이 다 만들어졌나 — 법정동 대비 얼마나 등록돼 있나
  const haveCells = rows.reduce((a, r) => a + r.dongs, 0);
  const officialAll = Object.entries(officialDongs)
    .filter(([k]) => k.startsWith(sido + " "))
    .reduce((a, [, v]) => a + v, 0);
  // 시·군·구 자체가 REGION_TREE에 없는 곳 (add-city-dongs가 "이 구가 없습니다"로 죽는 자리)
  const haveNames = new Set(rows.map((r) => r.name));
  const missingGu = [...new Set(Object.keys(officialDongs)
    .filter((k) => k.startsWith(sido + " "))
    .map((k) => k.slice(sido.length + 1))
    .filter((g) => !g.includes(" ") && !haveNames.has(g)))];
  const needsCells = officialAll > 0 && haveCells / officialAll < CELL_LIMIT;

  return { provKey, sido, name: prov.name, rows, haveCells, officialAll, missingGu, needsCells };
}

// ── --done: 등록까지 끝난 뒤 회차를 1 올린다 ───────────────────────────────
if (doneArg) {
  // 🚨 **같은 이름의 구가 여러 시·도에 있다** (중구는 6곳, 서구·동구·남구·북구도 마찬가지).
  //    2026-08-24에 대전 중구를 마치고 `--done 중구`를 쳤더니 **울산 중구**가 완료로 찍혔다.
  //    "차례대로 뒤져 본다"는 규칙이 아직 안 끝난 시·도를 먼저 집었기 때문이다.
  //    → 이름이 겹치면 `--sido <열쇠>`를 **반드시** 받는다. 없으면 멈추고 후보를 보여 준다.
  const matches = PROVINCE_ORDER.map(scan).filter((s) => s && s.rows.some((r) => r.name === doneArg));
  if (matches.length > 1 && !onlySido) {
    console.error(`❌ "${doneArg}"는 ${matches.length}개 시·도에 있습니다 — 어느 것인지 --sido 로 짚어 주세요.`);
    for (const m of matches) console.error(`   node scripts/next-district.mjs --done ${doneArg} --sido ${m.provKey}   (${m.name})`);
    process.exit(1);
  }
  let hit = onlySido ? matches.find((s) => s.provKey === onlySido) : matches[0];
  if (onlySido && !hit) {
    console.error(`❌ ${onlySido} 에는 "${doneArg}" 가 없습니다.`);
    process.exit(1);
  }
  if (!hit) { console.error(`❌ "${doneArg}" 라는 시·군·구를 REGION_TREE에서 찾지 못했습니다.`); process.exit(1); }
  const k = keyOf(hit.provKey, doneArg);
  progress[k] = { rounds: roundsOf(hit.provKey, doneArg) + 1, at: new Date().toISOString().slice(0, 10) };
  fs.writeFileSync(PROGRESS, JSON.stringify(progress, null, 2) + "\n");
  console.log(`✅ ${hit.name} ${doneArg} ${progress[k].rounds}회차 완료로 기록했습니다.`);
  process.exit(0);
}

// ── 차례대로 훑어 다음 할 일을 고른다 ───────────────────────────────────────
const scans = PROVINCE_ORDER.map(scan).filter(Boolean);

let plan = null;
let active = null;
for (const s of scans) {
  const todo = s.rows.filter((r) => !r.done).sort((a, b) => b.dongs - a.dongs);
  // 칸이 덜 만들어진 시·도는 **발굴보다 칸이 먼저다.** 안 그러면 빈 곳이 안 보인다.
  if (s.needsCells) {
    active = s;
    plan = { step: "add-cells", sido: s.sido, cityKey: s.provKey,
      command: `node scripts/add-city-dongs.mjs --sido ${s.sido} --city-key ${s.provKey}`,
      have: s.haveCells, official: s.officialAll, missingGu: s.missingGu };
    break;
  }
  if (!todo.length) continue;
  active = s;
  const next = todo[0];
  const from = next.rounds * CHUNK + 1;
  const to = Math.min(next.dongs, (next.rounds + 1) * CHUNK);
  if (from <= next.dongs) {
    plan = { step: "discover", sido: s.sido, cityKey: s.provKey, city: next.name,
      dongs: `${from}-${to}`, round: next.rounds + 1, totalRounds: next.totalRounds,
      dongCount: to - from + 1, searches: (to - from + 1) * 131 * 2,
      lastRound: to >= next.dongs, remainingInSido: todo.length };
  }
  break;
}

const remainingSidos = scans.filter((s) => s.needsCells || s.rows.some((r) => !r.done)).length;

if (asJson) {
  console.log(JSON.stringify({ plan, remainingSidos }, null, 2));
  process.exit(0);
}

// ── 사람이 읽는 표 ──────────────────────────────────────────────────────────
function table(s) {
  const done = s.rows.filter((r) => r.done).length;
  console.log(`\n🧭 ${s.name} — ${s.rows.length}개 시·군·구 중 **${done}개 완료** (칸 ${s.haveCells}/${s.officialAll}동)\n`);
  console.log("     곳수    동  빈동네   회차   시·군·구");
  for (const r of [...s.rows].sort((a, b) => (a.done === b.done ? b.dongs - a.dongs : a.done ? -1 : 1))) {
    const mark = r.done ? "✅" : r.rounds ? "🔸" : "  ";
    console.log(`  ${mark} ${String(r.places).padStart(5)} ${String(r.dongs).padStart(4)} ${String(r.empty).padStart(4)}(${String(Math.round(r.emptyRatio * 100)).padStart(3)}%) ${String(r.rounds)}/${r.totalRounds}   ${r.name}`);
  }
  if (s.missingGu.length)
    console.log(`\n  ⬜ REGION_TREE에 칸이 아예 없는 시·군·구 ${s.missingGu.length}곳: ${s.missingGu.slice(0, 12).join(" · ")}${s.missingGu.length > 12 ? " …" : ""}`);
}

if (onlySido) {
  const s = scans.find((x) => x.provKey === onlySido || x.sido.startsWith(onlySido) || x.name === onlySido);
  if (!s) { console.error(`❌ "${onlySido}" 시·도를 찾지 못했습니다.`); process.exit(1); }
  table(s);
  process.exit(0);
}

console.log(`\n🌏 전국 — 17개 시·도 중 **${17 - remainingSidos}개 완료**`);
for (const s of scans) {
  const done = s.rows.filter((r) => r.done).length;
  const mark = s.needsCells ? "⬜" : done === s.rows.length ? "✅" : "🔸";
  console.log(`  ${mark} ${s.name.padEnd(7)} 구 ${String(done).padStart(2)}/${String(s.rows.length).padStart(2)} · 칸 ${String(s.haveCells).padStart(3)}/${String(s.officialAll).padStart(3)}동${s.needsCells ? "  ← 칸을 먼저 만들어야 한다" : ""}`);
}

if (active) table(active);

if (!plan) { console.log(`\n🎉 전국 17개 시·도를 모두 끝냈습니다.\n`); process.exit(0); }
if (plan.step === "add-cells") {
  console.log(`\n▶️ 다음: **${plan.sido}의 법정동 칸을 먼저 만든다** (지금 ${plan.have}/${plan.official}동)`);
  console.log(`   ${plan.command}          ← 맛보기`);
  console.log(`   ${plan.command} --apply  ← 반영`);
  if (plan.missingGu.length) console.log(`   ⚠️ 칸이 아예 없는 시·군·구 ${plan.missingGu.length}곳은 REGION_TREE에 districts부터 넣어야 한다`);
  console.log("");
} else {
  console.log(`\n▶️ 다음: **${plan.sido} ${plan.city}** ${plan.round}/${plan.totalRounds}회차 · dongs \`${plan.dongs}\` (${plan.dongCount}개 동)`);
  console.log(`   검색 약 ${plan.searches.toLocaleString()}회${plan.lastRound ? " · **이 구의 마지막 회차**" : ""}`);
  console.log(`   이 시·도에 남은 구 ${plan.remainingInSido}개 · 남은 시·도 ${remainingSidos}개\n`);
}
