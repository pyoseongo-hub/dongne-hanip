// 🔍 seed.js 자체 감사 — 사람이 짚어 주지 않아도 기계가 먼저 잡는다.
//
// 왜 만들었나 (2026-07-26, 사용자 지적):
//   "내가 의정부 사람이라 부족분·틀린 부분을 수정할 수 있었지만, 다른 지역으로 넓히면
//    불가능하다. 내가 언급해야 찾아지고 수정되는 구조를 이제는 자체적으로 해결해야 한다."
//
//   맞는 지적이다. 지금까지 잡힌 사고는 **전부 사용자가 먼저 발견**했다:
//     · 별미순대국이 빠진 것 · 밀가마가 빠진 것 · 뚝섬한강공원 위치 오류
//     · 넷플릭스 배지 5곳 중 3곳 오류 · 헤더 줄바꿈
//   기계가 대신 잡을 수 있는 종류가 분명히 있는데 검사가 없었을 뿐이다.
//   실제로 이 스크립트를 처음 돌렸을 때 **아무도 몰랐던 문제 여러 건**이 바로 나왔다.
//
// 검사 두 갈래:
//   ❌ **막아야 할 것(blocking)** — 화면이 실제로 깨지거나 정보가 사라지는 것.
//      CI에서 실패시켜 푸시를 막는다.
//   ⚠️ **살펴볼 것(warning)** — 사람 판단이 필요한 것. 목록만 낸다.
//
// 실행: node scripts/audit-seed.mjs            (요약)
//       node scripts/audit-seed.mjs --verbose   (전체 목록)
//       node scripts/audit-seed.mjs --city 의정부시
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SEED_RESTAURANTS } from "../server/seed.js";
import { GENRE_RE, VALID_REGIONS, genresOf, cityDongs, REGION_LABELS, localityWords } from "./lib/app-consts.mjs";
import { titleMentions, isRoundupTitle, THRESHOLDS, decideGrade, youtubeSignal } from "../server/grade-rules.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const args = process.argv.slice(2);
const VERBOSE = args.includes("--verbose");
const CITY = args.includes("--city") ? args[args.indexOf("--city") + 1] : null;
// 🌏 중구·서구·남구는 여러 시·도에 있다 — 시·도를 안 주면 맨 앞(서울)이 잡힌다(2026-08-10).
const SIDO = args.includes("--sido") ? args[args.indexOf("--sido") + 1] : null;

const all = SEED_RESTAURANTS.filter(Boolean);
const scope = CITY
  ? (() => {
      const dongs = new Set(cityDongs(CITY, SIDO));
      if (!dongs.size) {
        console.error(`❌ REGION_TREE에 "${CITY}"라는 시·군이 없습니다.`);
        process.exit(1);
      }
      return all.filter((r) => dongs.has(r.region));
    })()
  : all;

// 🕐 **규칙이 생긴 시점.** 멘트 규칙(레드=강추/그린=추천/블랙=없음)과 "레드는 근거를 남긴다"는
//   2026-07-25에 사용자가 정한 것이다. 그 전에 넣은 1,200곳 넘는 곳에는 당연히 안 맞는다.
//   전부 막으면 1,000건이 넘게 뜨고 **정작 새로 생긴 문제가 안 보인다** — 검사가 무용지물이 된다.
//   그래서 **이 id 이후에 넣은 곳만 막고**, 그 전 것은 "예전 항목"으로 따로 세어 보여 준다.
//   예전 것도 언젠가 손봐야 하지만, 그건 별도 회차의 일이다.
const RULE_SINCE_ID = 1290;
const isNew = (r) => r.id >= RULE_SINCE_ID;

const blocking = [];
const warning = [];
const legacy = [];

// ⏱️ **검사마다 걸린 시간을 잰다** (2026-09-11 신설. 실제로 크게 데였다).
//
//   B9 검사 하나가 **71분**을 먹는데도 **1,231번 도는 동안 아무도 몰랐다.** 요금이 예산의
//   97%($175/$180)에 닿고 나서야 사용자가 짚어 줬다. 왜 못 봤나 —
//   화면에는 **합계만** 나왔기 때문이다. "전국 19만 곳이니 오래 걸리나 보다" 하고 넘어간다.
//
//   ⚠️ **처음엔 안 아팠다.** 의정부 242곳 때 B9는 1초도 안 걸렸다. 곳이 800배로 늘자
//      시간은 64만 배가 됐다(데이터 × 데이터 꼴). 이런 건 **어느 날 갑자기** 나타난다.
//
//   → 그래서 **어느 검사가 얼마나 먹는지 푸시마다 보여 준다.** 눈에 보이면 그날 잡힌다.
const SLOW_MS = 60_000;     // 검사 하나가 1분을 넘으면 화면에 크게 띄운다
const T_START = Date.now();
let lastTick = T_START;
const timings = [];
const tick = (code) => {
  const now = Date.now(), ms = now - lastTick;
  lastTick = now;
  const hit = timings.find((t) => t[0] === code);   // 한 검사가 add를 여러 번 부르면 합친다
  if (hit) hit[1] += ms; else timings.push([code, ms]);
};

const add = (bucket, code, title, items) => {
  tick(code);
  if (items.length) bucket.push({ code, title, items });
};
/** 규칙 시점 이후는 bucket(기본 blocking)에, 이전은 예전 항목으로 모은다. */
const addSplit = (code, title, offenders, fmt, bucket = blocking) => {
  add(bucket, code, title, offenders.filter(isNew).map(fmt));
  add(legacy, code, `${title} — 규칙(2026-07-25) 이전에 넣은 곳`, offenders.filter((r) => !isNew(r)).map(fmt));
};

// ── ❌ 막아야 할 것 ───────────────────────────────────────────────────────────

