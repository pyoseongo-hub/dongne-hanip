// 🖼️ 한국관광공사 TourAPI에서 가게 사진을 찾아온다 (2026-08-03 신설 — 사용자 결정).
//
// 왜: 구글 사진은 전 호출 과금이라 정지했다(무료 없음 — 사용자가 결제 화면으로 확인).
//   TourAPI는 **무료**이고, 사진이 **공공누리 제1유형(출처 표시만 하면 상업적 이용 가능)**이라
//   구글과 달리 저작권 부담 없이 쓸 수 있다. 관광공사 사진은 음식 사진 비율도 높다.
//   카드 우선순위(사용자 결정): ① 이런 '음식이 보이는' 사진 → ② 검증된 유튜브 썸네일 →
//   ③ 자동으로 받은 구글 첫 장(대개 건물) → ④ 픽토그램.
//
// 검증(잘못된 가게 사진 방지 — 유튜브·구글에서 데인 그 문제):
//   · 이름: placeNameMatches(구글 검증과 같은 잣대 — NFC·공백·괄호 무시, 품음 인정)
//   · 지역: 주소(addr1)에 그 가게의 동/구/시 이름이 있어야 한다
//   둘 다 맞아야만 쓴다. 애매하면 안 쓴다 — 빈 칸이 틀린 정보보다 낫다.
//
// 준비물: 공공데이터포털(data.go.kr)에서 "한국관광공사_국문 관광정보 서비스" 활용신청 후
//   발급받은 인증키를 TOUR_API_KEY로 넘긴다 (GitHub Secrets 등록).
//
// 실행:
//   TOUR_API_KEY=키 node scripts/fetch-tour-photos.mjs --limit 30            # 매칭율 실측(저장 안 함)
//   TOUR_API_KEY=키 node scripts/fetch-tour-photos.mjs --limit 300 --apply   # 사진 저장까지
//   ⚠️ 처음에는 --limit 30 맛보기로 응답 형식·매칭율부터 확인할 것.
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SEED_RESTAURANTS } from "../server/seed.js";
import { placeNameMatches } from "../server/google-places.js";
import { localityWords } from "./lib/app-consts.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_FILE = path.join(__dirname, "..", "server", "photos-data.json");
const PHOTOS_DIR = path.join(__dirname, "..", "public", "photos");

const RAW_KEY = (process.env.TOUR_API_KEY || "").trim();
if (!RAW_KEY) {
  console.error("TOUR_API_KEY가 없습니다. 공공데이터포털에서 '한국관광공사_국문 관광정보 서비스' 활용신청 후 키를 넘겨 주세요.");
  process.exit(1);
}
// 🔑 공공데이터포털 키는 'Encoding(％ 포함)'과 'Decoding' 두 벌이다.
//    Encoding 키를 encodeURIComponent로 또 감싸면 "등록되지 않은 서비스키"(코드 30)가 난다
//    (2026-08-03 실측). %가 이미 있으면 그대로, 없으면(Decoding 키) 변환해서 쓴다.
const KEY_PARAM = RAW_KEY.includes("%") ? RAW_KEY : encodeURIComponent(RAW_KEY);

const args = process.argv.slice(2);
const APPLY = args.includes("--apply");
const argVal = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const LIMIT = Number(argVal("--limit")) || 30;
// ⏱️ **시간 예산 + 중간 저장** (2026-08-10 신설).
//   원래는 저장이 **맨 끝 한 번**뿐이었다. Actions 60분에서 잘리면 그때까지 받은 사진 파일은
//   디스크에 남는데 **photos-data.json에는 한 줄도 안 들어가** 통째로 헛일이 된다.
//   수원 발굴에서 네 시간을 날린 것과 같은 모양이다 — 절반이라도 남는 게 낫다.
const MAX_MINUTES = Number(argVal("--max-minutes")) || 50;
const startedAt = Date.now();
const overBudget = () => (Date.now() - startedAt) / 60000 >= MAX_MINUTES;
const SAVE_EVERY = 50;   // 이만큼 받을 때마다 저장한다
const regionArg = argVal("--region");
const regions = regionArg ? new Set(regionArg.split(",").map((s) => s.trim())) : null;

