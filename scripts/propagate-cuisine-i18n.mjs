#!/usr/bin/env node
/**
 * 이미 확인된 cuisine 번역을 같은 음식 종류의 다른 가게로 베껴 넣는다.
 *
 * 왜 이걸 만들었나 (2026-09-18)
 * ─────────────────────────────
 * seed.js 206,969곳 중 cuisineJa/cuisineZh 에 **진짜 일본어·중국어**가 든 곳은 1,017곳뿐이었다.
 * 나머지는 전부 cuisineEn 을 그대로 베낀 영어 복사본이라, 일본·중국 손님에게 영어가 보였다.
 *
 * 그런데 그 1,017곳이 쓰는 값은 사람이 확인해 둔 것이고, "카페"·"삼겹살"처럼
 * **같은 음식 종류를 쓰는 가게가 수만 곳**이다. 번역 API 를 한 번도 부르지 않고
 * 그 값을 그대로 옮기면 98,000곳이 공짜로 채워진다.
 *
 * 🚨 왜 이 방법만 쓰나 — 구글 번역은 이 칸에서 틀린다 (2026-09-17 맛보기로 확인).
 *    부대찌개 → 「バッグチゲ」(부대를 負袋=자루로 읽음) · 「武大治盖」.
 *    그래서 **새로 번역하지 않고, 이미 확인된 값만 옮긴다.** 빈 칸이 틀린 정보보다 낫다.
 *
 * ⚠️ seed.js 를 프로그램으로 고칠 때의 함정 (CLAUDE.md 🧨 항목)
 *    메뉴 안에도 같은 이름의 칸이 있어 2,148칸이 엉뚱한 자리에 박힌 사고가 있었다.
 *    cuisine 은 다행히 **가게 칸에만 있다** — 206,969줄 전부 들여쓰기 4칸이다.
 *    그래도 아래 정규식은 `^    cuisine: ` (줄 처음 + 4칸)만 잡는다.
 *
 * 쓰는 법:
 *   node scripts/propagate-cuisine-i18n.mjs            # 맛보기 (파일 안 고침)
 *   node scripts/propagate-cuisine-i18n.mjs --apply    # 반영
 */
import fs from "fs";
import path from "path";
import readline from "readline";

const APPLY = process.argv.includes("--apply");
const SEED = path.join(process.cwd(), "server/seed.js");
const OUT = SEED + ".tmp";

// 가게 칸만 잡는다. 앞의 4칸 들여쓰기가 메뉴 칸(8칸 이상)과 가르는 선이다.
const RE =
  /^(    cuisine: ("(?:[^"\\]|\\.)*"), cuisineEn: ("(?:[^"\\]|\\.)*"))(, cuisineJa: ("(?:[^"\\]|\\.)*"))?(, cuisineZh: ("(?:[^"\\]|\\.)*"))?/;
const CJK = /[぀-ゟ゠-ヿ一-鿿]/; // 가나 또는 한자
const KATA = /^[゠-ヿ]/;                          // 가타카나로 시작 = 한국어 발음 표기
const un = (s) => JSON.parse(s);
const q = (s) => JSON.stringify(s);

/** 1단계 — 이미 확인된 값들을 모아 사전을 만든다. */
async function buildDict() {
  const ja = new Map(), zh = new Map();
  const bump = (m, k, v) => {
    if (!m.has(k)) m.set(k, new Map());
    const c = m.get(k);
    c.set(v, (c.get(v) || 0) + 1);
  };
  const rl = readline.createInterface({ input: fs.createReadStream(SEED), crlfDelay: Infinity });
  for await (const line of rl) {
    const m = RE.exec(line);
    if (!m) continue;
    const ko = un(m[2]), en = un(m[3]);
    if (m[5]) { const v = un(m[5]); if (v !== en && CJK.test(v)) bump(ja, ko, v); }
    if (m[7]) { const v = un(m[7]); if (v !== en && CJK.test(v)) bump(zh, ko, v); }
  }
  // 후보가 여럿이면: 한국어 발음(가타카나)으로 시작하는 것을 먼저,
  // 그다음 많이 쓰인 것을 고른다. CLAUDE.md 🍚 "한국 음식 이름은 그대로 쓴다".
  const pick = (m, preferKata) => {
    const o = {};
    for (const [k, c] of m) {
      o[k] = [...c].sort((a, b) =>
        (preferKata ? (KATA.test(b[0]) ? 1 : 0) - (KATA.test(a[0]) ? 1 : 0) : 0) || b[1] - a[1]
      )[0][0];
    }
    return o;
  };
  return { ja: pick(ja, true), zh: pick(zh, false) };
}

/** 2단계 — 영어 복사본인 칸만 사전 값으로 바꾼다. */
async function run(dict) {
  const out = APPLY ? fs.createWriteStream(OUT) : null;
  const write = (s) => { if (out) out.write(s); };
  let n = 0, hitJa = 0, hitZh = 0, addedField = 0, keptReal = 0, noDict = 0;
  let before = 0, after = 0;
  const rl = readline.createInterface({ input: fs.createReadStream(SEED), crlfDelay: Infinity });
  for await (const line of rl) {
    const m = RE.exec(line);
    if (!m) { write(line + "\n"); continue; }
    n++;
    const ko = un(m[2]), en = un(m[3]);
    const curJa = m[5] ? un(m[5]) : null, curZh = m[7] ? un(m[7]) : null;
    const needJa = curJa === null || curJa === en;
    const needZh = curZh === null || curZh === en;
    if (!needJa && !needZh) { keptReal++; write(line + "\n"); continue; }
    const newJa = needJa && dict.ja[ko] ? dict.ja[ko] : curJa;
    const newZh = needZh && dict.zh[ko] ? dict.zh[ko] : curZh;
    if (newJa === curJa && newZh === curZh) { noDict++; write(line + "\n"); continue; }
    if (newJa !== curJa) hitJa++;
    if (newZh !== curZh) hitZh++;
    if (curJa === null || curZh === null) addedField++;
    const rest = line.slice(m[0].length);
    const next =
      m[1] +
      (newJa !== null ? `, cuisineJa: ${q(newJa)}` : "") +
      (newZh !== null ? `, cuisineZh: ${q(newZh)}` : "") +
      rest;
    before += Buffer.byteLength(line, "utf8");
    after += Buffer.byteLength(next, "utf8");
    write(next + "\n");
  }
  if (out) await new Promise((r) => out.end(r));
  return { n, hitJa, hitZh, addedField, keptReal, noDict, before, after };
}

const dict = await buildDict();
console.log(`사전: 일본어 ${Object.keys(dict.ja).length}가지 · 중국어 ${Object.keys(dict.zh).length}가지`);
const r = await run(dict);
console.log(`가게 ${r.n.toLocaleString()}곳`);
console.log(`  일본어 채움  ${r.hitJa.toLocaleString()}곳`);
console.log(`  중국어 채움  ${r.hitZh.toLocaleString()}곳`);
console.log(`  칸 자체가 없어 새로 넣음  ${r.addedField}곳`);
console.log(`  원래 번역이 있어 손 안 댐  ${r.keptReal.toLocaleString()}곳`);
console.log(`  사전에 없어 영어 그대로  ${r.noDict.toLocaleString()}곳`);
const d = r.after - r.before;
console.log(`  파일 크기 ${d >= 0 ? "+" : ""}${(d / 1048576).toFixed(2)} MB`);
if (APPLY) {
  fs.renameSync(OUT, SEED);
  console.log("→ server/seed.js 에 반영했다.");
} else {
  console.log("→ 맛보기라 파일은 안 고쳤다. 반영하려면 --apply");
}
