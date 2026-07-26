// 📖 app.jsx에 있는 상수(GENRE_RE·REGION_TREE·CATEGORY_ROWS)를 스크립트에서 읽는 도우미.
//
// 왜 이렇게 하나: 이 값들은 **화면이 쓰는 진짜 정의**다. 스크립트에 같은 내용을 또 적어 두면
//   한쪽만 고쳐져 검사가 거짓말을 하게 된다. 2026-07-26에 겪은 두 사고가 정확히 그 꼴이었다 —
//   · GENRE_RE에 '칼국수'가 없어 219곳이 장르 탭에서 사라져 있었는데 아무 검사도 안 걸렸다
//   · region에 "의정부동"을 넣었더니 칩 목록에 없어 7곳이 화면에서 사라질 상태였다
//   둘 다 app.jsx를 **직접 읽어** 검사했으면 즉시 잡혔다. 그래서 복사하지 않고 뽑아 쓴다.
//
// app.jsx는 JSX가 섞여 있어 통째로 import할 수 없다. 그래서 필요한 상수 선언부만
//   문자열로 잘라 eval한다(상수 선언은 순수 자바스크립트다).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_JSX = path.join(__dirname, "..", "..", "public", "app.jsx");

/** app.jsx에서 `const 이름 = ...` 선언 하나를 잘라 값으로 되돌린다. */
function pluck(src, name) {
  const head = `const ${name} = `;
  const start = src.indexOf(head);
  if (start < 0) throw new Error(`app.jsx에서 ${name}을 찾지 못했습니다`);
  const open = src[start + head.length]; // '{' 또는 '['
  const close = open === "{" ? "\n};" : "\n];";
  const end = src.indexOf(close, start);
  if (end < 0) throw new Error(`app.jsx의 ${name} 선언이 끝나는 곳을 찾지 못했습니다`);
  const body = src.slice(start + head.length, end + close.length - 1);
  // eslint-disable-next-line no-eval
  return eval(`(${body})`);
}

const src = fs.readFileSync(APP_JSX, "utf8");

export const GENRE_RE = pluck(src, "GENRE_RE");
export const REGION_TREE = pluck(src, "REGION_TREE");
export const CATEGORY_ROWS = pluck(src, "CATEGORY_ROWS");

/** 앱의 동네 칩(=region에 쓸 수 있는 값) 전체 목록 */
export const VALID_REGIONS = new Set(
  REGION_TREE.flatMap((p) => (p.districts || []).flatMap((d) => d.dongs || []))
);

/** 앱의 장르 탭 키 전체 (테마·3대맛집 같은 특수 키 제외) */
export const GENRE_KEYS = Object.keys(GENRE_RE);

/** 한 가게가 걸리는 장르 탭 목록 */
export function genresOf(r) {
  const hay = `${r.cuisine || ""} ${r.name || ""}`;
  return GENRE_KEYS.filter((k) => GENRE_RE[k].test(hay));
}

/** 특정 시·군의 법정동 목록 (예: cityDongs("의정부시")) */
export function cityDongs(cityName) {
  for (const p of REGION_TREE) {
    for (const d of p.districts || []) {
      if (d.name === cityName) return d.dongs || [];
    }
  }
  return [];
}
