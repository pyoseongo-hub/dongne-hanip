// 🍚 업종 영문 표기를 **한국어 이름이 앞에 오게** 고친다 (2026-07-28 사용자 지시).
//
// 사용자 말: "요즘 한식 인기가 있어 메뉴는 그대로 표기 가 맞는거같아"
//   → 한국 음식은 영어로 풀어 쓰지 말고 **한국어 이름을 그대로 쓰고, 영어는 괄호로** 붙인다.
//     Pork cutlet          → Donkkaseu (Korean pork cutlet)
//     Old-style whole fried chicken → Tongdak (old-style whole fried chicken)
//   손님이 가게에서 "돈까스 주세요"라고 말할 수 있어야 한다. 'Pork cutlet'은 안 통한다.
//   이미 그렇게 되어 있던 것들이 기준이다 — Haejang-guk (hangover soup), Budae-jjigae (army stew).
//
// ⚠️ **장르 탭은 안 건드린다.** genresOf()는 한국어 `cuisine`만 본다(scripts/lib/app-consts.mjs).
//    여기서 고치는 건 `cuisineEn` 한 칸뿐이라 장르 탭에서 사라지는 일은 생기지 않는다.
//
// ⚠️ **애매한 것은 한국어 칸을 보고 정했다.** 같은 영어 표기가 서로 다른 음식을 가리키는 경우가
//    실제로 있었다 — 확인 없이 매핑했으면 틀렸을 것들이다:
//      · "Pork bone soup"   → 감자탕인 줄 알았는데 **돼지국밥**이었다
//      · "Braised pollock"  → 동태찜인 줄 알았는데 **코다리찜**이었다
//      · "Sashimi"          → 일식인 줄 알았는데 **활어회/회**(한식)였다
//      · "Buckwheat noodles"→ 한 표기에 **모밀국수·막국수·메밀국수** 셋이 섞여 있었다
//    (CLAUDE.md "확인 못 한 것은 넣지 않는다"에 따라 한국어 칸으로 전부 대조했다.)
//
// 실행: node scripts/fix-cuisine-labels.mjs          (보기만)
//       node scripts/fix-cuisine-labels.mjs --apply  (seed.js를 실제로 고침)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SEED_RESTAURANTS } from "../server/seed.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SEED_FILE = path.join(__dirname, "..", "server", "seed.js");
const APPLY = process.argv.includes("--apply");

