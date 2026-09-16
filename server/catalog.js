// 📚 **목록을 서버가 거르고 정렬해서 한 페이지씩 준다** (2026-07-31 신설).
//
// 왜 만들었나 — 사용자 지적: "타베로그는 로딩 없이 빠른데 차이가 뭐냐".
//
//   차이는 최적화가 아니라 **구조**였다. 타베로그는 한 페이지에 20곳만 보낸다.
//   도쿄에 식당이 수십만 곳이어도 첫 응답은 늘 같은 크기다.
//   우리는 반대로 **전국을 통째로** 보내고 브라우저가 거르게 했다 —
//   삼청동 39곳을 보려고 7,729곳(압축 864KB)을 받았다. 실제로 쓰는 건 0.6%다.
//   곳 수가 늘수록 그대로 느려지고, 서울을 다 채우면 손쓸 수 없게 된다.
//
//   그래서 거르기·정렬·검색을 전부 서버로 옮긴다. 응답 크기가 **곳 수와 무관**해진다.
//
// ⚠️ **거르는 규칙은 앱(app.jsx)과 한 글자도 다르면 안 된다.**
//    다르면 화면에 나오는 목록이 달라지는데, 문법도 안 깨지고 오류도 안 나서 아무도 모른다.
//    그래서 GENRE_RE·REGION_TREE를 **app.jsx에서 직접 읽어 쓴다**(scripts/lib/app-consts.mjs).
//    복사해 두면 한쪽만 고쳐져 검사가 거짓말을 하게 된다 — 이 저장소가 두 번 겪은 사고다.
import { GENRE_RE, REGION_TREE } from "../scripts/lib/app-consts.mjs";

// app.jsx의 SHOP_ICONS와 같은 뜻 — 올리브영·다이소는 테마 탭에서만 보여준다.
const SHOP_ONLY_IN_THEME = new Set(["oliveyoung", "daiso"]);
// app.jsx의 GRADE_WEIGHT와 같은 값. ⚠️ 한쪽만 고치면 목록 차례가 화면과 어긋난다.
const GRADE_WEIGHT = { gold: 4, red: 3, green: 2, black: 1 };

// 🔎 SEO 랜딩페이지(server/seo-districts.js) 전용 동네 묶음 — 사람이 고르는
//    REGION_TREE와는 별개다. 여러 법정동을 외국인에게 익숙한 동네 이름 하나로
//    묶을 때 쓴다("nb:hongdae" 등). ⚠️ **부분 문자열이 아니라 restaurant.region과
//    정확히 일치하는 값만** 담는다 — "명동"을 부분 검색하면 "봉명동"·"광명동" 같은
//    무관한 동네가 섞인다(2026-09-08 실제로 확인하고 걸러낸 값들).
const NEIGHBORHOODS = {
  hongdae: ["서교동", "동교동", "합정동", "상수동", "연남동", "망원동"],
  itaewon: ["이태원", "한남동"],
  gangnam: ["강남", "역삼동", "논현동", "신사동", "청담", "압구정"],
  bukchon: ["익선동", "인사동", "안국동", "소격동", "가회동", "삼청동"],
  euljiro: ["을지로", "을지로1가", "을지로2가", "을지로3가", "을지로4가", "을지로5가", "을지로6가", "을지로7가"],
  "gwangjang-market": ["예지동", "종로4가", "종로5가"],
  seomyeon: ["서면", "전포동", "부전동"],
  haeundae: ["해운대", "우동", "중동(부산)", "좌동", "송정동(해운대)"],
  "jeonju-hanok": ["교동(전주)", "풍남동1가", "풍남동2가", "풍남동3가", "전동(전라북도)"],
};

/** "city:seoul" / "dist:seoul|종로구" / "nb:hongdae" / "청운동" / "all" → 이 지역에 속한 동 이름 집합 */
export function regionDongs(region) {
  if (!region || region === "all") return null; // null = 전국(거르지 않음)
  const s = String(region);
  if (s.startsWith("city:")) {
    const city = REGION_TREE.find((c) => c.key === s.slice(5));
    return city ? new Set(city.districts.flatMap((d) => d.dongs || [])) : new Set();
  }
  if (s.startsWith("dist:")) {
    const [cityKey, distName] = s.slice(5).split("|");
    const city = REGION_TREE.find((c) => c.key === cityKey);
    const dist = city && (city.districts || []).find((d) => d.name === distName);
    return new Set(dist ? dist.dongs || [] : []);
  }
  if (s.startsWith("nb:")) {
    return new Set(NEIGHBORHOODS[s.slice(3)] || []);
  }
  return new Set([s]); // 동 하나
}

/** app.jsx의 byCategory와 같은 규칙 */
export function matchCategory(r, category, searching) {
  if (!category || category === "all") return searching || !SHOP_ONLY_IN_THEME.has(r.category);
  if (category === "big3") return (r.bigThree || []).length > 0;
  if (GENRE_RE[category]) return GENRE_RE[category].test((r.cuisine || "") + " " + (r.name || ""));
  return (r.category || "food") === category || (r.themes || []).includes(category);
}

/** app.jsx의 searchResults와 같은 규칙 */
export function matchQuery(r, q) {
  if (!q) return true;
  const lower = q.toLowerCase();
  return (
    (r.name || "").includes(q) ||
    (r.cuisine || "").includes(q) ||
    (r.region || "").includes(q) ||
    (r.nameEn && r.nameEn.toLowerCase().includes(lower)) ||
    (r.cuisineEn && r.cuisineEn.toLowerCase().includes(lower)) ||
    (r.nameJa && r.nameJa.includes(q)) ||
    (r.nameZh && r.nameZh.includes(q)) ||
    (r.cuisineJa && r.cuisineJa.includes(q)) ||
    (r.cuisineZh && r.cuisineZh.includes(q))
  );
}

