// 🌐 화면 글귀(UI 문구)가 12개 언어를 다 채웠는지 세어 준다.
//
// 왜 필요한가 (2026-08-06 사용자 요청: "나중에 번역 작업 할 때 같이 할 수 있으면 좋겠어"):
//   `scripts/translate.mjs`가 번역하는 것은 **가게 소개글(summary)뿐**이다.
//   화면 글귀(버튼·안내·설명)는 app.jsx 안에 손으로 쓴 표로 들어 있는데,
//   새 글귀를 넣을 때 ko·en만 적고 나머지 10개를 잊기가 아주 쉽다.
//   **잊어도 화면이 안 깨진다** — 앱이 조용히 영어로 대신 보여 주기 때문이다.
//   그래서 눈으로는 영영 안 보이고, 이렇게 세어 봐야 드러난다.
//
// 실행:
//   node scripts/check-ui-langs.mjs            빠진 것만
//   node scripts/check-ui-langs.mjs --all      다 채운 표까지 전부
//   node scripts/check-ui-langs.mjs --lang ja  한 언어만
//
// ⚠️ 이 검사는 **막지 않는다**(항상 exit 0). 영어 대체가 동작하므로 사고가 아니라
//    '다음 번역 회차에 채울 목록'이다. 막으면 글귀 하나 넣을 때마다 11개를 강제하게 된다.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP = path.join(__dirname, "..", "public", "app.jsx");
const src = fs.readFileSync(APP, "utf8");

const args = process.argv.slice(2);
const SHOW_ALL = args.includes("--all");
const ONLY = args.includes("--lang") ? args[args.indexOf("--lang") + 1] : null;

// 앱이 고르게 해 주는 12개 언어. LANGS(app.jsx)에서 그대로 읽는다 —
// 여기 손으로 적어 두면 언어를 하나 늘렸을 때 이 검사만 옛날 값으로 남는다.
const LANGS = readLangCodes();

