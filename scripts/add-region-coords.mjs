// 📍 동네(법정동) 좌표를 발굴 결과에서 만들어 `REGION_COORDS`에 넣는다.
//
// 왜 만들었나 (2026-07-30, 서울 중구):
//   `docs/새-도시-시작하기.md` 1단계는 "스크립트가 못 하는 것: REGION_COORDS(동네 좌표)"라고
//   적어 두고 넘어갔다. 그 결과 좌표는 **손으로 넣은 346개**뿐이고, 중구는 가게가 실제로
//   들어온 **61개 동 가운데 52개가 좌표가 없었다.** 좌표가 없는 동네는 `nearestRegion()`이
//   건너뛰므로 '내 위치'를 눌러도 그 동네가 후보에 아예 안 나온다 — 필동에 서 있는 손님이
//   명동으로 보내진다.
//
//   손으로 채울 수 있는 양이 아니다. 서울만 467개 동이고 남은 시·군이 180곳이 넘는다.
//   그런데 **좌표는 이미 우리 손에 있었다** — 네이버 지역검색이 가게마다 mapx·mapy를
//   같이 주는데 `discover-local.mjs`가 통째로 버리고 있었다(2026-07-30에 고쳤다).
//
// 🚨 근거 등급: 가게가 **직접 등록한 주소의 좌표**다. 이 앱이 쓰는 근거 가운데 가장 높다.
//   다만 한 곳만 보고 동네 중심을 정하면 외곽 가게 하나에 끌려간다. 그래서
//   **가게 여러 곳의 중앙값(median)**을 쓴다 — 평균과 달리 튀는 한 곳에 흔들리지 않는다.
//
// 📌 여기서 만드는 값은 **상권 중심**이다 — 동네의 지리적 중심이 아니다.
//   2026-07-30에 의정부로 검증하면서 알게 된 것이다. 산곡동은 손으로 넣은 값과 **5.3km**
//   벌어졌는데, 틀린 게 아니었다: 산곡동 가게 7곳이 전부 남쪽 고산지구에 모여 있고
//   (상호까지 "의정부고산점"이다) 손으로 넣은 값은 동네 한가운데였다.
//   `nearestRegion()`이 쓰는 값으로는 **상권 중심이 오히려 맞다** — 손님은 동네 도형의
//   중심에 서 있지 않고 가게가 있는 자리에 서 있다.
//   → 그래서 **손으로 넣어 둔 값은 덮어쓰지 않는다.** 빈 동네만 채운다.
//
// ✅ 스스로 검증한다 — 이게 이 스크립트의 핵심이다.
//   좌표는 틀려도 화면이 안 깨진다(엉뚱한 동네로 보내질 뿐이다). 그래서 사람이 못 잡는다.
//   대신 **이미 손으로 확인해 둔 346개 동네**가 정답지로 있다. 그 동네들을 중앙값으로
//   다시 계산해 얼마나 떨어지는지 재고, 그게 '같은 동네로 볼 수 있는' 거리일 때만 넣는다.
//   (add-city-dongs.mjs를 의정부 13개·수원 56개로 검증하고 채택한 것과 같은 방식이다.)
//
//   ⚠️ 이 검사가 실제로 잡아야 하는 것은 '몇백 미터의 오차'가 아니라 **자리째 틀리는 사고**다:
//   · 좌표계가 다르면(예전 KATEC) 한반도 밖으로 튄다 → 아래 KOREA 검사가 잡는다
//   · mapx·mapy를 뒤집으면(위도↔경도) 중국 어딘가가 된다 → 수천 km로 걸린다
//   · 나눗수를 틀리면(1e6·1e8) 자리수째 어긋난다 → 역시 밖으로 튄다
//   실제 오차는 상권 중심과 지리 중심의 차이(의정부 중앙값 1.2km)라 문턱을 그보다 넉넉히 둔다.
//
// 실행:
//   node scripts/add-region-coords.mjs --city 중구            (맛보기 — 파일 안 고침)
//   node scripts/add-region-coords.mjs --city 중구 --apply     (반영)
//   node scripts/compile-frontend.mjs                        (⚠️ 필수)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { VALID_REGIONS } from "./lib/app-consts.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const args = process.argv.slice(2);
const val = (f) => (args.includes(f) ? args[args.indexOf(f) + 1] : null);
const CITY = val("--city");
const APPLY = args.includes("--apply");
// 한 동네에 최소 몇 곳이 있어야 중심으로 인정하나. 적을수록 많이 채우지만 덜 믿을 만하다.
const MIN_POINTS = Number(val("--min-points")) || 3;
// 검증 문턱 — 손으로 넣은 값과 이만큼 벌어지면 '같은 동네'로 볼 수 없다고 본다.
//   상권 중심 ↔ 지리 중심 차이는 의정부에서 중앙값 1.2km·최대 5.3km였다(둘 다 정상).
//   좌표계가 틀리면 수십~수천 km로 벌어지므로 8km면 그 사고만 걸러진다.
const CHECK_LIMIT_M = Number(val("--check-limit")) || 8000;
// 한 동네 가게들이 이보다 넓게 흩어져 있으면 중심 하나로 대표할 수 없다고 보고 미룬다.
//   (동네가 큰데 상권이 두 군데로 갈린 경우 — 가운데는 아무 것도 없는 자리가 된다)
const SPREAD_LIMIT_M = Number(val("--spread-limit")) || 3000;