// B1. 배열에 빈 칸 — seed.js 문법이 깨졌다는 뜻. 앱 전체가 안 열린다.
add(blocking, "B1", "SEED_RESTAURANTS 배열에 빈 칸(undefined)이 있다",
  SEED_RESTAURANTS.map((r, i) => (r ? null : `${i}번째 칸`)).filter(Boolean));

// B2. id 중복 — 같은 id면 앱이 한 곳을 덮어쓴다.
{
  const seen = new Map();
  const dup = [];
  for (const r of all) {
    if (seen.has(r.id)) dup.push(`id ${r.id}: ${seen.get(r.id)} / ${r.name}`);
    else seen.set(r.id, r.name);
  }
  add(blocking, "B2", "id가 겹치는 곳이 있다", dup);
}

// B3. region이 앱 칩 목록에 없다 → **화면에서 그냥 사라진다.**
//     2026-07-26에 "의정부동"으로 넣었다가 7곳이 사라질 뻔했다. 그 사고를 막는 검사다.
add(blocking, "B3", 'region이 app.jsx 칩 목록에 없다 (화면에서 사라진다)',
  scope.filter((r) => r.region && !VALID_REGIONS.has(r.region))
    .map((r) => `${r.id} ${r.name} → region "${r.region}"`));

// B4. 음식점인데 어느 장르 탭에도 안 걸린다 → **장르 탭으로는 못 찾는다.**
//     2026-07-26에 전국 219곳(20%)이 이 상태였다. 평양냉면·칼국수가 통째로 빠져 있었다.
//     ⚠️ 주점(호프·요리주점)은 앱에 탭이 없어 어쩔 수 없다. 체험은 테마 전용이라 의도된 것.
const NO_TAB_OK = /호프|주점|안주|체험|박물관/;
add(blocking, "B4", "음식점인데 장르 탭에 안 걸린다 (장르 탭에서 사라진다)",
  scope.filter((r) => (r.category || "food") === "food")
    .filter((r) => !NO_TAB_OK.test(`${r.cuisine || ""} ${r.name || ""}`))
    .filter((r) => genresOf(r).length === 0)
    .map((r) => `${r.id} ${r.region} ${r.name} | ${r.cuisine || "(cuisine 없음)"}`));

// B6. cuisine이 비어 있다 → 장르 분류의 근거가 없다는 뜻.
add(blocking, "B6", "cuisine이 비어 있다",
  scope.filter((r) => (r.category || "food") === "food" && !r.cuisine)
    .map((r) => `${r.id} ${r.region} ${r.name}`));

// ── ⚠️ 살펴볼 것 ─────────────────────────────────────────────────────────────

// W1. 같은 상호가 여러 번 — 분점이면 정상, 아니면 중복 등록이다.
{
  const byName = new Map();
  for (const r of all) {
    const key = (r.name || "").replace(/\s+/g, "");
    (byName.get(key) || byName.set(key, []).get(key)).push(r);
  }
  const dup = [];
  for (const [, rs] of byName) {
    if (rs.length < 2) continue;
    // 이름에 지점 표시가 붙어 있으면 분점으로 보고 넘어간다
    if (rs.some((r) => /점$|본점|별관/.test(r.name))) continue;
    dup.push(`${rs[0].name} → ${rs.map((r) => `${r.id}(${r.region})`).join(" / ")}`);
  }
  add(warning, "W1", "같은 상호가 여러 번 등록돼 있다 (분점이 아니면 중복)", dup);
}

// W2. 레드인데 근거를 적어 두지 않았다.
//     사용자 지시: "레드 등급을 새로 줄 때는 이유를 보고한다." 근거가 코드에 남아야
//     다음 세션이 그 판단을 검증할 수 있다. 방송·수상·유튜브 중 하나라도 있어야 한다.
//     🔎 **다시 세어 확인한 블로그 언급도 근거로 인정한다** (2026-08-04 사용자 지시:
//        "유튜브 없어도 블로그 숫자가 압도적이면 레드"). 단, blogTotal이 아니라
//        `"상호" 동네` 정확검색으로 다시 센 exactRegion만 — 그게 아니면 부풀린 수를
//        근거로 인정하는 꼴이 된다. 문턱은 grade-rules.js의 redBlogExact 하나만 본다.
{
  let blogExact = {};
  try {
    const raw = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "server", "blog-data.json"), "utf8"));
    for (const [id, b] of Object.entries(raw)) {
      if (!b || b.countUnusable || typeof b.exactRegion !== "number") continue;
      blogExact[id] = b.exactRegion;
    }
  } catch { blogExact = {}; }
  const noProof = scope.filter((r) => (r.grade === "red" || r.grade === "gold") && !r.gradeLocked)
    .filter((r) => !(r.awards || []).length && !(r.bigThree || []).length)
    .filter((r) => !((blogExact[String(r.id)] || 0) >= THRESHOLDS.redBlogExact))
    .filter((r) => !/방송|유튜브|먹을텐데|또간집|미쉐린|백년가게|출연|넷플릭스|명인|기사|등재/.test(r.summary || ""));
  addSplit("W2", "레드·골드인데 근거(방송·배지·기사·정확검색 언급)가 어디에도 없다", noProof,
    (r) => `${r.id} ${r.region} ${r.name} (${r.grade})`, warning);
}

