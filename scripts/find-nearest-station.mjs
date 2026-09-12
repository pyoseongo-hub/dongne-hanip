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
const SIDO = val("--sido", "all");   // 기본은 전국
const GU = val("--gu");
const MAX = Number(val("--max", 3000));
// 📏 **거리 제한을 두지 않는다** (사용자 지시 2026-09-11: "몇 키로 떨어져도 가까운 역 안내").
//    카카오가 허용하는 최대 반경이 20km다. 걸어갈 거리든 택시 거리든 **가장 가까운 역은
//    알려 주고**, 거리를 같이 보여 줘 손님이 판단하게 한다.
//    (처음엔 1.5km로 잘랐는데, 그러면 외곽 가게가 통째로 "역 없음"이 된다.)
const RADIUS = Number(val("--radius", 20000));

// ⚡ **2026-09-11: 한 건씩 순서대로 묻다가 크게 데였다.**
//    04:30 실행이 **330분(천장)에 걸려 죽으면서 $2.64를 쓰고 0곳을 저장했다.**
//    저장 줄이 루프 **뒤**에 딱 하나 있어서, 죽으면 그날 한 일이 통째로 날아갔다.
//    세 가지를 고친다 —
//      ① 한꺼번에 여러 개 묻는다  ② 중간중간 저장한다  ③ 스스로 시간을 보고 곱게 끝낸다
const CONC = Number(val("--conc", 6));            // 한꺼번에 몇 개씩 묻나
const GAP = Number(val("--gap", 40));             // 호출 사이 최소 간격(ms) = 초당 25회
const SAVE_EVERY = Number(val("--save-every", 500));  // 몇 곳마다 저장하나
const SAVE_SECS = Number(val("--save-secs", 180));   // 몇 초마다도 저장하나 (곳 수가 적어도)
const MINUTES = Number(val("--minutes", 280));    // 스스로 정한 시간 천장(분)
// 🛑 **연달아 이만큼 실패하면 멈춘다** (2026-09-12 신설. 실제로 당했다).
//    9/12 전국 실행에서 **170,283번을 물어 67,971번(40%)이 실패**했다.
//    카카오 하루 한도(10만 회)를 다 쓴 뒤로 **남은 6.8만 번이 전부 헛돌았다** —
//    59분, $0.47을 아무 소득 없이 태웠다.
//    ⚠️ 예전 그물(`실패가 전체의 절반을 넘으면`)은 **40%라서 안 걸렸다.**
//       비율은 앞쪽 성공이 희석해 준다 — **연달아 실패하는지**를 봐야 한다.
const FAIL_STREAK = Number(val("--fail-streak", 200));

const KEY = process.env.KAKAO_REST_API_KEY;

/** 🚦 **호출 속도 지킴이.** 몇 개를 동시에 돌리든 전체가 초당 25회를 안 넘게 한다.
 *  카카오 한도는 초당 30회다. 동시 개수를 늘려도 이 자리를 지나야 하므로 안전하다.
 *  (예전에는 '한 건 끝나고 35ms 쉬기'였는데, 그러면 동시에 돌릴 수가 없다.) */
let nextSlot = 0;
const slot = async () => {
  const now = Date.now();
  const at = Math.max(now, nextSlot);
  nextSlot = at + GAP;
  if (at > now) await new Promise((s) => setTimeout(s, at - now));
};

if (!KEY) {
  console.error("❌ KAKAO_REST_API_KEY 가 없습니다. Actions에서 돌리거나 환경변수를 주세요.");
  process.exit(1);
}

// 🗺️ 이 시·도(기본 서울)의 법정동 전부 — 이 안에 있는 가게만 묻는다.
// 🗺️ **기본은 전국이다** (2026-09-11 사용자 지적: "서울 한정이잖아").
//    CLAUDE.md 첫 줄의 규칙 그대로다 — **예시는 표본이지 범위가 아니다.**
//    사용자가 서울을 예로 들어도 "서울만"이 아니다. 한 시·도만 돌고 싶으면 --sido로 좁힌다.
const sidoList = SIDO === "all"
  ? REGION_TREE.filter((s) => (s.districts || []).length)
  : REGION_TREE.filter((s) => s.key === SIDO);