if (!CITY) {
  console.error("사용법: node scripts/add-region-coords.mjs --city 중구 [--apply]");
  process.exit(1);
}

const CAND = path.join(ROOT, "data", `candidates-${CITY}.json`);
if (!fs.existsSync(CAND)) {
  console.error(`❌ ${CAND} 가 없습니다. 먼저 Discover local을 돌리세요.`);
  process.exit(1);
}
const raw = JSON.parse(fs.readFileSync(CAND, "utf8"));
const cand = raw.candidates || [];

// ── 좌표를 들고 있는 후보만 ──────────────────────────────────────────────────
// 2026-07-30 이전에 만든 후보 파일에는 좌표가 없다(그때는 버렸다). 그런 파일은
// 여기서 0곳이 나오므로 "다시 발굴하라"고 알려 준다 — 조용히 아무 것도 안 하면 안 된다.
const KOREA = (c) => c.lat > 33 && c.lat < 39.5 && c.lng > 124 && c.lng < 132;
// ① 아직 등록 안 한 후보의 좌표
const fromCandidates = cand.filter(
  (c) => c && c.regionOk && VALID_REGIONS.has(c.region) && Number.isFinite(c.lat) && Number.isFinite(c.lng),
);
// ② 발굴하며 본 **모든** 가게의 좌표 (등록된 곳까지 — `coordPoints`)
//   이게 없으면 **이미 다 등록한 동네는 영원히 좌표를 못 받는다.** 후보가 안 남기 때문이다.
//   종로구 26개 동(가게 378곳)이 딱 그래서 미뤄져 있었다 — 재료가 없는 게 아니라 버린 것이었다.
const fromPoints = [];
for (const [region, arr] of Object.entries(raw.coordPoints || {})) {
  if (!VALID_REGIONS.has(region) || !Array.isArray(arr)) continue;
  for (const p of arr) {
    if (Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])) {
      fromPoints.push({ region, lat: p[0], lng: p[1], name: `${region} 가게` });
    }
  }
}
// 같은 가게가 양쪽에 다 있을 수 있다 — 좌표가 같으면 한 번만 센다.
const seenPt = new Set();
const usable = [...fromPoints, ...fromCandidates].filter((c) => {
  const k = `${c.region}|${c.lat.toFixed(5)},${c.lng.toFixed(5)}`;
  if (seenPt.has(k)) return false;
  seenPt.add(k);
  return true;
});
const outside = usable.filter((c) => !KOREA(c));
const points = usable.filter(KOREA);

console.log(`\n📍 ${CITY} 동네 좌표 — 쓸 수 있는 좌표 ${usable.length}개`);
console.log(`   (등록된 곳까지 포함 ${fromPoints.length}개 · 아직 후보인 곳 ${fromCandidates.length}개 · 겹침 제거 뒤 ${usable.length}개)`);
if (raw.at) console.log(`   (발굴 시각 ${raw.at})`);

