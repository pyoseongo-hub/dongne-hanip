#!/usr/bin/env node
/**
 * nameEn 과 **글자까지 똑같은** nameJa·nameZh 복사본을 지운다.
 *
 * 왜 (2026-09-18 — 100MB 벽에 실제로 부딪히고 나서)
 * ─────────────────────────────────────────────────
 * 베트남어 음식 종류를 넣었더니 seed.js 가 **101.97MB** 가 돼 GitHub 가 푸시를 거부했다.
 * 번역·적용·감사를 다 통과하고 **저장만 못 해서 통째로 날아갔다**(무료 한도도 함께).
 *
 * 그래서 파일 안을 재 봤더니, 등록 스크립트가 **영어 이름을 세 칸에 똑같이 복사**해 넣고 있었다:
 *     name: "진해제과", nameEn: "Jinhae Jegwa", nameJa: "Jinhae Jegwa", nameZh: "Jinhae Jegwa"
 *   nameJa 205,918개 + nameZh 205,919개 = **411,837개 · 10.7MB 가 같은 글자의 복사본**이다.
 *
 * ✅ 지워도 화면은 **한 글자도 안 바뀐다.** app.jsx 의 loc() 가 이미 이렇게 돼 있다:
 *       obj[field+suffix] || (zhTW면 obj[field+"Zh"]) || obj[field+"En"] || obj[field]
 *   즉 nameJa 가 없으면 nameEn 을 쓴다 — 지금 nameJa 에 든 값과 **같은 값**이다.
 *
 * 🧨 함정 — nameJa·nameZh 는 **역 정보 안에도 있다**(`station: { … nameJa: "聖水駅" }`).
 *    그건 진짜 번역이라 지우면 안 된다. `station:` 으로 시작하는 줄은 건너뛴다.
 * 🧨 가게 칸은 **모양이 두 가지다** — 자기 줄 / 한 줄 통째. 둘 다 잡는다.
 *    (어제 줄머리로 고정했다가 옛 항목 561곳을 놓쳤다.)
 *
 * 쓰는 법:
 *   node scripts/drop-duplicate-names.mjs            # 맛보기
 *   node scripts/drop-duplicate-names.mjs --apply    # 반영
 */
import fs from "fs";
import path from "path";
import readline from "readline";

const APPLY = process.argv.includes("--apply");
const SEED = path.join(process.cwd(), "server/seed.js");
const OUT = SEED + ".tmp";
const STR = `"(?:[^"\\\\]|\\\\.)*"`;
const RE_EN = new RegExp(`nameEn: (${STR})`);
const mk = (f) => new RegExp(`, ${f}: (${STR})`);
const FIELDS = ["nameJa", "nameZh", "nameZhTW"];

const out = APPLY ? fs.createWriteStream(OUT) : null;
let dropped = 0, keptReal = 0, skippedStation = 0, bytes = 0;
const samples = [];
let curEn = null;           // 지금 보고 있는 가게의 nameEn

const rl = readline.createInterface({ input: fs.createReadStream(SEED), crlfDelay: Infinity });
for await (const line of rl) {
  // 역 정보 줄은 건드리지 않는다 — 그 안의 nameJa 는 진짜 번역이다.
  if (/^\s*station:/.test(line)) {
    if (/name(Ja|Zh):/.test(line)) skippedStation++;
    if (out) out.write(line + "\n");
    continue;
  }
  // 새 항목이 시작되면 기억을 지운다. 같은 줄에 nameEn 이 있으면 바로 잡는다.
  if (/^\s*\{ id: /.test(line)) curEn = null;
  const mEn = RE_EN.exec(line);
  if (mEn) curEn = JSON.parse(mEn[1]);

  let l = line;
  if (curEn) {
    for (const f of FIELDS) {
      const re = mk(f);
      const m = re.exec(l);
      if (!m) continue;
      if (JSON.parse(m[1]) === curEn) {
        bytes += Buffer.byteLength(m[0], "utf8");
        l = l.slice(0, m.index) + l.slice(m.index + m[0].length);
        dropped++;
        if (samples.length < 4) samples.push(`${f}: ${JSON.stringify(curEn)}`);
      } else keptReal++;
    }
  }
  if (out) out.write(l + "\n");
}
if (out) await new Promise((r) => out.end(r));

const before = fs.statSync(SEED).size;
console.log(`지운 복사본        ${dropped.toLocaleString()}개  (${(bytes / 1048576).toFixed(1)} MB)`);
console.log(`진짜 번역이라 남김  ${keptReal.toLocaleString()}개`);
console.log(`역 이름은 안 건드림  ${skippedStation}줄`);
console.log(`크기 ${(before / 1048576).toFixed(1)} MB → ${((before - bytes) / 1048576).toFixed(1)} MB`);
if (samples.length) { console.log("\n지운 예:"); samples.forEach((s) => console.log("  " + s)); }
if (APPLY) { fs.renameSync(OUT, SEED); console.log("\n→ server/seed.js 에 반영했다."); }
else console.log("\n→ 맛보기라 파일은 안 고쳤다. 반영하려면 --apply");