// W6. 등급-멘트 규칙 (2026-07-25 사용자 지시): 레드="강추" / 그린="추천" / 블랙=멘트 없음.
//     ⚠️ 처음에는 이걸 '막아야 할 것'에 뒀는데 그건 틀렸다 — 화면이 깨지거나 정보가
//        사라지는 게 아니라 **표현 규칙**이다. 이 파일이 정한 기준(막을 것 = 화면이 깨지는 것)에
//        스스로 어긋났다. 경고로 옮겼다.
//     🏞️ **장소성 항목은 이 규칙 대상이 아니다** — 한강공원·박물관·전통시장·올리브영에
//        "강추"를 붙이는 건 어색하다. 등급 멘트는 '식당 추천' 표현이다.
{
  const PLACE_THEME = new Set(["hangang", "experience", "market", "oliveyoung", "daiso"]);
  const isPlace = (r) =>
    !["food", "dessert"].includes(r.category || "food") ||
    (r.themes || []).some((t) => PLACE_THEME.has(t));
  const bad = scope.filter((r) => {
    if (!r.summary || isPlace(r)) return false;
    const hasRec = /추천|강추/.test(r.summary);
    if (r.grade === "black") return hasRec;
    return (r.grade === "gold" || r.grade === "red" || r.grade === "green") && !hasRec;
  });
  addSplit("W6", "등급과 멘트가 어긋난다 (골드·레드=강추 / 그린=추천 / 블랙=멘트 없음)", bad,
    (r) => `${r.id} ${r.region} ${r.name} (${r.grade})`, warning);
}

// W3. 등급이 아직 추정값 — regrade.mjs를 안 돌린 곳이다.
//     ⚠️ 2026-07-26 고침: 예전에는 seed의 `fallback.blogCount`를 봤는데 **그건 낡은 자리**다.
//        regrade는 실측치를 `server/blog-data.json`에 쓴다. 그래서 의정부 131곳을 다 재고도
//        "실측 없음 128건"이라고 거짓 보고를 했다. **검사가 진짜 저장소를 봐야 한다.**
{
  let measured = new Set();
  try {
    const raw = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "server", "blog-data.json"), "utf8"));
    measured = new Set(Object.keys(raw.byId || raw).map(Number));
  } catch { /* 파일이 없으면 전부 미측정으로 본다 */ }
  add(warning, "W3", "블로그 언급 실측이 없다 (regrade.mjs로 확정해야 한다)",
    scope.filter((r) => (r.category || "food") !== "market")
      .filter((r) => !measured.has(r.id))
      .map((r) => `${r.id} ${r.region} ${r.name} (${r.grade})`));
}

// W10. 🌐 **번역문이 동네 이름을 제 맘대로 옮겼다** (2026-07-30 신설. 실제로 절반쯤이 그랬다).
//
//   구글 번역은 한자 지명을 **뜻으로 풀어 버린다.** 수원·서울 곳들을 훑어보니:
//     · 영화동 → 「映画館」(영화관!)   · 구운동 → 「運動」(운동!)
//     · 파장동 → 「波長洞」(파장)      · 중동   → 「中東」(중동 지역!)
//     · 권선동 → ja「巻線洞」 zh「观善洞」 (진짜는 勸善洞 — 둘 다 틀리고 서로 다르다)
//   맞은 것도 있지만(新堂洞·松竹洞) **어느 쪽이 맞는지 확인할 자료가 없다.**
//
//   이제 `scripts/translate.mjs`가 동 이름을 `notranslate`로 감싸 **로마자 그대로** 남긴다.
//   그러니 앞으로 나오는 번역문에는 로마자 동 이름이 들어 있어야 한다 — 없으면 옛것이거나
//   보호가 안 먹은 것이다. 등급을 건드리지 않으므로 경고로 둔다.
//   ⚠️ 한국어 소개글에 동 이름이 없는 곳은 검사 대상이 아니다(진미통닭처럼 손으로 쓴 문장).
{
  const bare = (s) => String(s || "").replace(/\(.*?\)/g, "").trim();
  // 그 언어에서 이 동네를 뭐라고 적어야 하나 — 검증된 한자가 있으면 그것, 없으면 로마자.
  //   (translate.mjs의 regionLabelFor와 **같은 규칙**이어야 한다. 한쪽만 고치면 검사가 거짓말을 한다.)
  const wantLabel = (region, key) =>
    bare((REGION_LABELS[key] || {})[region] || (REGION_LABELS.en || {})[region]);
  const LANGS = [["ja", "summaryJa", "ja"], ["zh", "summaryZh", "zh"], ["zhTW", "summaryZhTW", "zhTW"], ["vi", "summaryVi", null]];
  const bad = [];
  for (const r of scope) {
    const ko = bare(r.region);
    if (!ko || !r.summary || !r.summary.includes(ko)) continue;
    const gone = [];
    for (const [code, field, key] of LANGS) {
      if (!r[field]) continue;
      const want = wantLabel(r.region, key);
      if (want && !r[field].includes(want)) gone.push(`${code}(${want})`);
    }
    if (gone.length) bad.push(`${r.id} ${r.region} ${r.name} — ${gone.join(", ")}가 번역문에 없다`);
  }
  add(warning, "W10", "번역문이 동네 이름을 제 맘대로 옮겼다 (다시 번역해야 한다)", bad);
}

// W9. 📺 **레드 후보인데 유튜브를 한 번도 안 봤다** (2026-07-28 신설. 사용자가 또 짚어 줬다).
//
//     사용자 지적: "수원이 의정부보다 대도시인데 레드가 적다. 의정부 방식 그대로 진행했나."
//     맞는 지적이었다. 숫자가 이랬다 —
//       · 의정부 242곳: 유튜브 본 곳 131(54%) → 레드 12곳
//       · 수원 1,727곳: 유튜브 본 곳 **8곳(0%)** → 레드 2곳
//     레드가 적은 게 아니라 **안 본 것**이었다. 레드는 유튜브 근거를 요구하는데,
//     유튜브 데이터가 없으면 '근거 없음'과 '안 봤음'이 구별되지 않고 전부 그린으로 내려간다.
//
//     ⚠️ 이 구멍은 `docs/새-도시-시작하기.md` 6-1단계에 글로 적어 뒀는데도 또 생겼다.
//        **글로 적어 두는 것으로는 안 막힌다. 그래서 검사로 만든다.**
//        유튜브는 하루 100번이 한도라 큰 도시는 여러 날 나눠 받아야 한다 —
//        이 검사가 "아직 몇 곳 남았다"를 푸시마다 세어 준다.
{
  let blog = {}, yt = {};
  try {
    blog = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "server", "blog-data.json"), "utf8"));
  } catch { /* 없으면 검사 안 함 */ }
  try {
    yt = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "server", "youtube-data.json"), "utf8"));
  } catch { /* 없으면 검사 안 함 */ }
  // 레드 문턱(grade-rules의 redBlogOrganic)은 30건이다. 그걸 넘는데 유튜브를 안 본 곳.
  const pending = scope
    .filter((r) => !r.gradeLocked && r.grade !== "red")
    .filter((r) => {
      const b = blog[String(r.id)];
      return b && !b.unreliable && Number(b.blogOrganic) >= 30 && !yt[r.id];
    })
    .sort((a, b) => (blog[String(b.id)].blogOrganic || 0) - (blog[String(a.id)].blogOrganic || 0));
  add(warning, "W9", "레드 후보인데 유튜브를 한 번도 안 봤다 (Refresh YouTube를 돌려야 한다)",
    pending.map((r) => `${r.id} ${r.region} ${r.name} — 블로그 ${Number(blog[String(r.id)].blogOrganic).toLocaleString()}건`));
}

