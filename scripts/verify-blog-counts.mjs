// 🔎 블로그 언급 수 **정확검색 재검증** (2026-08-04 사용자 지시).
//
// ── 왜 필요한가 ────────────────────────────────────────────────────
// 지금 blogTotal은 네이버 블로그 검색의 `total`이다. 그런데 네이버는 검색어의 낱말을
// **따로따로(OR)** 세기 때문에, 이름이 흔한 낱말로 이뤄지면 숫자가 통째로 부풀어 오른다.
//   · "이태원 주식"(이태원의 술집) → 30,023건. 주식(株式) 이야기가 다 들어온다.
//   · "정동커피" → 52,286건 · "종로수제비" → 30,892건 · "이태원사랑해" → 48,748건
//
// 🚨 **표본 검사로는 이걸 절대 못 잡는다** (2026-08-04에 확인한 핵심).
//    regrade의 nameHitRatio는 표본 25건에 상호가 나오는 비율을 재는데, 그 표본은
//    **검색 상위**에서 뽑힌다 — 상위는 당연히 맞는 글이라 항상 90%대가 나온다.
//    실제로 '이태원 주식'은 nameHitRatio 96 · specificity 0.998로 **완벽해 보인다.**
//    표본은 꼬리(나머지 3만 건)에 대해 아무것도 말해 주지 않는다. 유튜브 쪽도 같은 함정이다.
//
// ── 그래서 쓰는 방법 ───────────────────────────────────────────────
// 상호를 **큰따옴표로 묶어** 정확검색한다. 네이버는 따옴표를 붙이면 그 문구가 통째로 들어간
// 글만 센다. (이 수법은 이미 앱의 "더 보기" 링크에서 쓰고 있다 — CLAUDE.md 참고.
//  잣대가 둘이면 반쪽 적용이 생기므로, 숫자를 세는 쪽에도 같은 수법을 쓴다.)
//
//   exact       = "상호"            로 센 수 — 이 상호가 문구 그대로 나오는 글
//   exactRegion = "상호" 동네        로 센 수 — 그중 동네까지 걸리는 글
//
// 부풀림 비율 = blogTotal / exact. 이 값이 크면 지금 숫자는 그 가게 이야기가 아니다.
//
// ⚠️ **정확검색도 완벽하진 않다.** 같은 이름의 다른 가게(체인·동명이인)는 여전히 섞인다.
//    그래서 exactRegion을 같이 잰다. 오차가 조금 있는 건 받아들이되(사용자 지시),
//    **자릿수가 달라지는 부풀림은 못 받아들인다** — 그게 이 검증의 목표다.
//
// ── 호출 비용 ──────────────────────────────────────────────────────
// 곳당 2회. 네이버 하루 한도 25,000회를 발굴·regrade와 나눠 쓴다. --max로 예산을 정한다.
// 순서: ① 레드 ② 레드 후보(일반 언급 많은 곳) ③ 나머지 — 중요한 것부터 검증된다.
//
// 쓰는 법:
//   node scripts/verify-blog-counts.mjs --max 2000
//   node scripts/verify-blog-counts.mjs --max 500 --only red
//   node scripts/verify-blog-counts.mjs --report          # 호출 없이 지금까지 결과만
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SEED_RESTAURANTS } from "../server/seed.js";
import { searchBlog } from "../server/naver.js";
import { REGION_TREE } from "./lib/app-consts.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BLOG_FILE = path.join(__dirname, "..", "server", "blog-data.json");

const args = process.argv.slice(2);
const arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const MAX = Number(arg("--max", 2000));
const ONLY = arg("--only", null); // "red" | null
const REPORT_ONLY = args.includes("--report");
// --redo: 이미 검증한 곳도 다시 잰다. 세는 방법을 고쳤을 때 쓴다
// (2026-08-04: 전체 상호 → 코어 상호로 바꾸면서 레드 625곳을 다시 쟀다).
const REDO = args.includes("--redo");

const blog = JSON.parse(fs.readFileSync(BLOG_FILE, "utf8"));
const food = SEED_RESTAURANTS.filter(Boolean);

const bareRegion = (r) => String(r || "").replace(/\(.*?\)/g, "").trim();
const organicOf = (b) => (b && (b.blogOrganic != null ? b.blogOrganic : b.blogTotal)) || 0;

