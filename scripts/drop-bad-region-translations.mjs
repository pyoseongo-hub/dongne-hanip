// 🌐 **동네 이름을 번역기가 제 맘대로 옮긴 번역 칸을 지운다** (2026-07-30).
//
// 왜: 구글이 한자 지명을 뜻으로 풀어 버렸다 —
//     영화동 →「映画館」(영화관) · 구운동 →「運動」(운동) · 파장동 →「波長洞」(파장)
//     중동 →「中東」(중동 지역) · 권선동 → ja「巻線洞」 zh「观善洞」(진짜는 勸善洞)
//     정자동 →「ョンジャドン」(카타카나가 깨졌다)
//   맞은 것도 있지만(新堂洞·松竹洞·長安洞) **어느 쪽이 맞는지 확인할 자료가 없다.**
//   법정동 한자 자료가 없고 이 환경은 웹 조회가 막혀 있다.
//   → CLAUDE.md "확인 못 한 것은 넣지 않는다. 빈 칸이 틀린 정보보다 낫다."
//
// 무엇을: 한국어 소개글에 동 이름이 있는데 번역문에 **확인된 표기가 없는 칸만** 지운다.
//   확인된 표기 = app.jsx REGION_LABELS의 그 언어 한자(340개 동네), 없으면 로마자(824개 전부).
//   · **맞게 번역된 것은 지키려고** 이렇게 한다. 로마자만 기준으로 삼았을 때는
//     延南洞·望遠洞·乙支路처럼 **맞은 한자까지 1,875칸을 버릴 뻔했다.**
//   · 언어별로 따로 본다 — ja만 틀렸으면 ja만 지운다(한도를 아낀다).
//   · 지운 칸은 다음 번역 회차가 다시 채운다. 이제 translate.mjs가 동 이름을
//     `notranslate`로 감싸므로 확인된 표기가 그대로 남는다.
//   · 그동안 앱은 영어로 대신 보여 준다(loc()의 대체 규칙) — 화면은 깨지지 않는다.
//
// 실행: node scripts/drop-bad-region-translations.mjs          (보기만)
//       node scripts/drop-bad-region-translations.mjs --apply
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SEED_RESTAURANTS } from "../server/seed.js";
import { REGION_LABELS } from "./lib/app-consts.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SEED_FILE = path.join(__dirname, "..", "server", "seed.js");
const APPLY = process.argv.includes("--apply");

// [코드, 칸 이름, REGION_LABELS에서 볼 열쇠] — 열쇠가 null이면 로마자(en)만 본다.
const LANGS = [["ja", "summaryJa", "ja"], ["zh", "summaryZh", "zh"], ["zhTW", "summaryZhTW", "zhTW"], ["vi", "summaryVi", null],
  ["es", "summaryEs", null], ["fr", "summaryFr", null], ["de", "summaryDe", null],
  ["ru", "summaryRu", null], ["id", "summaryId", null], ["th", "summaryTh", null]];
const bare = (s) => String(s || "").replace(/\(.*?\)/g, "").trim();
// translate.mjs의 regionLabelFor와 **같은 규칙** — 검증된 한자가 있으면 그것, 없으면 로마자.
const wantLabel = (region, key) => bare((REGION_LABELS[key] || {})[region] || (REGION_LABELS.en || {})[region]);

const targets = [];
for (const r of SEED_RESTAURANTS) {
  if (!r || !r.summary) continue;
  const ko = bare(r.region);
  if (!ko || !r.summary.includes(ko)) continue;
  const gone = LANGS
    .filter(([, f, key]) => { const want = wantLabel(r.region, key); return r[f] && want && !r[f].includes(want); })
    .map(([, f]) => f);
  if (gone.length) targets.push({ r, fields: gone });
}

