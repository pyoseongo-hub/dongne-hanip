// 🧳 가상 외국인 손님으로 앱을 일주일 써 본다 (2026-08-11 신설).
//
// 사용자 요청: "어플 전기능 테스트 / 가상 외국인 도시별 도별 n명 만들어 /
//               일주일 어플사용해 메뉴가격 체험하게 / 가상 리뷰 가능하면 리뷰까지"
//
// ✅ **되는 것** — 진짜 앱(서버 + API)을 상대로 손님 한 명 한 명의 하루를 돌린다.
//    지역을 고르고, 목록을 넘기고, 가게를 열고, 메뉴 값을 보고, 지도 단추를 누르고,
//    후기를 쓴다. 사람이 손으로 하면 12개 언어 × 17개 시·도를 하루에 못 본다 —
//    **이건 사람 눈이 못 미치는 곳을 훑기 위한 장치**다.
//
// ⛔ **안 되는 것 / 안 하는 것**
//    · 가상 손님은 **맛을 모른다.** 그러니 이 글은 "맛 후기"가 아니라 **시험 기록**이다.
//    · 그래서 **진짜 리뷰 저장소에 넣지 않는다.** REVIEWS_FILE을 시험용으로 갈라 두고,
//      쓰는 글마다 `test: true`를 박는다. 지어낸 후기를 손님에게 보여 주는 순간
//      이 앱이 걸러내겠다던 바로 그것이 된다(CLAUDE.md 초심 1·5).
//    · 값이 **맞는지**는 못 본다 — 그건 메뉴판으로만 확정한다(CLAUDE.md). 여기서 보는 건
//      **"값이 보이나 · 경고 문구가 함께 뜨나 · 빈 칸이 아닌가"**다.
//
// 실행:
//   node scripts/simulate-tourists.mjs                       기본(시·도마다 3명, 7일)
//   node scripts/simulate-tourists.mjs --per 5 --days 7
//   node scripts/simulate-tourists.mjs --base http://localhost:3000 --reviews
//   node scripts/simulate-tourists.mjs --sido seoul,busan     일부 시·도만
//
// ⚠️ `--reviews`를 켜야 후기를 쓴다. 켜면 REVIEWS_FILE을 반드시 시험용으로 지정할 것 —
//    안 하면 진짜 파일에 쓴다. (아래에서 그걸 검사해 막는다)
import { REGION_TREE } from "./lib/app-consts.mjs";

const args = process.argv.slice(2);
const val = (f, d) => (args.includes(f) ? args[args.indexOf(f) + 1] : d);
const BASE = val("--base", "http://localhost:3000").replace(/\/$/, "");
const PER = Number(val("--per", 3));
const DAYS = Number(val("--days", 7));
const WITH_REVIEWS = args.includes("--reviews");
const ONLY = val("--sido", null)?.split(",").map((s) => s.trim());

// 🚧 진짜 리뷰 파일에 시험 글이 들어가는 것을 막는다.
if (WITH_REVIEWS && !/test|tmp|scratch/i.test(process.env.REVIEWS_FILE || "")) {
  console.error("❌ --reviews 를 켰는데 REVIEWS_FILE이 시험용이 아닙니다.");
  console.error("   지어낸 후기를 진짜 저장소에 넣지 않습니다 — 이 앱의 존재 이유와 정면으로 부딪힙니다.");
  console.error("   예: REVIEWS_FILE=/tmp/reviews-test.json npm start   (서버 쪽에 지정)");
  console.error("   그리고 이 스크립트에도 같은 값을 주세요: REVIEWS_FILE=/tmp/reviews-test.json node scripts/…");
  process.exit(1);
}

// 🌍 **손님 유형** — 방한객 통계에서 큰 갈래를 가져왔다(중국·일본·대만·미국·베트남·태국).
//   중요한 건 국적 자체가 아니라 **언어**다. 언어마다 화면이 다르게 그려지기 때문이다.
const PERSONAS = [
  { country: "일본", lang: "ja", budget: 15000, likes: ["냉면", "삼겹살", "카페"], halal: false },
  { country: "중국", lang: "zh", budget: 25000, likes: ["삼겹살", "치킨", "해물"], halal: false },
  { country: "대만", lang: "zhTW", budget: 18000, likes: ["카페", "빵", "분식"], halal: false },
  { country: "미국", lang: "en", budget: 30000, likes: ["BBQ", "치킨", "비건"], halal: false },
  { country: "베트남", lang: "vi", budget: 12000, likes: ["국밥", "분식", "카페"], halal: false },
  { country: "태국", lang: "th", budget: 14000, likes: ["해물", "치킨", "디저트"], halal: false },
  { country: "말레이시아", lang: "en", budget: 20000, likes: ["할랄", "치킨"], halal: true },
  { country: "프랑스", lang: "fr", budget: 35000, likes: ["한정식", "와인", "카페"], halal: false },
];