// 🧩 **코어 상호** — 1차 검증에서 배운 것 (2026-08-04).
//    등록 상호를 통째로 따옴표에 넣으면 **0건이 나오는 곳이 있다.** 사람들은 그렇게 안 쓴다:
//      "원조기장손칼국수 기장시장본점" → 정확 0 · "델리만쥬 명동역점" → 정확 0
//    지점 꼬리표(본점·역점·직영점·○○점)와 괄호를 떼어 **손님이 실제로 쓰는 이름**으로 센다.
//    ⚠️ 떼고 나서 2글자 미만이면 원래 이름을 쓴다 — 지나치게 깎으면 아무 글이나 걸린다.
function coreName(name) {
  let s = String(name || "").replace(/\(.*?\)/g, " ").replace(/\s+/g, " ").trim();
  s = s.replace(/\s*[가-힣A-Za-z0-9]{0,8}(직영점|본점|지점|역점|점)$/, "").trim();
  return s.length >= 2 ? s : String(name || "").trim();
}

// 🚫 **이름이 짧고 흔하면 글자 수로는 못 센다** — 이것도 1차 검증에서 드러났다.
//    "림"(청라동) 정확검색 813,490건은 자동차 휠 '림' 글이다. "향미"·"까사"·"산촌"도 같다.
//    이런 곳은 **어떤 검색어를 써도 그 가게 수를 알 수 없다.** 억지로 숫자를 대는 대신
//    못 믿는다고 표시한다 (CLAUDE.md: 빈 칸이 틀린 정보보다 낫다).
function nameTooShort(name) {
  const s = String(name || "").replace(/[^가-힣A-Za-z0-9]/g, "");
  return s.length <= 2;
}

// 🚫 **상호가 곧 지명이면 정확검색도 못 쓴다** (2026-08-04, 2차에서 드러났다).
//    연지동(부산 연지동에 있는 한식집)의 "연지동" 정확검색은 **141,273건**인데,
//    표본을 열어 보면 전부 「연지동 치과 추천」 같은 **동네 이야기**다.
//    이런 이름은 따옴표를 붙여도 지역명으로 읽혀서, 뒤에 동네를 더 붙여도 걸러지지 않는다
//    (exact 141,273 = exactRegion 141,273 — 동네를 더해도 한 건도 안 줄었다).
//    → 이름이 법정동·시·군·구 이름과 통째로 같으면 **못 세는 것으로 표시한다.**
//    ⚠️ '광장시장'·'강릉 중앙시장'처럼 지명 + 다른 낱말인 곳은 해당 없다. 통째로 같을 때만.
const PLACE_NAMES = (() => {
  const s = new Set();
  for (const c of REGION_TREE) {
    s.add(String(c.name || "").replace(/(특별시|광역시|특별자치시|특별자치도|도)$/, ""));
    for (const d of c.districts || []) {
      s.add(d.name);
      s.add(String(d.name).replace(/(시|군|구)$/, ""));
      for (const g of d.dongs || []) { s.add(g); s.add(String(g).replace(/\(.*?\)/g, "").trim()); }
    }
  }
  s.delete("");
  return s;
})();
const nameIsPlaceName = (core) => PLACE_NAMES.has(String(core || "").trim());
const countUnusableFor = (core) => (nameTooShort(core) || nameIsPlaceName(core)) || undefined;

// ── 검증 차례 정하기 (2026-08-04 사용자 지시: "레드 블랙 전부 다시, 블랙은 수가 많으니 순차적으로") ──
//   ① 레드   — 이 앱이 "여기는 진짜"라고 말한 곳. 틀리면 가장 크게 다친다.
//   ② 그린   — 추천으로 내보내는 곳.
//   ③ 블랙   — 수가 가장 많다. 예산만큼씩 잘라 여러 번에 나눠 끝낸다.
//   각 묶음 안에서는 **언급이 많은 곳부터** — 큰 수일수록 부풀림 피해가 크다.
const PRI = { red: 0, green: 1, black: 2 };
const scored = [];
for (const r of food) {
  const b = blog[String(r.id)];
  if (!b || b.blogTotal == null) continue;
  if (b.exact != null && !REDO) continue; // 이미 검증한 곳은 건너뛴다 (여러 번에 나눠 돌 수 있게)
  const o = organicOf(b);
  const pri = PRI[r.grade] != null ? PRI[r.grade] : 3; // 등급 없는 곳은 맨 뒤
  if (ONLY && ONLY !== r.grade) continue;
  scored.push({ r, b, o, pri });
}
scored.sort((a, b) => a.pri - b.pri || b.o - a.o);

