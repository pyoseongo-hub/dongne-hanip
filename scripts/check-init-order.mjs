// 🚨 "정의 전에 읽는" 실수를 빌드 때 잡는다 (2026-08-06에 앱을 통째로 죽인 그 버그).
//
// 무슨 일이 있었나:
//   `const RING = { stroke: COLORS.pink, … }` 을 app.jsx 1,049번째 줄에 뒀다.
//   그런데 `const COLORS`는 **3,441번째 줄**에 있다. 이 줄은 파일을 불러오는 순간
//   실행되므로 TDZ(temporal dead zone)에 걸려 그 자리에서 터진다:
//     Uncaught ReferenceError: Cannot access 'COLORS' before initialization
//   리액트가 시작도 못 하고 **화면이 하얗게 빈다.**
//
// 왜 아무도 못 잡았나 — 이게 핵심이다:
//   · 문법은 멀쩡하다 → `node --check` 통과
//   · 빌드도 성공한다 → "프론트엔드 빌드 완료" 찍힘
//   · 감사(audit-seed)는 데이터만 본다 → ❌0건
//   **앱을 실제로 브라우저에 띄워야만 보인다.** 그래서 배포된 채로 몇 시간 죽어 있었다.
//
// 이 검사가 보는 것:
//   맨 바깥(들여쓰기 0)의 `const 이름 = …` 중 **함수가 아닌 것**만 본다.
//   그 초기값이 **더 아래에서 정의되는 다른 맨 바깥 const**를 읽으면 막는다.
//   함수(`() =>` · `function`)는 부를 때 읽으므로 안전하다 — 그래서 건너뛴다.
//   (그게 RING을 ring()으로 바꿔 고친 이유다.)
import fs from "node:fs";

/** @returns {string[]} 문제 설명 목록. 비어 있으면 통과. */
export function checkInitOrder(src, label = "파일") {
  const lines = src.split("\n");

  // ① 맨 바깥 const 선언을 모은다: 이름 → 줄 번호
  const declRe = /^const ([A-Za-z_$][\w$]*) = /;
  const decls = [];
  lines.forEach((l, i) => {
    const m = declRe.exec(l);
    if (m) decls.push({ name: m[1], line: i, text: l });
  });
  const lineOf = new Map(decls.map((d) => [d.name, d.line]));

  // ② 초기값의 **정확한 범위**를 괄호 짝으로 잘라 낸다.
  //
  //    ⚠️ "다음 선언 전까지"로 대충 자르면 **거짓 경보가 쏟아진다.** 실제로 그렇게
  //       만들었다가 멀쩡한 코드에서 6건이 잡혔다 — 선언 뒤에 붙은 **함수**와 **주석**까지
  //       초기값으로 세었기 때문이다("색은 전부 COLORS를 쓴다" 같은 주석 한 줄이 걸렸다).
  //       거짓 경보가 나는 검사는 곧 무시당한다. 그래서 괄호로 정확히 자르고,
  //       주석과 따옴표 안은 지운 뒤에 이름을 찾는다.
  const problems = [];
  for (const d of decls) {
    const at = src.indexOf(d.text) + d.text.indexOf(" = ") + 3;
    const init = stripNoise(readInitializer(src, at));

    // 함수면 건너뛴다 — 부를 때 읽으므로 순서와 무관하다.
    if (/^\s*(\(|async\s|function\b)/.test(init) || /^\s*[A-Za-z_$][\w$]*\s*=>/.test(init)) continue;

    // ③ 이 초기값이 **더 아래에서 정의되는** 맨 바깥 const를 읽는가
    for (const [name, at] of lineOf) {
      if (at <= d.line) continue;                       // 위에서 정의됐으면 안전
      if (!new RegExp(`\\b${name}\\b`).test(init)) continue;
      problems.push(
        `${label}:${d.line + 1}  const ${d.name} 이(가) ${at + 1}번째 줄의 ${name} 을(를) 먼저 읽습니다.\n` +
        `      → 불러오는 순간 "Cannot access '${name}' before initialization"으로 터지고 화면이 빕니다.\n` +
        `      → 고치는 법: ${d.name} 을(를) **함수로** 바꾸거나(\`const ${d.name.toLowerCase()} = () => …\`), ${name} 아래로 옮기세요.`
      );
    }
  }
  return problems;
}

/** `= ` 뒤 자리를 받아 **초기값 하나만** 잘라 준다 (괄호 짝을 맞춘다). */
function readInitializer(s, at) {
  while (at < s.length && /\s/.test(s[at])) at++;
  const open = s[at];
  const close = { "{": "}", "[": "]", "(": ")" }[open];
  if (!close) {
    // 괄호로 시작하지 않으면 그 줄 끝(또는 세미콜론)까지가 초기값이다.
    const nl = s.indexOf("\n", at);
    return s.slice(at, nl < 0 ? s.length : nl);
  }
  let depth = 0;
  for (let i = at; i < s.length; i++) {
    const c = s[i];
    if (c === '"' || c === "'" || c === "`") { i = skipString(s, i); continue; }
    if (c === "/" && s[i + 1] === "/") { i = s.indexOf("\n", i); if (i < 0) break; continue; }
    if (c === "/" && s[i + 1] === "*") { i = s.indexOf("*/", i) + 1; continue; }
    if (c === open) depth++;
    else if (c === close) { depth--; if (depth === 0) return s.slice(at, i + 1); }
  }
  return s.slice(at);
}

/** 주석·따옴표 안을 지운다 — 거기 적힌 이름은 '읽는 것'이 아니다.
 *  함수 안(`function …{}` · `=> {}`)도 지운다 — 부를 때 읽으므로 순서와 무관하다. */
function stripNoise(code) {
  let out = "";
  for (let i = 0; i < code.length; i++) {
    const c = code[i];
    if (c === '"' || c === "'" || c === "`") { i = skipString(code, i); continue; }
    if (c === "/" && code[i + 1] === "/") { const n = code.indexOf("\n", i); if (n < 0) break; i = n; continue; }
    if (c === "/" && code[i + 1] === "*") { const n = code.indexOf("*/", i); if (n < 0) break; i = n + 1; continue; }
    out += c;
  }
  // 화살표 함수·메서드 몸통을 지운다. 몸통 안은 부를 때 읽으므로 안전하다.
  return out.replace(/=>\s*\{[\s\S]*?\}/g, "=>{}").replace(/\bfunction\b[\s\S]*?\{[\s\S]*?\}/g, "function(){}");
}

function skipString(s, i) {
  const q = s[i];
  for (let j = i + 1; j < s.length; j++) {
    if (s[j] === "\\") { j++; continue; }
    if (s[j] === q) return j;
    if (q !== "`" && s[j] === "\n") return j;
  }
  return s.length;
}

// 직접 실행하면 app.jsx를 검사한다.
if (import.meta.url === `file://${process.argv[1]}`) {
  const file = process.argv[2] || "public/app.jsx";
  const problems = checkInitOrder(fs.readFileSync(file, "utf8"), file);
  if (problems.length) {
    console.error(`\n❌ 정의 전에 읽는 곳 ${problems.length}건 — 이대로 배포하면 화면이 빕니다.\n`);
    problems.forEach((p) => console.error("  " + p + "\n"));
    process.exit(1);
  }
  console.log("✅ 정의 순서 이상 없음");
}