// W14. 🎫 **이미 잰 수치와 지금 등급이 어긋난 곳** (2026-10-11 신설. 사장님이 화면에서 짚었다).
//
//      사장님 지적: "언급수 더많은게 블랙인 이유". 망원돈까스가 **언급 16,892건인데 블랙**이었다.
//      규칙상 100건만 넘으면 그린인데도 그랬다. 수치는 blog-data.json 에 멀쩡히 있었고
//      **등급만 안 써진 것**이었다. 그런 곳이 **1,403곳**이었다.
//
//      어쩌다 그랬나 — 덫이 둘 맞물렸다:
//        · regrade 는 맛보기(--apply 없이) 회차도 수치 파일을 **항상** 저장한다 → `at` 도장이 찍힌다
//        · 그 뒤 `--skip-measured` 가 **날짜가 있으면 건너뛴다** → 등급은 영영 안 써진다
//      얄궂게도 CLAUDE.md 가 시키는 안전 절차("apply 를 끈 채로 먼저 돌려 보고")가 이 덫을 만든다.
//
//      🔔 **그래서 글로 적는 대신 검사로 만든다** (W9 와 같은 판단이다).
//         플래그 조합을 바꿔 막으려면 측정을 다시 하게 되거나(한도를 태운다) 건너뛰기가
//         무력해진다. 대신 **어긋나면 푸시마다 울리게** 하고, 고치는 값은 0회짜리로 둔다:
//           node scripts/regrade.mjs --from-store --grade black --apply
//      등급을 막지는 않는다(그건 regrade 가 한다) — 사람이 보고 돌리라고 세어 주는 것이다.
{
  // ⚠️ 위 W9 블록의 blog·yt 는 그 블록 안에서만 산다 — 여기서 따로 읽는다.
  let blog = {}, yt = {};
  try { blog = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "server", "blog-data.json"), "utf8")); } catch { /* 없으면 검사 안 함 */ }
  try { yt = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "server", "youtube-data.json"), "utf8")); } catch { /* 없으면 검사 안 함 */ }
  const mism = [];
  for (const r of scope) {
    if (r.gradeLocked) continue;
    const b = blog[String(r.id)];
    if (!b || !b.at || b.unreliable || typeof b.blogTotal !== "number") continue;
    // 🚨 **regrade 와 글자 하나까지 같은 잣대를 써야 한다** (2026-10-11에 바로 데였다).
    //    처음엔 여기서 `[r.region]` 하나만 넘겼는데, regrade 는 localityWords(동·구·시로 펼친 것)를
    //    넘긴다. 지역 낱말이 좁으면 titleMentions 가 영상을 덜 인정해 **유튜브 신호가 달라지고**,
    //    그래서 감사가 regrade 와 다른 답을 냈다 — 레드 29곳이 "어긋났다"고 **거짓으로** 울렸다.
    //    CLAUDE.md 가 적어 둔 "잣대가 둘이면 반쪽 적용이 생긴다"를 만든 자리에서 그대로 밟았다.
    const sig = youtubeSignal(yt[r.id], undefined, r.name, localityWords(r.region));
    const ex = typeof b.exactRegion === "number" ? b.exactRegion : null;
    let want = decideGrade({ blogOrganic: b.blogOrganic ?? b.blogTotal, blogTotal: b.blogTotal, yt: sig,
      redExempt: r.redExempt, ytVerified: r.ytVerified, blogExact: ex, awards: r.awards });
    // regrade 와 같은 보호 규칙 — 아직 정확검색 안 한 레드는 내리지 않는다.
    if (r.grade === "red" && ex === null && want !== "red" && want !== "gold") want = "red";
    if ((r.grade || undefined) !== (want || undefined)) {
      mism.push(`${r.id} ${r.region} ${r.name} — 언급 ${b.blogTotal.toLocaleString()}건 · 지금 ${r.grade || "수집중"} ⇒ ${want || "수집중"}`);
    }
  }
  add(warning, "W14", "이미 잰 수치와 등급이 어긋난다 (regrade --from-store --apply 로 0회에 고친다)", mism);
}

// W8. 🔢 언급 수를 믿을 수 없다고 표시된 곳 (2026-07-27 신설).
//     regrade가 표본에서 '상호가 실제로 나오는 비율'을 재어 `unreliable`을 적어 둔다.
//     상호가 흔한 낱말의 조합이면 수치가 통째로 뻥튀김되기 때문이다(수원식당 917,328건).
//     ⚠️ **감사에도 띄우는 이유** — 그동안 이 정보는 regrade 로그에만 있었다.
//        로그는 흘러가고 아무도 다시 안 본다. 감사는 푸시마다 돌기 때문에 남는다.
//        등급을 막지는 않는다(그건 regrade가 한다). 사람이 훑어보라고 세어 주는 것이다.
{
  let store = {};
  try {
    const raw = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "server", "blog-data.json"), "utf8"));
    store = raw.byId || raw;
  } catch { /* 파일이 없으면 검사 안 함 */ }
  add(warning, "W8", "언급 수를 믿을 수 없다 (상호가 흔한 낱말이라 화면에서 감춘다)",
    scope.filter((r) => (store[String(r.id)] || {}).unreliable)
      .map((r) => {
        const b = store[String(r.id)];
        return `${r.id} ${r.region} ${r.name} — 언급 ${Number(b.blogTotal).toLocaleString()}건인데 표본에 상호는 ${b.nameHitRatio}%만`;
      }));
}

