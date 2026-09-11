// 🚇 가게마다 **가장 가까운 지하철역**을 받아 둔다 (2026-09-11).
//
//   왜 필요한가 — 사용자가 화면 캡처로 짚었다: 뚝섬한강공원을 열었는데
//   "가까운 역 정보가 아직 없어요"가 떴다. **뚝섬역이 바로 옆인데** 말이다.
//   역 자료가 손으로 넣은 494곳에만 있었기 때문이다(전체 188,460곳 중).
//   짐 보관 카드도 이 자료가 있어야 쓸모가 생긴다 — 맡길 역을 모르면 소용이 없다.
//
//   🔑 **역 목록이 필요 없다.** 좌표를 주고 카카오에 "여기서 가장 가까운 지하철역"을
//      물으면 된다. 우리가 역 목록을 들고 있으면 역이 늘거나 이름이 바뀔 때마다 낡는다.
//
//   🚨 **"못 물어봤다"와 "역이 없다"를 반드시 가른다.** 섞으면 화면에 거짓말이 나간다.
//      · 호출이 실패하면 → **아무것도 저장하지 않는다.** 다음 회차에 다시 묻는다
//      · 20km 안에도 역이 정말 없으면 → `{ none: true }`로 **저장한다.** 섬·산간이
//        아니면 거의 안 나온다 — 안전망으로 남겨 둔다(빈칸이면 "이 앱이 모르는구나"가 된다)
//
//   ⚠️ 좌표가 없는 곳은 건너뛴다. 좌표는 fetch-coords.mjs가 상호·동네 대조를 통과시킨
//      것만 저장하므로, 그걸 믿고 묻는 것이 이름으로 묻는 것보다 훨씬 정확하다.
//
//   ⚠️ **id를 열쇠로 쓴다**(coords·blog·photos·youtube와 같다). 항목을 지우고 그 id를
//      새 가게가 물려받으면 **지운 가게의 역이 새 가게에 붙는다.** id는 재사용하지 않는다.
//
//   실행:
//     node scripts/find-nearest-station.mjs --sido seoul --max 200        (맛보기 — 저장 안 함)
//     node scripts/find-nearest-station.mjs --sido seoul --max 5000 --apply
//     node scripts/find-nearest-station.mjs --gu 성동구 --apply
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { REGION_TREE } from "./lib/app-consts.mjs";
import { SEED_RESTAURANTS } from "../server/seed.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const OUT = path.join(ROOT, "server", "station-data.json");
const COORDS = path.join(ROOT, "server", "coords-data.json");

const args = process.argv.slice(2);
const val = (k, d = null) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const APPLY = args.includes("--apply");
const SIDO = val("--sido", "seoul");
const GU = val("--gu");
const MAX = Number(val("--max", 3000));
// 📏 **거리 제한을 두지 않는다** (사용자 지시 2026-09-11: "몇 키로 떨어져도 가까운 역 안내").
//    카카오가 허용하는 최대 반경이 20km다. 걸어갈 거리든 택시 거리든 **가장 가까운 역은
//    알려 주고**, 거리를 같이 보여 줘 손님이 판단하게 한다.
//    (처음엔 1.5km로 잘랐는데, 그러면 외곽 가게가 통째로 "역 없음"이 된다.)
const RADIUS = Number(val("--radius", 20000));
const KEY = process.env.KAKAO_REST_API_KEY;

if (!KEY) {
  console.error("❌ KAKAO_REST_API_KEY 가 없습니다. Actions에서 돌리거나 환경변수를 주세요.");
  process.exit(1);
}

// 🗺️ 이 시·도(기본 서울)의 법정동 전부 — 이 안에 있는 가게만 묻는다.
const sido = REGION_TREE.find((s) => s.key === SIDO);
if (!sido) { console.error(`❌ 시·도 열쇠를 못 찾았습니다: ${SIDO}`); process.exit(1); }
const districts = GU ? sido.districts.filter((d) => d.name === GU) : sido.districts;
if (!districts.length) { console.error(`❌ 구를 못 찾았습니다: ${GU}`); process.exit(1); }
const dongSet = new Set(districts.flatMap((d) => d.dongs));

const coords = JSON.parse(fs.readFileSync(COORDS, "utf8"));
const store = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, "utf8")) : {};