// 영어 표기 → 고칠 표기. 한국 음식만 고친다.
// 카페·베이커리·스시·이자카야·피자·버거처럼 **한국 음식이 아닌 것은 그대로 둔다.**
const MAP = {
  // 튀김·닭
  "Pork cutlet": "Donkkaseu (Korean pork cutlet)",
  "Old-style whole fried chicken": "Tongdak (old-style whole fried chicken)",
  "Whole fried chicken": "Tongdak (whole fried chicken)",
  "Garlic whole fried chicken": "Maneul-tongdak (garlic whole fried chicken)",
  "Spicy chicken feet": "Dakbal (spicy chicken feet)",
  "Spicy braised chicken": "Dakbokkeum-tang (spicy braised chicken)",
  "Stir-fried chicken": "Dakgalbi (stir-fried spicy chicken)", // 한국어 칸: 닭갈비
  "Dak-galbi": "Dakgalbi (stir-fried spicy chicken)",
  "Dakgalbi (stir-fried chicken)": "Dakgalbi (stir-fried spicy chicken)",
  "Charcoal-grilled dakgalbi": "Sutbul dakgalbi (charcoal-grilled spicy chicken)",
  "Iron-plate dakgalbi (stir-fried chicken)": "Cheolpan dakgalbi (iron-plate spicy chicken)",
  "Ginseng chicken soup": "Samgyetang (ginseng chicken soup)",
  "Ginseng chicken soup & rotisserie chicken": "Samgyetang & tongdak (ginseng chicken soup & rotisserie chicken)",
  Samgyetang: "Samgyetang (ginseng chicken soup)",

  // 돼지 구이
  "Grilled pork belly": "Samgyeopsal (grilled pork belly)",
  "Charcoal-grilled pork belly": "Sutbul samgyeopsal (charcoal-grilled pork belly)",
  "Fresh pork belly": "Saeng-samgyeopsal (fresh pork belly)",
  "Frozen pork belly": "Naengdong samgyeopsal (frozen pork belly)",
  "Cauldron-lid pork belly": "Sottukkeong samgyeopsal (cauldron-lid pork belly)",
  "Kimchi pork belly": "Kimchi samgyeopsal (kimchi & pork belly)",
  "Pork belly set meal": "Samgyeopsal jeongsik (pork belly set meal)",
  "Grilled pork ribs": "Dwaeji-galbi (grilled pork ribs)",
  "Charcoal-grilled pork ribs": "Sutbul dwaeji-galbi (charcoal-grilled pork ribs)",
  "Grilled black pork": "Heukdwaeji-gui (grilled black pork)",
  "Stir-fried pork": "Jeyuk-bokkeum (stir-fried pork)",
  "Pork bulgogi": "Dwaeji-bulgogi (pork bulgogi)",

  // 소
  "Grilled galbi": "Galbi (grilled beef ribs)",
  "Hanwoo beef": "Hanu (Korean beef)",
  "Hanwoo butcher's BBQ": "Hanu jeongyukjeom (Korean beef butcher's grill)",
  "Butcher-shop grill": "Jeongyukjeom gui (butcher-shop grill)",
  "Butcher-shop grill (pork belly)": "Jeongyukjeom gui (butcher-shop grill, pork belly)",
  "Beef brisket": "Chadolbagi (beef brisket)",
  "Beef belly": "Usamgyeop (beef belly)", // 한국어 칸: 우삼겹
  "Grilled beef tripe": "Gopchang-gui (grilled beef intestines)", // 한국어 칸: 곱창(구이)
  "Grilled beef intestines": "Gopchang-gui (grilled beef intestines)",
  "Beef tripe hot pot": "Gopchang-jeongol (beef intestine hot pot)", // 한국어 칸: 곱창전골
  "Grilled duck": "Ori-gui (grilled duck)",
  "Grilled lamb": "Yang-galbi gui (grilled lamb ribs)", // 한국어 칸: 양갈비 구이

  // 국·탕·찌개
  "Pork gukbap": "Dwaeji-gukbap (pork rice soup)",
  "Pork rice soup": "Dwaeji-gukbap (pork rice soup)",
  "Pork bone soup": "Dwaeji-gukbap (pork rice soup)", // 한국어 칸: 돼지국밥 (감자탕이 아니다)
  "Pork-bone soup & stew": "Ppyeo-haejangguk & gamjatang (pork-bone soup & stew)",
  "Beef gukbap": "So-gukbap (beef rice soup)",
  "Ox-head soup with rice": "Soemeori-gukbap (ox-head rice soup)",
  "Ox-head gukbap": "Soemeori-gukbap (ox-head rice soup)",
  "Sundae (blood sausage) gukbap": "Sundae-gukbap (blood sausage rice soup)",
  "Sundae gukbap": "Sundae-gukbap (blood sausage rice soup)",
  "Sundae-gukbap": "Sundae-gukbap (blood sausage rice soup)",
  "Sundae (blood sausage) soup": "Sundae-guk (blood sausage soup)",
  "Sundae-guk": "Sundae-guk (blood sausage soup)",
  "Stir-fried white sundae": "Baek-sundae bokkeum (stir-fried white blood sausage)",
  "Bean-sprout soup with rice": "Kongnamul-gukbap (bean sprout rice soup)",
  Seolleongtang: "Seolleongtang (ox bone soup)",
  "Black goat soup": "Heugyeomso-tang (black goat soup)",
  "Mudfish (loach) soup": "Chueotang (loach soup)",
  "Kimchi stew": "Kimchi-jjigae (kimchi stew)",
  "Doenjang stew": "Doenjang-jjigae (soybean paste stew)",
  "Catfish spicy stew": "Maeuntang (spicy freshwater fish stew)",
  "Freshwater fish stew": "Minmulgogi maeuntang (freshwater fish stew)",
  "Seafood hot pot": "Haemul-jeongol (seafood hot pot)",
  "Seaweed & seafood soup": "Maesaengi haemul-tang (seaweed & seafood soup)",
  "Octopus & gourd soup": "Baksok-milguk nakji-tang (octopus & gourd soup)",

  // 면
  Noodles: "Guksu (Korean noodles)",
  Kalguksu: "Kalguksu (knife-cut noodle soup)",
  "Kalguksu (knife-cut noodles)": "Kalguksu (knife-cut noodle soup)",
  "Hand-cut wheat noodle soup": "Kalguksu (knife-cut noodle soup)",
  "Hand-cut noodle soup": "Kalguksu (knife-cut noodle soup)",
  "Knife-cut noodle soup": "Kalguksu (knife-cut noodle soup)",
  "Kalguksu & boiled pork": "Kalguksu & bossam (knife-cut noodles & boiled pork)",
  Naengmyeon: "Naengmyeon (cold noodles)",
  "Cold noodles": "Naengmyeon (cold noodles)",
  "Pyongyang naengmyeon": "Pyongyang naengmyeon (Pyongyang cold noodles)",
  "Pyongyang-style cold noodles": "Pyongyang naengmyeon (Pyongyang cold noodles)",
  "Hamheung-style cold noodles": "Hamheung naengmyeon (Hamheung cold noodles)",
  Jjamppong: "Jjamppong (spicy seafood noodle soup)",
  "Pork noodle soup": "Gogi-guksu (Jeju pork noodle soup)", // 한국어 칸: 고기국수
  "Freshwater snail sujebi": "Dasulgi-sujebi (freshwater snail sujebi)",

  // 밥·정식
  "Home-style set meal": "Baekban (home-style set meal)",
  "Korean home-style set meal": "Baekban (home-style Korean set meal)",
  "Home-style Korean set meal": "Baekban (home-style Korean set meal)",
  "Korean course meal": "Hanjeongsik (Korean course meal)",
  "Korean restaurant": "Hansik (Korean cuisine)",
  "Wild greens set meal": "Sanchae-jeongsik (wild greens set meal)",
  "Cockle set meal": "Kkomak-jeongsik (cockle set meal)",
  "Jeotgal set meal": "Jeotgal-baekban (salted seafood set meal)",
  "Hot-pot rice": "Sotbap (hot-pot rice)",
  "Barley rice": "Boribap (barley rice)",
  "Raw beef bibimbap": "Yukhoe-bibimbap (raw beef bibimbap)",
  "Cockle bibimbap": "Kkomak-bibimbap (cockle bibimbap)",
  "Anchovy ssambap": "Myeolchi-ssambap (anchovy ssambap)",
  "Lunch boxes": "Dosirak (Korean lunch boxes)",
  "Abalone porridge & seafood": "Jeonbok-juk (abalone porridge) & seafood",
  "Temple cuisine": "Sachal-eumsik (Korean temple cuisine)",

  // 해산물
  "Raw fish (hoe)": "Hoe (Korean raw fish)",
  Sashimi: "Hoe (Korean raw fish)", // 한국어 칸: 활어회/회
  Mulhoe: "Mulhoe (cold raw fish soup)",
  "Soy-marinated crab": "Ganjang-gejang (soy-marinated raw crab)",
  "Soy-marinated raw crab": "Ganjang-gejang (soy-marinated raw crab)",
  "Spicy squid muchimhoe": "Ojingeo-muchim (spicy squid salad)",
  "Grilled eel": "Jangeo-gui (grilled eel)",
  "Grilled freshwater eel": "Minmul jangeo-gui (grilled freshwater eel)",
  "Straw-fire grilled hagfish": "Kkomjangeo-gui (straw-fire grilled hagfish)",
  "Grilled shellfish": "Jogae-gui (grilled shellfish)",
  "Stir-fried octopus": "Nakji-bokkeum (stir-fried octopus)",
  "Stir-fried baby octopus": "Jjukkumi-bokkeum (stir-fried baby octopus)",
  "Braised monkfish": "Agu-jjim (braised monkfish)",
  "Braised pollock": "Kodari-jjim (braised half-dried pollock)", // 한국어 칸: 코다리찜
  "Braised crucian carp": "Bungeo-jjim (braised crucian carp)",
  "Whale meat": "Goraegogi (whale meat)",

  // 그 밖
  Dumplings: "Mandu (Korean dumplings)",
  "Street snacks": "Bunsik (Korean street snacks)",
  Jokbal: "Jokbal (braised pork trotters)",
  Bossam: "Bossam (boiled pork wrap)",
};