// W13. 🧭 **여러 곳을 묶은 글이 그 가게 자료에 섞여 있다** (2026-09-16 신설. 사용자 지시).
//
//      사용자가 화면 세 장으로 짚었다 — 대구 서문시장(id 83)에 붙어 있던 링크 13개가
//      **여행 코스 글과 남의 호텔 지점 글**이었다. 열세 개 다 제목에 "서문시장"이 있어서
//      기존 잣대(titleMentions)를 그대로 통과했다. 상호가 **흔한 지명**일 때 생기는 병이다.
//
//      화면은 이미 `isRoundupTitle` 로 거른다(server/index.js). 여기서 **같은 함수로** 세어
//      두는 이유는 두 가지다:
//        ① 잣대가 둘이 되면 반쪽 적용이 생긴다(CLAUDE.md) — 같은 함수를 쓰는지 여기서 드러난다
//        ② 갑자기 많이 걸러지기 시작하면(수집 쪽이 바뀌었거나 거르개가 세졌거나) 눈에 띈다
//
//      ⚠️ **막지 않고 알리기만 한다.** 자료를 지우는 게 아니라 화면에서 감추는 것뿐이고,
//         `posts` 는 등급 판정이 쓰므로 그대로 둬야 한다.
{
  const read = (f) => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, "..", "server", f), "utf8")); } catch { return {}; } };
  const blogD = read("blog-data.json"), ytD = read("youtube-data.json");
  const rows = [];
  for (const r of scope) {
    const b = (blogD[String(r.id)] || {}).posts || [];
    const v = (ytD[String(r.id)] || {}).videos || [];
    const bx = b.filter((p) => isRoundupTitle(p.title, r.name)).length;
    const vx = v.filter((p) => isRoundupTitle(p.title, r.name)).length;
    if (!bx && !vx) continue;
    // 남는 게 하나도 없는 곳을 앞에 둔다 — 화면에서 목록이 통째로 사라지는 곳이다.
    const left = (b.length - bx) + (v.length - vx);
    rows.push({ left, line: `${r.id} ${r.region} ${r.name} — 블로그 ${bx}/${b.length} · 유튜브 ${vx}/${v.length} 가림${left ? "" : " (남는 링크 없음)"}` });
  }
  rows.sort((a, b) => a.left - b.left);
  add(warning, "W13", "여러 곳을 묶은 글이라 화면에서 가린 링크가 있다 (자료는 그대로 둔다)",
    rows.map((x) => x.line));
}

// ❌ B7. 🔀 **id에 붙은 수치가 다른 가게 것이다** (2026-07-27 신설. 실제로 당했다).
//     blog-data·youtube-data·photos-data는 전부 **id를 열쇠로** 쓴다. 그래서 항목을 지우고
//     그 id를 새 가게가 물려받으면 **지운 가게의 언급 수·사진이 새 가게에 그대로 붙는다.**
//     수원 3차에서 실제로 생겼다 — '조쉐프의 쌀국수(영화점)'을 지운 자리에 '치킨달인'이 들어가
//     남의 수치를 물려받았다. 화면에 다른 집 숫자가 뜨는 일이라 **막아야 할 것**으로 둔다.
//     · 잡는 법: regrade가 blog-data에 적어 두는 `query`("수원 진미통닭")의 끝이
//       지금 상호와 다르면 그 id는 재사용된 것이다.
//     · 고치는 법: **id를 재사용하지 않는다.** 새 항목은 seed의 최대 id가 아니라
//       blog-data·photos-data·youtube-data까지 통틀어 가장 큰 id 위에서 시작할 것.
{
  let store = {};
  try {
    const raw = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "server", "blog-data.json"), "utf8"));
    store = raw.byId || raw;
  } catch { /* 파일이 없으면 검사 안 함 */ }
  const squeeze = (s) => String(s || "").replace(/\s+/g, "");
  add(blocking, "B7", "id에 붙은 블로그 수치가 다른 가게 것이다 (id를 재사용했다)",
    scope.filter((r) => {
      const b = store[String(r.id)];
      return b && b.query && !squeeze(b.query).endsWith(squeeze(r.name));
    }).map((r) => `${r.id} ${r.region} ${r.name} ← 잰 것은 "${store[String(r.id)].query}"`));

  // 사진도 같은 열쇠(id)를 쓴다. 사진 파일에는 그때 받은 **상호가 같이 적혀 있어** 바로 대조된다.
  //   (치킨달인이 조쉐프 쌀국수의 사진을 물려받은 채 화면에 떴다. 남의 가게 사진이 뜨는 일이다.)
  let photos = {};
  try {
    photos = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "server", "photos-data.json"), "utf8"));
  } catch { /* 없으면 검사 안 함 */ }
  add(blocking, "B8", "id에 붙은 사진이 다른 가게 것이다 (id를 재사용했다)",
    scope.filter((r) => {
      const p = photos[String(r.id)];
      return p && p.name && squeeze(p.name) !== squeeze(r.name);
    }).map((r) => `${r.id} ${r.region} ${r.name} ← 사진은 "${photos[String(r.id)].name}" 것`));
}

