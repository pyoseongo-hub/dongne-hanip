// 🍳 음식 종류 × 도시 검색 페이지를 만든다 (2026-09-11, 사용자 지시 1순위).
//
//   왜 필요한가 — 지금 검색 페이지는 **지역**으로만 갈라져 있다(/seoul · /seoul/myeongdong).
//   그런데 외국인이 실제로 치는 말은 지역이 아니라 **음식**이 앞이다:
//     "best Korean BBQ in Seoul" · "best naengmyeon in Seoul" · "vegan restaurants Seoul"
//   그 검색을 받을 페이지가 한 장도 없었다. 문은 지역 쪽에만 나 있었던 셈이다.
//
//   주소 모양: /<음식>/<도시>   예) /korean-bbq/seoul · /naengmyeon/seoul
//   ⚠️ 음식 열쇠(korean-bbq…)는 시·도 열쇠(seoul·busan…)와 절대 겹치면 안 된다 —
//      겹치면 /seoul 이 음식 페이지인지 지역 페이지인지 갈리지 않는다. 아래에서 검사한다.
//
//   ⚠️ **곳이 적은 조합은 페이지를 안 만든다.** 세 곳짜리 페이지를 수백 장 뿌리면
//      구글이 "알맹이 없는 페이지 공장"으로 보고 사이트 전체를 낮춘다. 지역 페이지에
//      곳수 기준(800곳)을 둔 것과 같은 이유다.
//
//   실행:  node scripts/gen-seo-cuisines.mjs          (맛보기 — 숫자만 본다)
//          node scripts/gen-seo-cuisines.mjs --apply  (server/seo-cuisines.js 를 쓴다)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SEED_RESTAURANTS } from "../server/seed.js";
import { regionDongs, matchCategory } from "../server/catalog.js";
import { SEO_HUBS, SEO_CITIES } from "../server/seo-cities.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(__dirname, "..", "server", "seo-cuisines.js");
const APPLY = process.argv.includes("--apply");
const MIN_PLACES = Number((process.argv.find((a) => a.startsWith("--min=")) || "--min=40").slice(6));

