// ♻️ 후보 파일 두 개를 합친다 — 같은 브랜치에 두 발굴이 겹쳐 밀 때 쓴다.
//
// 왜 만들었나 (2026-07-30):
//   `discover-local.yml`의 커밋 단계는 푸시가 거절되면 `git pull --rebase`로 다시 얹는다.
//   그 주석에는 이미 데인 기록이 적혀 있다 — "계산은 끝났는데 저장만 못 해서 날린 셈".
//   그런데 rebase는 **같은 파일을 양쪽이 고쳤을 때는 못 푼다.** 2026-07-30에 수원시 발굴
//   두 개(8개 동 / 2개 동)가 겹쳐 돌면서 `data/candidates-수원시.json`이 충돌했고,
//   워크플로가 그 자리에서 실패했다. 검색은 다 해 놓고 결과만 버린 것이다.
//
//   후보 파일은 **덩어리가 아니라 목록**이라 사실 충돌할 이유가 없다. 양쪽을 합치면 된다.
//
// 합치는 규칙 (discover-local.mjs의 이어붙이기와 같은 규칙을 쓴다):
//   · 후보 — 열쇠는 상호(공백·괄호 제거). 겹치면 **새 파일(`--new`) 쪽을 쓴다**(더 최신이다)
//   · coordPoints — 동네별 좌표 목록. 좌표값으로 겹침을 지우고 **양쪽을 다 살린다**
//   · at — 두 시각 가운데 나중 것
//
// 실행:
//   node scripts/merge-candidates.mjs --old 원격것.json --new 방금것.json --out 합친것.json
import fs from "node:fs";

const args = process.argv.slice(2);
const val = (f) => (args.includes(f) ? args[args.indexOf(f) + 1] : null);
const OLD = val("--old");
const NEW = val("--new");
const OUT = val("--out") || NEW;
if (!OLD || !NEW) {
  console.error("사용법: node scripts/merge-candidates.mjs --old A.json --new B.json [--out C.json]");
  process.exit(1);
}

const read = (p) => {
  try {
    const j = JSON.parse(fs.readFileSync(p, "utf8"));
    return { city: j.city, at: j.at, candidates: Array.isArray(j.candidates) ? j.candidates : [], coordPoints: j.coordPoints || {} };
  } catch (e) {
    console.error(`❌ ${p} 를 읽지 못했습니다 — ${e.message}`);
    process.exit(1);
  }
};
const a = read(OLD);
const b = read(NEW);

const norm = (s) => (s || "").replace(/\s+|\(.*?\)/g, "");

// 후보 — 새 것을 먼저 넣고, 예전 것 가운데 상호가 겹치지 않는 것만 이어붙인다.
const have = new Set(b.candidates.map((c) => norm(c && c.name)));
const carried = a.candidates.filter((c) => c && c.name && !have.has(norm(c.name)));
const candidates = [...b.candidates, ...carried];

// 좌표 — 동네별로 양쪽을 합치고 같은 자리는 한 번만 센다.
const coordPoints = {};
let pts = 0;
for (const src of [b.coordPoints, a.coordPoints]) {
  for (const [region, arr] of Object.entries(src || {})) {
    if (!Array.isArray(arr)) continue;
    const seen = new Set((coordPoints[region] || []).map((p) => `${p[0]},${p[1]}`));
    const add = arr.filter((p) => Array.isArray(p) && !seen.has(`${p[0]},${p[1]}`));
    if (add.length) { coordPoints[region] = [...(coordPoints[region] || []), ...add]; pts += add.length; }
  }
}

const at = [a.at, b.at].filter(Boolean).sort().pop() || b.at;
fs.writeFileSync(OUT, JSON.stringify({ city: b.city || a.city, at, candidates, coordPoints }, null, 2));

console.log(
  `♻️ 후보 파일을 합쳤다 — 후보 ${b.candidates.length} + 이어붙임 ${carried.length} = ${candidates.length}곳 · ` +
    `좌표 ${pts}개 (동네 ${Object.keys(coordPoints).length}개)`,
);