if (!usable.length) {
  console.error(
    `\n❌ 좌표를 가진 후보가 없습니다.\n` +
      `   2026-07-30 이전에 만든 후보 파일은 좌표를 버렸습니다 — Discover local을 다시 돌리세요.`,
  );
  process.exit(1);
}
if (outside.length) {
  // 좌표계가 다르면(예전 KATEC) 여기서 통째로 걸린다. 몇 곳만이면 그 가게 주소가 이상한 것이다.
  console.log(`   ⚠️ 한반도 밖 좌표 ${outside.length}곳은 버렸습니다 (예: ${outside[0].name} ${outside[0].lat},${outside[0].lng})`);
}
// 🚨 **조용히 0개를 넣고 끝나면 안 된다** (2026-07-30에 이 스크립트 스스로 걸렸다).
//   위도·경도를 뒤집거나 나눗수를 틀리면 좌표가 전부 한반도 밖으로 나가는데, 그때
//   "넣을 것이 없습니다"로 끝나 버렸다. 사고인데 성공처럼 보이는 것이 가장 나쁘다.
//   절반 이상이 밖으로 나갔으면 그건 가게 주소 문제가 아니라 **좌표 처리가 틀린 것**이다.
if (outside.length > usable.length / 2) {
  console.error(
    `\n❌ 좌표가 절반 넘게(${outside.length}/${usable.length}) 한반도 밖입니다 — 좌표 처리가 틀렸습니다.\n` +
      `   확인할 것: mapx=경도·mapy=위도가 뒤바뀌지 않았나 · 나눗수가 1e7인가 · 좌표계가 WGS84인가\n` +
      `   (${outside[0].name} → lat ${outside[0].lat}, lng ${outside[0].lng})`,
  );
  process.exit(1);
}

// ── 두 좌표 사이 거리(m) ────────────────────────────────────────────────────
const distM = (a, b) => {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const la = toRad(a.lat), lb = toRad(b.lat);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(la) * Math.cos(lb) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)));
};

// ── 동네별 중앙값 ────────────────────────────────────────────────────────────
const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const byRegion = new Map();
for (const p of points) {
  if (!byRegion.has(p.region)) byRegion.set(p.region, []);
  byRegion.get(p.region).push(p);
}
const centers = new Map(); // region → {lat, lng, n, spread}
for (const [region, ps] of byRegion) {
  const c = {
    lat: Number(median(ps.map((p) => p.lat)).toFixed(4)),
    lng: Number(median(ps.map((p) => p.lng)).toFixed(4)),
    n: ps.length,
  };
  // 흩어진 정도 — 가게들이 중심에서 얼마나 떨어져 있나(중앙값).
  // 이게 크면 그 동네 상권이 한 군데가 아니라는 뜻이라 중심 하나로 대표할 수 없다.
  c.spread = median(ps.map((p) => distM(c, p)));
  centers.set(region, c);
}

// ── 지금 app.jsx에 있는 좌표 ─────────────────────────────────────────────────
const APP = path.join(ROOT, "public", "app.jsx");
const src = fs.readFileSync(APP, "utf8");
const block = src.match(/const REGION_COORDS = \{\n([\s\S]*?)\n\};/);
if (!block) { console.error("❌ app.jsx에서 REGION_COORDS를 못 찾았습니다."); process.exit(1); }
const existing = new Map();
for (const m of block[1].matchAll(/^\s*"?([^"\s:]+)"?\s*:\s*\{\s*lat:\s*([\d.]+),\s*lng:\s*([\d.]+)\s*\},/gm)) {
  existing.set(m[1], { lat: Number(m[2]), lng: Number(m[3]) });
}
console.log(`   이미 등록된 동네 좌표 ${existing.size}개`);

// ── ① 검증 — 손으로 넣어 둔 값과 대조한다 ────────────────────────────────────
const checks = [];
for (const [region, c] of centers) {
  const e = existing.get(region);
  if (!e || c.n < MIN_POINTS) continue;
  checks.push({ region, n: c.n, m: distM(e, c), calc: c, hand: e });
}
checks.sort((a, b) => b.m - a.m);

