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

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BLOG_FILE = path.join(__dirname, "..", "server", "blog-data.json");

const args = process.argv.slice(2);
const arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const MAX = Number(arg("--max", 2000));
const ONLY = arg("--only", null); // "red" | null
const REPORT_ONLY = args.includes("--report");

const blog = JSON.parse(fs.readFileSync(BLOG_FILE, "utf8"));
const food = SEED_RESTAURANTS.filter(Boolean);

const bareRegion = (r) => String(r || "").replace(/\(.*?\)/g, "").trim();
const organicOf = (b) => (b && (b.blogOrganic != null ? b.blogOrganic : b.blogTotal)) || 0;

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
  if (b.exact != null) continue; // 이미 검증한 곳은 건너뛴다 (여러 번에 나눠 돌 수 있게)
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
    done.push({ r, b, o, ratio: b.exact > 0 ? o / b.exact : Infinity });
  }
  if (!done.length) { console.log("아직 검증한 곳이 없다."); return; }
  done.sort((a, b) => b.ratio - a.ratio);
  const bad = done.filter((x) => x.ratio >= 10);
  const ok = done.filter((x) => x.ratio < 3);
  console.log(`\n📊 검증 끝난 곳 ${done.length}`);
  console.log(`   부풀림 10배 이상: ${bad.length}곳   ·   3배 미만(거의 정확): ${ok.length}곳`);
  console.log(`\n가장 심하게 부풀려진 곳:`);
  for (const x of bad.slice(0, 15)) {
    console.log(`   ${String(Math.round(x.ratio)).padStart(5)}배  ${x.r.name} (${x.r.region}) — 지금 ${x.o.toLocaleString()} → 정확 ${x.b.exact.toLocaleString()} / 동네까지 ${x.b.exactRegion?.toLocaleString?.() ?? "?"}`);
  }
  console.log(`\n정확검색으로도 많이 나오는 곳(진짜 유명):`);
  for (const x of done.filter((y) => y.b.exact >= 1000).sort((a, b) => b.b.exact - a.b.exact).slice(0, 15)) {
    console.log(`   정확 ${String(x.b.exact.toLocaleString()).padStart(8)}  ${x.r.name} (${x.r.region}) — 지금값 ${x.o.toLocaleString()} (${x.ratio.toFixed(1)}배)`);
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
  try {
    const ex = await searchBlog(`"${name}"`, 3);
    calls++;
    const exReg = await searchBlog(`"${name}" ${region}`, 3);
    calls++;
    b.exact = ex.total;
    b.exactRegion = exReg.total;
    b.exactAt = new Date().toISOString().slice(0, 10);
    // 눈으로 확인할 표본 제목 (정확검색 결과라 이게 곧 근거다)
    b.exactSample = (ex.items || []).slice(0, 2).map((it) => String(it.title || "").replace(/<[^>]+>/g, ""));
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