const cells = targets.reduce((s, t) => s + t.fields.length, 0);
const chars = targets.reduce((s, t) => s + t.r.summary.length * t.fields.length, 0);
console.log(`동 이름이 틀린 번역 칸 — ${targets.length}곳 / ${cells.toLocaleString()}칸`);
console.log(`다시 번역할 글자 수 약 ${chars.toLocaleString()}자\n`);
console.log("표본 8곳:");
for (const t of targets.slice(0, 8)) {
  const f = t.fields[0];
  console.log(`  ${t.r.id} ${t.r.region} ${t.r.name} [${t.fields.length}칸] — ${String(t.r[f]).slice(0, 34)}…`);
}
if (!APPLY) { console.log("\n(보기만 했습니다. 지우려면 --apply)"); process.exit(0); }

// ⚡ **2026-09-11: B9와 같은 병을 여기서도 고쳤다.** 예전 코드는 곳마다
//    `src.indexOf('id: N,')`로 86MB를 앞에서부터 다시 훑고, 게다가
//    `src = src.slice(...) + chunk + src.slice(...)`로 **86MB 문자열을 통째로 다시 만들었다.**
//    수천 곳이면 수백 GB를 복사하는 꼴이라 몇 시간이 걸리거나 메모리가 터진다.
//    (감사 B9는 같은 병으로 71분 × 1,231번 = Actions 요금 $175를 태웠다. HANDOFF §25)
//    → 이제 **파일을 한 번만 훑어 목차를 만들고, 마지막에 한 번만 이어 붙인다.**
const src = fs.readFileSync(SEED_FILE, "utf8");

// ① 목차 — 항목이 시작하는 글자 위치와 그 id를 한 번에 적어 둔다.
const spans = new Map();   // id → [시작, 끝]
{
  const head = /\n {2}\{/g;
  const starts = [], ids = [];
  let m;
  while ((m = head.exec(src))) {
    const st = m.index + 1;
    // id는 보통 첫 줄에 있지만 앞에 긴 주석이 붙은 항목이 있어 못 찾으면 넓혀서 다시 본다.
    const idm = /id:\s*(\d+),/.exec(src.slice(st, st + 200)) || /id:\s*(\d+),/.exec(src.slice(st, st + 4000));
    starts.push(st); ids.push(idm ? Number(idm[1]) : null);
  }
  for (let i = 0; i < starts.length; i++) {
    if (ids[i] == null) continue;
    spans.set(ids[i], [starts[i], i + 1 < starts.length ? starts[i + 1] : src.length]);
  }
}

let done = 0, dropped = 0;
const missed = [];
const edits = [];           // [시작, 끝, 새 내용] — 마지막에 한 번만 이어 붙인다
for (const { r, fields } of targets) {
  const span = spans.get(r.id);
  if (!span) { missed.push(r.id); continue; }
  const [start, end] = span;
  let chunk = src.slice(start, end);
  let touched = 0;
  for (const f of fields) {
    // ⚠️ 들여쓰기 4칸 이하 = **가게 자신의 칸.** 메뉴 안에도 같은 이름의 칸이 있을 수 있다
    //    (2026-07-28 번역 사고 — audit ❌B9 주석 참고).
    const re = new RegExp(`\\n {1,4}${f}: "(?:[^"\\\\]|\\\\.)*",`, "g");
    const before = chunk;
    chunk = chunk.replace(re, "");
    if (chunk !== before) touched++;
  }
  if (!touched) { missed.push(r.id); continue; }
  edits.push([start, end, chunk]);
  done++; dropped += touched;
}

// ② 한 번만 이어 붙인다 — 앞에서부터 순서대로, 고친 자리만 바꿔 끼운다.
edits.sort((a, b) => a[0] - b[0]);
const out = [];
let cur = 0;
for (const [start, end, chunk] of edits) {
  if (start < cur) continue;        // 겹치면(있을 수 없지만) 뒤엣것을 버린다
  out.push(src.slice(cur, start), chunk);
  cur = end;
}
out.push(src.slice(cur));
fs.writeFileSync(SEED_FILE, out.join(""));
console.log(`\n✅ ${done}곳에서 ${dropped.toLocaleString()}칸을 지웠습니다.`);
if (missed.length) console.log(`⚠️ ${missed.length}곳은 자리를 못 찾아 건너뛰었습니다: ${missed.slice(0, 5).join(", ")}`);
console.log("→ 다음 번역 회차가 확인된 동네 표기(한자 또는 로마자)로 다시 채웁니다.");
