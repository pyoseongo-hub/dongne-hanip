// 🍚 가게 개별 주소 (2026-09-09, 사용자 지시: "순서대로" — hreflang 다음 차례).
//
//   왜 필요한가 — 187,623곳이 전부 `/?place=123` **쿼리스트링 하나**였다. 구글은
//   이걸 페이지 하나로 본다. 이 앱의 가장 큰 자산이 검색에서 통째로 안 보였다.
//
//   ⚠️ **얇은 페이지를 16만 장 내는 것이 이 앱에 가장 위험한 선택이다.** 이름과
//      주소밖에 없는 페이지를 대량으로 내면 구글이 '가치 없는 대량 생산'으로 보고
//      **사이트 전체를 낮게 본다** — 오늘 만든 도시 페이지 125장까지 같이 내려간다.
//      그래서 **사진이 있는 곳만** 낸다: 사진이 있으면 블로그 실측도 반드시 있고
//      (5,670곳 전부가 그렇다), 그 페이지는 사진·언급 수·블로그 링크로 실제로 찬다.
//      사진은 매일 늘고 있으니 이 파일을 다시 부르면 대상도 저절로 늘어난다.
//
//   ⚠️ **id는 주소에 그대로 쓴다.** 상호가 바뀌어도 주소가 살아 있어야 하고,
//      id를 재사용하지 않는다는 규칙(CLAUDE.md 🔀)이 이미 있어서 안전하다.
//      뒤에 붙는 로마자는 사람과 검색엔진이 읽기 위한 것일 뿐, 찾을 때는 id만 본다.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SEED_RESTAURANTS } from "./seed.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** "Somunnan Seongsu Gamjatang" → "somunnan-seongsu-gamjatang" */
export function slugify(s) {
  return String(s || "")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")   // 악센트 떼기 (Café → Cafe)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "place";
}

let photoIds = new Set();
try {
  const raw = JSON.parse(fs.readFileSync(path.join(__dirname, "photos-data.json"), "utf8"));
  photoIds = new Set(Object.keys(raw).filter((k) => raw[k]));
} catch { /* 사진 파일이 없으면 가게 페이지를 내지 않는다 */ }

/** 주소를 낼 가게들. 사진이 있고 영어 이름이 있는 곳만. */
export const SEO_PLACES = SEED_RESTAURANTS
  .filter((r) => photoIds.has(String(r.id)) && r.nameEn)
  .map((r) => ({ id: r.id, path: `/place/${r.id}-${slugify(r.nameEn)}` }));

export const placeById = new Map(SEED_RESTAURANTS.map((r) => [String(r.id), r]));
export const placePathSet = new Set(SEO_PLACES.map((p) => p.path));