if (!sidoList.length) { console.error(`❌ 시·도 열쇠를 못 찾았습니다: ${SIDO}`); process.exit(1); }
const districts = sidoList.flatMap((s) => (s.districts || []).filter((d) => !GU || d.name === GU));
if (!districts.length) { console.error(`❌ 구를 못 찾았습니다: ${GU}`); process.exit(1); }
const dongSet = new Set(districts.flatMap((d) => d.dongs || []));
const scopeName = SIDO === "all" ? `전국 ${sidoList.length}개 시·도` : sidoList[0].name;

const coords = JSON.parse(fs.readFileSync(COORDS, "utf8"));
const store = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, "utf8")) : {};

// 🩹 예전에 저장한 줄 고치기 — 이름 끝에 호선이 붙어 있던 것들을 같은 함수로 다듬는다.
//    호출이 들지 않는다(파일만 훑는다). 다 고쳐진 뒤에는 0건이라 아무 일도 안 한다.
let repaired = 0;
for (const [id, v] of Object.entries(store)) {
  if (!v || v.none || !v.name || !v.line) continue;
  const fixed = stationName(v.name, v.line);
  if (fixed !== v.name) { store[id] = { ...v, name: fixed }; repaired++; }
}
if (repaired) console.log(`🩹 예전에 저장한 이름 ${repaired}건을 다듬었습니다 (호선이 이름에 겹쳐 있던 것)\n`);

// 🎯 물어볼 대상 — 이 시·도 안 · 좌표가 있고 · 아직 안 물어본 곳.
//    seed에 **제대로 된 역 객체**가 이미 있으면 건드리지 않는다. 손으로 넣은 그 494곳은
//    번역 이름(nameEn·nameJa·nameZh)까지 있어 우리 것보다 낫다.
//    ⚠️ 다만 seed의 station이 문자열인 곳이 293곳 있다("속리산 법주사" 같은 랜드마크).
//       그건 지하철역이 아니므로 **대상에 넣는다.**
const targets = SEED_RESTAURANTS.filter((r) => {
  if (!dongSet.has(r.region)) return false;
  if (r.station && typeof r.station === "object" && r.station.name) return false;
  return !store[String(r.id)];
});

const noCoords = targets.filter((r) => !coords[String(r.id)]).length;

console.log(`🚇 ${scopeName}${GU ? " " + GU : ""} — 물어볼 곳 ${targets.length}곳 (이번 예산 ${MAX}회)`);
console.log(`   이미 받아 둔 곳 ${Object.keys(store).length}곳 · 그중 좌표가 없어 이름으로 먼저 찾아야 하는 곳 ${noCoords}곳`);
console.log(`   ${APPLY ? "실제 저장합니다" : "맛보기 — 파일을 고치지 않습니다"}\n`);