// 📷 **사진이 있는 곳을 위로 올린다** (2026-09-16 사용자 지시: "사진 있는거 위로 사진없는거 아래로").
//   `/img/...` 로 시작하는 것은 **이모지 픽토그램**이다 — 진짜 사진이 아니라 빈 칸을 메우는 그림이다.
//   판단 기준은 화면 쪽(public/app.jsx 의 isPictogram)과 **같아야 한다** — 다르면 서버는 '사진 있음'으로
//   올려 놓고 화면은 픽토그램으로 그리는 엇갈림이 생긴다.
//   ⚡ 목록을 만들 때 `_hasPhoto` 로 **한 번만 재 둔다**(server/index.js). 비교마다 문자열을
//      보면 20만 곳 정렬에서 응답이 0.11초 → 0.17초로 늘어난다(실측). 없으면 예전처럼 본다 —
//      다른 데서 이 함수를 부를 때도 맞게 동작해야 하기 때문이다.
export const hasRealPhoto = (x) =>
  typeof x._hasPhoto === "boolean" ? x._hasPhoto
    : Boolean(x.image) && !String(x.image).startsWith("/img/");

/** 목록 차례: 등급 먼저 → 같은 등급 안에서 사진 있는 곳 → 그다음 언급 수
 *
 *  ℹ️ 정렬은 **여기 한 곳뿐이다.** public/app.jsx 에 GRADE_WEIGHT 가 아직 남아 있지만
 *     쓰는 데가 없다 — 페이지를 서버가 끊어 주게 바뀌면서 화면 정렬은 없어졌다.
 *
 *  🚨 **사진을 등급보다 앞에 두면 안 된다.** 실측으로 확인했다 (2026-09-16):
 *       목록 맨 앞(골드·레드) 100곳 — 사진 100곳 · offset 500(레드·그린) — 87곳
 *       offset 5,000(블랙) — 7곳 · offset 50,000 이후 — 0곳
 *     위쪽은 이미 거의 다 사진이 있고, 사진 없는 곳은 **아래쪽 블랙 구간에 몰려 있다.**
 *     사진을 맨 앞 열쇠로 두면 사진 있는 블랙집이 사진 없는 골드집보다 위로 올라온다 —
 *     "광고를 걸러낸 언급 순"이라는 이 앱의 존재 이유가 뒤집힌다(CLAUDE.md 초심 1·5).
 *     같은 등급 안에서만 올리면 사용자가 본 문제(블랙 구간에 픽토그램이 흩어져 있는 것)는
 *     그대로 풀리고 순위는 안 흔들린다. */
export function compareForList(a, b, byYoutube) {
  const pop = (x) => (byYoutube ? (x.ytCount || 0) : (x.blogOrganic != null ? x.blogOrganic : (x.blogCount || 0)));
  return ((GRADE_WEIGHT[b.grade] || 0) - (GRADE_WEIGHT[a.grade] || 0))
    || ((hasRealPhoto(b) ? 1 : 0) - (hasRealPhoto(a) ? 1 : 0))
    || (pop(b) - pop(a));
}

/**
 * 한 페이지를 뽑는다.
 *   list  : 이미 만들어 둔 전체 배열(언어별로 잘라 둔 것)
 *   opts  : { region, category, q, sort, offset, limit, ids }
 * 반환    : { restaurants, total }
 */
export function queryPage(list, opts = {}) {
  const { region, category, q = "", sort, offset = 0, limit = 20, ids = null } = opts;
  const dongs = regionDongs(region);
  const searching = Boolean(q);
  const favSet = ids && ids.length ? new Set(ids.map(Number)) : null;

  const hit = [];
  for (const r of list) {
    // 🐛 예전에는 검색 중일 때 지역 칩을 무시했다 — 지역을 고르고 검색하면
    //    전국이 나와서 "지역이 없어졌다"는 사용자 신고(2026-09-09)로 고쳤다.
    //    지역칩은 검색 중에도 그대로 지킨다. "전국"을 고른 채면 dongs가 null이라 안 걸린다.
    if (dongs && !dongs.has(r.region)) continue;
    if (searching && !matchQuery(r, q)) continue;
    if (!matchCategory(r, category, searching)) continue;
    if (favSet && !favSet.has(Number(r.id))) continue;
    hit.push(r);
  }
  const byYoutube = String(sort) === "youtube";
  hit.sort((a, b) => compareForList(a, b, byYoutube));
  return { restaurants: hit.slice(offset, offset + limit), total: hit.length };
}

/**
 * 지금 데이터로 **가게가 한 곳이라도 있는 탭**의 키 목록.
 * app.jsx가 빈 탭을 숨기는 데 쓴다 — 예전에는 전체 목록을 받아 브라우저가 계산했다.
 */
export function nonEmptyCategories(list, keys) {
  const out = [];
  for (const key of keys) {
    if (key === "all") { out.push(key); continue; }
    if (list.some((r) => matchCategory(r, key, false))) out.push(key);
  }
  return out;
}

/** 분류 타일에 쓸 대표 사진 — 그 분류에서 언급 1위 가게의 실제 사진. */
export function categoryTiles(list, keys) {
  const out = {};
  for (const key of keys) {
    if (key === "all") continue;
    let best = null;
    for (const r of list) {
      if (!matchCategory(r, key, false)) continue;
      if (!r.image || String(r.image).startsWith("/img/")) continue;
      if (!best || (r.blogCount || 0) > (best.blogCount || 0)) best = r;
    }
    if (best) out[key] = best.image;
  }
  return out;
}
