// 🗺️ 관광 도시 SEO 페이지 목록을 만든다 (2026-09-09, 사용자 지시:
//    "구글에 서치 잘되는 방법이나 구조 더 찾아봐 — 한국 열풍 있을때 길을 만들어놔야지").
//
//   왜 필요한가 — SEO 페이지 37장 중 **33장이 서울**이었다. 서울 밖은 부산 3장 +
//   전주 한옥마을 1장이 전부. 그런데 등록된 곳수 상위는 제주시 6,004 · 전주시 3,648 ·
//   서귀포 2,927 · 강릉 2,405 · 경주 2,365다. **제주 6,004곳을 모아 놓고
//   "Jeju food"로 들어올 문이 없었다.** 외국인이 치는 말은 "Seoul Jongno-gu"가
//   아니라 "Jeju" · "Gyeongju" · "Gangneung"이다.
//
//   ⚠️ 곳수가 적은 곳은 넣지 않는다(MIN_PLACES). 내용이 얇은 페이지를 대량으로
//      내면 구글이 '관문 페이지(doorway)'로 보고 **사이트 전체를 낮게 본다.**
//      800곳이면 목록 한 장이 실제로 꽉 찬다.
//
//   ⚠️ 곳수는 여기에 적지 않는다. 손으로 적은 숫자는 반드시 낡는다 —
//      첫 화면이 187,539곳을 "1,370곳"이라고 적어 두고 있었던 게 오늘 일이다.
//      설명문에는 `{n}` 자리만 두고, 서버가 내보낼 때 실제 수를 세어 채운다.
//
//   돌리는 법:  node scripts/gen-seo-cities.mjs          (맛보기)
//               node scripts/gen-seo-cities.mjs --apply  (server/seo-cities.js 갱신)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SEED_RESTAURANTS } from "../server/seed.js";
import { REGION_TREE } from "./lib/app-consts.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APPLY = process.argv.includes("--apply");
const MIN_PLACES = 800;

// 시·도 — 허브 페이지(`/jeju`)와 길 표시의 가운데 칸이 된다.
const SIDO = {
  seoul:     { slug: "seoul",     nameEn: "Seoul" },
  busan:     { slug: "busan",     nameEn: "Busan" },
  daegu:     { slug: "daegu",     nameEn: "Daegu" },
  incheon:   { slug: "incheon",   nameEn: "Incheon" },
  gwangju:   { slug: "gwangju",   nameEn: "Gwangju" },
  daejeon:   { slug: "daejeon",   nameEn: "Daejeon" },
  ulsan:     { slug: "ulsan",     nameEn: "Ulsan" },
  sejong:    { slug: "sejong",    nameEn: "Sejong" },
  gyeonggi:  { slug: "gyeonggi",  nameEn: "Gyeonggi Province" },
  gangwon:   { slug: "gangwon",   nameEn: "Gangwon Province" },
  chungbuk:  { slug: "chungbuk",  nameEn: "Chungbuk Province" },
  chungnam:  { slug: "chungnam",  nameEn: "Chungnam Province" },
  jeonbuk:   { slug: "jeonbuk",   nameEn: "Jeonbuk Province" },
  jeonnam:   { slug: "jeonnam",   nameEn: "Jeonnam Province" },
  gyeongbuk: { slug: "gyeongbuk", nameEn: "Gyeongbuk Province" },
  gyeongnam: { slug: "gyeongnam", nameEn: "Gyeongnam Province" },
  jeju:      { slug: "jeju",      nameEn: "Jeju Island" },
};

