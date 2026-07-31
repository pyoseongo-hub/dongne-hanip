// 🗣️ **등급이 내려간 곳의 '추천' 문구를 걷어낸다** (2026-07-28).
//
// 왜 필요한가: regrade가 "언급 수를 믿을 수 없다"고 판정하면 그린을 블랙으로 내린다.
//   그런데 **소개글은 그대로 남는다** — "블로그 언급이 꾸준해 추천."
//   화면에는 `언급 0건`과 `추천`이 나란히 뜬다. 2026-07-27에 '행궁맛집'에서 겪은 그 장면이고,
//   사용자가 "내가 언급해야 찾아지는 구조"라고 지적한 바로 그 종류다.
//   등급을 내렸으면 **말도 같이 내려야 한다.** 근거가 없는데 추천한다고 말하면 거짓말이다.
//
// 무엇을 하나: 블랙인데 소개글에 '추천'이 남은 곳에서 **그 문장만** 걷어낸다.
//   앞 문장("이목동에 있는 카페 집.")은 사실이라 그대로 둔다.
//   ⚠️ 번역(ja·zh·zhTW·vi)에는 같은 주장이 다른 말로 들어 있다. 문장 부호가 언어마다 달라
//      손으로 자르면 틀리기 쉬우므로 **번역 칸을 지운다** — 다음 번역 회차가 다시 채운다.
//      그동안 앱은 영어로 대신 보여 주므로 화면은 깨지지 않는다(loc()의 대체 규칙).
//
// 실행: node scripts/fix-black-wording.mjs          (보기만)
//       node scripts/fix-black-wording.mjs --apply
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SEED_RESTAURANTS } from "../server/seed.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SEED_FILE = path.join(__dirname, "..", "server", "seed.js");
const APPLY = process.argv.includes("--apply");

// 걷어낼 문장. 자동 등록이 붙인 정형문이라 꼴이 하나뿐이다(수원 354곳 실측).
const KO_TAIL = / *블로그 언급이 꾸준해 추천\./;
const EN_TAIL = / *Recommended — it comes up steadily in Korean blogs\./;
const TRANSLATED = ["summaryJa", "summaryZh", "summaryZhTW", "summaryVi", "summaryEs", "summaryFr", "summaryDe", "summaryRu", "summaryId", "summaryTh"];

const targets = SEED_RESTAURANTS.filter(
  (r) => r && r.grade === "black" && r.summary && /추천|강추/.test(r.summary)
);
const fixable = targets.filter((r) => KO_TAIL.test(r.summary));
const leftover = targets.filter((r) => !KO_TAIL.test(r.summary));

console.log(`블랙인데 '추천'이 남은 곳 ${targets.length}곳 — 정형문 ${fixable.length}곳 / 손봐야 할 것 ${leftover.length}곳`);
if (leftover.length) {
  console.log("\n정형문이 아니라 사람이 봐야 하는 곳:");
  leftover.slice(0, 20).forEach((r) => console.log(`  ${r.id} ${r.region} ${r.name} — ${r.summary}`));
}
if (!APPLY) { console.log("\n(보기만 했습니다. 고치려면 --apply)"); process.exit(0); }

let src = fs.readFileSync(SEED_FILE, "utf8");
let done = 0;
const missed = [];
const esc = (s) => s.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
for (const r of fixable) {
  const start = src.indexOf(`id: ${r.id},`);
  if (start < 0) { missed.push(r.id); continue; }
  const end = src.indexOf("\n  {", start + 1);
  const chunk = src.slice(start, end < 0 ? undefined : end);
  let next = chunk;
  let touched = false;
  // ⚠️ **가게 자신의 칸만 고친다.** 메뉴 안에도 summary/summaryEn이 있다
  //    (2026-07-28 번역 사고와 같은 함정 — audit ❌B9 주석 참고). 들여쓰기 4칸 이하로 가른다.
  for (const [field, tail, value] of [["summary", KO_TAIL, r.summary], ["summaryEn", EN_TAIL, r.summaryEn]]) {
    if (!value || !tail.test(value)) continue;
    const re = new RegExp(`\\n( {1,4})${field}: "((?:[^"\\\\]|\\\\.)*)",`, "g");
    const own = [...next.matchAll(re)];
    if (own.length !== 1) continue;
    const cleaned = value.replace(tail, "").trim();
    next = next.replace(own[0][0], `\n${own[0][1]}${field}: "${esc(cleaned)}",`);
    touched = true;
  }
  // 번역 칸은 통째로 지운다 — 같은 주장이 다른 말로 들어 있다.
  for (const f of TRANSLATED) {
    const re = new RegExp(`\\n {1,4}${f}: "(?:[^"\\\\]|\\\\.)*",`, "g");
    if (re.test(next)) { next = next.replace(re, ""); touched = true; }
  }
  if (!touched) { missed.push(r.id); continue; }
  src = src.slice(0, start) + next + (end < 0 ? "" : src.slice(end));
  done++;
}
fs.writeFileSync(SEED_FILE, src);
console.log(`\n✅ ${done}곳을 고쳤습니다.${missed.length ? ` ⚠️ 건너뜀 ${missed.length}곳: ${missed.slice(0, 5).join(", ")}` : ""}`);
