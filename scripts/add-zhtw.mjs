#!/usr/bin/env node
/**
 * 간체(zh) 값에서 번체(zhTW) 칸을 만든다. 번역이 아니라 **글자 대응표**다.
 *
 * 왜 (2026-09-18)
 * ───────────────
 * 번체 화면에서 가게 이름과 음식 종류가 간체자로 보였다.
 *   삼청동수제비 → 「三清洞手擀面片 / 手擀面片汤」  (번체라면 麵·湯)
 * app.jsx 의 loc() 가 zhTW 칸이 없으면 zh 로 대신 보여 주기 때문이다(영어보다 낫다는 판단).
 * 이제 zhTW 칸을 직접 만들어 제대로 보이게 한다.
 *
 * ✅ 왜 이건 해도 되나 — 번역이 아니다.
 *    구글 번역은 이 데이터에서 틀렸다(부대찌개 → バッグチゲ). 그래서 안 쓴다.
 *    간체→번체는 **같은 말을 같은 뜻의 글자로 바꾸는 것**이라 성격이 다르다.
 *    opencc-js(업계 표준 대응표)를 쓰고, **못 가르는 글자는 전부 사람이 눈으로 봤다**.
 *
 * ⚠️ opencc 가 못 가르는 글자 — 번체에도 있어서 그냥 두는 것들. 502가지·674이름을 훑어 봤다.
 *    | 글자 | 판정 |
 *    |---|---|
 *    | 松 | ✅ 그대로 — 松汀(송정)·松炭(송탄)·松子(잣). 鬆은 '푸석하다' 뜻 |
 *    | 板 | ✅ 그대로 — 鐵板(철판)·板橋(판교). 闆은 '사장님' 뜻 |
 *    | 咸 | ✅ 그대로 — 咸興(함흥)·咸陽(함양) 지명. 鹹은 '짜다' 뜻 |
 *    | 谷 | ✅ 그대로 — 炭谷·新安谷 지명. 穀은 '곡식' 뜻 |
 *    | 里 | ✅ 그대로 — 萬里香·里門(이문동). 裡는 '안쪽' 뜻 |
 *    | 制 | ❌ 고침 — 自制→自製(자가제면) · 制果→製果(제과) |
 *    | 面 | ❌ 고침 — 국수·빵이면 麵. **다만 지명은 안 된다** ↓ |
 *
 * 🚨 面 을 통째로 바꾸면 지명이 망가진다 (이 스크립트의 핵심 함정).
 *    「螞蟻家 西面總店」의 西面은 **부산 서면**이고, 「獐山面」의 面은 **행정구역 면**이다.
 *    西麵·獐山麵으로 바꾸면 주소가 틀린 것과 같다.
 *    → **이름(name)은 확실한 낱말(面包·面條·面屋…)만 바꾼다.**
 *    → **음식 종류(cuisine)는 통째로 바꿔도 된다** — 음식 이름에 행정구역 '면'은 안 들어간다.
 *      (구포국수 龜浦面 → 龜浦麵 처럼 지명이 붙어도 그 자체가 국수 이름이다)
 *
 * 🧨 seed.js 함정 — nameZh 는 **역 정보 안에도 있다**(`station: { … nameZh: "圣水站" }`).
 *    그 줄은 건너뛴다. cuisine 은 가게 칸에만 있다(206,969줄 전부 들여쓰기 4칸).
 *
 * 📦 먼저 꾸러미를 깔아야 한다 (package.json 에는 안 넣었다 — 이 스크립트에서만 쓴다):
 *   npm install opencc-js --no-save
 *   ⚠️ `--no-save` 로 깐 것은 **다음 npm install 때 지워진다.** 다시 돌릴 땐 다시 깔 것.
 *
 * 쓰는 법:
 *   node scripts/add-zhtw.mjs           # 맛보기
 *   node scripts/add-zhtw.mjs --apply   # 반영
 */
import fs from "fs";
import path from "path";
import readline from "readline";
import * as OpenCC from "opencc-js";

const APPLY = process.argv.includes("--apply");
const SEED = path.join(process.cwd(), "server/seed.js");
const OUT = SEED + ".tmp";
const HANJA = /[一-鿿]/;
const conv = OpenCC.Converter({ from: "cn", to: "tw" });

