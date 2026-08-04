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
    // 15132695는 첨부가 PNG 이미지뿐이었다(4차 실측). 포털 검색에서 찾은 다른 데이터셋을
    // 앞에 두고 차례로 시도한다 — 15102255(백년가게 현황) · 15117004 · 15132695.
    pages: [
      "https://www.data.go.kr/data/15102255/fileData.do",
      "https://www.data.go.kr/data/15117004/fileData.do",
      "https://www.data.go.kr/data/15132695/fileData.do",
    ],
    csvEnv: "BADGE_CSV_BAENGNYEON",
  },
  {
    key: "goodprice",
    label: "착한가격업소 (행정안전부)",
    pages: ["https://www.data.go.kr/data/3045247/fileData.do"],
    csvEnv: "BADGE_CSV_GOODPRICE",
  },
  // 🏛️ 지자체 선정 맛집 (2026-08-04 신설 — docs/전국-공식홍보-소스.md 실행 순서 1번).
  //   시·도가 직접 선정·발표하는 명단이라 광고가 끼어들 수 없다 — 백년가게·착한가격과 같은 급.
  //   화면 표기는 전부 "지자체 선정" 하나로 묶는다(키 접두어 muni_ — app.jsx가 접두어로 알아본다).
  //   ⚠️ 없는 가게를 이 소스로 새로 만들지 않는다(사용자 지시) — 커버리지는 발굴 절차 소관.
  //   ⚠️ 대전(맛집 100선)·서울(테이스트오브서울)은 구조화 데이터(CSV)를 아직 못 찾았다 —
  //      정찰(Recon page) 결과가 나오면 여기 소스로 보탠다. PDF 책자뿐이면 보류.
  {
    key: "muni_gwangju",
    label: "광주맛집 제9기 (광주광역시 선정)",
    pages: ["https://www.data.go.kr/data/3082925/fileData.do"],
    csvEnv: "BADGE_CSV_MUNI_GWANGJU",
  },
  // ⏸️ 경기도 으뜸맛집 — **소스 보류** (2026-08-04 실측):
  //   · data.go.kr 15066516 → HTTP 404 (검색이 이 id를 주지만 페이지가 없다)
  //   · 경기데이터드림(data.gg.go.kr, infId=6T98794V0223GQQ9O1P42464027)은 GitHub 러너에서
  //     타임아웃(정찰 2회 다 40초 초과). OpenAPI는 키 등록이 필요하다.
  //   확인된 내려받기 경로가 생기면(키 등록 or 포털 CSV) 여기 소스로 되살린다:
  //   { key: "muni_gyeonggi", label: "경기도 으뜸맛집 (경기도 선정)", pages: [...], csvEnv: "BADGE_CSV_MUNI_GYEONGGI" }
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

// 열 이름으로 상호·주소 칸을 찾는다. 명단마다 이름이 달라 키워드로 고른다.
function pickCol(headers, keywords) {
  for (const kw of keywords) {
    const i = headers.findIndex((h) => String(h).replace(/\s/g, "").includes(kw));
    if (i >= 0) return i;
  }
  return -1;
}

const NAME_KEYWORDS = ["업소명", "상호", "가게명", "점포명", "업체명"];
const ADDR_KEYWORDS = ["도로명주소", "소재지", "주소", "지번"];

// 받은 것이 상호·주소 열이 있는 표인지 판정한다. 아니면 null (PNG·안내문 등).
function tableOf(text) {
  const rows = parseCsv(text);
  if (rows.length < 2) return null;
  const headers = rows[0].map((h) => String(h).trim());
  const nameCol = pickCol(headers, NAME_KEYWORDS);
  const addrCol = pickCol(headers, ADDR_KEYWORDS);
  if (nameCol < 0 || addrCol < 0) return { headers };
  return { rows, headers, nameCol, addrCol };
}

