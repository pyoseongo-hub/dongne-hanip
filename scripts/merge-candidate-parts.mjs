#!/usr/bin/env node
// 🔀 같은 도시를 나눠 동시에 돈 후보 조각들을 하나로 합친다.
//
// 왜 필요한가 (2026-09-15):
//   창원시는 198개 동네다. 하나씩 돌면 동 하나에 1.5분이라 **약 5시간**이 걸린다
//   (Actions 상한 6시간에 아슬아슬하다). 넷으로 나눠 동시에 돌리면 **75분**이다.
//   그런데 discover-local 은 `candidates-<시도>-<도시>.json` **한 파일**에 쓴다.
//   네 실행이 각자 자기 브랜치 상태로 체크아웃해 돌기 때문에 서로의 결과를 못 보고,
//   커밋할 때 같은 파일이 양쪽에서 바뀌어 **rebase 충돌로 푸시가 통째로 죽는다.**
//   그래서 워크플로의 `part` 입력으로 `…-창원시-part2.json` 처럼 갈라 저장하고,
//   등록 전에 이 스크립트로 합친다.
//
// 쓰는 법:
//   node scripts/merge-candidate-parts.mjs --city 창원시 --sido gyeongnam          # 맛보기
//   node scripts/merge-candidate-parts.mjs --city 창원시 --sido gyeongnam --apply   # 반영
//
// 합치는 열쇠는 **상호(공백·괄호를 눌러 비교)** 다 — discover-local 이 격자 안에서
// 같은 가게를 다시 만났을 때 쓰는 것과 같은 규칙이라 결과가 어긋나지 않는다.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const val = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const CITY = val("--city");
const SIDO = val("--sido");
const APPLY = process.argv.includes("--apply");

if (!CITY) { console.error("❌ --city 가 필요합니다. 예: --city 창원시"); process.exit(1); }

const SIDO_Q = { seoul: "서울", busan: "부산", daegu: "대구", incheon: "인천", gwangju: "광주",
  daejeon: "대전", ulsan: "울산", sejong: "세종", gyeonggi: "경기", gangwon: "강원",
  chungbuk: "충북", chungnam: "충남", jeonbuk: "전북", jeonnam: "전남",
  gyeongbuk: "경북", gyeongnam: "경남", jeju: "제주" };

const dataDir = path.join(ROOT, "data");
const base = SIDO ? `candidates-${SIDO_Q[SIDO] || SIDO}-${CITY}` : `candidates-${CITY}`;
const OUT = path.join(dataDir, `${base}.json`);

// 조각을 번호순으로 모은다. `-part1`, `-part2` … 형태만 본다.
const parts = fs.readdirSync(dataDir)
  .filter((f) => f.startsWith(`${base}-part`) && f.endsWith(".json"))
  .sort((a, b) => (Number(a.match(/-part(\d+)\.json$/)?.[1]) || 0)
                - (Number(b.match(/-part(\d+)\.json$/)?.[1]) || 0));

if (!parts.length) {
  console.error(`❌ 합칠 조각이 없습니다 — ${base}-part*.json`);
  console.error("   워크플로에 part 입력을 안 줬다면 조각이 안 생깁니다(그럴 땐 합칠 것도 없습니다).");
  process.exit(1);
}

const norm = (s) => (s || "").replace(/\s+|\(.*?\)/g, "");
const merged = new Map();
// ♻️ 이미 만들어져 있는 본 파일이 있으면 그것부터 깔고 조각을 얹는다 —
//    먼젓번 회차가 남긴 후보를 버리지 않기 위해서다(discover-local 과 같은 규칙).
if (fs.existsSync(OUT)) {
  try {
    for (const c of JSON.parse(fs.readFileSync(OUT, "utf8")).candidates || []) merged.set(norm(c.name), c);
    console.log(`📄 본 파일에 이미 ${merged.size}곳이 있습니다 — 여기에 얹습니다.`);
  } catch (e) { console.error(`⚠️ 본 파일을 못 읽어 새로 만듭니다 — ${e.message}`); }
}

for (const f of parts) {
  let j;
  try { j = JSON.parse(fs.readFileSync(path.join(dataDir, f), "utf8")); }
  catch (e) { console.error(`🛑 ${f} 를 못 읽었습니다 — ${e.message}`); process.exit(1); }
  const list = Array.isArray(j.candidates) ? j.candidates : [];
  const before = merged.size;
  for (const c of list) merged.set(norm(c.name), c);
  console.log(`   ${f.padEnd(42)} ${String(list.length).padStart(5)}곳 → 새로 ${merged.size - before}곳`);
}

const list = [...merged.values()];
// 동네가 몇 칸에 걸쳐 있는지 — 한 칸에 쏠려 있으면 조각을 잘못 나눈 것이다.
const cells = new Set(list.map((c) => c.region).filter(Boolean));
console.log(`\n📊 합계 **${list.length}곳** · 동네 ${cells.size}칸 · 조각 ${parts.length}개`);

if (!APPLY) {
  console.log("\n🔍 맛보기입니다. 반영하려면 --apply 를 붙이세요.");
  process.exit(0);
}
fs.writeFileSync(OUT, JSON.stringify({ city: CITY, at: new Date().toISOString(), candidates: list }, null, 2));
console.log(`\n💾 ${path.relative(ROOT, OUT)} 에 썼습니다.`);
// 조각은 지운다 — 남겨 두면 다음 회차가 옛 조각을 또 합쳐 넣는다.
for (const f of parts) fs.unlinkSync(path.join(dataDir, f));
console.log(`🧹 조각 ${parts.length}개를 지웠습니다 (남겨 두면 다음 회차가 또 합칩니다).`);
