// 🏅 공공 인증 명단(백년가게·착한가격업소)을 받아 우리 가게와 대조해 배지를 붙인다
// (2026-08-03 신설 — 사용자 결정: "솔직한 리뷰가 무기니 광고가 못 끼어드는 공공 인증만 배지로").
//
// 왜 이 두 소스인가:
//   · 백년가게(중소벤처기업부/소진공) — 30년+ 노포 공식 인증. 이미 awards:"baengnyeon"으로
//     손 확인 77곳이 있는데, 전국 명단 전체와 자동 대조해 빠진 곳을 채운다.
//   · 착한가격업소(행정안전부) — 지자체가 **가격을 검증**한 유일한 소스.
//     우리는 값 때문에 여러 번 데였다(메뉴판 6장 중 5곳 오류) — 행정기관 확인이라 급이 다르다.
//   · 두 곳 다 공공데이터포털 무료, 광고·협찬이 끼어들 수 없는 명단이다.
//
// ⚠️ seed.js는 건드리지 않는다. blog-data·photos-data처럼 **server/badges-data.json**(id 열쇠)에
//    따로 저장하고 server/index.js가 응답을 만들 때 seed의 awards와 합친다.
//    → B9(들여쓰기 사고) 위험이 없고, 되돌리기도 git 한 줄이다.
//
// 대조 잣대 — ⚠️ 유튜브의 localityWords를 그대로 쓰면 안 된다 (2026-08-03 1차 실측에서 확인).
//   localityWords는 "서울"(시·도)까지 포함한다 — 유튜브 제목엔 맞는 설계지만, 주소 대조에서는
//   서울 안 어디든 통과시켜 이촌동 가게에 동대문구 업소가, '은하수'에 미용실이 붙었다.
//   그래서 여기서는 등급을 나눠 잰다:
//   · 이름이 완전히 같으면(squeeze 후) — 주소에 **구(시·군·구)** 낱말이 있어야 한다.
//   · 품음 매칭(placeNameMatches와 같은 규칙, 짧은 쪽 3자 이상)이면 — **동 + 구 둘 다** 있어야 한다.
//     ("레스토랑"⊂"그리츠 레스토랑" 같은 흔한 낱말 오폭은 동+구 요구에서 다 죽는다.)
//   · 시·도 이름(서울·부산…)만 맞는 것은 매칭이 아니다.
//   애매하면 안 붙인다 — 빈 칸이 틀린 정보보다 낫다.
//
// 실행 (CSV 다운로드가 있어 GitHub Actions에서 도는 것을 전제):
//   node scripts/fetch-public-badges.mjs                # 맛보기: 명단 받고 매칭 결과만 출력
//   node scripts/fetch-public-badges.mjs --apply        # server/badges-data.json에 저장
//   BADGE_CSV_BAENGNYEON=파일 BADGE_CSV_GOODPRICE=파일  # (선택) 미리 받아 둔 CSV로 대조만
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SEED_RESTAURANTS } from "../server/seed.js";
import { REGION_TREE } from "./lib/app-consts.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_FILE = path.join(__dirname, "..", "server", "badges-data.json");

const args = process.argv.slice(2);
const APPLY = args.includes("--apply");

// 공공데이터포털 파일데이터 상세 페이지. 페이지 HTML에서 첨부파일 id를 뽑아 CSV를 받는다.
// (포털이 페이지 구조를 바꾸면 여기가 깨진다 — 그때는 로그의 '첨부 못 찾음'이 알려 준다.)
const SOURCES = [
  {
    key: "baengnyeon",
    label: "백년가게 (소상공인시장진흥공단)",
    page: "https://www.data.go.kr/data/15132695/fileData.do",
    csvEnv: "BADGE_CSV_BAENGNYEON",
  },
  {
    key: "goodprice",
    label: "착한가격업소 (행정안전부)",
    page: "https://www.data.go.kr/data/3045247/fileData.do",
    csvEnv: "BADGE_CSV_GOODPRICE",
  },
];

// 정부 CSV는 EUC-KR인 경우가 많다. UTF-8로 읽어 깨진 글자(�)가 나오면 EUC-KR로 다시 읽는다.
function decodeSmart(buf) {
  const utf8 = new TextDecoder("utf-8", { fatal: false }).decode(buf);
  if (!utf8.includes("�")) return utf8;
  try { return new TextDecoder("euc-kr").decode(buf); } catch { return utf8; }
}

