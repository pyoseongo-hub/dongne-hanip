// 🏷️ 이미 받아 둔 사진이 **정말 그 가게 것인지** 구글에 다시 물어 확인한다 (2026-08-02 신설).
//
// 왜 필요한가 — 유튜브 사고와 같은 구조가 사진에도 있었다:
//   fetch-photos.mjs는 텍스트 검색 첫 결과의 사진을 **이름 대조 없이** 저장해 왔다.
//   구글이 그 가게를 못 찾으면 근처 다른 가게를 돌려주는데, 그 사진이 카드에 떴다.
//   수집 당시 구글이 알려준 가게 이름(googleName)을 저장하지 않아서(2026-08-02에야 저장 시작)
//   기존 5,800곳은 **다시 물어보는 것 말고는 검증할 방법이 없다.**
//
// 무엇을 하나:
//   · photos-data.json의 각 항목에 대해 같은 검색어("대한민국 {region} {name}")로 다시 검색
//   · 돌려받은 displayName을 placeNameMatches(공백·괄호 무시, 품음 인정)로 상호와 대조
//   · 일치 → googleName을 채워 '검증됨'으로 만든다
//   · 불일치 → --apply면 photos-data에서 **그 항목을 지운다** (사진 파일은 남지만 화면에 안 뜬다.
//     id는 재사용하지 않으므로 파일이 남아 있어도 다른 가게에 붙을 일은 없다)
//
// ⚠️ 비용: Google Places 텍스트 검색을 곳 수만큼 부른다. 무료 한도를 넘지 않게
//    **--limit로 나눠 돌릴 것.** 전체(5,800곳)를 한 번에 돌리기 전에 표본으로 오염률을 먼저 잰다.
//
// 실행:
//   GOOGLE_PLACES_API_KEY=키 node scripts/verify-photos.mjs --limit 100          # 표본 맛보기
//   GOOGLE_PLACES_API_KEY=키 node scripts/verify-photos.mjs --limit 100 --apply  # 불일치 제거까지
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SEED_RESTAURANTS } from "../server/seed.js";
import { placesConfigured, findPlacePhotoCandidates, placeNameMatches } from "../server/google-places.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_FILE = path.join(__dirname, "..", "server", "photos-data.json");

if (!placesConfigured()) {
  console.error("GOOGLE_PLACES_API_KEY 환경변수가 없습니다.");
  process.exit(1);
}

const args = process.argv.slice(2);
const APPLY = args.includes("--apply");
const argVal = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : null; };
const LIMIT = Number(argVal("--limit")) || 0;
const regionArg = argVal("--region");
const regions = regionArg ? new Set(regionArg.split(",").map((s) => s.trim())) : null;

const data = JSON.parse(fs.readFileSync(OUT_FILE, "utf8"));
const byId = new Map(SEED_RESTAURANTS.filter(Boolean).map((r) => [String(r.id), r]));

const sleep = (ms) => new Promise((res) => setTimeout(res, ms));

// 아직 googleName이 없는(=검증 안 된) 항목부터. manual(직접 찍은 사진)은 건드리지 않는다.
let targets = Object.entries(data)
  .filter(([id, e]) => e && !e.manual && !e.googleName && byId.has(id))
  .filter(([id]) => !regions || regions.has(byId.get(id).region));
if (LIMIT > 0) targets = targets.slice(0, LIMIT);

console.log(`검증 대상 ${targets.length}곳 (googleName 없는 항목${regions ? `, 지역 한정` : ""})`);

let okMatch = 0;
let mismatch = 0;
let notFound = 0;
let failed = 0;
const mismatchList = [];

for (const [id, entry] of targets) {
  const r = byId.get(id);
  const query = `대한민국 ${r.region} ${r.name}`;
  try {
    const candidates = await findPlacePhotoCandidates(query, 1);
    const googleName = candidates.length ? candidates[0].placeName : null;
    if (!googleName) {
      // 지금은 구글에 그 가게가 없다(폐업했거나 등록이 내려갔거나). 사진을 못 믿으니 불일치로 취급.
      notFound++;
      mismatchList.push(`${id} ${r.region} ${r.name} — 구글에서 못 찾음`);
      if (APPLY) delete data[id];
      continue;
    }
    if (placeNameMatches(googleName, r.name)) {
      okMatch++;
      entry.googleName = googleName; // 검증됨 표시 — 다음 실행에서 다시 안 물어본다
    } else {
      mismatch++;
      mismatchList.push(`${id} ${r.region} ${r.name} — 구글: "${googleName}"`);
      if (APPLY) delete data[id];
    }
  } catch (err) {
    failed++;
    console.error(`  ✗ ${id} ${r.name} — ${err.message}`);
    if (err.quota || err.fatal) { console.error("중단: 한도·키 문제"); break; }
  }
  await sleep(120);
}

console.log(`\n일치 ${okMatch} · 불일치 ${mismatch} · 못 찾음 ${notFound} · 호출 실패 ${failed}`);
if (mismatchList.length) {
  console.log(`\n불일치·못 찾음 목록:`);
  for (const l of mismatchList) console.log(`  ✋ ${l}`);
}

if (APPLY) {
  fs.writeFileSync(OUT_FILE, JSON.stringify(data, null, 2) + "\n");
  console.log(`\n✅ 저장 — 불일치 ${mismatch + notFound}곳을 photos-data에서 뺐고, 일치 ${okMatch}곳에 googleName을 채웠다`);
} else {
  // 맛보기는 파일을 안 고친다. ⚠️ 다시 돌리면 API를 다시 부른다(캐시 없음) —
  // 같은 묶음을 두 번 돌리지 말고, 맛보기로 오염률을 잰 뒤 다음 묶음부터 --apply로 도는 게 싸다.
  console.log("\n(맛보기였습니다. 불일치를 실제로 빼려면 --apply 를 붙이세요.)");
}