// 시·군·구 로마자 — 국어의 로마자 표기법(도로 표지판과 같은 표기).
// ⚠️ 같은 이름이 여러 시·도에 있다(중구는 대구·대전·울산에 다 있다). 주소는
//    `/daegu/jung-gu`처럼 시·도로 갈리므로 부딪히지 않지만, **영어 이름에는
//    시·도를 붙여** 검색 결과에서 어느 중구인지 알 수 있게 한다.
const ROMAN = {
  daejeon: { "서구": "seo-gu", "유성구": "yuseong-gu", "중구": "jung-gu", "동구": "dong-gu", "대덕구": "daedeok-gu" },
  daegu:   { "달서구": "dalseo-gu", "수성구": "suseong-gu", "북구": "buk-gu", "동구": "dong-gu", "중구": "jung-gu", "달성군": "dalseong-gun" },
  ulsan:   { "남구": "nam-gu", "울주군": "ulju-gun", "중구": "jung-gu", "북구": "buk-gu" },
  incheon: { "남동구": "namdong-gu", "부평구": "bupyeong-gu", "서해구": "seohae-gu", "미추홀구": "michuhol-gu", "영종구": "yeongjong-gu" },
  gwangju: { "북구": "buk-gu", "광산구": "gwangsan-gu", "서구": "seo-gu", "동구": "dong-gu", "남구": "nam-gu" },
  jeju:    { "제주시": "jeju-city", "서귀포시": "seogwipo" },
  gyeonggi:{ "고양시": "goyang", "성남시": "seongnam", "용인시": "yongin", "화성시": "hwaseong", "부천시": "bucheon",
             "평택시": "pyeongtaek", "남양주시": "namyangju", "안산시": "ansan", "파주시": "paju", "안양시": "anyang",
             "시흥시": "siheung", "김포시": "gimpo", "수원시": "suwon", "광주시": "gwangju", "안성시": "anseong",
             "양주시": "yangju", "하남시": "hanam", "양평군": "yangpyeong", "이천시": "icheon", "여주시": "yeoju",
             "오산시": "osan", "가평군": "gapyeong" },
  chungnam:{ "천안시": "cheonan", "아산시": "asan", "서산시": "seosan", "당진시": "dangjin", "공주시": "gongju", "보령시": "boryeong" },
  gangwon: { "원주시": "wonju", "강릉시": "gangneung", "춘천시": "chuncheon", "속초시": "sokcho" },
  chungbuk:{ "청주시": "cheongju", "충주시": "chungju", "제천시": "jecheon" },
  jeonbuk: { "전주시": "jeonju", "군산시": "gunsan", "익산시": "iksan" },
  jeonnam: { "여수시": "yeosu", "순천시": "suncheon", "목포시": "mokpo" },
  gyeongbuk:{ "경주시": "gyeongju", "포항시": "pohang", "안동시": "andong" },
};

// 🚪 이미 쓰고 있는 주소는 바꾸지 않는다. `/jeonju/hanok-village`가 사이트맵으로
//    이미 나가 있으므로, 전주시 페이지는 `/jeonbuk/jeonju`가 아니라 `/jeonju`에 둔다.
//    그래야 한옥마을 페이지의 길 표시가 `Kfood › Jeonju › Hanok Village`로 이어진다.
const PATH_OVERRIDE = { "jeonbuk|전주시": "/jeonju" };

// 로마자를 기계로 이어 붙이면 어색해지는 곳만 손으로 적는다.
// (jeju-city → "Jeju-City"가 되는데, 사람이 쓰는 말은 "Jeju City"다.)
const EN_OVERRIDE = { "jeju|제주시": "Jeju City" };

// 영어 이름이 겹치는 곳만 시·도를 덧붙인다(중구가 셋, 광주시가 광역시와 겹친다).
const nameWithSido = (nameEn, sidoEn, needsSido) => (needsSido ? `${nameEn}, ${sidoEn}` : nameEn);

const titleCase = (slug) =>
  slug.split("-").map((w) => (["gu", "gun", "si", "do"].includes(w) ? w : w[0].toUpperCase() + w.slice(1))).join("-");

// ── 곳수 세기 ─────────────────────────────────────────────────────────────
const dongToKey = new Map();
for (const sido of REGION_TREE)
  for (const d of sido.districts || [])
    for (const g of d.dongs || []) dongToKey.set(g, `${sido.key}|${d.name}`);

const countByKey = new Map();
const countBySido = new Map();
for (const r of SEED_RESTAURANTS) {
  const k = dongToKey.get(r.region);
  if (!k) continue;
  countByKey.set(k, (countByKey.get(k) || 0) + 1);
  const sk = k.split("|")[0];
  countBySido.set(sk, (countBySido.get(sk) || 0) + 1);
}