// ── 표 하나하나를 훑는다 ────────────────────────────────────────────────
// eval하지 않는다. 표 안에 정규식·함수가 섞여 있어(GENRE_RE 등) 통째로 실행하면
// 위험하고, 우리가 알고 싶은 건 **열쇠 이름뿐**이라 글자만 세면 충분하다.
//
// ⚠️ 표는 두 가지 모양이 섞여 있다. **한 가지만 보면 절반을 놓친다** —
//   · 평평한 것 : `{ ko: "…", en: "…" }`                     (MORE_LABEL 등)
//   · 겹친 것   : `{ gold: { ko: "…", en: "…" }, red: {…} }`  (GRADE_LABELS·AWARD_DEFS·GRILL_LABELS 등)
//   그래서 `ko`+`en`을 가진 마디를 **깊이를 따라 내려가며** 찾는다.
//
// 🙅 REGION_LABELS는 일부러 안 잡힌다 — `{ en: { "동춘동": "Dongchun-dong" } }`처럼
//    **한국어가 열쇠**인 이름 대조표라 ko 칸이 없다. 화면 글귀가 아니라 지명 사전이다.
const tables = [];
const re = /^const ([A-Z][A-Z0-9_]*) = \{$/gm;
let m;
while ((m = re.exec(src))) {
  const open = src.indexOf("{", m.index);
  const body = sliceBalanced(src, open);
  if (body == null) continue;
  const line = src.slice(0, m.index).split("\n").length;
  for (const node of findLangNodes(body, m[1], 0)) tables.push({ ...node, line });
}

// ── 보고 ────────────────────────────────────────────────────────────────
const wanted = ONLY ? [ONLY] : LANGS;
let holes = 0;
const perLang = new Map(wanted.map((c) => [c, 0]));

console.log(`🌐 화면 글귀 표 ${tables.length}개 · 언어 ${LANGS.length}개 (public/app.jsx)\n`);

for (const t of tables) {
  const missing = wanted.filter((c) => !t.keys.includes(c));
  missing.forEach((c) => perLang.set(c, perLang.get(c) + 1));
  holes += missing.length;
  if (missing.length === 0) {
    if (SHOW_ALL) console.log(`  ✅ ${t.name}  (app.jsx:${t.line})`);
    continue;
  }
  console.log(`  ⚠️ ${t.name}  (app.jsx:${t.line}) — ${missing.length}개 빠짐: ${missing.join(", ")}`);
}

console.log("");
if (holes === 0) {
  console.log(`✅ 빠진 언어 없음 — 표 ${tables.length}개가 ${wanted.length}개 언어를 다 채웠습니다.`);
} else {
  console.log(`⚠️ 빈 칸 ${holes}개. 언어별로 몇 개 표가 비었나:`);
  for (const [code, n] of [...perLang].sort((a, b) => b[1] - a[1])) {
    if (n) console.log(`      ${code.padEnd(5)} ${n}개 표`);
  }
  console.log("\n   → 화면은 안 깨집니다(영어로 대신 보여 줌). 다음 번역 회차에 채울 목록입니다.");
}

// ── 도구 ────────────────────────────────────────────────────────────────

/** app.jsx의 LANGS에서 언어 코드만 뽑는다. */
function readLangCodes() {
  const i = src.indexOf("const LANGS = [");
  if (i < 0) throw new Error("app.jsx에서 LANGS를 못 찾았습니다");
  const body = sliceBalanced(src, src.indexOf("[", i), "[", "]");
  return [...body.matchAll(/code:\s*"([^"]+)"/g)].map((x) => x[1]);
}

/** open 자리의 괄호부터 짝이 맞는 자리까지 잘라 준다. 문자열·주석 안의 괄호는 안 센다. */
function sliceBalanced(s, open, l = "{", r = "}") {
  if (s[open] !== l) return null;
  let depth = 0;
  for (let i = open; i < s.length; i++) {
    const c = s[i];
    if (c === '"' || c === "'" || c === "`") { i = skipString(s, i); continue; }
    if (c === "/" && s[i + 1] === "/") { i = s.indexOf("\n", i); if (i < 0) break; continue; }
    if (c === "/" && s[i + 1] === "*") { i = s.indexOf("*/", i) + 1; continue; }
    if (c === l) depth++;
    else if (c === r) { depth--; if (depth === 0) return s.slice(open, i + 1); }
  }
  return null;
}

/** 여는 따옴표 자리를 받아 닫는 자리를 돌려준다 (역슬래시 탈출 처리). */
function skipString(s, i) {
  const q = s[i];
  for (let j = i + 1; j < s.length; j++) {
    if (s[j] === "\\") { j++; continue; }
    if (s[j] === q) return j;
    if (q !== "`" && s[j] === "\n") return j; // 안 닫힌 따옴표에 갇히지 않게
  }
  return s.length;
}

/** 표 본문에서 **깊이 1짜리** 열쇠와 그 값 조각을 모은다. */
function topLevelEntries(body) {
  const out = [];
  let depth = 0;
  for (let i = 0; i < body.length; i++) {
    const c = body[i];
    if (c === '"' || c === "'" || c === "`") { i = skipString(body, i); continue; }
    if (c === "/" && body[i + 1] === "/") { i = body.indexOf("\n", i); if (i < 0) break; continue; }
    if (c === "/" && body[i + 1] === "*") { i = body.indexOf("*/", i) + 1; continue; }
    if (c === "{" || c === "[" || c === "(") { depth++; continue; }
    if (c === "}" || c === "]" || c === ")") { depth--; continue; }
    if (depth !== 1) continue;
    // 깊이 1에서 `이름:` 또는 `"이름":` 꼴만 열쇠로 본다
    const k = /^(?:"([A-Za-z_$][\w$]*)"|([A-Za-z_$][\w$]*))\s*:\s*/.exec(body.slice(i));
    if (!k) continue;
    const valueAt = i + k[0].length;
    out.push({ key: k[1] || k[2], value: body[valueAt] === "{" ? sliceBalanced(body, valueAt) : null });
    i = valueAt - 1;
  }
  return out;
}

/**
 * `ko`와 `en`을 함께 가진 마디를 찾아 준다. 없으면 한 겹 더 내려가 본다.
 * 깊이는 2까지만 — 그보다 깊은 언어 표는 이 앱에 없고, 더 파면 애먼 것까지 잡는다.
 */
function findLangNodes(body, name, depth) {
  const entries = topLevelEntries(body);
  const keys = entries.map((e) => e.key);
  if (keys.includes("ko") && keys.includes("en")) return [{ name, keys }];
  if (depth >= 1) return [];
  const found = [];
  for (const e of entries) {
    if (!e.value) continue;
    found.push(...findLangNodes(e.value, `${name}.${e.key}`, depth + 1));
  }
  return found;
}
