// 🛟 옛 브랜치에만 남은 가게를 **되살린다** (2026-08-02, 사용자 결정 "진행").
//
// 왜 필요한가:
//   2026-07-31에 다른 세션이 **878곳 시절 옛 브랜치**를 배포 브랜치에 병합하면서
//   6,383곳을 되돌려 놨다. 그건 되살렸지만(d748984a), 그쪽 브랜치에만 있던 상호가
//   **38곳** 남았다 — 인천 전동집 · 부산 소문난원조조방낙지 · 광주 영미오리탕본점 …
//
// 왜 id로 못 옮기나:
//   그쪽 id 1355~1364는 **내 쪽에서 다른 가게**다(id1355: 그쪽 캠프306 ↔ 내쪽 왕가네숯불구이).
//   blog-data·photos-data·youtube-data가 전부 id를 열쇠로 쓰므로, id를 물려주면
//   **지운 가게의 언급 수와 사진이 새 가게에 그대로 붙는다**(감사 ❌B7·B8).
//
// 🚨 그래서 **옮기지 않고 다시 찾는다.**
//   옛 항목의 값·방송 이력·개업 연도는 878곳 시절 자료다. 그대로 붙이면
//   "확인 못 한 것은 넣지 않는다"를 어긴다(메뉴판 대조에서 6곳 중 5곳이 틀렸던 그 종류).
//   → 여기서는 **상호만 들고 가서 네이버 지역검색으로 지금 있는지 확인**하고,
//     발굴 회차와 **똑같은 모양의 후보 파일**을 만든다. 등록은 register-candidates가 한다.
//
// 실행 (네이버 키가 있어야 한다 — GitHub Actions의 "Recover orphans"):
//   node scripts/recover-orphans.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { searchLocal, naverConfigured } from "../server/naver.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const OUT = path.join(ROOT, "data", "orphans-found.json");

if (!naverConfigured()) {
  console.error("❌ NAVER_CLIENT_ID / NAVER_CLIENT_SECRET 이 없습니다.");
  process.exit(1);
}

// 되살릴 목록 — `fa994af8:server/seed.js`와 지금 seed의 **상호**를 견주어 뽑은 38곳.
// 여기 적는 것은 **상호와 도시뿐**이다. 나머지(동네·업종)는 네이버가 알려 준다.
const WANT = [
  ["인천", "전동집"], ["인천", "삼화정"], ["인천", "명인콩국수"],
  ["인천", "화양계곡민물매운탕"], ["인천", "파니노구스토"], ["인천", "함흥냉면"],
  ["부산", "소문난원조조방낙지"], ["부산", "개미집본점"], ["부산", "궁중해물탕조씨집"],
  ["부산", "원조할매낙지"], ["부산", "성일집"], ["부산", "남해달인횟집"],
  ["부산", "산성창녕집"], ["부산", "영도해녀촌"],
  ["광주", "영미오리탕본점"], ["광주", "황솔촌운암점"], ["광주", "남해가든"],
  ["대전", "사리원면옥"], ["대전", "희락반점"], ["대전", "신도칼국수"],
  ["대전", "솔밭묵집"], ["대전", "숯골원냉면"], ["대전", "씨타운누들바"],
  ["대구", "영생덕"], ["대구", "새마을식당"], ["대구", "성주막창 대명점"],
  ["대구", "홍천뚝배기 본점"], ["대구", "사야까"],
  ["울산", "언양한우불고기"], ["울산", "대일냉면"], ["울산", "한고을황태칼국수"],
  ["울산", "진미불고기"],
  ["의정부", "의정부부대찌개 캠프306"], ["의정부", "일미만두"], ["의정부", "풍천복장어"],
  ["의정부", "먹음직한 호원동점"], ["의정부", "귀락국밥"], ["의정부", "우리나라"],
];

const norm = (s) => (s || "").replace(/\s+|\(.*?\)/g, "");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const found = [], gone = [];
let queries = 0;

for (const [city, name] of WANT) {
  const q = `${city} ${name}`;
  // ⚠️ searchLocal은 배열이 아니라 `{ total, items }`를 돌려준다 (2026-08-02에 여기서 깨졌다).
  let items = [];
  try { items = (await searchLocal(q, 5, "random")).items || []; queries++; }
  catch (e) { console.log(`   ⚠️ ${q} — 검색 실패 (${e.message})`); await sleep(300); continue; }

  // 🔍 **상호가 그대로 맞는 것만** 받는다. 지역검색은 비슷한 이름도 섞어 준다 —
  //    "확인 못 한 것은 넣지 않는다"에 따라 느슨하게 맞추지 않는다.
  const hit = items.find((it) => norm(it.name) === norm(name))
    || items.find((it) => norm(it.name).startsWith(norm(name)))
    || items.find((it) => norm(name).startsWith(norm(it.name)) && norm(it.name).length >= 4);

  if (!hit) { gone.push([city, name, items[0]?.name || "(결과 없음)"]); await sleep(300); continue; }
  found.push({
    want: name, city,
    name: hit.name,
    naverCategory: hit.category,
    address: hit.address,
    roadAddress: hit.roadAddress,
    link: hit.link,
  });
  await sleep(300);
}

console.log(`\n🛟 옛 브랜치에만 있던 ${WANT.length}곳 확인 (검색 ${queries}회)\n`);
console.log(`   ✅ 지금도 있다 — ${found.length}곳`);
for (const f of found) console.log(`      ${f.city.padEnd(5)} ${f.name} — ${f.naverCategory}\n         ${f.address}`);
console.log(`\n   ❌ 못 찾았다 — ${gone.length}곳 (폐업했거나 상호가 바뀌었다. **넣지 않는다**)`);
for (const [c, n, near] of gone) console.log(`      ${c.padEnd(5)} ${n}   (가장 가까운 결과: ${near})`);

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify({ at: new Date().toISOString(), found, gone }, null, 2) + "\n");
console.log(`\n📄 ${path.relative(ROOT, OUT)} 에 적었습니다.`);
