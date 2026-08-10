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
// 동네 이름의 다른 언어 표기. 번역 스크립트가 **동 이름을 번역기에 맡기지 않으려고** 쓴다
// (2026-07-30 — 구글이 영화동을 「映画館」, 구운동을 「運動」으로 옮겨 놨다).
export const REGION_LABELS = pluck(src, "REGION_LABELS");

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

/** 특정 시·군의 법정동 목록 (예: cityDongs("의정부시"))
 *
 *  🚨 **시·도를 안 주면 파일에서 맨 처음 걸린 것을 돌려준다** — 2026-08-10에 당했다.
 *     `cityDongs("중구")`는 **서울 중구**를 준다. 부산 중구를 돌리려다 서울 중구를
 *     다시 훑을 뻔했다(네이버 7,860회 + Actions $0.17 낭비). 중구·서구·동구·남구·북구는
 *     여러 시·도에 다 있다 — 서울이 맨 앞이라 지금까지 안 걸렸을 뿐이다.
 *     같은 날 add-city-dongs에서도 똑같은 사고가 났다(서울 중구 83개 동이 덮였다).
 *     → **시·도가 늘어난 뒤로는 provKey를 반드시 준다.**
 */
export function cityDongs(cityName, provKey) {
  for (const p of REGION_TREE) {
    if (provKey && p.key !== provKey) continue;
    for (const d of p.districts || []) {
      if (d.name === cityName) return d.dongs || [];
    }
  }
  return [];
}

/** 같은 이름의 시·군·구를 가진 시·도 열쇠 목록 (예: guProvinces("중구") → [seoul, busan, …]) */
export function guProvinces(cityName) {
  return REGION_TREE.filter((p) => (p.districts || []).some((d) => d.name === cityName)).map((p) => p.key);
}

/**
 * 그 동네를 가리키는 **말들**을 모아 준다 (2026-07-28 신설, 유튜브 가짜 근거를 막으려고).
 *
 * 유튜브 제목이 이 가게를 다룬 게 맞는지 볼 때, 상호만으로는 부족하다 —
 * '고향집'·'오사카'처럼 흔한 상호는 트로트 곡·일본 여행 영상에도 그대로 들어간다.
 * 진짜 소개 영상은 거의 항상 지역을 말하므로("수원 베이글 맛집 …"), 지역 이름을 함께 본다.
 *
 * 넣는 것: 법정동 이름 · 숫자 가(街)를 뗀 이름("팔달로1가"→"팔달로") ·
 *         '동'을 뗀 이름("인계동"→"인계") · 그 동이 속한 시·군·구 · 시 이름에서 '시'를 뗀 것.
 * 예) localityWords("인계동") → ["인계동","인계","수원시","수원"]
 */
export function localityWords(region) {
  const out = new Set();
  const add = (s) => { if (s && String(s).length >= 2) out.add(String(s)); };
  add(region);
  const bare = String(region || "").replace(/\(.*?\)/g, "").trim(); // "하동(수원)" → "하동"
  add(bare);
  add(bare.replace(/\d+가$/, "")); // "팔달로1가" → "팔달로"
  add(bare.replace(/동$/, "")); // "인계동" → "인계"
  for (const p of REGION_TREE) {
    for (const d of p.districts || []) {
      if (!(d.dongs || []).includes(region)) continue;
      add(d.name);
      add(String(d.name).replace(/(특별시|광역시|특별자치시|특별자치도|시|군|구)$/, ""));
      // 🚨 **광역시 이름은 반드시 넣는다.** 여기서 한 번 크게 틀렸다(2026-07-28):
      //    "도(道)는 너무 넓다"며 상위 이름을 통째로 뺐더니, 대전·대구·광주처럼
      //    **상위 이름이 곧 도시인 광역시까지 같이 빠졌다.** 그런데 진짜 소개 영상은
      //    딱 그 이름을 쓴다 — 성시경 "**대전** 태화장", 쯔양 "**인천** … 신신옥",
      //    맛상무 "**대구** 미성당 납작만두". 그 탓에 멀쩡한 레드 19곳이 떨어질 뻔했다.
      //    ⚠️ 반대로 **'경기도'·'강원도' 같은 도(道)는 넣지 않는다.** 특히 "경기"는
      //       '시합'이라는 뜻으로 제목에 흔해서, 넣으면 지역 확인이 통째로 무의미해진다.
      if (!/도$/.test(p.name)) add(p.name);
    }
  }
  return [...out];
}
