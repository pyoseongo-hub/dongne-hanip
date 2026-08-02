// 🏷️ 명사 칩이 삼키는 '가' 칩을 지운다 (사용자 결정 2026-08-02):
//    "여의도·이태원·신촌·홍대처럼 명사가 된 곳은 그 명사로 대체하는 게 알기 쉽다."
//
// 왜 지워도 되나: 이 칩들은 `chipFromAddress`가 **영원히 고르지 못한다.**
//   그 함수는 목록 앞에서부터 `주소.includes(' ' + 검색용동네이름)`로 맞추는데,
//   '여의도'의 검색용 이름이 '여의도동'이라 "여의도동 23"에 먼저 걸린다.
//   그래서 '여의도동' 칩은 만들어만 두고 한 곳도 못 받는다 — 손님이 눌러도 빈 화면이다.
import fs from "node:fs";
import { SEED_RESTAURANTS } from "/home/user/dongne-hanip/server/seed.js";
import { REGION_TREE } from "/home/user/dongne-hanip/scripts/lib/app-consts.mjs";

const APPLY = process.argv.includes("--apply");
const searchDong = (chip) => {
  const b = chip.replace(/\(.*\)$/, "");
  return /동$|가$|읍$|면$|리$/.test(b) ? b : `${b}동`;
};
const cnt = {};
for (const r of SEED_RESTAURANTS.filter(Boolean)) cnt[r.region] = (cnt[r.region] || 0) + 1;

// ① 지울 칩 고르기 — 서울뿐 아니라 전국을 같은 규칙으로 본다
const drop = [];                      // [구, 삼키는칩, 지울칩]
for (const prov of REGION_TREE) {
  for (const d of prov.districts || []) {
    (d.dongs || []).forEach((x, i) => {
      const sx = searchDong(x);
      const eater = d.dongs.slice(0, i).find((y) => sx.startsWith(searchDong(y)));
      if (eater) drop.push([d.name, eater, x]);
    });
  }
}
const bad = drop.filter(([, , x]) => (cnt[x] || 0) > 0);
if (bad.length) {
  console.error("❌ 곳이 들어 있는 칩을 지우려 한다 — 멈춘다:");
  for (const [g, a, x] of bad) console.error(`   ${g} ${a} ← ${x} (${cnt[x]}곳)`);
  process.exit(1);
}
const dropKeys = drop.map(([, , x]) => x);
console.log(`🏷️ 지울 칩 ${dropKeys.length}개 (전부 0곳)\n`);
for (const [g, a, x] of drop) console.log(`   ${g.padEnd(8)} ${a}(${cnt[a] || 0}) ← ${x}`);

// ② 다른 구에서도 쓰는 이름은 라벨을 남긴다
const stillUsed = new Set();
for (const prov of REGION_TREE)
  for (const d of prov.districts || [])
    for (const x of d.dongs || []) if (!dropKeys.includes(x)) stillUsed.add(x);
const labelDrop = [...new Set(dropKeys)].filter((k) => !stillUsed.has(k));
console.log(`\n🏷️ REGION_LABELS에서 지울 이름 ${labelDrop.length}개`);

if (!APPLY) { console.log("\n→ 확인했으면 --apply"); process.exit(0); }

// ③ app.jsx 고치기 — REGION_TREE의 dongs 배열에서 빼고, 라벨은 언어마다 지운다
const P = "/home/user/dongne-hanip/public/app.jsx";
let src = fs.readFileSync(P, "utf8");
const before = src.length;

// ③-1 칩: `"키",` 꼴만 지운다. 라벨은 `"키":` 라 콜론이 뒤에 오므로 안 걸린다.
let removedChips = 0;
for (const k of new Set(dropKeys)) {
  const re = new RegExp(`"${k}",\\s*(?!\\s*:)`, "g");
  src = src.replace(re, (m) => { removedChips++; return ""; });
}
// ③-2 라벨: `"키": "값",` — 줄 어디에 있든 지운다(en·ja·zh·zhTW 전부)
let removedLabels = 0;
for (const k of labelDrop) {
  const re = new RegExp(`"${k}":\\s*"[^"]*",?\\s*`, "g");
  src = src.replace(re, () => { removedLabels++; return ""; });
}
fs.writeFileSync(P, src);
console.log(`\n✅ 칩 ${removedChips}개 · 라벨 ${removedLabels}개 지움 (${before} → ${src.length}자)`);