function printReport() {
  const done = [];
  for (const r of food) {
    const b = blog[String(r.id)];
    if (!b || b.exact == null) continue;
    const o = organicOf(b);
    const v = b.exactRegion ?? b.exact; done.push({ r, b, o, v, ratio: v > 0 ? o / v : Infinity });
  }
  if (!done.length) { console.log("아직 검증한 곳이 없다."); return; }
  done.sort((a, b) => b.ratio - a.ratio);
  const bad = done.filter((x) => x.ratio >= 10);
  const ok = done.filter((x) => x.ratio < 3);
  console.log(`\n📊 검증 끝난 곳 ${done.length}`);
  console.log(`   부풀림 10배 이상: ${bad.length}곳   ·   3배 미만(거의 정확): ${ok.length}곳`);
  console.log(`\n가장 심하게 부풀려진 곳:`);
  for (const x of bad.slice(0, 15)) {
    console.log(`   ${String(Math.round(x.ratio)).padStart(5)}배  ${x.r.name} (${x.r.region}) — 지금 ${x.o.toLocaleString()} → 검증 ${Number(x.v).toLocaleString()}${x.b.countUnusable ? " (못 세는 이름)" : ""}`);
  }
  console.log(`\n정확검색으로도 많이 나오는 곳(진짜 유명):`);
  for (const x of done.filter((y) => y.v >= 1000 && !y.b.countUnusable).sort((a, b) => b.v - a.v).slice(0, 15)) {
    console.log(`   검증 ${String(Number(x.v).toLocaleString()).padStart(8)}  ${x.r.name} (${x.r.region}) — 지금값 ${x.o.toLocaleString()} (${x.ratio.toFixed(1)}배)`);
  }
}

if (REPORT_ONLY) { printReport(); process.exit(0); }

console.log(`검증 대상 ${scored.length}곳 (레드 ${scored.filter((x) => x.pri === 0).length} · 그린 ${scored.filter((x) => x.pri === 1).length} · 블랙 ${scored.filter((x) => x.pri === 2).length} · 등급없음 ${scored.filter((x) => x.pri === 3).length})`);
console.log(`이번 예산 ${MAX}회 → 약 ${Math.floor(MAX / 2)}곳\n`);

let calls = 0, done = 0;
for (const { r, b } of scored) {
  if (calls + 2 > MAX) break;
  const name = String(r.name || "").trim();
  if (!name) continue;
  const region = bareRegion(r.region);
  const core = coreName(name);
  try {
    // ① "코어상호" 동네 — **이게 우리가 믿을 수**다. 상호는 문구 그대로 있어야 하고 동네가 걸린다.
    const exReg = await searchBlog(`"${core}" ${region}`, 3);
    calls++;
    // ② "코어상호" 단독 — 동네 없이도 얼마나 나오는지. ①과 견주면 지역 쏠림을 볼 수 있다.
    const ex = await searchBlog(`"${core}"`, 3);
    calls++;
    b.exact = ex.total;
    b.exactRegion = exReg.total;
    b.exactCore = core !== name ? core : undefined; // 꼬리표를 뗐으면 무엇으로 셌는지 남긴다
    b.exactAt = new Date().toISOString().slice(0, 10);
    // 🚫 이름이 짧고 흔하면 글자 수로는 셀 수 없다 — 숫자를 대는 대신 못 믿는다고 적는다
    b.countUnusable = countUnusableFor(core);
    // 눈으로 확인할 표본 제목 — **동네까지 건 검색**의 것이라 이게 곧 근거다
    b.exactSample = (exReg.items || []).slice(0, 2).map((it) => String(it.title || "").replace(/<[^>]+>/g, ""));
    done++;
    if (done % 50 === 0) {
      fs.writeFileSync(BLOG_FILE, JSON.stringify(blog, null, 1));
      console.log(`  … ${done}곳 검증 (호출 ${calls})`);
    }
  } catch (e) {
    const msg = String(e.message || e);
    console.error(`  ! ${r.id} ${name}: ${msg.slice(0, 70)}`);
    if (msg.includes("429")) { console.error("  → 하루 한도 소진. 여기서 멈춘다."); break; }
  }
}

fs.writeFileSync(BLOG_FILE, JSON.stringify(blog, null, 1));
console.log(`\n검증 ${done}곳 · 호출 ${calls}회 저장 완료`);
printReport();