// TourAPI 국문 서비스 키워드 검색. 응답 형식이 다르면 원문을 그대로 찍는다 —
// 조용히 0건으로 끝나는 것보다 형식 불일치가 바로 보이는 쪽이 낫다.
// ⚠️ KorService1은 **폐기됐다** (2026-08-03 실측: returnReasonCode 12 "해당 오픈API 서비스가
//    없거나 폐기됨"). 지금 판은 KorService2 — 또 바뀌면 TOUR_API_BASE로 바꿔 낄 수 있다.
let TOUR_BASE = process.env.TOUR_API_BASE || "https://apis.data.go.kr/B551011/KorService2";

// 🚨 **"fetch failed"는 원인을 안 알려 준다** (2026-08-10에 당했다).
//    3,000곳을 돌렸는데 열 번 연속 `fetch failed`로 멈췄다 — 매칭 0. 8월 3일엔 잘 됐던
//    바로 그 코드다. fetch가 던지는 이 문장에는 **진짜 원인이 e.cause에 숨어 있다**
//    (ECONNRESET · ENOTFOUND · CERT_HAS_EXPIRED …). 그걸 안 찍으면 다음 사람도 캄캄하다.
const causeOf = (e) => {
  const c = e?.cause;
  return c ? ` [${c.code || c.reason || String(c.message || c).slice(0, 60)}]` : "";
};

// data.go.kr은 인증서·TLS 문제가 잦다. https가 막히면 **http로 한 번 더 해 보고**,
// 그쪽이 되면 나머지 회차를 그 주소로 계속한다. (공개 자료라 http로 받아도 새는 정보가 없다)
let triedHttpFallback = false;
async function fetchTour(url) {
  try {
    return await fetch(url, { signal: AbortSignal.timeout(15000) });
  } catch (e) {
    if (triedHttpFallback || !TOUR_BASE.startsWith("https://")) throw e;
    triedHttpFallback = true;
    const httpBase = TOUR_BASE.replace(/^https:/, "http:");
    console.log(`   ↩️ https가 안 됩니다${causeOf(e)} — http로 한 번 더 해 봅니다`);
    const res = await fetch(url.replace(TOUR_BASE, httpBase), { signal: AbortSignal.timeout(15000) });
    TOUR_BASE = httpBase;   // 되면 나머지도 이 주소로
    console.log(`   ✅ http로 됩니다 — 남은 회차는 이 주소를 씁니다`);
    return res;
  }
}

async function searchTour(keyword) {
  const url =
    `${TOUR_BASE}/searchKeyword2` +
    `?serviceKey=${KEY_PARAM}&MobileOS=ETC&MobileApp=Kfood&_type=json` +
    `&numOfRows=10&pageNo=1&arrange=A&contentTypeId=39&keyword=${encodeURIComponent(keyword)}`;
  const res = await fetchTour(url);
  const text = await res.text();
  if (!res.ok) throw new Error(`TourAPI HTTP ${res.status}: ${text.slice(0, 200)}`);
  let data;
  try { data = JSON.parse(text); } catch {
    throw new Error(`JSON이 아님(키 오류·한도 초과일 때 XML이 온다): ${text.slice(0, 200)}`);
  }
  const items = data?.response?.body?.items?.item;
  return Array.isArray(items) ? items : items ? [items] : [];
}

let prev = {};
try { prev = JSON.parse(fs.readFileSync(OUT_FILE, "utf8")); } catch {}

