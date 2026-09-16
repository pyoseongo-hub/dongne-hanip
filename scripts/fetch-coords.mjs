// 📍 가게 좌표 채우기 (2026-08-03 사용자 요청 "길찾기 목적지가 정해지게").
//
// 왜: 네이버 길찾기 딥링크(nmap://route)는 좌표(dlat/dlng)가 없으면 목적지가 확정되지
//     않아 손님이 도착지를 직접 골라야 한다. seed에는 좌표가 없다(후보 파일도 안 남김).
//     네이버 **지역검색**이 mapx/mapy(WGS84 ×1e7)를 돌려주므로 곳당 1회 호출로 채운다.
//
// 정확도(CLAUDE.md): **틀린 좌표는 빈 칸보다 나쁘다** — 손님을 엉뚱한 곳으로 데려간다.
//   · 검색 결과의 상호가 seed 상호와 실제로 맞아야 한다 (NFC 정규화 — 보이는 게 같다고
//     같은 문자열이 아니다. 유튜브 자모 분해 사고와 같은 함정)
//   · 지번/도로명 주소에 그 가게의 동네가 실제로 들어 있어야 한다 (discover의 regionOk와 동일)
//   둘 중 하나라도 어긋나면 **저장하지 않는다.**
//
// 한도: 지역검색도 하루 25,000회 공용 한도를 쓴다. --max(기본 3,000)로 예산을 정하고,
//   그날 발굴 회차(≈7,860)·수원 regrade(≈3,454)와 겹치지 않게 돌릴 것.
//
// 쓰는 법:
//   node scripts/fetch-coords.mjs --max 3000          # 좌표 없는 곳부터 이어서
//   node scripts/fetch-coords.mjs --max 100 --city 의정부시
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SEED_RESTAURANTS } from "../server/seed.js";
import { searchLocal } from "../server/naver.js";
import { REGION_TREE } from "./lib/app-consts.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(__dirname, "..", "server", "coords-data.json");

const args = process.argv.slice(2);
const arg = (k, d) => {
  const i = args.indexOf(k);
  return i >= 0 ? args[i + 1] : d;
};
const MAX = Number(arg("--max", 3000));
const CITY = arg("--city", null);
// 🌏 중구·서구·남구는 여러 시·도에 있다 — 시·도를 안 주면 맨 앞(서울)이 잡힌다(2026-08-10).
const SIDO = arg("--sido", null);

let store = {};
try { store = JSON.parse(fs.readFileSync(OUT, "utf8")); } catch { store = {}; }

// 도시 필터: REGION_TREE에서 그 도시의 동 목록을 얻는다
let cityDongs = null;
if (CITY) {
  for (const c of REGION_TREE) {
    if (SIDO && c.key !== SIDO) continue;
    const d = (c.districts || []).find((x) => x.name === CITY);
    if (d) cityDongs = new Set(d.dongs || []);
  }
  if (!cityDongs) {
    // 시·도 이름일 수도 있다
    const c = REGION_TREE.find((x) => x.name === CITY || x.key === CITY);
    if (c) cityDongs = new Set(c.districts.flatMap((d) => d.dongs || []));
  }
  if (!cityDongs) { console.error(`--city ${CITY} 를 REGION_TREE에서 못 찾았다`); process.exit(1); }
}
// 🗺️ **`--sido` 만 줘도 그 시·도 전체로 좁힌다** (2026-09-16 신설).
//   전에는 SIDO 가 위 `if (CITY)` 안에서 **중구·서구처럼 겹치는 이름을 가르는 데만** 쓰였다.
//   그래서 `--sido busan` 만 주면 아무 일도 안 하고 **전국 51,632곳**을 대상으로 잡았다 —
//   부산 좌표를 채우려고 돌렸는데 예산 2,000회를 전국에 흩뿌리고 부산은 거의 못 채웠다.
if (!cityDongs && SIDO) {
  const c = REGION_TREE.find((x) => x.key === SIDO);
  if (!c) {
    console.error(`--sido ${SIDO} 를 REGION_TREE에서 못 찾았다. 열쇠로 주세요: ${REGION_TREE.map((x) => x.key).join(" ")}`);
    process.exit(1);
  }
  cityDongs = new Set((c.districts || []).flatMap((d) => d.dongs || []));
  console.log(`🗺️ ${c.name} 전체로 좁힙니다 — 동네 ${cityDongs.size}칸`);
}

const norm = (s) => String(s || "").normalize("NFC").replace(/\s+/g, "").toLowerCase();
const bareRegion = (r) => String(r || "").replace(/\(.*?\)/g, "").trim();

const targets = SEED_RESTAURANTS.filter(Boolean)
  .filter((r) => !store[String(r.id)])
  .filter((r) => !cityDongs || cityDongs.has(r.region));

console.log(`좌표 없는 대상 ${targets.length}곳, 이번 예산 ${MAX}회${CITY ? ` (${CITY})` : ""}`);

let called = 0, saved = 0, skipped = 0;
for (const r of targets) {
  if (called >= MAX) break;
  const region = bareRegion(r.region);
  called++;
  let res;
  try {
    res = await searchLocal(`${r.name} ${region}`, 5);
  } catch (e) {
    console.error(`  ! ${r.id} ${r.name}: ${String(e.message).slice(0, 60)}`);
    // 한도 초과(429)면 그만둔다
    if (String(e.message).includes("429")) break;
    continue;
  }
  const seedName = norm(r.name);
  const hit = (res.items || []).find((it) => {
    const n = norm(it.name);
    const nameOk = n === seedName || n.includes(seedName) || seedName.includes(n);
    const addrOk = String(it.address || "").includes(region) || String(it.roadAddress || "").includes(region);
    return nameOk && addrOk && it.mapx && it.mapy;
  });
  if (!hit) { skipped++; continue; }
  store[String(r.id)] = {
    lat: Number(hit.mapy) / 1e7,
    lng: Number(hit.mapx) / 1e7,
    matchedName: hit.name,      // 감사용 — 나중에 상호가 바뀌면 대조할 근거
    address: hit.address || hit.roadAddress || "",
    at: new Date().toISOString().slice(0, 10),
  };
  saved++;
  if (saved % 200 === 0) fs.writeFileSync(OUT, JSON.stringify(store, null, 1)); // 중간 저장
}

fs.writeFileSync(OUT, JSON.stringify(store, null, 1));
console.log(`호출 ${called} · 저장 ${saved} · 대조 불일치로 건너뜀 ${skipped}`);
console.log(`누적 좌표: ${Object.keys(store).length}곳 → ${OUT}`);