// 같은 영어 표기가 서로 다른 음식을 가리키는 경우 — **한국어 칸으로 갈라야 한다.**
const BY_KOREAN = {
  "Buckwheat noodles": {
    막국수: "Makguksu (buckwheat noodles)",
    메밀국수: "Memil-guksu (buckwheat noodles)",
    모밀국수: "Momil-guksu (buckwheat noodles)",
  },
};

const changes = [];
for (const r of SEED_RESTAURANTS) {
  if (!r || !r.cuisineEn) continue;
  const byKo = BY_KOREAN[r.cuisineEn];
  const next = byKo ? byKo[r.cuisine] : MAP[r.cuisineEn];
  if (!next || next === r.cuisineEn) continue;
  changes.push({ id: r.id, name: r.name, ko: r.cuisine, from: r.cuisineEn, to: next });
}

// 무엇이 몇 곳 바뀌는지 먼저 보여 준다.
const grouped = {};
for (const c of changes) (grouped[`${c.from} → ${c.to}`] = grouped[`${c.from} → ${c.to}`] || []).push(c);
console.log(`고칠 곳 ${changes.length}곳 / 표기 ${Object.keys(grouped).length}가지\n`);
for (const [k, v] of Object.entries(grouped).sort((a, b) => b[1].length - a[1].length)) {
  console.log(`${String(v.length).padStart(4)}  ${k}`);
}