// ── 페이지 목록 만들기 ────────────────────────────────────────────────────
const hubs = [];
for (const [key, meta] of Object.entries(SIDO)) {
  const n = countBySido.get(key) || 0;
  if (n < MIN_PLACES) continue;
  hubs.push({
    slug: meta.slug, path: `/${meta.slug}`, regionValue: `city:${key}`, nameEn: meta.nameEn,
    title: `Best Korean Restaurants in ${meta.nameEn} | Kfood`,
    description: `Browse {n} real restaurants across ${meta.nameEn}, ranked by genuine blog and YouTube mentions — no paid placement, no sponsored posts.`,
  });
}

// 영어 이름 충돌 찾기 (중구·서구·동구가 여러 광역시에 있다).
// 🚨 **허브 이름도 같이 센다.** 경기도 광주시와 광주광역시가 둘 다 "Gwangju"라
//    제목이 글자 하나까지 같아지는 일이 있었다 — 제목이 겹치면 구글이 둘 중
//    하나를 중복으로 보고 버린다. 허브를 빼고 세면 이 충돌이 안 잡힌다.
const enSeen = new Map();
for (const h of hubs) enSeen.set(h.nameEn.replace(/ (Province|Island)$/, ""), 1);

const candidates = [];
for (const [sidoKey, table] of Object.entries(ROMAN)) {
  for (const [koName, slug] of Object.entries(table)) {
    const k = `${sidoKey}|${koName}`;
    const n = countByKey.get(k) || 0;
    if (n < MIN_PLACES) continue;
    const en = EN_OVERRIDE[k] || titleCase(slug);
    enSeen.set(en, (enSeen.get(en) || 0) + 1);
    candidates.push({ sidoKey, koName, slug, n, en, key: k });
  }
}

const cities = [];
for (const c of candidates) {
  const sidoEn = SIDO[c.sidoKey].nameEn;
  const nameEn = nameWithSido(c.en, sidoEn.replace(/ (Province|Island)$/, ""), enSeen.get(c.en) > 1);
  const isDistrict = /[구군]$/.test(c.koName);
  cities.push({
    slug: c.slug,
    path: PATH_OVERRIDE[c.key] || `/${SIDO[c.sidoKey].slug}/${c.slug}`,
    regionValue: `dist:${c.sidoKey}|${c.koName}`,
    nameEn,
    // 구·군은 "어디서 먹나", 시는 "맛집" — 72장이 한 글자도 안 다른 제목을 갖지 않게 한다.
    title: isDistrict ? `Where to Eat in ${nameEn} | Kfood` : `Best Korean Restaurants in ${nameEn} | Kfood`,
    description: `Browse {n} real restaurants in ${nameEn}, ranked by genuine blog and YouTube mentions — no paid placement, no sponsored posts.`,
  });
}

cities.sort((a, b) => a.path.localeCompare(b.path));
hubs.sort((a, b) => a.path.localeCompare(b.path));

const out =
`// ⚠️ 이 파일은 손으로 고치지 않는다. scripts/gen-seo-cities.mjs 가 만든다.
//    새 도시를 채운 뒤 다시 돌리면 곳수 기준(${MIN_PLACES}곳)을 넘은 도시가 자동으로 들어온다.
//    description의 {n}은 서버가 내보낼 때 실제 곳수로 바꾼다(손으로 적은 숫자는 낡는다).
export const SEO_HUBS = ${JSON.stringify(hubs, null, 2)};

export const SEO_CITIES = ${JSON.stringify(cities, null, 2)};
`;

console.log(`🗺️ 시·도 허브 ${hubs.length}장 · 도시 페이지 ${cities.length}장 (기준 ${MIN_PLACES}곳 이상)\n`);
console.log("  허브:", hubs.map((h) => h.path).join(" "));
console.log("\n  도시(처음 12장):");
for (const c of cities.slice(0, 12)) console.log(`    ${c.path.padEnd(26)} ${c.nameEn}`);
console.log(`    … 그리고 ${Math.max(0, cities.length - 12)}장 더`);

if (!APPLY) {
  console.log("\n  → 확인했으면 --apply 를 붙여 다시 실행하세요.");
} else {
  fs.writeFileSync(path.join(__dirname, "..", "server", "seo-cities.js"), out);
  console.log("\n  ✅ server/seo-cities.js 를 갱신했습니다.");
}