// ❌ B9. 🌐 **가게 소개 번역이 메뉴 칸 안에 들어갔다** (2026-07-28 신설. 실제로 537칸이 그랬다).
//     scripts/translate.mjs가 "이 항목의 마지막 summary 줄 뒤에 붙인다"로 되어 있었는데,
//     예전 항목(id 1~555)은 **메뉴 하나하나에도 summary/summaryEn이 있다.**
//     그래서 가게 소개 일본어가 맨 끝 **메뉴 설명 자리**에 박혔다 —
//       소문난성수감자탕의 가게 소개가 '뼈해장국' 메뉴 설명으로 떴다.
//     ⚠️ **문법도 안 깨지고 화면도 안 깨진다.** 메뉴 설명으로 그럴듯하게 보이기 때문에
//        스크립트를 다시 짜는 것만으로는 부족하다 — 푸시마다 세는 검사가 있어야 한다.
//     · 가르는 법: 번역 칸(summaryJa/Zh/…)은 **가게 자신의 칸**이다. 메뉴 객체 안에 있으면 틀렸다.
// ⚡ **2026-09-11: 이 검사 하나가 71분을 먹고 있었다** (전체 감사 72분 중 71분).
//    예전 코드는 곳마다 `src.indexOf('id: N,')`를 불렀다 — 86MB짜리 seed.js를 **앞에서부터**
//    189,668번 다시 훑는 꼴이다(한 번에 약 30ms × 곳 수 = 90분대). 곳 수가 늘수록 제곱으로 는다.
//    이제 **파일을 딱 한 번만 훑는다.** 잡아내는 것과 결과 문구는 그대로다.
//    비유하자면 — 책에서 이름 하나 찾을 때마다 1쪽부터 다시 넘기던 것을,
//    맨 처음에 목차를 한 번 만들어 두고 거기서 찾는 것으로 바꾼 것이다.
{
  const src = fs.readFileSync(path.join(__dirname, "..", "server", "seed.js"), "utf8");
  const LANGS = "Ja|Zh|ZhTW|Vi|Th|Es|Fr|De|Ru|Id";

  // ① 목차 만들기 — 항목이 시작하는 글자 위치와 그 항목의 id를 한 번에 적어 둔다.
  const starts = [];  // 항목이 시작하는 글자 위치 (오름차순)
  const idAt = [];    // 같은 자리의 id
  {
    const head = /\n {2}\{/g;   // seed.js는 항목마다 줄 첫머리가 "  {" 이다
    let m;
    while ((m = head.exec(src))) {
      const s = m.index + 1;
      // id는 보통 첫 줄에 있지만, 앞에 긴 주석이 붙은 항목이 둘 있다 — 못 찾으면 넓혀서 다시 본다.
      const idm = /id:\s*(\d+),/.exec(src.slice(s, s + 200))
                || /id:\s*(\d+),/.exec(src.slice(s, s + 4000));
      starts.push(s);
      idAt.push(idm ? Number(idm[1]) : null);
    }
  }

  // ② 잘못 박힌 번역 칸만 골라낸다 — 들여쓰기 4칸 이하 = 가게 자신의 칸, 5칸 이상 = 메뉴 안.
  const byId = new Map(scope.map((r) => [r.id, r]));
  const found = new Map();
  const nested = new RegExp(`\\n( {5,})summary(${LANGS}): "`, "g");
  let m;
  while ((m = nested.exec(src))) {
    // 이 글자 위치가 몇 번째 항목 안인가 — 목차에서 이분 탐색(반씩 좁혀 가기)
    let lo = 0, hi = starts.length - 1, at = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (starts[mid] <= m.index) { at = mid; lo = mid + 1; } else hi = mid - 1;
    }
    const id = at >= 0 ? idAt[at] : null;
    if (id == null || !byId.has(id)) continue;   // 범위(--city) 밖이면 넘어간다
    if (!found.has(id)) found.set(id, []);
    found.get(id).push(`summary${m[2]}`);
  }

  const bad = [...found.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([id, list]) => {
      const r = byId.get(id);
      return `${id} ${r.region} ${r.name} — 메뉴 안에 ${list.join(", ")}`;
    });
  add(blocking, "B9", "가게 소개 번역이 메뉴 칸 안에 들어갔다 (translate.mjs가 자리를 잘못 잡았다)", bad);
}

// ❌ B10. 📺 **검증 안 된 유튜브 영상이 저장돼 있다** (2026-08-02 신설. 사용자가 화면 캡처로 짚었다).
//     refresh-youtube.mjs가 검색 상위 15개를 검증 없이 저장해 온 탓에, 가능동 가게 화면에
//     파주·포천·고양 영상이 떴다. 이제 수집(refresh-youtube)·정리(verify-youtube-data)·
//     화면(server/index.js) 모두 titleMentions(제목에 상호+지역)로 거르는데, 누군가 옛 스크립트를
//     돌리거나 파일을 손으로 붙이면 다시 새는 구조다. 그래서 푸시마다 여기서 센다.
//     · 잣대는 등급 판정(youtubeSignal)과 같다 — 잣대가 둘이면 또 반쪽 적용이 생긴다.
//     · ytVerified: true(사람이 영상을 직접 확인한 곳)는 검사하지 않는다.
//     · 고치는 법: node scripts/verify-youtube-data.mjs --apply
{
  let ytStore = {};
  try {
    ytStore = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "server", "youtube-data.json"), "utf8"));
  } catch { /* 파일이 없으면 검사 안 함 */ }
  const offenders = [];
  for (const r of scope) {
    if (r.ytVerified) continue;
    const entry = ytStore[String(r.id)];
    if (!entry || !Array.isArray(entry.videos) || !entry.videos.length) continue;
    const loc = localityWords(r.region);
    const bad = entry.videos.filter((v) => !titleMentions(v, r.name, loc));
    if (bad.length) offenders.push(`${r.id} ${r.region} ${r.name} — 미검증 영상 ${bad.length}개 (예: "${String(bad[0].title).slice(0, 40)}")`);
  }
  add(blocking, "B10", "검증 안 된 유튜브 영상이 저장돼 있다 (verify-youtube-data.mjs --apply 로 거를 것)", offenders);
}