// 🍚 **이름은 '외국인이 실제로 치는 말'로 쓴다** (CLAUDE.md: "Pork cutlet으로는 주문이 안 된다"의
//    검색판이다). 한국 음식 이름이 이미 검색어로 굳은 것(냉면·삼겹살)은 로마자를 그대로 쓰고,
//    영어 말이 검색어인 것(Korean BBQ·Korean Fried Chicken)은 영어를 쓴다.
//    ⚠️ cat 은 앱의 장르 열쇠다 — 화면 필터와 **같은 잣대**(matchCategory)로 센다.
//       잣대가 둘이면 "페이지엔 40곳이라 적혀 있는데 눌러 보니 3곳"이 된다.
const CUISINES = [
  { slug: "korean-bbq",             cat: "gui",           en: "Korean BBQ",                    ko: "고기구이",   ja: "韓国焼肉",           zh: "韩式烤肉",   zhTW: "韓式烤肉",   vi: "Thịt nướng Hàn Quốc" },
  { slug: "naengmyeon",             cat: "naengmyeon",    en: "Naengmyeon (cold noodles)",     ko: "냉면",       ja: "冷麺",               zh: "冷面",       zhTW: "冷麵",       vi: "Naengmyeon (mì lạnh)" },
  { slug: "korean-fried-chicken",   cat: "chicken",       en: "Korean Fried Chicken",          ko: "치킨",       ja: "韓国チキン",         zh: "韩式炸鸡",   zhTW: "韓式炸雞",   vi: "Gà rán Hàn Quốc" },
  { slug: "vegan-restaurants",      cat: "vegan",         en: "Vegan Restaurants",             ko: "비건 식당",  ja: "ビーガン",           zh: "素食",       zhTW: "素食",       vi: "Quán chay" },
  { slug: "jokbal-bossam",          cat: "jokbal",        en: "Jokbal & Bossam",               ko: "족발·보쌈",  ja: "豚足・ポッサム",     zh: "猪蹄·菜包肉", zhTW: "豬腳·菜包肉", vi: "Jokbal & Bossam" },
  { slug: "budae-jjigae",           cat: "budae",         en: "Budae-jjigae",                  ko: "부대찌개",   ja: "プデチゲ",           zh: "部队锅",     zhTW: "部隊鍋",     vi: "Budae-jjigae" },
  { slug: "seolleongtang",          cat: "seolleongtang", en: "Seolleongtang",                 ko: "설렁탕",     ja: "ソルロンタン",       zh: "雪浓汤",     zhTW: "雪濃湯",     vi: "Seolleongtang" },
  { slug: "haejang-guk",            cat: "haejang",       en: "Haejang-guk (hangover soup)",   ko: "해장국",     ja: "ヘジャンクク",       zh: "解酒汤",     zhTW: "解酒湯",     vi: "Haejang-guk" },
  { slug: "sundae-guk",             cat: "sundaeguk",     en: "Sundae-guk",                    ko: "순대국",     ja: "スンデグク",         zh: "血肠汤饭",   zhTW: "血腸湯飯",   vi: "Sundae-guk" },
  { slug: "sundubu-jjigae",         cat: "sundubu",       en: "Sundubu-jjigae",                ko: "순두부찌개", ja: "スンドゥブ",         zh: "嫩豆腐汤",   zhTW: "嫩豆腐湯",   vi: "Sundubu-jjigae" },
  { slug: "gamjatang",              cat: "gamjatang",     en: "Gamja-tang",                    ko: "감자탕",     ja: "カムジャタン",       zh: "土豆排骨汤", zhTW: "馬鈴薯排骨湯", vi: "Gamja-tang" },
  { slug: "samgyeopsal",            cat: "samgyeopsal",   en: "Samgyeopsal",                   ko: "삼겹살",     ja: "サムギョプサル",     zh: "五花肉",     zhTW: "五花肉",     vi: "Samgyeopsal" },
  { slug: "dakgalbi",               cat: "dakgalbi",      en: "Dak-galbi",                     ko: "닭갈비",     ja: "タッカルビ",         zh: "铁板鸡",     zhTW: "鐵板雞",     vi: "Dak-galbi" },
  { slug: "bibimbap",               cat: "bibimbap",      en: "Bibimbap",                      ko: "비빔밥",     ja: "ビビンバ",           zh: "拌饭",       zhTW: "拌飯",       vi: "Bibimbap" },
  { slug: "tteokbokki",             cat: "tteokbokki",    en: "Tteokbokki",                    ko: "떡볶이",     ja: "トッポッキ",         zh: "辣炒年糕",   zhTW: "辣炒年糕",   vi: "Tteokbokki" },
  { slug: "korean-street-food",     cat: "bunsik",        en: "Korean Street Food",            ko: "분식",       ja: "屋台グルメ・粉食",   zh: "韩式小吃",   zhTW: "韓式小吃",   vi: "Đồ ăn đường phố Hàn Quốc" },
  { slug: "gimbap",                 cat: "gimbap",        en: "Gimbap",                        ko: "김밥",       ja: "キンパ",             zh: "紫菜包饭",   zhTW: "紫菜飯捲",   vi: "Gimbap" },
  { slug: "dak-hanmari",            cat: "dakhanmari",    en: "Dak-hanmari",                   ko: "닭한마리",   ja: "タッカンマリ",       zh: "一只鸡",     zhTW: "一隻雞",     vi: "Dak-hanmari" },
  { slug: "bulgogi",                cat: "bulgogi",       en: "Bulgogi",                       ko: "불고기",     ja: "プルコギ",           zh: "韩式烤肉(不辣)", zhTW: "韓式烤肉(不辣)", vi: "Bulgogi" },
  { slug: "ganjang-gejang",         cat: "gejang",        en: "Ganjang-gejang (soy sauce crab)", ko: "간장게장", ja: "カンジャンケジャン", zh: "酱油蟹",     zhTW: "醬油蟹",     vi: "Ganjang-gejang" },
  { slug: "korean-traditional-tea", cat: "tea",           en: "Korean Traditional Tea Houses", ko: "전통찻집",   ja: "伝統茶カフェ",       zh: "传统茶馆",   zhTW: "傳統茶館",   vi: "Quán trà truyền thống" },
  { slug: "traditional-markets",    cat: "market",        en: "Traditional Markets",           ko: "전통시장",   ja: "伝統市場",           zh: "传统市场",   zhTW: "傳統市場",   vi: "Chợ truyền thống" },
];

