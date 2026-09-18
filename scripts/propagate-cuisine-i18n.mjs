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
 * 📖 사전은 두 군데서 온다
 *   ① seed.js 안에 이미 든 진짜 번역 (사람이 확인해 둔 것)
 *   ② data/cuisine-i18n-추가.json — ①에 없어서 손으로 적은 것.
 *      **한국 음식은 발음 그대로**(사용자 지시 2026-09-18) — キンパ·チョッパル 처럼.
 *      한식이 아닌 것(피자·스시·카레)은 현지어 그대로 둔다.
 *      중국어만 예외다 — 중국어엔 소리글자가 없어 발음을 한자로 옮기면 뜻 없는
 *      글자가 된다(부대찌개 → 武大治盖 가 딱 그 꼴이었다). 그래서 중국 손님이
 *      실제로 쓰는 이름으로 적는다.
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

// 🚨 seed.js 의 가게 칸은 **모양이 두 가지다** (2026-09-18에 이걸로 561곳을 놓쳤다).
//    ①  206,969곳 — `    cuisine: "…", cuisineEn: "…", …`  (들여쓰기 4칸, 자기 줄)
//    ②     343곳 — `  { id: 995, …, cuisine: "…", cuisineEn: "…", … }`  (한 줄에 통째로)
//    ②는 손으로 골라 넣은 옛 항목들(id 556~1278)이라 **골드·레드가 몰려 있다.**
//    줄머리(^    )로 고정하면 정확히 그 알짜들만 빠진다. 그래서 고정하지 않는다.
//    ⚠️ 그래도 안전하다 — cuisine 은 **메뉴 안에는 없다.** 확인했다:
//       `cuisine: ` 이 든 줄은 위 두 모양뿐이고(206,969 + 343 = 207,312 = 곳 수),
//       한 줄에 두 번 나오는 경우는 0건이다.
const RE =
  /(cuisine: ("(?:[^"\\]|\\.)*"), cuisineEn: ("(?:[^"\\]|\\.)*"))(, cuisineJa: ("(?:[^"\\]|\\.)*"))?(, cuisineZh: ("(?:[^"\\]|\\.)*"))?/;
const CJK = /[぀-ゟ゠-ヿ一-鿿]/; // 가나 또는 한자
const KATA = /^[゠-ヿ]/;                          // 가타카나로 시작 = 한국어 발음 표기
const un = (s) => JSON.parse(s);
const q = (s) => JSON.stringify(s);

/**
 * 「초밥, 스시」·「백숙, 삼계탕」처럼 **아는 말을 이어 붙인 것**을 쪼개서 조합한다.
 * 손으로 골라 넣은 옛 항목(id 556~1278)에 이런 표기가 몰려 있다.
 *
 * 규칙 — **하나라도 모르는 말이 끼면 통째로 포기한다.** 반만 번역된 표기가
 *        영어로 남은 것보다 나쁘다("빈 칸이 틀린 정보보다 낫다").
 * ⚠️ 띄어쓰기로는 안 쪼갠다. 「요리주점 안주」·「삼겹살 구이」처럼 뒷말이 사전에
 *    없는 경우가 많고, 「베이커리카페」처럼 붙여 쓴 것도 있어 규칙이 안 선다.
 */
const SPLIT = /\s*[,·]\s*/;
const compound = (ko, table, glue) => {
  if (table[ko]) return table[ko];
  const parts = ko.split(SPLIT).filter(Boolean);
  if (parts.length < 2) return null;
  const out = [];
  for (const part of parts) {
    const v = table[part];
    if (!v) return null;
    if (!out.includes(v)) out.push(v);   // 초밥·스시처럼 값이 같으면 한 번만
  }
  return out.join(glue);
};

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
  const out = { ja: pick(ja, true), zh: pick(zh, false) };

  // ② 손으로 적은 사전을 얹는다. **이쪽이 이긴다** — 사람이 마지막에 정한 값이다.
  const extraPath = path.join(process.cwd(), "data/cuisine-i18n-추가.json");
  const forced = new Set();
  if (fs.existsSync(extraPath)) {
    const extra = JSON.parse(fs.readFileSync(extraPath, "utf8"));
    for (const [ko, ja2, zh2] of extra.항목 || []) {
      if (ja2) out.ja[ko] = ja2;
      if (zh2) out.zh[ko] = zh2;
      forced.add(ko);   // 이미 값이 있어도 이걸로 덮는다
    }
  }
  out.forced = forced;
  return out;
}