// ❌ B11. 🏅 **id에 붙은 공공 배지가 다른 가게 것이다** (2026-08-03 신설 — B7·B8과 같은 병).
//     badges-data.json(백년가게·착한가격업소)도 id를 열쇠로 쓴다. id가 재사용되면
//     지운 가게의 정부 인증이 새 가게에 그대로 붙는다 — "정부가 검증한 가격"이 남의 것이 된다.
//     · 잡는 법: 저장 때 적어 둔 name과 지금 상호를 대조한다 (B8과 같은 방식).
//     · 고치는 법: id를 재사용하지 않는다. 해당 항목을 badges-data에서 지우고 다시 대조한다.
{
  let badges = {};
  try {
    badges = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "server", "badges-data.json"), "utf8"));
  } catch { /* 파일이 없으면 검사 안 함 */ }
  const squeeze = (s) => String(s || "").replace(/\s+/g, "");
  add(blocking, "B11", "id에 붙은 공공 배지가 다른 가게 것이다 (id를 재사용했다)",
    scope.filter((r) => {
      const b = badges[String(r.id)];
      return b && b.name && squeeze(b.name) !== squeeze(r.name);
    }).map((r) => `${r.id} ${r.region} ${r.name} ← 배지는 "${badges[String(r.id)].name}" 것`));
}

// ❌ B13. 🏛️📺 **id에 붙은 지자체 공식 영상이 다른 가게 것이다** (2026-08-04 신설 — B11과 같은 병).
//     muni-videos-data.json(지자체 공식 채널 영상, fetch-muni-youtube.mjs)도 id를 열쇠로 쓴다.
//     id가 재사용되면 시청이 만든 남의 가게 소개 영상이 새 가게에 그대로 붙는다.
//     · 잡는 법: 저장 때 적어 둔 name과 지금 상호를 대조한다 (B8·B11과 같은 방식).
//     · 고치는 법: id를 재사용하지 않는다. 해당 항목을 지우고 fetch-muni-youtube를 다시 돌린다.
{
  let muni = {};
  try {
    muni = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "server", "muni-videos-data.json"), "utf8"));
  } catch { /* 파일이 없으면 검사 안 함 */ }
  const squeeze = (s) => String(s || "").replace(/\s+/g, "");
  add(blocking, "B13", "id에 붙은 지자체 공식 영상이 다른 가게 것이다 (id를 재사용했다)",
    scope.filter((r) => {
      const m = muni[String(r.id)];
      return m && m.name && squeeze(m.name) !== squeeze(r.name);
    }).map((r) => `${r.id} ${r.region} ${r.name} ← 영상은 "${muni[String(r.id)].name}" 것`));
}

// ❌ B12. 📉 **곳 수가 갑자기 줄었다 — 옛 브랜치를 병합했을 때 나는 증상** (2026-08-04 신설).
//     2026-07-31에 다른 세션이 옛 브랜치를 배포 브랜치에 병합해 **6,383곳이 사라졌다.**
//     그때 배운 것("병합 전후로 곳 수를 세고, 줄었으면 멈춘다")이 지금까지 **문서에만** 있었다 —
//     사람이 잊으면 그대로 다시 난다. 기계가 짚어 주는 자리로 옮긴다.
//     · 잡는 법: 직전 커밋(HEAD)의 seed.js와 지금 파일의 곳 수를 견준다.
//     · 옛 브랜치는 곳 수가 1/10 이하라 병합하면 수천 곳이 한 번에 빠진다 — 문턱 50곳이면 넉넉히 걸린다.
//     · 정말 지우는 게 맞을 때(중복 정리 등)는 `ALLOW_SEED_DROP=1`로 넘긴다.
{
  const DROP_LIMIT = 50;
  const now = SEED_RESTAURANTS.filter(Boolean).length;
  let before = null;
  try {
    const { execFileSync } = await import("node:child_process");
    const prev = execFileSync("git", ["show", "HEAD:server/seed.js"], {
      cwd: path.join(__dirname, ".."), encoding: "utf8", maxBuffer: 200 * 1024 * 1024,
    });
    // seed.js는 항목마다 줄 첫머리가 "  {" 로 시작한다 — 파싱 없이 세는 값이라 근사치지만,
    // 우리가 잡으려는 것은 '수천 곳이 사라지는 사고'라 이 정밀도로 충분하다.
    before = (prev.match(/^ {2}\{/gm) || []).length;
  } catch { /* git이 없거나 얕은 체크아웃이면 검사하지 않는다 */ }
  if (before != null && !process.env.ALLOW_SEED_DROP && before - now > DROP_LIMIT) {
    add(blocking, "B12", "곳 수가 갑자기 줄었다 — 옛 브랜치를 병합했는지 확인할 것", [
      `직전 커밋 ${before.toLocaleString()}곳 → 지금 ${now.toLocaleString()}곳 (${(before - now).toLocaleString()}곳 감소)`,
      `정말 지우는 게 맞으면 ALLOW_SEED_DROP=1 을 붙여 다시 돌린다`,
    ]);
  }
  tick("B12");   // 조건이 안 맞아 add를 안 불러도 시간은 B12 몫으로 적는다
}

// W7. ⏳ 언급은 많은데 **최근 5년 글이 거의 없다** (2026-07-26 사용자 지시에서 나옴).
//     사용자 지시: "블로그 내용 5년 이상 지난 건 내용에서 빼. 언급 카운팅은 하지만,
//                  가격 등 위치는 변동이 크니."
//     → 언급 수는 그대로 세지만, 최근 글이 없다는 건 **예전에 유명했던 집**이라는 뜻이다.
//       가게가 옮겼거나 없어졌을 수 있어 사람이 한 번 봐야 한다. 등급은 건드리지 않는다.
//     ⚠️ regrade를 다시 돌려야 이 값이 채워진다(옛 blog-data.json에는 recentRatio가 없다).
{
  let store = {};
  try {
    const raw = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "server", "blog-data.json"), "utf8"));
    store = raw.byId || raw;
  } catch { /* 파일이 없으면 검사 안 함 */ }
  // ⚠️ 처음엔 "언급 100건 이상 + 최근 글 20% 이하"로 잡았는데 **0건이 나왔다.**
  //    실제로 걸러야 할 곳은 그 그물에 안 걸렸다 —
  //    가능동 은비네생고기집은 **마지막 글이 2022-07-01**인데 언급이 34건뿐이라 빠졌다.
  //    언급이 적은 집일수록 오히려 조용히 문을 닫는다. 기준을 바꾼다:
  //    **비율이 아니라 '마지막 글이 언제냐'로 본다.** 2년 넘게 새 글이 없으면 확인 대상이다.
  const CUTOFF_YEARS = 2;
  const cutoff = new Date();
  cutoff.setFullYear(cutoff.getFullYear() - CUTOFF_YEARS);
  const oldies = scope
    .map((r) => ({ r, b: store[String(r.id)] }))
    .filter(({ b }) => b && b.latestPost && new Date(b.latestPost) < cutoff)
    .sort((a, b) => String(a.b.latestPost).localeCompare(String(b.b.latestPost)))
    .map(({ r, b }) => `${r.id} ${r.region} ${r.name} — 마지막 글 ${b.latestPost} (언급 ${b.blogTotal}건, 최근 글 ${b.recentRatio}%)`);
  add(warning, "W7", `${CUTOFF_YEARS}년 넘게 새 블로그 글이 없다 (폐업·이전 확인 필요)`, oldies);
}