// 🚨 음식 열쇠가 지역 열쇠와 겹치면 주소가 갈리지 않는다. 만들기 전에 막는다.
const cityPaths = new Set([...SEO_HUBS, ...SEO_CITIES].map((c) => c.path));
const cityTops = new Set([...cityPaths].map((p) => p.split("/")[1]));
for (const c of CUISINES) {
  if (cityTops.has(c.slug)) { console.error(`❌ 음식 열쇠가 지역 열쇠와 겹칩니다: ${c.slug}`); process.exit(1); }
}

const buckets = [...SEO_HUBS, ...SEO_CITIES];
const pages = [];
const skipped = [];
for (const c of CUISINES) {
  for (const b of buckets) {
    const dongs = regionDongs(b.regionValue);
    let n = 0;
    for (const r of SEED_RESTAURANTS) {
      if (dongs && !dongs.has(r.region)) continue;
      if (matchCategory(r, c.cat, false)) n++;
    }
    if (n < MIN_PLACES) { skipped.push([c.slug, b.slug, n]); continue; }
    pages.push({
      slug: `${c.slug}--${b.slug}`,
      path: `/${c.slug}/${b.slug}`,
      // 위쪽 페이지 — 길 표시가 `Kfood › Seoul › Korean BBQ`가 되게 한다.
      parentPath: b.path,
      regionValue: b.regionValue,
      cat: c.cat,
      nameEn: b.nameEn,                       // localName()이 도시 이름을 언어별로 찾는 열쇠
      cuisine: { en: c.en, ko: c.ko, ja: c.ja, zh: c.zh, zhTW: c.zhTW, vi: c.vi },
      count: n,                                // 사람이 읽어 보라고 적는다(화면 숫자는 서버가 다시 센다)
    });
  }
}

pages.sort((a, b) => a.path.localeCompare(b.path));
console.log(`🍳 음식 × 도시 — 만들 페이지 ${pages.length}장 (기준 ${MIN_PLACES}곳 이상)`);
const byCuisine = {};
for (const p of pages) byCuisine[p.path.split("/")[1]] = (byCuisine[p.path.split("/")[1]] || 0) + 1;
for (const [k, v] of Object.entries(byCuisine).sort((a, b) => b[1] - a[1])) console.log(`   ${String(v).padStart(3)}장  ${k}`);
console.log(`\n   기준에 못 미쳐 건너뛴 조합 ${skipped.length}개 (알맹이 없는 페이지를 안 만든다)`);
console.log(`   보기: ${pages.slice(0, 5).map((p) => `${p.path}(${p.count})`).join(" · ")}`);

const body = `// ⚠️ 이 파일은 손으로 고치지 않는다. scripts/gen-seo-cuisines.mjs 가 만든다.
//    새 도시를 채운 뒤 다시 돌리면 기준(${MIN_PLACES}곳)을 넘은 조합이 자동으로 들어온다.
//    count는 만들 때의 숫자다 — **화면에 나가는 숫자는 서버가 그때 다시 센다**(적어 둔 숫자는 낡는다).
export const SEO_CUISINES = ${JSON.stringify(pages, null, 2)};
`;
if (APPLY) { fs.writeFileSync(OUT, body); console.log(`\n✅ 저장: server/seo-cuisines.js`); }
else console.log(`\n→ 확인했으면 --apply 를 붙여 다시 실행하세요.`);