/** 카카오 카테고리 검색(SW8 = 지하철역)으로 가장 가까운 역 하나. */
async function nearestStation(lat, lng) {
  const url = `https://dapi.kakao.com/v2/local/search/category.json`
    + `?category_group_code=SW8&x=${lng}&y=${lat}&radius=${RADIUS}&size=1&sort=distance`;
  await slot();
  const res = await fetch(url, { headers: { Authorization: `KakaoAK ${KEY}` } });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${(await res.text()).slice(0, 120)}`);
  const j = await res.json();
  // 🚨 여기가 **가르는 자리**다. 응답을 정상으로 받았는데 결과가 0건이면
  //    반경 안에 역이 없다는 것은 **답**이다 — 실패가 아니다.
  const d = (j.documents || [])[0];
  if (!d) return { got: true, station: null };
  const line = lineOf(d.category_name);
  return { got: true, station: {
    name: stationName(d.place_name, line),    // "뚝섬역"
    line,                                     // "2호선"
    distance: Number(d.distance) || null,     // 미터
    lat: Number(d.y), lng: Number(d.x),
  } };
}

/** 🔎 좌표가 없는 곳은 **이름으로 먼저 찾는다** (2026-09-11).
 *  사용자가 짚은 뚝섬한강공원이 바로 이 경우였다 — 좌표가 없어 통째로 건너뛰고 있었다.
 *  서울에만 406곳이다.
 *
 *  🚨 **이름이 맞을 때만 받아들인다.** 아무거나 받으면 남의 가게 좌표로 남의 역을 안내한다 —
 *     사진에서 이미 당한 사고와 같은 종류다(구글 첫 결과를 이름 대조 없이 썼다가 남의
 *     가게 사진이 떴다). 그래서 fetch-coords와 같은 잣대를 쓴다:
 *     · 한글은 **NFC로 정규화**한 뒤 비교한다 — 보이는 게 같다고 같은 문자열이 아니다
 *     · 주소에 **그 가게의 동네(법정동)**가 나와야 한다 — 같은 이름의 남의 가게를 거른다
 *       (mapQuery가 있는 랜드마크는 이름이 딱 맞으면 통과시킨다. 동네가 앱 전용 묶음이라
 *        주소에 안 나오기 때문이다 — 뚝섬한강공원의 "건대"가 그 경우다)
 *  못 맞추면 **아무것도 저장하지 않는다.** 빈 칸이 틀린 역보다 낫다. */
const norm = (x) => String(x || "").normalize("NFC").replace(/\s+/g, "").toLowerCase();
async function lookupCoords(r) {
  const bare = String(r.region || "").replace(/\(.*?\)/g, "").trim();
  const query = r.mapQuery || `${r.name} ${bare}`;
  const url = `https://dapi.kakao.com/v2/local/search/keyword.json?query=${encodeURIComponent(query)}&size=5`;
  await slot();
  const res = await fetch(url, { headers: { Authorization: `KakaoAK ${KEY}` } });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${(await res.text()).slice(0, 120)}`);
  const want = norm(r.name);
  for (const d of (await res.json()).documents || []) {
    const got = norm(d.place_name);
    const nameOk = got === want || got.includes(want) || want.includes(got);
    const addr = `${d.address_name || ""} ${d.road_address_name || ""}`;
    // 주소가 **그 가게의 동네**를 담고 있어야 한다. 전국을 돌므로 "서울"로 못 박을 수 없다 —
    // 동네 이름(법정동)이 주소에 나오는지를 본다. 그게 없으면 같은 이름의 남의 가게일 수 있다.
    if (nameOk && (addr.includes(bare) || (r.mapQuery && got === want))) {
      return { lat: Number(d.y), lng: Number(d.x), matchedName: d.place_name };
    }
  }
  return null;
}

/** "교통,수송 > 지하철,전철 > 수도권2호선" → "2호선" */
function lineOf(categoryName) {
  const last = String(categoryName || "").split(">").pop().trim();
  return last.replace(/^수도권/, "") || null;
}

/** 🔁 카카오가 주는 이름에는 **호선이 이미 붙어 있다** — "응봉역 경의중앙선".
 *  그대로 두고 옆에 호선을 또 적으면 화면이 "응봉역 경의중앙선 경의중앙선"이 된다.
 *  (2026-09-11 성동구 400곳 시험에서 바로 드러났다.)
 *  잣대는 **이 함수 하나**다 — 받을 때와 고칠 때가 같은 규칙을 쓴다. */
function stationName(placeName, line) {
  let n = String(placeName || "").trim();
  if (line && n.endsWith(line)) n = n.slice(0, -line.length).trim();
  return n || String(placeName || "").trim();
}

let asked = 0, found = 0, none = 0, failed = 0, unmatched = 0;
let sinceSave = 0, saves = 0, cursor = 0, stopped = null;
let failStreak = 0, lastError = "";
const deadline = Date.now() + MINUTES * 60000;
const started = Date.now();

/** 💾 **중간 저장.** 예전에는 루프가 다 끝난 뒤 딱 한 번 저장했다 — 그래서 시간 천장에
 *  걸려 죽은 330분짜리 실행이 **한 곳도 못 남겼다**($2.64를 버렸다).
 *  이제 ${SAVE_EVERY}곳마다 적어 둔다. 중간에 죽어도 그때까지 한 일은 남는다. */
let lastSaveAt = Date.now();
const flush = (why) => {
  if (!APPLY) return;
  lastSaveAt = Date.now();
  fs.writeFileSync(OUT, JSON.stringify(store, null, 0));
  saves++;
  const min = ((Date.now() - started) / 60000).toFixed(0);
  console.log(`   💾 ${min}분째 — ${Object.keys(store).length.toLocaleString()}곳 저장 (${why})`);
};

/** 한 곳을 처리한다. 일꾼 여러 명이 같이 부른다. */
async function handleOne(r) {
  try {
    let c = coords[String(r.id)];
    let via = null;
    if (!c || !c.lat || !c.lng) {
      const hit = await lookupCoords(r);
      failStreak = 0;                      // 물어보기 자체는 됐다
      if (!hit) { unmatched++; return; }   // 이름을 못 맞췄다 — 아무것도 저장하지 않는다
      c = hit; via = { lookup: hit.matchedName };
    }
    const { station } = await nearestStation(c.lat, c.lng);
    failStreak = 0;                    // 한 번이라도 되면 연속 실패는 끊긴다
    if (station) {
      found++;
      if (found <= 8) console.log(`   ${String(r.id).padEnd(7)} ${r.name.padEnd(16)} → ${station.name} ${station.line || ""} ${station.distance}m`);
      store[String(r.id)] = { ...station, ...(via || {}), at: new Date().toISOString().slice(0, 10) };
    } else {
      none++;
      store[String(r.id)] = { none: true, at: new Date().toISOString().slice(0, 10) };
    }
  } catch (e) {
    failed++;
    lastError = String(e.message).slice(0, 120);
    // ⛔ 실패는 저장하지 않는다 — 저장하면 "역이 없다"로 굳어 다시 안 묻는다.
    if (failed <= 5) console.error(`   ! ${r.id} ${r.name}: ${lastError.slice(0, 90)}`);
    // 🛑 **연달아 실패하면 바로 멈춘다.** 한도를 다 쓰면 그 뒤는 전부 실패라
    //    계속 돌아 봐야 시간(=돈)만 태운다. 이미 받아 둔 것은 위에서 저장돼 있다.
    if (++failStreak >= FAIL_STREAK) {
      stopped = `연달아 ${FAIL_STREAK}번 실패했다 — 한도를 다 썼거나 열쇠 문제다 (마지막 오류: ${lastError})`;
    }
    if (failed > 40 && failed > asked * 0.5) stopped = stopped || "실패가 절반을 넘었다(한도나 열쇠 문제로 보인다)";
  }
}

/** 일꾼 한 명 — 목록에서 다음 곳을 집어 처리하기를 되풀이한다.
 *  속도는 slot()이 전체적으로 잡아 주므로 여기서 따로 쉬지 않는다. */
async function worker() {
  while (!stopped) {
    if (asked >= MAX) { stopped = stopped || `예산 ${MAX}회를 다 썼다`; return; }
    if (Date.now() > deadline) { stopped = stopped || `스스로 정한 ${MINUTES}분에 닿았다`; return; }
    const i = cursor++;
    if (i >= targets.length) { stopped = stopped || "물어볼 곳을 다 봤다"; return; }
    asked++;
    await handleOne(targets[i]);
    // ⏱️ **곳 수로만 재면 안 된다** (시험하다 잡았다). 느린 날에는 ${SAVE_EVERY}곳을
    //    못 채운 채 시간 천장에 닿아 **한 번도 저장을 안 하게 된다** — 04:30 실행이 그랬다.
    //    그래서 '몇 곳마다'와 '몇 초마다' 중 **먼저 닿는 쪽**으로 저장한다.
    if (++sinceSave >= SAVE_EVERY || Date.now() - lastSaveAt >= SAVE_SECS * 1000) {
      sinceSave = 0;
      flush(`${asked.toLocaleString()}곳째`);
    }
  }
}

console.log(`   한꺼번에 ${CONC}개씩 · 초당 최대 ${Math.round(1000 / GAP)}회 · ${SAVE_EVERY}곳 또는 ${SAVE_SECS}초마다 저장 · ${MINUTES}분 안에 끝냅니다`);
console.log(`   연달아 ${FAIL_STREAK}번 실패하면 바로 멈춥니다 (한도를 다 쓰면 더 돌아 봐야 시간만 태웁니다)\n`);
await Promise.all(Array.from({ length: CONC }, worker));
if (stopped) console.log(`\n⏹️  멈춘 이유: ${stopped}`);

console.log(`\n물어본 곳 ${asked} — 역 찾음 ${found} · 반경 안에 없음 ${none} · 이름을 못 맞춤 ${unmatched} · 실패 ${failed}`);
if (APPLY) {
  fs.writeFileSync(OUT, JSON.stringify(store, null, 0));
  console.log(`✅ 저장: server/station-data.json (누적 ${Object.keys(store).length}곳)`);
  const left = targets.length - asked;
  if (left > 0) console.log(`   아직 ${left}곳 남았습니다 — 같은 명령을 다시 돌리면 이어서 합니다.`);
} else {
  console.log("→ 확인했으면 --apply 를 붙여 다시 실행하세요.");
}
