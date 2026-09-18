#!/usr/bin/env node
/**
 * 음식 종류 번역 사전을 seed.js 에 넣는다 — 한 언어씩.
 *
 * 왜 따로 있나 (2026-09-18)
 * ─────────────────────────
 * translate.mjs 는 곳마다 `src.indexOf("id: …")` 로 94MB 문자열을 다시 훑는다.
 * 소개글 3,149칸에서는 괜찮았지만 20만 곳이면 **데이터 × 데이터**가 된다
 * (audit-seed 가 8분 → 74분이 됐던 것과 같은 꼴). 그래서 여기서는 **파일을 한 번만**
 * 줄 단위로 흘려 읽으며 고친다.
 *
 * 🚨 seed.js 의 가게 칸은 **모양이 두 가지다** (이걸로 561곳을 놓친 적이 있다)
 *   ①  `    cuisine: "…", cuisineEn: "…", …`            (들여쓰기 4칸, 자기 줄)
 *   ②  `  { id: 995, …, cuisine: "…", cuisineEn: "…", … }`  (한 줄에 통째로)
 *   ②는 손으로 골라 넣은 옛 항목이라 **골드·레드가 몰려 있다.** 줄머리로 고정하지 않는다.
 *   메뉴 안에는 cuisine 칸이 없으므로 이렇게 해도 안전하다(207,312줄 전수 확인).
 *
 * 쓰는 법:
 *   node scripts/apply-cuisine-lang.mjs --lang vi            # 맛보기
 *   node scripts/apply-cuisine-lang.mjs --lang vi --apply    # 반영
 */
import fs from "fs";
import path from "path";
import readline from "readline";

const args = process.argv.slice(2);
const APPLY = args.includes("--apply");
const val = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const LANG = String(val("--lang", "") || "").trim();

const SUFFIX = { ja: "Ja", zh: "Zh", zhTW: "ZhTW", es: "Es", fr: "Fr", de: "De", vi: "Vi", th: "Th", ru: "Ru", id: "Id" };
if (!SUFFIX[LANG]) {
  console.error(`❌ --lang 을 정하세요. 쓸 수 있는 값: ${Object.keys(SUFFIX).join(", ")}`);
  process.exit(1);
}
const FIELD = `cuisine${SUFFIX[LANG]}`;
const SEED = path.join(process.cwd(), "server/seed.js");
const OUT = SEED + ".tmp";
const DICT_FILE = path.join(process.cwd(), `data/cuisine-i18n-${LANG}.json`);
if (!fs.existsSync(DICT_FILE)) {
  console.error(`❌ ${DICT_FILE} 가 없습니다. 먼저 translate-cuisine.mjs 를 돌리세요.`);
  process.exit(1);
}
const dict = JSON.parse(fs.readFileSync(DICT_FILE, "utf8"));
const STR = `"(?:[^"\\\\]|\\\\.)*"`;
// cuisine 칸들이 이어 붙은 덩어리를 통째로 잡는다.
const RUN = new RegExp(`cuisine: (${STR})((?:, cuisine[A-Za-z]+: ${STR})*)`);
const EN = new RegExp(`, cuisineEn: (${STR})`);
const MINE = new RegExp(`, ${FIELD}: ${STR}`);
const q = (s) => JSON.stringify(s);
const un = (s) => JSON.parse(s);

const out = APPLY ? fs.createWriteStream(OUT) : null;
let lines = 0, added = 0, replaced = 0, noDict = 0, kept = 0;
const samples = [];
const rl = readline.createInterface({ input: fs.createReadStream(SEED), crlfDelay: Infinity });
for await (const line of rl) {
  const m = RUN.exec(line);
  if (!m) { if (out) out.write(line + "\n"); continue; }
  lines++;
  const ko = un(m[1]);
  const rest = m[2];
  const enM = EN.exec(rest);
  const en = enM ? un(enM[1]) : null;
  const mineM = MINE.exec(rest);
  const cur = mineM ? un(mineM[0].replace(`, ${FIELD}: `, "")) : null;
  // 이미 제대로 번역돼 있으면 손대지 않는다. 영어 복사본은 '아직 안 된 것'이다.
  if (cur !== null && en !== null && cur !== en) { kept++; if (out) out.write(line + "\n"); continue; }
  const next = dict[ko];
  if (!next) { noDict++; if (out) out.write(line + "\n"); continue; }
  let newRest;
  if (mineM) { newRest = rest.replace(MINE, `, ${FIELD}: ${q(next)}`); replaced++; }
  else { newRest = rest + `, ${FIELD}: ${q(next)}`; added++; }
  if (samples.length < 6) samples.push(`${ko}  →  ${next}`);
  const line2 = line.slice(0, m.index) + `cuisine: ${m[1]}` + newRest + line.slice(m.index + m[0].length);
  if (out) out.write(line2 + "\n");
}
if (out) await new Promise((r) => out.end(r));

console.log(`언어 ${LANG} (칸 ${FIELD}) · 사전 ${Object.keys(dict).length}가지`);
console.log(`가게 ${lines.toLocaleString()}곳`);
console.log(`  새로 넣음        ${added.toLocaleString()}곳`);
console.log(`  영어 복사본을 덮음 ${replaced.toLocaleString()}곳`);
console.log(`  이미 번역돼 있음   ${kept.toLocaleString()}곳`);
console.log(`  사전에 없어 그대로 ${noDict.toLocaleString()}곳`);
if (samples.length) { console.log("\n예시:"); samples.forEach((s) => console.log("  " + s)); }
if (APPLY) { fs.renameSync(OUT, SEED); console.log("\n→ server/seed.js 에 반영했다."); }
else console.log("\n→ 맛보기라 파일은 안 고쳤다. 반영하려면 --apply");