// 🎯 물어볼 대상 — 이 시·도 안 · 좌표가 있고 · 아직 안 물어본 곳.
//    seed에 **제대로 된 역 객체**가 이미 있으면 건드리지 않는다. 손으로 넣은 그 494곳은
//    번역 이름(nameEn·nameJa·nameZh)까지 있어 우리 것보다 낫다.
//    ⚠️ 다만 seed의 station이 문자열인 곳이 293곳 있다("속리산 법주사" 같은 랜드마크).
//       그건 지하철역이 아니므로 **대상에 넣는다.**
const targets = SEED_RESTAURANTS.filter((r) => {
  if (!dongSet.has(r.region)) return false;
  if (r.station && typeof r.station === "object" && r.station.name) return false;
  if (store[String(r.id)]) return false;
  const c = coords[String(r.id)];
  return Boolean(c && c.lat && c.lng);
});

const noCoords = SEED_RESTAURANTS.filter(
  (r) => dongSet.has(r.region) && !(r.station && typeof r.station === "object" && r.station.name) && !coords[String(r.id)]
).length;

console.log(`🚇 ${sido.name}${GU ? " " + GU : ""} — 물어볼 곳 ${targets.length}곳 (이번 예산 ${MAX}회)`);
console.log(`   이미 받아 둔 곳 ${Object.keys(store).length}곳 · 좌표가 없어 못 묻는 곳 ${noCoords}곳`);
console.log(`   ${APPLY ? "실제 저장합니다" : "맛보기 — 파일을 고치지 않습니다"}\n`);

/** 카카오 카테고리 검색(SW8 = 지하철역)으로 가장 가까운 역 하나. */
async function nearestStation(lat, lng) {
  const url = `https://dapi.kakao.com/v2/local/search/category.json`
    + `?category_group_code=SW8&x=${lng}&y=${lat}&radius=${RADIUS}&size=1&sort=distance`;
  const res = await fetch(url, { headers: { Authorization: `KakaoAK ${KEY}` } });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${(await res.text()).slice(0, 120)}`);
  const j = await res.json();
  // 🚨 여기가 **가르는 자리**다. 응답을 정상으로 받았는데 결과가 0건이면
  //    반경 안에 역이 없다는 것은 **답**이다 — 실패가 아니다.
  const d = (j.documents || [])[0];
  if (!d) return { got: true, station: null };
  return { got: true, station: {
    name: d.place_name,                       // "뚝섬역"
    line: lineOf(d.category_name),            // "2호선"
    distance: Number(d.distance) || null,     // 미터
    lat: Number(d.y), lng: Number(d.x),
  } };
}

/** "교통,수송 > 지하철,전철 > 수도권2호선" → "2호선" */
function lineOf(categoryName) {
  const last = String(categoryName || "").split(">").pop().trim();
  return last.replace(/^수도권/, "") || null;
}

let asked = 0, found = 0, none = 0, failed = 0;
for (const r of targets) {
  if (asked >= MAX) break;
  const c = coords[String(r.id)];
  asked++;
  try {
    const { station } = await nearestStation(c.lat, c.lng);
    if (station) {
      found++;
      if (asked <= 8) console.log(`   ${String(r.id).padEnd(7)} ${r.name.padEnd(16)} → ${station.name} ${station.line || ""} ${station.distance}m`);
      store[String(r.id)] = { ...station, at: new Date().toISOString().slice(0, 10) };
    } else {
      none++;
      store[String(r.id)] = { none: true, at: new Date().toISOString().slice(0, 10) };
    }
  } catch (e) {
    failed++;
    // ⛔ 실패는 저장하지 않는다 — 저장하면 "역이 없다"로 굳어 다시 안 묻는다.
    if (failed <= 5) console.error(`   ! ${r.id} ${r.name}: ${String(e.message).slice(0, 90)}`);
    if (failed > 40 && failed > asked * 0.5) { console.error("\n❌ 실패가 너무 많습니다 — 여기서 멈춥니다(한도나 열쇠 문제로 보입니다)."); break; }
  }
  await new Promise((s) => setTimeout(s, 35));   // 초당 30회 아래로
}

console.log(`\n물어본 곳 ${asked} — 역 찾음 ${found} · 반경 안에 없음 ${none} · 실패 ${failed}`);
if (APPLY) {
  fs.writeFileSync(OUT, JSON.stringify(store, null, 0));
  console.log(`✅ 저장: server/station-data.json (누적 ${Object.keys(store).length}곳)`);
  const left = targets.length - asked;
  if (left > 0) console.log(`   아직 ${left}곳 남았습니다 — 같은 명령을 다시 돌리면 이어서 합니다.`);
} else {
  console.log("→ 확인했으면 --apply 를 붙여 다시 실행하세요.");
}