// 그린·레드 먼저(추천 등급이 얼굴이다), 이미 '좋은 사진'(manual/tour/선별)이 있는 곳은 건너뛴다.
let curated = new Set();
try {
  const dec = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "server", "photo-decisions.json"), "utf8"));
  curated = new Set(Object.keys(dec).filter((k) => dec[k] !== null && dec[k] !== undefined));
} catch {}
const GRADE_ORDER = { red: 0, green: 1 };
let targets = SEED_RESTAURANTS.filter(Boolean)
  .filter((r) => !regions || regions.has(r.region))
  .filter((r) => {
    const p = prev[String(r.id)];
    return !(p && (p.manual || p.source === "tour")) && !curated.has(String(r.id));
  })
  .sort((a, b) => (GRADE_ORDER[a.grade] ?? 2) - (GRADE_ORDER[b.grade] ?? 2))
  .slice(0, LIMIT);

console.log(`대상 ${targets.length}곳 (그린·레드 우선${regions ? ", 지역 한정" : ""})`);

const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
let matched = 0;
let noResult = 0;
let nameMiss = 0;
let noImage = 0;
let failed = 0;

let sinceSave = 0;
const saveNow = () => {
  fs.writeFileSync(OUT_FILE, JSON.stringify(prev, null, 2) + "\n");
  sinceSave = 0;
};

for (const r of targets) {
  if (overBudget()) { console.log(`\n⏱️ 시간 예산 ${MAX_MINUTES}분을 넘겨 여기서 멈춥니다 — 받은 것은 저장돼 있습니다.`); break; }
  const bare = r.region.replace(/\(.*?\)/g, "").replace(/\d+가$/, "").trim();
  try {
    const items = await searchTour(r.name);
    if (!items.length) { noResult++; await sleep(120); continue; }
    const loc = localityWords(r.region).map((w) => String(w).replace(/\s+/g, ""));
    const hit = items.find((it) =>
      placeNameMatches(it.title, r.name) &&
      loc.some((w) => w && String(it.addr1 || "").replace(/\s+/g, "").includes(w))
    );
    if (!hit) { nameMiss++; await sleep(120); continue; }
    const img = hit.firstimage || hit.firstimage2;
    if (!img) { noImage++; console.log(`  - ${r.id} ${r.name} — 매칭됐지만 사진 없음`); await sleep(120); continue; }
    matched++;
    console.log(`  ✓ ${r.id} ${r.region} ${r.name} ← "${hit.title}" (${String(hit.addr1 || "").slice(0, 30)})`);
    if (APPLY) {
      const res = await fetch(img, { signal: AbortSignal.timeout(20000) });
      if (!res.ok) throw new Error(`사진 받기 실패 HTTP ${res.status}`);
      const buffer = Buffer.from(await res.arrayBuffer());
      const fileName = `${r.id}-tour.jpg`;
      fs.writeFileSync(path.join(PHOTOS_DIR, fileName), buffer);
      prev[r.id] = {
        name: r.name,
        source: "tour", // 카드 우선순위 최상단(음식이 보이는 공공 사진) — server/index.js 참고
        tourTitle: hit.title,
        tourContentId: hit.contentid || null,
        photo: `/photos/${fileName}`,
        // 공공누리 제1유형 — 출처 표시. 화면의 촬영자 표기 칸에 그대로 뜬다.
        authorName: "한국관광공사",
        authorUri: "https://api.visitkorea.or.kr/",
        updatedAt: new Date().toISOString(),
      };
      if (++sinceSave >= SAVE_EVERY) saveNow();
    }
  } catch (e) {
    failed++;
    console.error(`  ✗ ${r.id} ${r.name} — ${e.message}${causeOf(e)}`);
    if (failed >= 10) { console.error("연달아 실패 — 키·형식 문제로 보고 멈춘다"); break; }
  }
  await sleep(120);
}

console.log(`\n매칭 ${matched} · 결과 없음 ${noResult} · 이름/지역 불일치 ${nameMiss} · 사진 없음 ${noImage} · 실패 ${failed}`);
console.log(`매칭율: ${targets.length ? Math.round((matched / targets.length) * 100) : 0}%`);
if (APPLY) {
  saveNow();
  console.log(`✅ 저장 완료 → ${OUT_FILE}`);
} else {
  console.log("(실측이었습니다. 사진을 실제로 받으려면 --apply)");
}
