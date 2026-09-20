#!/usr/bin/env node
/**
 * 음식 종류 번역을 seed.js 에서 빼내 **사전 한 벌**로 만든다.
 *
 * 왜 (2026-09-20 — 100MB 벽에 두 번째로 부딪히고 나서)
 * ────────────────────────────────────────────────────
 * 베트남어를 넣자 seed.js 가 101.97MB 가 돼 GitHub 가 푸시를 거부했다. 이름 복사본
 * 411,837개(10.7MB)를 지워 84MB 로 내렸는데, 베트남어를 다시 넣으니 **91.3MB** 다.
 * 언어 하나에 **약 7MB** 씩 먹으니 다음 언어에서 또 막힌다.
 *
 * 원인은 이 저장소에서 오늘 내내 나온 것과 같다 —
 *   **서로 다른 값은 1,104가지뿐인데 207,312번 저장하고 있다.**
 *     cuisineEn 6.7 + cuisineJa 6.5 + cuisineZh 5.1 + cuisineZhTW 3.5 + cuisineVi …
 *
 *   사전으로 뺄 수 있는 칸   940,900개 · 29.1MB
 *   가게에 남겨야 하는 칸        579개 ·  0.0MB   ← 손으로 쓴 값
 *   사전 자체                1,104가지 ·  0.2MB
 *   → 91.3MB 에서 약 29MB 가 빠지고, **새 언어는 seed.js 를 전혀 안 키운다.**
 *
 * 🚨 **통째로 묶으면 안 된다.** 같은 한국어 종류가 다른 번역을 쓰는 곳이 243군데 있다:
 *      카페   → "Cafe" / "Coffee roastery" / "Surf cafe"
 *      감자탕 → "Gamjatang" / "Gamjatang (pork bone stew)" / "Pork-bone stew"
 *    손으로 골라 넣은 가게의 **그 집만의 설명**이다. 묶으면 사라진다.
 *    → **다수값만 사전으로 빼고, 다른 값을 쓰는 곳은 가게에 그대로 남긴다.**
 *
 * 🧨 가게 칸은 **모양이 두 가지다**(자기 줄 / 한 줄 통째). 줄머리로 고정하지 않는다.
 *    메뉴 안에는 cuisine 칸이 없다 — 207,312줄 전수 확인했다.
 *
 * 쓰는 법:
 *   node scripts/extract-cuisine-dict.mjs            # 맛보기
 *   node scripts/extract-cuisine-dict.mjs --apply    # 사전 만들고 seed.js 에서 빼기
 */
import fs from "fs";
import path from "path";
import readline from "readline";
import { SEED_RESTAURANTS } from "../server/seed.js";

const APPLY = process.argv.includes("--apply");
const SEED = path.join(process.cwd(), "server/seed.js");
const OUT = SEED + ".tmp";
const DICT_FILE = path.join(process.cwd(), "data/cuisine-i18n.json");
// 사전으로 뺄 칸들. `cuisine`(한국어 원문)은 **가게에 남는다** — 그게 사전의 열쇠다.
const FIELDS = ["cuisineEn", "cuisineJa", "cuisineZh", "cuisineZhTW", "cuisineVi",
                "cuisineTh", "cuisineId", "cuisineRu", "cuisineFr", "cuisineDe", "cuisineEs"];