// 아직 영어로만 남은 표기 중 **한식으로 보이는 것**을 알려 준다 (다음 회차에 손볼 목록).
const left = {};
for (const r of SEED_RESTAURANTS) {
  if (!r || !r.cuisineEn) continue;
  if (MAP[r.cuisineEn] || (BY_KOREAN[r.cuisineEn] || {})[r.cuisine]) continue;
  if (/[a-z]\)/.test(r.cuisineEn)) continue; // 이미 "한국어 (영어)" 꼴
  if (!/[가-힣]/.test(r.cuisine || "")) continue;
  left[r.cuisineEn] = (left[r.cuisineEn] || 0) + 1;
}

if (!APPLY) {
  console.log("\n(보기만 했습니다. 실제로 고치려면 --apply 를 붙이세요.)");
  process.exit(0);
}

// seed.js는 손으로 쓴 파일이라 통째로 다시 쓰지 않는다. 항목별로 cuisineEn 한 줄만 바꾼다.
let src = fs.readFileSync(SEED_FILE, "utf8");
let done = 0;
const missed = [];
for (const c of changes) {
  const esc = (s) => s.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  const start = src.indexOf(`id: ${c.id},`);
  if (start < 0) { missed.push(c); continue; }
  const end = src.indexOf("\n  {", start + 1);
  const chunk = src.slice(start, end < 0 ? undefined : end);
  // ⚠️ `cuisineEn`은 줄 맨 앞이 아니라 `cuisine: "…", cuisineEn: "…"`처럼 한 줄에 붙어 있다.
  //    처음엔 번역 스크립트처럼 들여쓰기로 갈랐다가 **549곳 전부 "자리를 못 찾음"**이 났다.
  //    세어 보니 항목마다 cuisineEn은 **정확히 하나**뿐이라(메뉴 안에는 없다) 그냥 그 하나를 쓴다.
  //    그래도 값이 우리가 아는 값과 같은지 대조하고 바꾼다 — 덩어리를 잘못 잘랐을 때를 대비해서다.
  const m = [...chunk.matchAll(/cuisineEn: "((?:[^"\\]|\\.)*)",/g)];
  if (m.length !== 1 || m[0][1] !== c.from) { missed.push(c); continue; }
  const newChunk = chunk.replace(m[0][0], `cuisineEn: "${esc(c.to)}",`);
  src = src.slice(0, start) + newChunk + (end < 0 ? "" : src.slice(end));
  done++;
}
fs.writeFileSync(SEED_FILE, src);
console.log(`\n✅ ${done}곳을 고쳤습니다.`);
if (missed.length) console.log(`⚠️ ${missed.length}곳은 자리를 못 찾아 건너뛰었습니다: ${missed.slice(0, 5).map((x) => `${x.id} ${x.name}`).join(", ")}`);
console.log("\n📋 아직 영어로만 남은 한식 표기 (다음 회차에 손볼 것) —");
for (const [k, n] of Object.entries(left).sort((a, b) => b[1] - a[1]).slice(0, 25)) {
  console.log(`${String(n).padStart(4)}  ${k}`);
}