// 따옴표 안 쉼표(착한가격업소의 '메뉴' 칸에 흔하다)를 처리하는 최소 CSV 파서.
function parseCsv(text) {
  const rows = [];
  let row = [], field = "", inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else inQ = false; }
      else field += c;
    } else if (c === '"') inQ = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.some((f) => f.trim() !== "")) rows.push(row);
      row = [];
    } else field += c;
  }
  if (field !== "" || row.length) { row.push(field); if (row.some((f) => f.trim() !== "")) rows.push(row); }
  return rows;
}

async function downloadCsv(src) {
  if (process.env[src.csvEnv]) {
    console.log(`  (${src.csvEnv} 파일 사용: ${process.env[src.csvEnv]})`);
    return decodeSmart(fs.readFileSync(process.env[src.csvEnv]));
  }
  const pageRes = await fetch(src.page, { signal: AbortSignal.timeout(20000) });
  if (!pageRes.ok) throw new Error(`상세 페이지 HTTP ${pageRes.status}`);
  const html = await pageRes.text();
  // 페이지 안의 첨부파일 내려받기 인자: fn_fileDataDown('FILE_...','1') 또는 atchFileId=FILE_...
  const m =
    html.match(/atchFileId=([A-Za-z0-9_]+)[&"'][^>]*?fileDetailSn=(\d+)/) ||
    html.match(/fn_fileDataDown\('([^']+)'\s*,\s*'(\d+)'\)/);
  if (!m) throw new Error("페이지에서 첨부파일 id를 못 찾았다 (포털 구조가 바뀐 듯 — HTML 확인 필요)");
  const url = `https://www.data.go.kr/cmm/cmm/fileDownload.do?atchFileId=${m[1]}&fileDetailSn=${m[2]}`;
  console.log(`  내려받기: ${url}`);
  const res = await fetch(url, { signal: AbortSignal.timeout(60000) });
  if (!res.ok) throw new Error(`CSV 내려받기 HTTP ${res.status}`);
  return decodeSmart(Buffer.from(await res.arrayBuffer()));
}

// 열 이름으로 상호·주소 칸을 찾는다. 명단마다 이름이 달라 키워드로 고른다.
function pickCol(headers, keywords) {
  for (const kw of keywords) {
    const i = headers.findIndex((h) => String(h).replace(/\s/g, "").includes(kw));
    if (i >= 0) return i;
  }
  return -1;
}

const squeeze = (s) => String(s || "").normalize("NFC").toLowerCase().replace(/\(.*?\)/g, "").replace(/[\s·.,'"\-]/g, "");

let prev = {};
try { prev = JSON.parse(fs.readFileSync(OUT_FILE, "utf8")); } catch {}

// 동네 낱말을 두 급으로 나눈다 — 주석의 잣대 참고. 시·도 이름은 넓혀 주는 데는 안 쓰고,
// **틀린 시·도를 걸러내는 데만** 쓴다 (2차 실측: 서울 중구 가게에 '인천 중구' 업소가 붙었고,
// 강원 영월 '단종로'가 '종로' 낱말에 걸렸다 — 주소 맨 앞의 시·도가 다르면 볼 것도 없다).
const regionToGu = new Map();
const regionToSido = new Map();
for (const p of REGION_TREE) {
  for (const d of p.districts || []) {
    for (const dong of d.dongs || []) {
      if (!regionToGu.has(dong)) { regionToGu.set(dong, d.name); regionToSido.set(dong, p.name); }
    }
  }
}
// 주소 표기(충청북도)와 REGION_TREE 짧은 이름(충북)이 달라 대응표를 둔다.
const SIDO_PREFIXES = {
  서울: ["서울"], 부산: ["부산"], 인천: ["인천"], 대구: ["대구"], 대전: ["대전"], 광주: ["광주"],
  울산: ["울산"], 세종: ["세종"], 경기: ["경기"], 강원: ["강원"],
  충북: ["충청북도", "충북"], 충남: ["충청남도", "충남"], 전북: ["전라북도", "전북"],
  전남: ["전라남도", "전남"], 경북: ["경상북도", "경북"], 경남: ["경상남도", "경남"], 제주: ["제주"],
};
function addrSido(addr) {
  for (const [short, prefixes] of Object.entries(SIDO_PREFIXES)) {
    if (prefixes.some((p) => addr.startsWith(p))) return short;
  }
  return null;
}
const wordsOf = (region) => {
  const dong = new Set(), gu = new Set();
  const add = (set, s) => { const v = String(s || "").replace(/\s+/g, ""); if (v.length >= 2) set.add(v); };
  const bare = String(region || "").replace(/\(.*?\)/g, "").trim();
  add(dong, bare);
  add(dong, bare.replace(/\d+가$/, ""));
  add(dong, bare.replace(/동$/, ""));
  const guName = regionToGu.get(region);
  if (guName) {
    add(gu, guName);
    add(gu, String(guName).replace(/(특별시|광역시|특별자치시|특별자치도|시|군|구)$/, ""));
  }
  return { dong: [...dong], gu: [...gu], sido: regionToSido.get(region) || null };
};

const seedPrepared = SEED_RESTAURANTS.filter(Boolean).map((r) => ({
  r,
  sq: squeeze(r.name),
  ...wordsOf(r.region),
}));

let totalNew = 0;
for (const src of SOURCES) {
  console.log(`\n📥 ${src.label}`);
  let text;
  try { text = await downloadCsv(src); } catch (e) {
    console.error(`  ✗ 받기 실패: ${e.message}`);
    continue;
  }
  const rows = parseCsv(text);
  if (rows.length < 2) { console.error("  ✗ 행이 없다 — 원문 앞부분:", text.slice(0, 200)); continue; }
  const headers = rows[0].map((h) => String(h).trim());
  console.log(`  ${rows.length - 1}행 · 열: ${headers.join(" | ")}`);
  const nameCol = pickCol(headers, ["업소명", "상호", "가게명", "점포명", "업체명"]);
  const addrCol = pickCol(headers, ["도로명주소", "소재지", "주소", "지번"]);
  if (nameCol < 0 || addrCol < 0) {
    console.error("  ✗ 상호/주소 열을 못 찾았다 — 열 이름을 보고 pickCol 키워드를 보태 줄 것");
    continue;
  }
  console.log(`  상호=[${headers[nameCol]}] · 주소=[${headers[addrCol]}]`);
  const list = rows.slice(1).map((row) => ({
    name: String(row[nameCol] || "").trim(),
    addr: String(row[addrCol] || "").replace(/\s+/g, ""),
    sq: squeeze(row[nameCol]),
  })).filter((e) => e.sq);

  let matched = 0, already = 0;
  for (const { r, sq, dong, gu, sido } of seedPrepared) {
    if (!sq || !gu.length) continue; // 구를 모르는 지역(REGION_TREE 미등록)은 자동 매칭하지 않는다
    const hit = list.find((e) => {
      const exact = e.sq === sq;
      const contains = !exact && (e.sq.includes(sq) || sq.includes(e.sq)) && Math.min(e.sq.length, sq.length) >= 3;
      if (!exact && !contains) return false;
      // 주소 맨 앞의 시·도가 우리 가게의 시·도와 다르면 볼 것도 없다 (인천 중구 ≠ 서울 중구)
      const eSido = addrSido(e.addr);
      if (eSido && sido && eSido !== sido) return false;
      const guOk = gu.some((w) => e.addr.includes(w));
      if (!guOk) return false;
      // 이름이 완전히 같으면 구까지로 충분, 품음이면 동까지 요구(흔한 낱말 오폭 방지).
      //   동 낱말은 **구 이름을 지운 주소**에서 찾는다 — '권선동'의 "권선"이 '권선구'에서
      //   공짜로 맞아 다른 동(호매실동) 업소가 통과한 것을 2차 실측에서 봤다.
      if (exact) return true;
      let addrNoGu = e.addr;
      for (const w of gu) addrNoGu = addrNoGu.split(w).join("");
      return dong.some((w) => addrNoGu.includes(w));
    });
    if (!hit) continue;
    if (Array.isArray(r.awards) && r.awards.includes(src.key)) { already++; continue; }
    const entry = prev[String(r.id)] || { name: r.name, awards: [] };
    if (entry.awards.includes(src.key)) { already++; continue; }
    matched++;
    console.log(`  ✓ ${r.id} ${r.region} ${r.name} ← "${hit.name}" (${hit.addr.slice(0, 24)})`);
    if (APPLY) {
      entry.name = r.name; // B11 대조용 — id가 재사용되면 여기 이름과 어긋나 걸린다
      entry.awards.push(src.key);
      entry[src.key] = { officialName: hit.name, officialAddr: hit.addr.slice(0, 60), at: new Date().toISOString().slice(0, 10) };
      prev[String(r.id)] = entry;
    }
  }
  totalNew += matched;
  console.log(`  → 새 매칭 ${matched}곳 · 이미 있음 ${already}곳`);
}

if (APPLY) {
  fs.writeFileSync(OUT_FILE, JSON.stringify(prev, null, 2) + "\n");
  console.log(`\n✅ 저장 완료 (${totalNew}곳 추가) → ${OUT_FILE}`);
} else {
  console.log(`\n(맛보기였습니다. 저장하려면 --apply. 새 매칭 ${totalNew}곳)`);
}