/** 어디서나 안전한 고침 — 뜻이 하나뿐인 낱말들. */
const WORDS = [
  [/面包/g, "麵包"], [/面條/g, "麵條"], [/面屋/g, "麵屋"], [/面館/g, "麵館"],
  [/面食/g, "麵食"], [/面片/g, "麵片"], [/面線/g, "麵線"], [/面店/g, "麵店"],
  [/刀切面/g, "刀切麵"], [/雜魚面/g, "雜魚麵"],
  [/自制/g, "自製"], [/制果/g, "製果"], [/制麵/g, "製麵"],
];
const fixWords = (s) => WORDS.reduce((v, [re, to]) => v.replace(re, to), s);

/** 이름: 확실한 낱말만. 남은 面 은 지명일 수 있어 건드리지 않는다. */
const toTwName = (s) => fixWords(conv(s));
/** 음식 종류: 남은 面 도 전부 麵 으로. 음식 이름에 행정구역 '면'은 없다. */
const toTwCuisine = (s) => fixWords(conv(s)).replace(/面/g, "麵");

const q = (s) => JSON.stringify(s);
const RE_NAME = /nameZh: ("(?:[^"\\]|\\.)*")/;
// 🚨 가게 칸은 모양이 둘이다(자기 줄 / 한 줄 통째). 줄머리로 고정하면 옛 항목 343곳이 빠진다.
//    propagate-cuisine-i18n.mjs 의 같은 주석 참고.
const RE_CUISINE = /(cuisine: (?:"(?:[^"\\]|\\.)*"), cuisineEn: (?:"(?:[^"\\]|\\.)*")(?:, cuisineJa: (?:"(?:[^"\\]|\\.)*"))?, cuisineZh: ("(?:[^"\\]|\\.)*"))/;

const out = APPLY ? fs.createWriteStream(OUT) : null;
let nName = 0, nCuisine = 0, skipStation = 0, leftFace = [];
const rl = readline.createInterface({ input: fs.createReadStream(SEED), crlfDelay: Infinity });
for await (const line of rl) {
  let l = line;

  // ① 음식 종류 — 줄 처음 4칸, 가게 칸만.
  const mc = RE_CUISINE.exec(l);
  if (mc && !/cuisineZhTW:/.test(l)) {
    const zh = JSON.parse(mc[2]);
    if (HANJA.test(zh)) {
      const tw = toTwCuisine(zh);
      if (tw !== zh) {
        l = l.slice(0, mc.index) + mc[1] + `, cuisineZhTW: ${q(tw)}` + l.slice(mc.index + mc[0].length);
        nCuisine++;
      }
    }
  }

  // ② 가게 이름 — 역 정보(`station: { … }`) 줄은 건너뛴다.
  if (/^\s*station:/.test(l)) { if (RE_NAME.test(l)) skipStation++; }
  else {
    const mn = RE_NAME.exec(l);
    if (mn && !/nameZhTW:/.test(l)) {
      const zh = JSON.parse(mn[1]);
      if (HANJA.test(zh)) {
        const tw = toTwName(zh);
        if (tw !== zh) {
          l = l.slice(0, mn.index + mn[0].length) + `, nameZhTW: ${q(tw)}` + l.slice(mn.index + mn[0].length);
          nName++;
          if (/面/.test(tw) && leftFace.length < 50) leftFace.push(tw);
        }
      }
    }
  }
  if (out) out.write(l + "\n");
}
if (out) await new Promise((r) => out.end(r));

console.log(`번체 칸을 새로 넣은 곳 — 음식 종류 ${nCuisine.toLocaleString()} · 가게 이름 ${nName}`);
console.log(`역 이름은 건드리지 않음 — ${skipStation}줄`);
if (leftFace.length) {
  console.log(`\n⚠️ 이름에 面이 남은 것 (지명일 수 있어 일부러 안 바꿨다 — 눈으로 볼 것):`);
  leftFace.forEach((s) => console.log("   ", s));
}
if (APPLY) { fs.renameSync(OUT, SEED); console.log("\n→ server/seed.js 에 반영했다."); }
else console.log("\n→ 맛보기라 파일은 안 고쳤다. 반영하려면 --apply");