console.log(`\n① 검증 — 손으로 넣어 둔 동네를 중앙값으로 다시 계산해 봤다 (${checks.length}개)`);
console.log(`   ⚠️ 차이가 있는 게 정상이다. 손 값은 '동네 한가운데', 계산 값은 '가게가 모인 자리'다.`);
console.log(`   여기서 봐야 할 것은 몇백 미터가 아니라 ${(CHECK_LIMIT_M / 1000).toFixed(0)}km를 넘는 자리째 틀린 값이다.`);
if (!checks.length) {
  console.log("   ⚠️ 대조할 동네가 없다. 이 도시는 손으로 넣은 좌표가 없다 —");
  console.log("      다른 도시(예: --city 수원시)로 한 번 검증한 뒤에 여기를 반영할 것.");
} else {
  for (const c of checks.slice(0, 10)) {
    const mark = c.m <= CHECK_LIMIT_M ? "✅" : "❌";
    console.log(
      `   ${mark} ${c.region.padEnd(12)} ${String(c.m).padStart(5)}m 차이 ` +
        `(손 ${c.hand.lat},${c.hand.lng} ↔ 계산 ${c.calc.lat},${c.calc.lng} · 가게 ${c.n}곳)`,
    );
  }
  if (checks.length > 10) console.log(`   … 그리고 ${checks.length - 10}개 더`);
  const worst = checks[0].m;
  const mid = median(checks.map((c) => c.m));
  console.log(`   → 가장 먼 곳 ${worst}m · 중앙값 ${mid}m`);
}
const bad = checks.filter((c) => c.m > CHECK_LIMIT_M);
const checkFailed = checks.length >= 3 && bad.length > checks.length / 3;
if (checkFailed) {
  console.log(
    `\n❌ 검증 실패 — ${checks.length}개 중 ${bad.length}개가 ${CHECK_LIMIT_M}m 넘게 벌어졌다.\n` +
      `   좌표계나 계산이 틀렸을 수 있다. 새 동네를 넣지 않는다.`,
  );
}

// ── ② 새로 채울 동네 ────────────────────────────────────────────────────────
const fresh = [...centers.entries()].filter(([region]) => !existing.has(region));
const toAdd = fresh
  .filter(([, c]) => c.n >= MIN_POINTS && c.spread <= SPREAD_LIMIT_M)
  .sort((a, b) => b[1].n - a[1].n);
const thin = fresh.filter(([, c]) => c.n < MIN_POINTS);
const scattered = fresh.filter(([, c]) => c.n >= MIN_POINTS && c.spread > SPREAD_LIMIT_M);

console.log(`\n② 새로 채울 동네 ${toAdd.length}개 (가게 ${MIN_POINTS}곳 이상 · 한 군데에 모여 있음)`);
for (const [region, c] of toAdd) {
  console.log(`   ${region.padEnd(14)} lat ${c.lat} · lng ${c.lng}  (가게 ${c.n}곳 · 흩어짐 ${c.spread}m)`);
}
if (thin.length) {
  console.log(`\n   ⏳ 아직 얇아서 미룬 동네 ${thin.length}개 — 다음 회차에 가게가 늘면 채워진다`);
  console.log(`      ${thin.map(([r, c]) => `${r}(${c.n})`).join(" · ")}`);
}
if (scattered.length) {
  // 상권이 두 군데로 갈린 동네다. 가운데를 찍으면 아무 것도 없는 자리를 가리키게 된다.
  console.log(`\n   🚧 가게가 흩어져 있어 미룬 동네 ${scattered.length}개 — 중심 하나로 대표할 수 없다`);
  console.log(`      ${scattered.map(([r, c]) => `${r}(${c.n}곳·${c.spread}m)`).join(" · ")}`);
}

if (checkFailed || !toAdd.length) {
  console.log("\n(넣을 것이 없습니다.)");
  process.exit(checkFailed ? 1 : 0);
}
if (!APPLY) {
  console.log("\n(보기만 했습니다. 실제로 넣으려면 --apply 를 붙이세요.)");
  console.log("⚠️ 넣은 뒤에는 node scripts/compile-frontend.mjs 를 꼭 돌리세요.");
  process.exit(0);
}

// ── 반영 ────────────────────────────────────────────────────────────────────
// 이름에 괄호가 든 열쇠는 따옴표가 필요하다("용현동(의정부)"). 한글만이면 그대로 쓴다.
const key = (r) => (/^[가-힣0-9]+$/.test(r) ? r : JSON.stringify(r));
const day = (raw.at || "").slice(0, 10);
const lines = [
  `  // ${CITY} 동네 좌표 — 발굴 결과(네이버 지역검색)의 가게 좌표 중앙값. add-region-coords.mjs${day ? ` (${day})` : ""}`,
  ...toAdd.map(([r, c]) => `  ${key(r)}: { lat: ${c.lat.toFixed(4)}, lng: ${c.lng.toFixed(4)} },`),
];
const before = `const REGION_COORDS = {\n${block[1]}\n};`;
const after = `const REGION_COORDS = {\n${block[1]}\n${lines.join("\n")}\n};`;
fs.writeFileSync(APP, src.replace(before, after));
console.log(`\n✅ ${toAdd.length}개를 public/app.jsx REGION_COORDS에 넣었습니다.`);
console.log("⚠️ node scripts/compile-frontend.mjs 를 꼭 돌리세요.");