async function downloadTable(src) {
  if (process.env[src.csvEnv]) {
    console.log(`  (${src.csvEnv} 파일 사용: ${process.env[src.csvEnv]})`);
    const t = tableOf(decodeSmart(fs.readFileSync(process.env[src.csvEnv])));
    if (!t || !t.rows) throw new Error("파일에 상호/주소 열이 없다 — 열 이름을 보고 pickCol 키워드를 보태 줄 것");
    return t;
  }
  for (const page of src.pages) {
    console.log(`  페이지: ${page}`);
    let html;
    try {
      const pageRes = await fetch(page, { signal: AbortSignal.timeout(20000) });
      if (!pageRes.ok) throw new Error(`HTTP ${pageRes.status}`);
      html = await pageRes.text();
    } catch (e) {
      console.log(`  ✗ 페이지 받기 실패: ${e.message} — 다음 페이지`);
      continue;
    }
    // 페이지 안의 첨부파일 내려받기 인자. 포털에 두 세대가 섞여 있다:
    //   · 옛 방식 — atchFileId=FILE_... / fn_fileDataDown('FILE_...','1')
    //   · 새 방식 — fn_fileDataDown('15102255','uddi:...', ...) → selectFileDataDownload.do
    // ⚠️ 첫 첨부가 표라는 보장이 없다 — 15132695는 1번 첨부가 PNG 이미지였다(3차 실측).
    //    후보를 전부 모으고 표가 나올 때까지 차례로 시도한다.
    const cands = [];
    for (const m of html.matchAll(/fn_fileDataDown\(\s*'(\d+)'\s*,\s*'(uddi:[^']+)'/g))
      cands.push([`https://www.data.go.kr/tcs/dss/selectFileDataDownload.do?publicDataPk=${m[1]}&publicDataDetailPk=${encodeURIComponent(m[2])}`, `uddi(${m[1]})`]);
    const legacy = [];
    for (const m of html.matchAll(/atchFileId=([A-Za-z0-9_]+)[&"'][^>]*?fileDetailSn=(\d+)/g)) legacy.push([m[1], m[2]]);
    for (const m of html.matchAll(/fn_fileDataDown\('(FILE_[^']+)'\s*,\s*'(\d+)'\)/g)) legacy.push([m[1], m[2]]);
    if (legacy.length) for (const sn of ["1", "2", "3", "4"]) legacy.push([legacy[0][0], sn]);
    for (const [id, sn] of legacy)
      cands.push([`https://www.data.go.kr/cmm/cmm/fileDownload.do?atchFileId=${id}&fileDetailSn=${sn}`, `sn=${sn}`]);
    if (!cands.length) { console.log("  ✗ 첨부파일 id를 못 찾았다 — 다음 페이지"); continue; }
    const seen = new Set();
    for (const [url, tag] of cands) {
      if (seen.has(url)) continue;
      seen.add(url);
      console.log(`  내려받기: ${url}`);
      let text;
      try {
        const res = await fetch(url, { signal: AbortSignal.timeout(60000) });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        text = decodeSmart(Buffer.from(await res.arrayBuffer()));
      } catch (e) {
        console.log(`  ✗ ${tag} 받기 실패: ${e.message} — 다음 첨부`);
        continue;
      }
      const t = tableOf(text);
      if (!t) { console.log(`  ✗ ${tag}: 표가 아니다 — 다음 첨부`); continue; }
      if (!t.rows) {
        console.log(`  ✗ ${tag}: 상호/주소 열 없음 (열: ${t.headers.slice(0, 6).join(" | ").slice(0, 80)}) — 다음 첨부`);
        continue;
      }
      return t;
    }
    console.log("  ✗ 이 페이지에는 쓸 수 있는 첨부가 없다 — 다음 페이지");
  }
  throw new Error("쓸 수 있는 첨부(상호·주소 열이 있는 표)를 못 찾았다 — 포털 첨부 구성을 확인할 것");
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
// 주소 표기(충청북도·전북특별자치도)와 다를 수 있어 대응표를 둔다.
// ⚠️ 열쇠는 REGION_TREE 최상위 이름 그대로 — 3차 실측에서 짧은 이름(경기)으로 적었다가
//    "경기 !== 경기도"로 경기도·지방 정상 매칭 39곳이 전부 탈락했다. 비교 상대와 같은 표기를 쓸 것.
const SIDO_PREFIXES = {
  서울: ["서울"], 부산: ["부산"], 인천: ["인천"], 대구: ["대구"], 대전: ["대전"], 광주: ["광주"],
  울산: ["울산"], 세종: ["세종"], 경기도: ["경기"], 강원도: ["강원"],
  충청북도: ["충청북도", "충북"], 충청남도: ["충청남도", "충남"], 전라북도: ["전라북도", "전북"],
  전라남도: ["전라남도", "전남"], 경상북도: ["경상북도", "경북"], 경상남도: ["경상남도", "경남"], 제주도: ["제주"],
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
  let isDistrict = false;
  if (guName) {
    const guBare = String(guName).replace(/(특별시|광역시|특별자치시|특별자치도|시|군|구)$/, "");
    add(gu, guName);
    add(gu, guBare);
    // 지역명 자체가 시·군인 곳(강화·여수·제주시…)은 동 낱말이 곧 구 낱말이라
    // '구 이름을 지운 주소'에서 동을 찾으면 남는 게 없다 — 구 일치로 충분하다고 표시해 둔다.
    // (권선동은 bare가 "권선동"이라 guBare "권선"과 달라 여기 안 걸린다 — 동 요구 유지.)
    isDistrict = bare === guName || bare === guBare;
  }
  return { dong: [...dong], gu: [...gu], sido: regionToSido.get(region) || null, isDistrict };
};

const seedPrepared = SEED_RESTAURANTS.filter(Boolean).map((r) => ({
  r,
  sq: squeeze(r.name),
  ...wordsOf(r.region),
}));

let totalNew = 0;
for (const src of SOURCES) {
  console.log(`\n📥 ${src.label}`);
  let table;
  try { table = await downloadTable(src); } catch (e) {
    console.error(`  ✗ 받기 실패: ${e.message}`);
    continue;
  }
  const { rows, headers, nameCol, addrCol } = table;
  console.log(`  ${rows.length - 1}행 · 열: ${headers.join(" | ")}`);
  console.log(`  상호=[${headers[nameCol]}] · 주소=[${headers[addrCol]}]`);
  const list = rows.slice(1).map((row) => ({
    name: String(row[nameCol] || "").trim(),
    addr: String(row[addrCol] || "").replace(/\s+/g, ""),
    sq: squeeze(row[nameCol]),
  })).filter((e) => e.sq);

  let matched = 0, already = 0;
  for (const { r, sq, dong, gu, sido, isDistrict } of seedPrepared) {
    if (!sq || !gu.length) continue; // 구를 모르는 지역(REGION_TREE 미등록)은 자동 매칭하지 않는다
    const hit = list.find((e) => {
      const exact = e.sq === sq;
      // 시장 항목(망원시장·동문시장…)은 품음 매칭 금지 — "망원시장손칼국수"의 인증은
      // 그 가게 것이지 시장 전체 것이 아니다(4차 실측). 방송 이력을 옆 가게에 안 붙이는 것과 같다.
      const contains = !exact && !sq.endsWith("시장") &&
        (e.sq.includes(sq) || sq.includes(e.sq)) && Math.min(e.sq.length, sq.length) >= 3;
      if (!exact && !contains) return false;
      // 주소 맨 앞의 시·도가 우리 가게의 시·도와 다르면 볼 것도 없다 (인천 중구 ≠ 서울 중구)
      const eSido = addrSido(e.addr);
      if (eSido && sido && eSido !== sido) return false;
      const guOk = gu.some((w) => e.addr.includes(w));
      if (!guOk) return false;
      // 이름이 완전히 같으면 구까지로 충분, 품음이면 동까지 요구(흔한 낱말 오폭 방지).
      //   동 낱말은 **구 이름을 지운 주소**에서 찾는다 — '권선동'의 "권선"이 '권선구'에서
      //   공짜로 맞아 다른 동(호매실동) 업소가 통과한 것을 2차 실측에서 봤다.
      if (exact || isDistrict) return true;
      let addrNoGu = e.addr;
      for (const w of gu) addrNoGu = addrNoGu.split(w).join("");
      // ⚠️ 지운 뒤에도 '권선구'처럼 우리가 구로 안 쓰는 하위 행정구가 남는다 — REGION_TREE의
      //    수원 구 단위는 '수원시'라 '권선구'는 안 지워지고, "권선"이 거기서 공짜로 맞았다(4차 실측).
      //    동 낱말 바로 뒤가 구·시·군이면 그 자리는 동 근거로 세지 않는다.
      return dong.some((w) => {
        let i = addrNoGu.indexOf(w);
        while (i >= 0) {
          if (!"구시군".includes(addrNoGu[i + w.length] || "")) return true;
          i = addrNoGu.indexOf(w, i + 1);
        }
        return false;
      });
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