// 🎲 **무작위를 고정한다.** 같은 씨앗이면 같은 손님이 같은 길로 다닌다 —
//    문제를 찾았을 때 그 자리를 다시 볼 수 있어야 한다.
let seed = Number(val("--seed", 20260811));
const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];

const problems = [];   // { where, what, detail }
const note = (where, what, detail) => problems.push({ where, what, detail });

async function get(url) {
  const res = await fetch(BASE + url, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
  return res.json();
}

// ── 손님 한 명의 하루 ───────────────────────────────────────────────────────
async function oneDay(p, sido, district, day, stats) {
  const scope = `dist:${sido}|${district}`;
  let page;
  try {
    page = await get(`/api/restaurants?region=${encodeURIComponent(scope)}&lang=${p.lang}&limit=20&offset=0`);
  } catch (e) {
    note(`${sido} ${district}`, "목록을 못 받았다", e.message);
    return;
  }
  // 응답 열쇠는 `restaurants`다. **처음에 list·rows로 짐작했다가 12곳 전부 "비었다"로 찍혔다** —
  //   실제로는 마포구에만 1,559곳이 있다. 짐작으로 열쇠를 쓰면 시험이 거짓말을 한다.
  const list = page.restaurants || [];
  stats.listCalls++;

  // 🕳️ 손님 눈에 가장 먼저 보이는 사고 — **열었는데 아무것도 없다.**
  if (!list.length) { note(`${sido} ${district}`, "목록이 비었다", `${p.lang} · ${scope}`); return; }

  const target = pick(list.slice(0, Math.min(10, list.length)));
  let r;
  try {
    r = await get(`/api/restaurants/${target.id}?lang=${p.lang}`);
  } catch (e) {
    note(`${sido} ${district}`, "상세를 못 열었다", `${target.name} — ${e.message}`);
    return;
  }
  stats.opened++;

  // ① **이름이 보이나** — 번역이 비어 화면에 빈 줄이 뜨는 일이 실제로 있었다
  if (!r.name) note(`${sido} ${district}`, "이름이 비었다", `id ${target.id}`);

  // ② **메뉴 값을 볼 수 있나** (사용자 요청의 핵심: "메뉴가격 체험")
  const menus = r.menus || r.menu || [];
  if (!menus.length) {
    stats.noMenu++;
  } else {
    stats.withMenu++;
    const priced = menus.filter((m) => m && (m.price || m.priceKrw));
    if (!priced.length) note(`${sido} ${district}`, "메뉴는 있는데 값이 하나도 없다", r.name);
    for (const m of priced) {
      const won = Number(String(m.price ?? m.priceKrw).replace(/[^0-9]/g, ""));
      if (!won) { note(`${sido} ${district}`, "값을 숫자로 못 읽는다", `${r.name} — ${m.price}`); continue; }
      stats.prices.push(won);
      if (won > p.budget) stats.overBudget++;
      // 🚨 사람이 못 보는 자리: **값이 터무니없다.** 손으로는 22,499곳을 못 본다.
      if (won < 500 || won > 500000) note(`${sido} ${district}`, "값이 이상하다", `${r.name} ${m.name} = ${won}원`);
    }
  }

  // ③ **길찾기 목적지가 있나** — 좌표가 없으면 지도가 이름으로만 찾아가서 엉뚱한 곳에 떨어진다
  //   ⚠️ 처음엔 `r.coords`·`r.address`를 봤다가 **12곳 전부 "없다"로 찍혔다.**
  //      실제 칸 이름은 `lat`·`lng`다. 앱이 실제로 읽는 칸을 봐야 한다 —
  //      **시험이 거짓말을 하면 없는 사고를 쫓게 된다.**
  if (!r.lat || !r.lng) stats.noCoords++;

  // ④ **그 언어로 읽을 수 있나**
  //   ⚠️ 이것도 처음에 틀렸다. 상세 API는 `summary`(한국어)를 그대로 두고 `summaryJa` 같은
  //      칸을 따로 보낸다 — **고르는 건 앱이다.** 그래서 summary만 보면 전부 "번역 없음"이 된다.
  //      여기서도 앱과 같은 방식으로 고른다.
  const capped = p.lang.charAt(0).toUpperCase() + p.lang.slice(1);
  const shown = r[`summary${capped}`] || r.summaryEn || r.summary || "";
  if (p.lang !== "ko" && shown && /[가-힣]/.test(shown) && !/[A-Za-z\u3040-\u30ff\u4e00-\u9fff\u0e00-\u0e7f\u0400-\u04ff]/.test(shown)) {
    stats.untranslated++;
  }
  if (!shown) stats.noSummary++;

  // ⑤ **후기를 쓴다** (선택). 맛 이야기가 아니라 **후기창이 동작하는지**를 본다.
  if (WITH_REVIEWS && day % 3 === 0) {
    const dish = (menus[0] && menus[0].name) || null;
    const body = `[시험] ${p.country} 손님이 ${day}일차에 방문. 예산 ${p.budget.toLocaleString()}원. ` +
      (dish ? `${dish} 주문.` : "메뉴 정보 없음.");
    try {
      const res = await fetch(`${BASE}/api/restaurants/${r.id}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating: 3 + Math.floor(rnd() * 3), body, nickname: `${p.country} tester`, menu: dish, lang: p.lang, test: true }),
      });
      const data = await res.json();
      if (!res.ok) note(`${sido} ${district}`, "후기가 안 올라간다", data.error || `HTTP ${res.status}`);
      else stats.reviews++;
    } catch (e) {
      note(`${sido} ${district}`, "후기 요청이 실패했다", e.message);
    }
  }
}

// ── 돌리기 ──────────────────────────────────────────────────────────────────
const provinces = REGION_TREE.filter((p) => p.districts && p.districts.length)
  .filter((p) => !ONLY || ONLY.includes(p.key));

console.log(`🧳 가상 손님 시험 — 시·도 ${provinces.length}곳 × ${PER}명 × ${DAYS}일 (서버 ${BASE})`);
console.log(`   후기 쓰기: ${WITH_REVIEWS ? "켬 (시험용 저장소)" : "끔"}\n`);

// 서버가 살아 있나부터 본다 — 안 켜 놓고 돌려서 전부 실패로 나오는 일을 막는다.
try { await get("/api/health"); } catch (e) {
  console.error(`❌ 서버에 닿지 못했습니다 (${BASE}) — 먼저 \`npm start\`로 띄우세요.\n   ${e.message}`);
  process.exit(1);
}

const stats = { listCalls: 0, opened: 0, withMenu: 0, noMenu: 0, untranslated: 0,
  noCoords: 0, noSummary: 0, overBudget: 0, reviews: 0, prices: [] };

for (const prov of provinces) {
  for (let i = 0; i < PER; i++) {
    const p = PERSONAS[(i + provinces.indexOf(prov)) % PERSONAS.length];
    for (let day = 1; day <= DAYS; day++) {
      const d = pick(prov.districts);
      await oneDay(p, prov.key, d.name, day, stats);
    }
  }
  process.stdout.write(`  ${prov.name} ✓\n`);
}

// ── 보고 ────────────────────────────────────────────────────────────────────
const prices = stats.prices.sort((a, b) => a - b);
const med = prices.length ? prices[Math.floor(prices.length / 2)] : 0;
console.log(`\n── 다녀온 결과 ──────────────────────────────`);
console.log(`   가게를 연 횟수      ${stats.opened.toLocaleString()}`);
console.log(`   메뉴가 있던 곳      ${stats.withMenu.toLocaleString()} · 없던 곳 ${stats.noMenu.toLocaleString()}` +
  ` (${stats.opened ? Math.round((stats.noMenu / stats.opened) * 100) : 0}%가 값을 못 봤다)`);
if (prices.length) console.log(`   본 메뉴 값          ${prices.length.toLocaleString()}개 · 가운데값 ${med.toLocaleString()}원 · 예산 넘긴 것 ${stats.overBudget.toLocaleString()}`);
console.log(`   소개글이 한국어뿐   ${stats.untranslated.toLocaleString()} · 소개글 자체가 없음 ${stats.noSummary.toLocaleString()}`);
console.log(`   좌표가 없는 곳      ${stats.noCoords.toLocaleString()} (지도가 이름으로만 찾아간다)`);
if (WITH_REVIEWS) console.log(`   올린 후기           ${stats.reviews.toLocaleString()} (전부 test 표시)`);

if (!problems.length) { console.log(`\n✅ 걸린 문제가 없습니다.\n`); process.exit(0); }

// 같은 문제가 수백 번 나오므로 **묶어서** 보여 준다 — 그래야 무엇을 고칠지 보인다.
const byWhat = {};
for (const p of problems) (byWhat[p.what] = byWhat[p.what] || []).push(p);
console.log(`\n🐛 걸린 문제 ${problems.length}건 — ${Object.keys(byWhat).length}가지\n`);
for (const [what, list] of Object.entries(byWhat).sort((a, b) => b[1].length - a[1].length)) {
  console.log(`   ${String(list.length).padStart(5)}건  ${what}`);
  for (const s of list.slice(0, 3)) console.log(`          · ${s.where} — ${s.detail}`);
  if (list.length > 3) console.log(`          … 그리고 ${list.length - 3}건 더`);
}
console.log("");
