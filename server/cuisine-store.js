// 🍚 음식 종류 번역 사전 (data/cuisine-i18n.json)
//
// 왜 파일이 따로 있나 (2026-09-20)
//   seed.js 는 곳마다 cuisineEn·Ja·Zh·ZhTW·Vi 를 전부 들고 있었다. 그런데 **서로 다른 값은
//   1,104가지뿐**이라, 207,312번 저장하는 셈이었다 — 940,900칸 · **29.1MB**.
//   언어 하나가 seed.js 를 7MB 씩 키워서 100MB 벽에 두 번 부딪혔다(한 번은 번역 한도까지 날렸다).
//   그래서 **다수값은 사전 한 벌로 빼고**, 서버가 켜질 때 메모리에서 도로 붙인다.
//
// ✅ 앱·API·SEO·검색은 **하나도 안 바뀐다.** 붙이고 나면 예전과 똑같은 모양의 행이 된다.
// ✅ 새 언어를 넣어도 seed.js 는 안 커진다 — 사전만 약 30KB 늘어난다.
//
// 🚨 **그 집만의 값은 덮지 않는다.** 같은 한국어 종류라도 다른 번역을 쓰는 곳이 579칸 있다
//    (카페 → "Coffee roastery" · 감자탕 → "Gamjatang"). 그건 seed.js 에 그대로 남아 있고,
//    아래 fill 은 **빈 칸만** 채운다. 이미 값이 있으면 절대 안 건드린다.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.join(__dirname, "..", "data", "cuisine-i18n.json");

let dict = {};

export function loadCuisineDict() {
  try {
    dict = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
  } catch {
    dict = {}; // 사전이 없으면 예전처럼 seed.js 에 든 값만 쓴다 — 화면이 깨지진 않는다
  }
  return dict;
}

export function cuisineDictSize() {
  return Object.keys(dict).length;
}

/**
 * 행들의 **빈 음식 종류 칸을 사전으로 채운다** (제자리에서 고친다).
 * seed.js 의 행 객체를 그대로 고치므로, 같은 객체를 보는 곳(catalog 검색 등)도 함께 채워진다.
 * @returns 채운 칸 수
 */
export function applyCuisineDict(rows) {
  let filled = 0;
  for (const r of rows) {
    if (!r || !r.cuisine) continue;
    const d = dict[r.cuisine];
    if (!d) continue;
    for (const f in d) {
      if (r[f] === undefined) { r[f] = d[f]; filled++; }
    }
  }
  return filled;
}