/** 2단계 — 영어 복사본인 칸만 사전 값으로 바꾼다. */
async function run(dict) {
  const out = APPLY ? fs.createWriteStream(OUT) : null;
  const write = (s) => { if (out) out.write(s); };
  let n = 0, hitJa = 0, hitZh = 0, addedField = 0, keptReal = 0, noDict = 0, overwrote = 0, sameAlready = 0;
  let before = 0, after = 0;
  const rl = readline.createInterface({ input: fs.createReadStream(SEED), crlfDelay: Infinity });
  for await (const line of rl) {
    const m = RE.exec(line);
    if (!m) { write(line + "\n"); continue; }
    n++;
    const ko = un(m[2]), en = un(m[3]);
    const curJa = m[5] ? un(m[5]) : null, curZh = m[7] ? un(m[7]) : null;
    // 손으로 적은 사전에 있는 것은 **이미 값이 있어도 덮는다**.
    // 餃子(교자)·丸鶏の唐揚げ 처럼 뜻으로 번역돼 있던 한식을 발음으로 바꾸기 위해서다.
    const force = dict.forced.has(ko);
    const needJa = force || curJa === null || curJa === en;
    const needZh = force || curZh === null || curZh === en;
    if (!needJa && !needZh) { keptReal++; write(line + "\n"); continue; }
    const gotJa = compound(ko, dict.ja, "・");
    const gotZh = compound(ko, dict.zh, "·");
    const newJa = needJa && gotJa ? gotJa : curJa;
    const newZh = needZh && gotZh ? gotZh : curZh;
    if (newJa === curJa && newZh === curZh) {
      // 사전에 없어 못 채운 것과, 이미 같은 값이라 바꿀 게 없는 것을 갈라 센다.
      // (안 가르면 "사전에 없음 107,588"처럼 실제보다 훨씬 나쁘게 보인다 — 한 번 속았다)
      if (gotJa) sameAlready++; else noDict++;
      write(line + "\n"); continue;
    }
    if (newJa !== curJa && curJa !== null && curJa !== en) overwrote++;
    if (newJa !== curJa) hitJa++;
    if (newZh !== curZh) hitZh++;
    if (curJa === null || curZh === null) addedField++;
    // ⚠️ cuisineZh 를 바꿨는데 뒤에 낡은 cuisineZhTW 가 남아 있으면 짝이 어긋난다.
    //    떼어 내고 add-zhtw.mjs 가 다시 만들게 한다.
    let rest = line.slice(m.index + m[0].length);
    if (newZh !== curZh) rest = rest.replace(/, cuisineZhTW: "(?:[^"\\]|\\.)*"/, "");
    const next =
      line.slice(0, m.index) +
      m[1] +
      (newJa !== null ? `, cuisineJa: ${q(newJa)}` : "") +
      (newZh !== null ? `, cuisineZh: ${q(newZh)}` : "") +
      rest;
    before += Buffer.byteLength(line, "utf8");
    after += Buffer.byteLength(next, "utf8");
    write(next + "\n");
  }
  if (out) await new Promise((r) => out.end(r));
  return { n, hitJa, hitZh, addedField, keptReal, noDict, before, after, overwrote, sameAlready };
}

const dict = await buildDict();
console.log(`사전: 일본어 ${Object.keys(dict.ja).length}가지 · 중국어 ${Object.keys(dict.zh).length}가지`);
const r = await run(dict);
console.log(`가게 ${r.n.toLocaleString()}곳`);
console.log(`  일본어 채움  ${r.hitJa.toLocaleString()}곳`);
console.log(`  중국어 채움  ${r.hitZh.toLocaleString()}곳`);
console.log(`  칸 자체가 없어 새로 넣음  ${r.addedField}곳`);
console.log(`  원래 번역이 있어 손 안 댐  ${r.keptReal.toLocaleString()}곳`);
console.log(`  있던 값을 덮음(발음 표기로) ${r.overwrote.toLocaleString()}곳`);
console.log(`  이미 같은 값이라 그대로  ${r.sameAlready.toLocaleString()}곳`);
console.log(`  사전에 없어 영어 그대로  ${r.noDict.toLocaleString()}곳`);
const d = r.after - r.before;
console.log(`  파일 크기 ${d >= 0 ? "+" : ""}${(d / 1048576).toFixed(2)} MB`);
if (APPLY) {
  fs.renameSync(OUT, SEED);
  console.log("→ server/seed.js 에 반영했다.");
} else {
  console.log("→ 맛보기라 파일은 안 고쳤다. 반영하려면 --apply");
}