// ── 1단계: 사전에 담을 값을 고른다 ───────────────────────────────────────────
//
// 🚨 규칙은 **하나**다 — 「그 종류의 **모든 곳**에 있는 칸만 사전으로 뺀다」.
//
//    처음엔 "가장 많이 쓰인 값"만 보고 뺐다가 데였다. 어떤 칸은 **있는 곳과 없는 곳이 섞여**
//    있는데(종류·칸 짝 29개), 없는 곳은 앱의 대체 규칙(loc)이 **그 집의 영어**를 보여 주고 있었다.
//    사전이 그 빈 칸을 채우면 **그 집만의 설명을 덮어쓴다.**
//      id 738 제육볶음 — cuisineJa 가 없어서 그 집 영어 "Spicy stir-fried pork" 가 나왔는데,
//      사전이 다른 집들의 "Stir-fried pork" 를 끼워 넣어 바뀌어 버렸다.
//    → **없던 칸은 절대 만들지 않는다.** 섞여 있는 칸은 통째로 가게에 남긴다.
//    비용은 거의 없다: 29.1MB 대신 28.9MB 가 빠지고, 남는 건 9,542칸(0.2MB)뿐이다.
const stat = new Map();
for (const r of SEED_RESTAURANTS) {
  if (!r || !r.cuisine) continue;
  if (!stat.has(r.cuisine)) {
    stat.set(r.cuisine, { n: 0, present: {}, values: {} });
  }
  const t = stat.get(r.cuisine);
  t.n++;
  for (const f of FIELDS) {
    if (r[f] === undefined) continue;
    t.present[f] = (t.present[f] || 0) + 1;
    (t.values[f] = t.values[f] || new Map()).set(r[f], (t.values[f].get(r[f]) || 0) + 1);
  }
}
const dict = {};
for (const [ko, t] of [...stat].sort((a, b) => a[0].localeCompare(b[0], "ko"))) {
  const row = {};
  for (const f of FIELDS) {
    if (!t.values[f]) continue;
    if (t.present[f] !== t.n) continue;          // ← 한 곳이라도 비어 있으면 사전에 안 담는다
    row[f] = [...t.values[f]].sort((a, b) => b[1] - a[1])[0][0];
  }
  if (Object.keys(row).length) dict[ko] = row;
}

// ── 2단계: 사전과 **똑같은 값만** seed.js 에서 뺀다 ───────────────────────────
const STR = `"(?:[^"\\\\]|\\\\.)*"`;
const RUN = new RegExp(`cuisine: (${STR})((?:, cuisine[A-Za-z]+: ${STR})*)`);
const un = (s) => JSON.parse(s);

const out = APPLY ? fs.createWriteStream(OUT) : null;
let lines = 0, removed = 0, kept = 0, bytes = 0;
const keptEx = [];
const rl = readline.createInterface({ input: fs.createReadStream(SEED), crlfDelay: Infinity });
for await (const line of rl) {
  const m = RUN.exec(line);
  if (!m) { if (out) out.write(line + "\n"); continue; }
  lines++;
  const ko = un(m[1]);
  const d = dict[ko] || {};
  let rest = m[2];
  for (const f of FIELDS) {
    const re = new RegExp(`, ${f}: (${STR})`);
    const mm = re.exec(rest);
    if (!mm) continue;
    if (un(mm[1]) === d[f]) {
      bytes += Buffer.byteLength(mm[0], "utf8");
      rest = rest.slice(0, mm.index) + rest.slice(mm.index + mm[0].length);
      removed++;
    } else {
      kept++;
      if (keptEx.length < 6) keptEx.push(`${ko} · ${f} = ${mm[1]}`);
    }
  }
  const next = line.slice(0, m.index) + `cuisine: ${m[1]}` + rest + line.slice(m.index + m[0].length);
  if (out) out.write(next + "\n");
}
if (out) await new Promise((r) => out.end(r));

const before = fs.statSync(SEED).size;
const MB = (x) => (x / 1048576).toFixed(1) + " MB";
console.log(`사전 ${Object.keys(dict).length}가지 → ${DICT_FILE.replace(process.cwd() + "/", "")}`);
console.log(`가게 ${lines.toLocaleString()}곳`);
console.log(`  사전으로 뺀 칸     ${removed.toLocaleString().padStart(9)}  ${MB(bytes)}`);
console.log(`  그 집만의 값이라 남김 ${kept.toLocaleString().padStart(7)}`);
console.log(`  크기 ${MB(before)} → ${MB(before - bytes)}`);
if (keptEx.length) { console.log("\n남긴 예 (손으로 쓴 값):"); keptEx.forEach((x) => console.log("  " + x)); }
if (APPLY) {
  fs.mkdirSync(path.dirname(DICT_FILE), { recursive: true });
  fs.writeFileSync(DICT_FILE, JSON.stringify(dict, null, 1) + "\n");
  fs.renameSync(OUT, SEED);
  console.log("\n→ 사전을 쓰고 server/seed.js 에서 뺐다.");
} else console.log("\n→ 맛보기라 아무것도 안 고쳤다. 반영하려면 --apply");