// W4. 소개글이 없다 → 외국인에게 줄 정보가 사실상 없는 항목.
add(warning, "W4", "소개글(summary)이 없다",
  scope.filter((r) => !r.summary).map((r) => `${r.id} ${r.region} ${r.name}`));

// W5. 영어 소개글이 없다 → 기본 언어가 영어인데 한국어만 있다.
add(warning, "W5", "영어 소개글(summaryEn)이 없다 (기본 언어가 영어다)",
  scope.filter((r) => r.summary && !r.summaryEn).map((r) => `${r.id} ${r.region} ${r.name}`));

// ── 출력 ─────────────────────────────────────────────────────────────────────

const scopeLabel = CITY ? `${CITY} ${scope.length}곳` : `전국 ${scope.length}곳`;
console.log(`\n🔍 seed 감사 — ${scopeLabel}\n`);

const show = (bucket, mark) => {
  if (!bucket.length) return;
  for (const g of bucket) {
    console.log(`${mark} [${g.code}] ${g.title} — ${g.items.length}건`);
    const list = VERBOSE ? g.items : g.items.slice(0, 8);
    list.forEach((x) => console.log(`      · ${x}`));
    if (!VERBOSE && g.items.length > list.length)
      console.log(`      … 그리고 ${g.items.length - list.length}건 더 (--verbose로 전체 보기)`);
    console.log("");
  }
};

show(blocking, "❌");
show(warning, "⚠️");

const bCount = blocking.reduce((s, g) => s + g.items.length, 0);
const wCount = warning.reduce((s, g) => s + g.items.length, 0);
const lCount = legacy.reduce((s, g) => s + g.items.length, 0);
if (!bCount) console.log("✅ 막아야 할 문제는 없습니다.\n");

// 예전 항목은 건수만 보여 준다 (--verbose면 목록까지).
if (lCount) {
  console.log(`🕐 예전 항목(id < ${RULE_SINCE_ID}, 규칙이 생기기 전에 넣은 곳) — ${lCount}건`);
  legacy.forEach((g) => console.log(`      · [${g.code}] ${g.items.length}건`));
  if (VERBOSE) legacy.forEach((g) => { console.log(`\n   [${g.code}] ${g.title}`); g.items.forEach((x) => console.log(`      · ${x}`)); });
  console.log("      → 별도 회차로 손볼 목록. 새 작업을 막지는 않는다.\n");
}

console.log(`합계 — ❌ ${bCount}건 / ⚠️ ${wCount}건 / 🕐 예전 ${lCount}건`);

// ⏱️ 어느 검사가 시간을 먹었나 — **푸시마다 보여 준다.** (위 SLOW_MS 주석 참고)
{
  const totalMs = Date.now() - T_START;
  const ranked = [...timings].sort((a, b) => b[1] - a[1]);
  const slow = ranked.filter(([, ms]) => ms >= SLOW_MS);
  const sec = (ms) => (ms / 1000).toFixed(1) + "초";

  console.log(`\n⏱️  감사에 걸린 시간 — 전체 ${sec(totalMs)}`);
  for (const [code, ms] of ranked.slice(0, 5)) {
    const pct = totalMs ? Math.round((ms / totalMs) * 100) : 0;
    const bar = "█".repeat(Math.max(1, Math.round(pct / 5)));
    console.log(`      ${code.padEnd(4)} ${sec(ms).padStart(7)}  ${String(pct).padStart(3)}%  ${bar}`);
  }

  if (slow.length) {
    console.log(`\n🐢 **검사 하나가 ${sec(SLOW_MS)}를 넘었습니다** — ${slow.map(([c, ms]) => `${c}(${sec(ms)})`).join(", ")}`);
    console.log("      데이터가 늘면서 '데이터 × 데이터' 꼴이 된 자리일 수 있습니다.");
    console.log("      큰 배열을 도는 루프 안에서 indexOf·find·filter를 부르고 있지 않은지 보세요.");
    console.log("      (2026-09-11: B9가 이 병으로 71분을 먹어 Actions 요금 $175를 태웠습니다)");
  }
}
if (bCount) {
  console.log("\n❌가 남아 있으면 화면에서 정보가 사라지거나 앱이 깨집니다. 먼저 고치세요.");
  process.exit(1);
}
