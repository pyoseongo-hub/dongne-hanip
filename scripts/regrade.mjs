// 🔴🟢⚫ 등급 자동 재분류 스크립트 (2026-07-25 신설).
//
// 새 등급 기준(server/grade-rules.js)을 실제 데이터에 대고 돌려서,
// 지금 seed.js에 박힌 등급이 맞는지 검사하고 필요하면 고쳐 준다.
//
// 무엇을 보나?
//   · 유튜브 → server/youtube-data.json (미리 받아 둔 파일. 채널 구독자 수가 들어 있다)
//   · 블로그 → 네이버 검색 API를 그 자리에서 호출 (협찬 글은 blog-ads.js가 걸러 낸다)
//
// 실행 방법:
//   보기만 (아무것도 안 고침):
//     NAVER_CLIENT_ID=.. NAVER_CLIENT_SECRET=.. node scripts/regrade.mjs
//   특정 지역만:
//     node scripts/regrade.mjs --region 의정부,신곡동,민락동(의정부)
//   실제로 seed.js의 grade를 고치기:
//     node scripts/regrade.mjs --apply
//
// ⚠️ 블로그 키가 없으면 판정이 불가능하다(유튜브만으로는 등급을 못 정함).
//    키는 Render 대시보드에 있고 GitHub Secrets에는 없다 — 자동화하려면 Secret 등록이 먼저다.
//    유튜브 데이터가 비어 있으면 레드 승격만 막히고 그린·블랙 판정은 정상 동작한다.
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SEED_RESTAURANTS } from "../server/seed.js";
import { searchBlog, naverConfigured, freshItems, parsePostDate, CONTENT_STALE_YEARS } from "../server/naver.js";
import { sponsoredRatio, splitCounts, isSponsoredPost } from "../server/blog-ads.js";
import { youtubeSignal, decideGrade, explainGrade, THRESHOLDS, nameMentions } from "../server/grade-rules.js";
import { localityWords, REGION_TREE } from "./lib/app-consts.mjs";
import { saveBlogData } from "./lib/blog-store.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SEED_FILE = path.join(__dirname, "..", "server", "seed.js");
const YT_FILE = path.join(__dirname, "..", "server", "youtube-data.json");

const args = process.argv.slice(2);
const APPLY = args.includes("--apply");
const regionArg = args.includes("--region") ? args[args.indexOf("--region") + 1] : null;
// 🌏 **시·도 하나를 통째로** (2026-08-11 신설. 사용자 지시 "서울부터").
//   서울을 --region으로 주려면 법정동 467개를 입력칸에 늘어놓아야 한다 — 못 쓴다.
//   --sido seoul 하나면 그 시·도의 동네가 전부 들어온다.
const sidoArg = args.includes("--sido") ? args[args.indexOf("--sido") + 1] : null;
let regions = regionArg ? regionArg.split(",").map((s) => s.trim()) : null;
if (sidoArg) {
  const prov = REGION_TREE.find((p) => p.key === sidoArg);
  if (!prov) { console.error(`❌ --sido "${sidoArg}"를 REGION_TREE에서 못 찾았습니다.`); process.exit(1); }
  const fromSido = prov.districts.flatMap((d) => d.dongs || []);
  regions = regions ? regions.filter((x) => fromSido.includes(x)) : fromSido;
  console.log(`🌏 ${prov.name} — 동네 ${regions.length}개를 대상으로 잡습니다.`);
}
// --city 의정부 : 블로그 검색어를 "의정부 {상호}"로 통일한다 (동 이름은 빼고).
// 이유는 아래 query 만드는 곳의 주석 참고 — 낱말을 더할수록 결과가 줄어들어 가게마다 기준이 달라진다.
const CITY = args.includes("--city") ? args[args.indexOf("--city") + 1] : null;

// 🏙️ **동 이름이 아니라 시 이름으로 검색해야 하는 도시들** (2026-07-26 신설).
//
//   왜 필요한가 — 오늘 실제로 데인 일:
//     `--city 의정부`로 131곳을 잘 재 놨는데, 그 뒤 **전국 실행을 --city 없이** 돌렸더니
//     같은 가게를 "용현동 대박골"처럼 동 이름으로 다시 재면서 **좋은 수치를 덮어썼다.**
//     그때그집 1,873건 → 113건, 은비네생고기집 34건 → 0건. 등급 기준이 통째로 흔들린다.
//
//   왜 도시마다 다른가 — 사람들이 블로그에 실제로 쓰는 말이 다르기 때문이다:
//     · 서울은 **동**으로 쓴다 — "성수동 맛집", "연남동 카페". 동 이름이 맞다.
//     · 의정부 같은 위성도시는 **시**로 쓴다 — "의정부 맛집". 동을 넣으면 결과가 확 준다.
//   그래서 규칙 하나로 자동 판별하지 않는다. **확인한 도시만 여기 적는다.**
//   새 도시를 채울 때 "○○동 상호"로 검색해 결과가 눈에 띄게 적으면 여기에 추가할 것.
const CITY_AS_QUERY = {
  의정부시: "의정부",
  // 수원시(2026-07-27 추가). 법정동 56곳을 등록하면서 같이 넣었다.
  //   수원의 법정동에는 **블로그에 아무도 안 쓰는 이름이 섞여 있다** — 통닭거리가 있는
  //   "남수동", 팔달문 앞 "팔달로1가", 매산로1~3가가 그렇다. 사람들은 전부 "수원 통닭"
  //   "행궁동"이라고 쓴다. 이걸 동 이름으로 재면 진미통닭 같은 곳이 0건 언저리로 떨어져
  //   등급이 통째로 무너진다 — 의정부에서 그때그집 1,873건 → 113건으로 겪은 그 사고다.
  수원시: "수원",
};
// 동 이름 → 그 도시의 검색어. REGION_TREE에서 만들어 둔다.
const dongToCityQuery = new Map();
{
  for (const prov of REGION_TREE) {
    for (const d of prov.districts || []) {
      const q = CITY_AS_QUERY[d.name];
      if (!q) continue;
      for (const dong of d.dongs || []) dongToCityQuery.set(dong, q);
    }
  }
}

// 🗑️ 카카오(다음)는 **블로그 서비스가 없어졌다.** 2026-08-01에 코드에서 통째로 걷어냈다.
//    블로그 언급은 네이버 하나로 센다 — NAVER_CLIENT_ID·NAVER_CLIENT_SECRET 두 개면 된다.
// 📦 --from-store 는 저장된 수치로만 다시 매기므로 **키가 없어도 된다** (2026-10-10).
//    (플래그는 아래에서 FROM_STORE 로 한 번 더 읽는다 — 이 검사가 그보다 앞에 있어서 여기선 args 로 본다)
if (!naverConfigured() && !args.includes("--from-store")) {
  console.error("❌ 블로그 검색 키가 없습니다. NAVER_CLIENT_ID 와 NAVER_CLIENT_SECRET 를 넣어 주세요.");
  console.error("   등급의 그린·블랙은 블로그 언급 수가 유일한 기준이라 이게 없으면 판정할 수 없습니다.");
  process.exit(1);
}

let ytData = {};
try { ytData = JSON.parse(fs.readFileSync(YT_FILE, "utf8")); } catch {}

const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
// 속도 제한(429)처럼 '잠깐 뒤면 되는' 실패는 쉬었다 다시 부른다. 세 번까지.
async function withRetry(fn, label, tries = 3) {
  let wait = 600;
  for (let i = 1; ; i++) {
    try { return await fn(); } catch (e) {
      if (i >= tries) throw e;
      console.error(`  [재시도 ${i}/${tries - 1}] ${label}: ${e.message.slice(0, 60)}`);
      await sleep(wait);
      wait *= 3;
    }
  }
}

// 센 블로그 수치를 담아 둘 곳. 기존 파일이 있으면 이어서 채운다 (지역별로 나눠 돌려도
// 앞서 센 다른 지역이 지워지지 않게). 마지막에 server/blog-data.json으로 저장한다.
const BLOG_FILE = path.join(__dirname, "..", "server", "blog-data.json");
let blogData = {};
try { blogData = JSON.parse(fs.readFileSync(BLOG_FILE, "utf8")); } catch {}
// 날짜는 "언제 센 수치인지" 표시용. 스크립트 시작 시각으로 한 번만 찍는다.
const TODAY = new Date().toISOString().slice(0, 10);

// 🎫 **등급으로 고르기** (2026-08-07 신설. 사용자 지적: "블로그 카드가 비어 있다, 레드부터").
//   블로그 카드(posts)는 이 스크립트만 채운다 — 발굴은 안 채운다.
//   그래서 발굴만 돌린 곳은 상세 화면 '블로그 후기'가 '더 보기' 단추 하나로 비어 보인다.
//   레드 635곳 중 548곳이 그 상태였다. 곳당 1회라 레드만 돌리면 550회면 끝난다.
//   예: node scripts/regrade.mjs --grade red --apply
const gradeArg = args.includes("--grade") ? args[args.indexOf("--grade") + 1] : null;
const grades = gradeArg ? gradeArg.split(",").map((s) => s.trim()) : null;

// 🔁 **이미 잰 곳은 건너뛴다** (2026-08-11 신설).
//   서울 18,999곳 중 9,246곳은 이미 재 놨다. 그걸 다시 재면 **곳당 2회 × 9,246 = 18,500회**를
//   아무것도 안 바뀌는 데 쓴다 — 하루 한도의 대부분이다. 안 본 9,753곳만 보면 하루에 끝난다.
const skipMeasured = args.includes("--skip-measured");

// ⛔ **한 회차에 몇 곳까지** (2026-08-11 신설).
//   곳당 2회다. 한도(25,000)를 넘기면 남은 곳이 전부 "검색 실패"로 떨어지고,
//   아래 한도 검사가 회차를 통째로 버린다. 서울은 한 번에 다 못 돈다 —
//   그래서 **한도에 맞춰 잘라 돌고, 다음 날 이어 간다.** 건너뛰기가 있으니 이어붙기가 된다.
const limitArg = Number(args.includes("--limit") ? args[args.indexOf("--limit") + 1] : 0) || 0;

// 📦 **저장된 수치로만 다시 매긴다 — 네이버를 한 번도 안 부른다** (2026-10-10 신설).
//
//   왜 필요했나 — 「언급 16,892건인데 블랙」인 곳이 **1,369곳** 있었다. 규칙상 100건만
//   넘으면 그린인데도 그렇다. 수치는 blog-data.json 에 멀쩡히 저장돼 있었고, **등급만
//   안 써진 것**이었다. 두 가지가 맞물린 결과다:
//     · 맛보기 회차(--apply 없이)도 수치 파일은 **항상** 저장한다(아래 📦 주석).
//       그때 `at` 날짜 도장이 찍힌다.
//     · 그 다음부터 `--skip-measured` 가 **날짜가 있으면 건너뛴다.**
//       → 맛보기로 잰 곳은 등급이 영영 안 써진 채 블랙으로 남는다.
//   CLAUDE.md 가 시키는 안전 절차("apply 를 끈 채로 먼저 돌려 보고")가 바로 이 덫을 만들었다.
//
//   이 모드는 이미 가진 숫자로 **판정만 다시** 한다. 호출 0회, 몇 초면 끝난다.
//   측정값(blog-data)은 **한 글자도 안 건드린다** — 그래서 `at` 날짜도 안 바뀐다.
const FROM_STORE = args.includes("--from-store");

// 🔁 **가장 오래 안 잰 곳부터 본다** (2026-11-05 신설. 사장님 지시: 골드·레드를 계속 재검).
//
//   왜 필요했나 — 식당은 **폐업·이전한다.** 골드·레드는 손님에게 가장 세게 권하는
//   등급이라 틀리면 가장 아프다. 그래서 주기적으로 다시 재야 하는데, 그때
//   `--skip-measured` 는 **쓸 수가 없다** — 그건 "한 번이라도 잰 곳"을 건너뛰므로
//   재검용으로 걸면 **첫날 한 바퀴 돌고 그 다음부터 아무것도 안 한다.**
//   필요한 건 "건너뛰기"가 아니라 **순서**다: 가장 묵은 것부터.
//
//   한 번도 안 잰 곳(`at` 없음)을 맨 앞에 둔다 — 모르는 것이 오래된 것보다 급하다.
const OLDEST_FIRST = args.includes("--oldest-first");

let targets = SEED_RESTAURANTS
  .filter(Boolean)
  .filter((r) => !regions || regions.includes(r.region))
  .filter((r) => !grades || grades.includes(r.grade || "none"));
const beforeSkip = targets.length;
if (skipMeasured) targets = targets.filter((r) => !blogData[String(r.id)]?.at);
const afterSkip = targets.length;
// ⚠️ **자르기 전에** 줄을 세워야 한다 — 뒤에 자르면 순서가 뜻이 없다.
if (OLDEST_FIRST) {
  targets = targets.slice().sort((a, b) => {
    const A = blogData[String(a.id)]?.at || ""; // 안 잰 곳("")이 맨 앞으로 간다
    const B = blogData[String(b.id)]?.at || "";
    return A < B ? -1 : A > B ? 1 : 0;
  });
}
if (limitArg && targets.length > limitArg) targets = targets.slice(0, limitArg);
console.log(`대상 ${targets.length}곳` +
  (skipMeasured ? ` (전체 ${beforeSkip}곳 중 이미 잰 ${beforeSkip - afterSkip}곳 건너뜀)` : "") +
  (OLDEST_FIRST ? " · 가장 오래 안 잰 곳부터" : "") +
  (limitArg && afterSkip > limitArg ? ` · 이번 회차는 ${limitArg}곳까지, 남은 ${afterSkip - limitArg}곳은 다음에` : "") +
  ` / 문턱값 ${JSON.stringify(THRESHOLDS)}\n`);
console.log(FROM_STORE
  ? `   📦 저장된 수치로만 다시 매깁니다 — 네이버 호출 0회, 측정값은 안 건드립니다\n`
  : `   예상 네이버 호출 약 ${(targets.length * 2).toLocaleString()}회 (곳당 2회)\n`);

const changes = [];
const undecided = [];
// ⏳ 언급은 많은데 최근 글이 거의 없는 곳 — 폐업·쇠락일 수 있어 사람이 봐야 한다.
const stale = [];
// 🔢 언급 수를 믿을 수 없는 곳 — 상호가 흔한 낱말이라 검색이 엉뚱한 글까지 센 경우.
const unreliable = [];
// 🛡️ 아직 정확검색으로 다시 세지 않아 **레드를 그대로 둔** 곳 (아래 판정 고리 참고).
const unverifiedRedHeld = [];

// 🚨 **한도를 다 쓴 채로 계속 도는 것을 막는다** (2026-08-07에 당했다).
//
//   그날 07:09~07:56 UTC 회차는 **47분을 다 돌고 "성공"으로 끝났는데 바뀐 값이 하나도 없었다.**
//   송파 가게가 줄줄이 "블로그 검색 실패"로 찍혔다 — 네이버 하루 한도(25,000회)를
//   앞선 작업들이 이미 다 쓴 상태였다. 실패는 그냥 '판정 불가'로 쌓이기만 해서
//   **로그를 한 줄 한 줄 읽기 전에는 아무도 몰랐다.** 커밋까지 남아서 겉보기엔 일한 것 같다.
//
//   이게 CLAUDE.md가 말하는 "잡은 success인데 저장은 0건"의 정확한 모습이다.
//   → 연속 실패가 이 수를 넘으면 **그 자리에서 멈추고 실패로 끝낸다.** 저장도 커밋도 안 한다.
//   ⚠️ 캐시에 걸린 곳은 호출 자체를 안 하므로 이 셈에 들어오지 않는다 —
//      즉 이 연속 실패는 '진짜로 부른 것이 연달아 실패했다'는 뜻이다.
const FAIL_STREAK_LIMIT = 30;
let failStreak = 0;
let attempted = 0;
let failed = 0;

// 💾 **중간중간 저장한다** (2026-08-11에 계산으로 잡았다).
//
//   앞 회차 실측이 **곳당 3.6초**였다. 서울 남은 6,753곳이면 **6.75시간**이다 —
//   GitHub Actions는 job 하나를 **6시간**에서 끊는다. 그런데 저장 지점이 맨 끝 한 번뿐이라,
//   6시간째에 잘리면 **그때까지 잰 6천 곳이 통째로 사라진다.** 네이버 한도까지 같이 날아간다.
//   (한도 소진으로 멈출 때는 저장하게 이미 고쳐 뒀는데, **시간 초과는 그 길로 안 온다** —
//    프로세스가 그냥 죽는다. 두 가지를 따로 막아야 한다.)
//
//   그래서 ① 200곳마다 저장하고 ② 시간 예산을 넘기면 스스로 곱게 끝낸다.
//   남은 곳은 --skip-measured가 있으니 다음 회차가 그대로 이어받는다.
const SAVE_EVERY = 200;
const MAX_MINUTES = Number(args.includes("--max-minutes") ? args[args.indexOf("--max-minutes") + 1] : 0) || 320;
const startedAt = Date.now();
let sinceSave = 0;
let stoppedEarly = null;

// 🏃 **한 곳을 처리하는 일** — 아래 작업자 여러 개가 이걸 동시에 돌린다.
//   예전에는 이 내용이 for 문 안에 그대로 있었다. 바꾼 이유는 바로 아래 🚄 주석에.
//   ⚠️ 예전의 `continue`는 여기서 `return`이다 (그 곳 하나를 건너뛴다는 뜻은 같다).
async function processOne(r) {
  // 📦 저장된 수치로만 다시 매기는 길 (--from-store). 네트워크를 안 탄다.
  if (FROM_STORE) {
    const b = blogData[String(r.id)];
    if (!b || typeof b.blogTotal !== "number") { undecided.push({ r, why: "저장된 수치 없음" }); return; }
    // 못 믿는 수치는 그대로 둔다 — 아래 본문의 countUnreliable 과 같은 판단이다.
    if (b.unreliable) { unreliable.push({ r, blogTotal: b.blogTotal, nameHitRatio: b.nameHitRatio ?? null, specificity: b.specificity ?? null }); return; }
    if (r.gradeLocked) return;                       // 🔒 사용자가 직접 정한 등급은 안 건드린다
    const sigS = youtubeSignal(ytData[r.id], undefined, r.name, localityWords(r.region));
    const exS = typeof b.exactRegion === "number" ? b.exactRegion : null;
    const inputS = { blogOrganic: b.blogOrganic ?? b.blogTotal, blogTotal: b.blogTotal, yt: sigS,
      redExempt: r.redExempt, ytVerified: r.ytVerified, blogExact: exS, awards: r.awards };
    let nextS = decideGrade(inputS);
    // 🛡️ 본문과 같은 규칙 — 아직 정확검색으로 안 센 레드는 내리지 않는다.
    if (r.grade === "red" && exS === null && nextS !== "red" && nextS !== "gold") {
      unverifiedRedHeld.push({ r, would: nextS });
      nextS = "red";
    }
    if (nextS === null) { undecided.push({ r, why: "블로그 수치 없음" }); return; }
    const sameS = (r.grade || undefined) === (nextS || undefined);
    if (!sameS) {
      console.log(`→ ${r.region} ${r.name}: ${r.grade || "수집중"} ⇒ ${nextS || "수집중"}  |  ${explainGrade(nextS, inputS)}`);
      changes.push({ id: r.id, name: r.name, region: r.region, from: r.grade, to: nextS });
    }
    return;
  }

  // 🔎 검색어 만들기 (2026-07-26 두 번 고침 — 첫 수정이 왜 안 통했는지 함께 남긴다).
  //
  //   1차 시도: region의 괄호를 떼고 "의정부 용현동 하정식당"으로 검색 → **결과가 그대로 6건**이었다.
  //             네이버 블로그 검색은 낱말을 AND로 묶기 때문에 **낱말을 더할수록 결과가 줄어든다.**
  //             괄호가 문제가 아니라 **동 이름을 넣은 것 자체**가 결과를 깎고 있었다.
  //   2차(현재): `--city 의정부`를 주면 동은 빼고 **"시 이름 + 상호"**로만 검색한다.
  //             사람들이 블로그에 실제로 쓰는 말투("의정부 맛집 하정식당")와 같아서 수치가 고르게 나온다.
  //             --city를 안 주면 예전처럼 region을 쓰되 괄호만 떼고 쓴다.
  //   3차(2026-07-26): --city를 안 줘도 **그 동네가 속한 도시를 알면 시 이름으로** 검색한다.
  //             전국 실행이 의정부 수치를 동 이름으로 덮어써 버린 사고를 구조적으로 막는다.
  //             CITY_AS_QUERY에 없는 도시는 예전대로 동 이름을 쓴다(서울이 그 쪽이 맞다).
  //   4차(2026-08-02): 법정동의 **"N가"를 떼고** 검색한다 — "동소문동5가"·"당산동3가"라고
  //             블로그에 쓰는 사람은 없다. 성북구를 법정동 그대로 재봤더니 검색이 0건 근처로
  //             나와 **1,018곳 중 818곳(80%)이 '못 믿음'**으로 찍혔다. 측정이 사람들의 실제
  //             말("동소문동"·"당산동"·"종로")과 맞아야 수치가 의미가 있다.
  //             여의도동→여의도 칩 사고(지금-상태 §5)와 같은 종류의 문제다.
  const bareRegion = r.region.replace(/\(.*?\)/g, "").replace(/\d+가$/, "").trim();
  const query = `${CITY || dongToCityQuery.get(r.region) || bareRegion} ${r.name}`;
  let naver = null;
  // 네이버는 짧은 시간에 많이 부르면 HTTP 429(속도 제한)를 낸다. 2026-07-26 첫 실행에서
  // 왕가네숯불구이 한 곳이 이걸로 통째로 빠졌다 — 한 곳이라도 빠지면 등급이 비는 셈이라
  // 잠깐 쉬었다 다시 부른다 (0.6초 → 1.8초 → 5.4초). 캐시에 걸리면 어차피 호출도 안 한다.
  // 💸 **두 번을 동시에 부른다** (2026-08-12).
  //
  //   곳당 네이버를 두 번 부른다 — ① 지역+상호 ② 상호만(특이도). ②는 ①의 결과가 필요 없다
  //   (필요한 건 나눗셈뿐). 그런데도 줄줄이 기다리고 있어서 동시에 부르게 바꿨다.
  //
  //   🚨 **그런데 재 보니 빨라지지 않았다.** 값을 반으로 줄일 거라고 했는데 사실이 아니었다:
  //        3,000곳 · 곳당 2.61초   (고치기 전)
  //        5,794곳 · 곳당 3.33초   (고치기 전)
  //          959곳 · 곳당 3.53초   (고친 뒤)  ← 오히려 느리다
  //      회차마다 네이버 응답 시간이 들쭉날쭉해서 이 정도 차이는 그 안에 묻힌다.
  //      **곳 하나를 빠르게 하는 길로는 값이 안 줄어든다** — 이 코드를 다시 손볼 사람은
  //      여기서 시간을 쓰지 말 것. 줄이려면 **여러 곳을 동시에 도는 것**(작업자 여러 개)이어야 한다.
  //      바꾼 것 자체는 그대로 둔다 — 틀리지 않았고, 호출 수가 같으니 느려질 이유도 없다.
  //
  //   ⚠️ ②를 먼저 띄워 놓고 나중에 기다리므로, **여기서 바로 .catch를 달아 둔다.**
  //      안 달면 아래에서 일찍 continue 할 때 처리 안 된 거부로 남아 프로세스가 시끄러워진다.
  const onlyPromise = naverConfigured()
    ? withRetry(() => searchBlog(r.name, 1), `상호만: ${r.name}`).catch(() => null)
    : Promise.resolve(null);
  try {
    if (naverConfigured()) naver = await withRetry(() => searchBlog(query, 25), query);
  } catch (e) { console.error(`  [네이버 실패] ${query}: ${e.message}`); }

  if (!naver) {
    undecided.push({ r, why: "블로그 검색 실패" });
    attempted++; failed++; failStreak++;
    if (failStreak >= FAIL_STREAK_LIMIT) {
      console.error(`\n❌ 네이버 검색이 ${failStreak}번 **연속으로** 실패했습니다 — 여기서 멈춥니다.`);
      console.error(`   거의 틀림없이 하루 한도(25,000회)를 다 쓴 것입니다.`);
      console.error(`   한도는 **매일 15:00 UTC(00:00 KST)**에 초기화됩니다. 그 뒤에 다시 돌리세요.`);
      console.error(`   (여기서 멈추지 않으면 몇십 분을 더 돌고도 바뀐 값 없이 '성공'으로 끝납니다 —`);
      console.error(`    2026-08-07에 47분을 그렇게 버렸습니다.)`);
      // 💾 **그때까지 잰 것은 저장한다** (2026-08-11에 고쳤다).
      //   예전 판은 통째로 버렸다. 실패한 곳은 애초에 blogData에 안 들어가므로
      //   남는 건 **한도가 떨어지기 전에 제대로 잰 값들**이다 — 그걸 버릴 이유가 없다.
      //   서울처럼 여러 날에 걸쳐 이어 도는 일에서는 버리는 쪽이 훨씬 위험하다.
      saveBlogData(BLOG_FILE, blogData);   // ⚠️ 들여쓰기가 다르면 파일 전체가 다시 쓰인다 — 반드시 이 함수로
      console.error(`\n💾 여기까지 잰 ${Object.keys(blogData).length}곳은 저장했습니다 — 다음 회차가 이어받습니다.`);
      console.error(`   (등급 반영은 하지 않습니다. --skip-measured로 다시 돌리면 남은 곳만 봅니다)`);
      process.exit(1);
    }
    return;
  }
  attempted++; failStreak = 0;

  const blogTotal = naver.total;
  const sample = naver.items;
  const ratio = sponsoredRatio(sample);
  const { organic, sponsored } = splitCounts(blogTotal, ratio);

  // ⏳ **글이 아직 살아 있나** (2026-07-26 사용자 지시로 추가).
  //   사용자 지시: "블로그 내용 5년 이상 지난 건 내용에서 빼. 언급 카운팅은 하지만."
  //   → **언급 수(blogTotal)는 손대지 않는다.** 오래도록 회자되는 것 자체가 근거다.
  //     대신 표본 25개 중 최근 5년 글이 몇 개인지를 따로 적어 둔다.
  //   왜 쓸모 있나: 언급은 수천 건인데 최근 글이 거의 없으면 **예전에 유명했던 곳**이다.
  //   가게가 예전 같지 않거나 이미 없어졌을 수 있어 사람이 한 번 봐야 한다.
  //   ⚠️ 이 값으로 등급을 자동으로 깎지는 않는다 — 그건 사용자가 정할 일이다.
  const fresh = freshItems(sample);
  const dates = sample.map((it) => parsePostDate(it.date)).filter(Boolean).sort((a, b) => b - a);
  const recentRatio = sample.length ? Math.round((fresh.length / sample.length) * 100) : null;
  const latestPost = dates.length ? dates[0].toISOString().slice(0, 10) : null;

  // 🔢 **이 수치가 정말 이 가게 이야기인가** (2026-07-27 신설. 수원에서 걸렸다).
  //
  //   네이버 블로그 검색은 낱말을 AND로 묶을 뿐 **상호를 한 덩어리로 보지 않는다.**
  //   그래서 상호가 흔한 낱말의 조합이면 언급 수가 통째로 뻥튀김된다. 실측:
  //     · 권선동 "수원식당"      → 917,328건  (사실은 '수원'과 '식당'이 든 글 수)
  //     · 권선동 "고기가득김치찜" → 727,561건
  //     · 팔달로2가 "행궁맛집"    → 105,378건
  //   그대로 두면 **이 세 곳이 진미통닭(29,140건)보다 유명한 집**이 된다. 등급이 무너지고,
  //   무엇보다 손님 화면에 틀린 숫자가 박힌다.
  //
  //   막는 법은 간단하다 — 표본 25개를 열어 **제목·본문에 상호가 실제로 나오는지** 센다.
  //   진짜 그 가게 글이면 상호가 그대로 적혀 있다. 흔한 낱말이면 거의 안 나온다.
  //   ⚠️ 숫자를 고쳐 적지 않는다. **못 믿겠다고 표시할 뿐이다** —
  //      CLAUDE.md: "숫자가 엇갈리면 숫자를 적지 않는다. 빈 칸이 틀린 정보보다 낫다."
  //   ⚠️ 띄어쓰기를 **지워서** 비교하면 안 된다 (첫 판에 이걸로 헛짚었다).
  //      "수원식당"에서 공백을 지우면 "수원 식당 추천"이라는 흔한 글까지 맞다고 나와
  //      40%가 찍혔다 — 정작 가장 부풀려진 곳을 놓친 것이다.
  //      상호에 **없는** 자리에 공백이 끼면 다른 말이다. 상호에 **있는** 공백은 붙여 써도 같은 말이다.
  //      그래서 상호의 공백 자리만 `\s*`로 풀고, 나머지는 붙어 있어야 맞다고 본다.
  //   ⚠️ **여러 낱말짜리 상호는 붙어 있을 때만 세면 안 된다** (2026-07-27 두 번째 수정).
  //      블로그는 "지동순대타운에 있는 장금이네"처럼 사이에 말을 끼워 쓴다. 붙은 형태만
  //      인정했더니 장금이네가 8%로 나와 **멀쩡한 가게가 '못 믿음'으로 걸렸다**(30곳).
  //      → 상호 전체가 붙어 나오거나, **네 글자 이상인 낱말 하나가 나오면** 인정한다.
  //        네 글자면 한국어에서 충분히 특이하다("장금이네"·"헤올커피로스터즈").
  //        세 글자 이하 낱말("수원"·"카페"·"영통")로는 인정하지 않는다 — 그게 뻥튀김의 원인이다.
  // 🔤 NFC 정규화도 같이 한다 (2026-08-02) — 유튜브 쪽에서 자모 분해형(NFD) 제목이
  //    비교를 통째로 빗나가게 한 것을 발견했다. 네이버도 같은 위험이 있어 미리 맞춘다.
  const clean = (s) => String(s || "").normalize("NFC").replace(/<[^>]*>/g, " ").toLowerCase();
  // 🧭 **잣대는 grade-rules 의 nameMentions 하나다** (2026-10-26에 여기서 그리로 옮겼다).
  //    글자 그대로 옮긴 것이라 판정은 **하나도 안 바뀐다.** 옮긴 이유는 화면(server/index.js)이
  //    같은 잣대를 써야 하기 때문이다 — 복사해 두면 한쪽만 고쳐진다(W14에서 막 데였다).
  const mentionsName = (it) => nameMentions(`${it.title} ${it.description}`, r.name);
  const nameHits = sample.filter(mentionsName).length;
  const nameHitRatio = sample.length ? Math.round((nameHits / sample.length) * 100) : null;
  // 표본이 너무 적으면 판단하지 않는다(=믿을 수 없다고 단정하지 않는다).
  //   ① 표본에 상호가 30%도 안 나오면 그 수치는 이 가게 이야기가 아니다.
  //   ② **5만 건이 넘는데 표본이 완벽하지 않으면**도 못 믿는다. 5만 건은 전국구 유명세인데
  //      동네 가게가 그 숫자를 받았다면 낱말이 흔해서일 확률이 훨씬 높다. 실측:
  //        매일김치담그는집 120,939건(72%) · 행궁맛집 105,378건(52%) · 100년한우 57,432건(84%)
  //      비교 — 진짜로 유명한 진미통닭은 29,140건에 표본 100%다. 진짜는 표본이 깨끗하다.
  //   ③ **두 글자짜리 상호에 큰 숫자**도 못 믿는다 (2026-07-27 추가로 막은 구멍).
  //      ①②로는 신동 "반월" 61,066건이 표본 100%로 통과했다 — 반월호수·반월당 글까지
  //      다 세어진 값인데, 상호가 짧으니 표본 어디에나 그 두 글자가 들어 있어서다.
  //      **표본 검사로는 영원히 못 잡는 종류**라 길이로 자른다: 두 글자 이하 상호가
  //      5,000건을 넘으면 그건 가게 이야기가 아니라 그 낱말 이야기다.
  //      ⚠️ 세 글자(가보정 21,629건)는 자르지 않는다 — 실제로 그 가게 글이었다.
  // 🔑 **특이도 — 상호가 그 가게만 가리키는 말인가** (2026-07-28 신설. 이게 본 검사다).
  //
  //   위 ①~③(표본에 상호가 나오나)은 **흔한 낱말 앞에서 무력하다.** "마카롱"으로 검색하면
  //   마카롱 글이 100% 나오니 표본은 완벽해 보인다. 길이·크기로 자르는 건 임시방편이었고,
  //   실제로 "나이스"(37,036건)·"오사카"(34,768건)·"먹을터"(38,808건)가 그대로 통과했다.
  //
  //   재는 방법을 바꾼다 — **발굴 스크립트가 이미 쓰던 방식**을 여기에도 넣는다:
  //     특이도 = (시 + 상호) 검색 결과 ÷ (상호만) 검색 결과
  //     · 특이한 상호(진미통닭): 그 가게가 수원에만 있으니 두 수가 비슷 → 1에 가깝다
  //     · 흔한 낱말(나이스): 전국 글이 압도적으로 많다 → 0에 가깝다
  //   호출이 한 곳당 한 번 늘지만, 이걸 안 재면 등급이 통째로 흔들린다.
  //   위에서 이미 띄워 둔 호출을 여기서 받는다(동시 호출 — 위 💸 주석 참고).
  let specificity = null;
  const only = await onlyPromise;
  if (only && only.total > 0) specificity = blogTotal / only.total;

  //   ④⑤ **길이와 크기로 한 번 더 자른다** (특이도를 못 잰 경우의 받침이기도 하다).
  //      ①~③으로도 이런 것들이 통과했다 — 전부 세 글자짜리 흔한 낱말이다:
  //        매교동 "오렌지" 124,211건 · 송죽동 "스타트" 115,739건 · 북수동 "사계절" 77,004건
  //        팔달로3가 "마카롱" 58,949건 (표본에 상호가 100% 나온다 — 마카롱 글이니 당연하다)
  //      표본 검사는 이런 이름 앞에서 무력하다. **짧은 이름 + 큰 숫자**로 자른다.
  //      · 넉 자 이하가 5만 건을 넘으면 못 믿는다 → 진미통닭(4자, 29,140)은 통과, 마카롱은 걸린다.
  //      · **한 도시에서 10만 건은 가게 이야기가 아니다** → 수원에서 가장 유명한 진미통닭이
  //        29,140건이다. 그 세 배를 넘는 숫자는 낱말 때문이라고 보는 게 맞다.
  //      ⚠️ 문턱은 수원 1,727곳 실측으로 잡았다. 다른 도시에서 다시 볼 것.
  const bareName = r.name.replace(/\s/g, "");
  const countUnreliable =
    // 🔑 특이도가 낮으면 그 숫자는 가게 이야기가 아니다 (문턱 0.05는 발굴 스크립트와 같은 값)
    (specificity !== null && specificity < 0.05)
    // 🚨 **특이도가 1을 넘으면 그 숫자는 아예 말이 안 된다** (2026-07-28 서울 종로구에서 발견).
    //
    //   특이도 = (지역 + 상호) ÷ (상호만) 이다. 검색어에 낱말을 **더했는데 결과가 늘어날 수는
    //   없다** — AND로 묶인다면. 그런데 종로구에서 이런 것들이 나왔다:
    //     · 익선당  "종로구 익선당" 129,642건 ↔ "익선당" 232건   → 559배
    //     · 샌드윕  "종로구 샌드윕"  44,814건 ↔ "샌드윕"  119건   → 377배
    //   네이버가 이런 검색어를 AND가 아니라 **OR로 펼쳐** 세기 때문이다. 그래서 이 숫자는
    //   그 가게 이야기가 아니라 **"종로구"라는 낱말 이야기**다.
    //
    //   ⚠️ 아래 0.05 검사로는 절대 못 잡는다. 방향이 반대라서 오히려 **특이도가 가장 높은
    //      곳**으로 보여 순위 맨 위에 오른다. 종로구 후보 1,297곳 중 **154곳(12%)**이 이 꼴이었고,
    //      그대로 뒀으면 언급 수가 부풀려진 곳들이 통째로 그린·레드를 받았을 것이다.
    //   문턱을 1.5로 둔 것은 네이버 total이 어림수라 1 언저리는 흔들리기 때문이다.
    || (specificity !== null && specificity > 1.5)
    || (sample.length >= 10 && nameHitRatio !== null
      && (nameHitRatio < 30
        || (blogTotal >= 50000 && nameHitRatio < 95)
        || (bareName.length <= 2 && blogTotal >= 5000)
        || (bareName.length <= 4 && blogTotal >= 50000)
        || blogTotal >= 100000));

  // 📦 센 김에 server/blog-data.json에도 저장한다 (2026-07-26 신설).
  //    서버가 손님이 올 때마다 네이버를 다시 부르지 않게 하려는 것 — 자세한 이유는
  //    server/blog-store.js 맨 위 주석 참고. 등급이 잠긴 곳도 화면에는 수치가 필요하므로
  //    gradeLocked 건너뛰기보다 **먼저** 저장한다.
  // 📝 **'상호+지역이 확인된 글'만 골라 링크로 저장한다** (2026-08-02 신설, 08-03 지역 검사 추가).
  //   그동안 앱의 "블로그 후기"는 검색어를 네이버에 던지는 링크뿐이었다. 네이버가 낱말을
  //   쪼개(OR) 남의 가게 글을 보여줬다 — 가능동 화로구이 고기명가에서 광주·수원 글이 떴다.
  //   표본 25건 중에서 ① 제목·본문에 상호가 실제로 나오고(mentionsName — 언급 수 검사와
  //   같은 잣대) ② **제목·본문에 지역(동·구·시)도 나오고** — 상호만 보면 부산의 동명이인
  //   가게나 같은 브랜드 다른 지점 글이 낀다(사용자 지시 2026-08-03: "잘못된 가게 링크 없게").
  //   유튜브 titleMentions가 지역을 요구하는 것과 같은 잣대다.
  //   ③ 협찬 표시가 없고(isSponsoredPost — 초심 1번: 광고를 걸러낸 언급만이 무기다)
  //   ④ 수치를 못 믿는 곳(countUnreliable)이 아닐 때만, 최신순 5건을 골라 담는다.
  //   서버가 이걸 sources(type: "blog")로 내려보내 카드식 링크로 뜬다. 없으면 안 뜬다 —
  //   빈 칸이 틀린 정보보다 낫다.
  const localityFlat = localityWords(r.region).map((w) => String(w).normalize("NFC").toLowerCase().replace(/\s+/g, ""));
  const mentionsLocality = (it) => {
    const flat = clean(`${it.title} ${it.description}`).replace(/\s+/g, "");
    return localityFlat.some((w) => w && flat.includes(w));
  };
  const posts = countUnreliable
    ? []
    : sample
        .filter(mentionsName)
        .filter(mentionsLocality)
        .filter((it) => !isSponsoredPost(it))
        .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))
        .slice(0, 5)
        .map((it) => ({ title: it.title, link: it.link, date: it.date || null, blogger: it.blogger || null }));

  // 🔎 **정확검색 재검증 값은 덮어쓰지 않는다** (2026-08-04).
  //    exact/exactRegion은 verify-blog-counts.mjs가 곳당 2회를 따로 써서 잰 값이다.
  //    여기서 항목을 통째로 새로 만들면 그게 **말없이 사라지고**, 다음 regrade에서
  //    골드·블로그레드가 통째로 강등된다 — 화면은 멀쩡해 보여서 아무도 모른다.
  const keepExact = (() => {
    const p = blogData[r.id] || {};
    const out = {};
    for (const k of ["exact", "exactRegion", "exactCore", "exactAt", "exactSample", "countUnusable"]) {
      if (p[k] !== undefined) out[k] = p[k];
    }
    return out;
  })();

  blogData[r.id] = {
    ...keepExact,
    blogTotal, blogOrganic: organic, blogSponsored: sponsored, at: TODAY,
    // 표본 기준 '최근 5년 글 비율'과 가장 최근 글 날짜. 등급에는 안 쓰고 사람이 보라고 남긴다.
    sampleSize: sample.length, recentRatio, latestPost,
    // 표본에서 상호가 실제로 나온 비율. 낮으면 언급 수를 못 믿는다는 뜻이다(위 주석 참고).
    nameHitRatio,
    // 특이도 = (시+상호) ÷ (상호만). 1에 가까우면 그 가게만 가리키는 말, 0에 가까우면 흔한 낱말.
    ...(specificity !== null ? { specificity: Number(specificity.toFixed(4)) } : {}),
    ...(countUnreliable ? { unreliable: true } : {}),
    // 상호가 확인된 비협찬 글 링크 (위 주석 참고). 화면 "블로그 후기" 카드가 이걸 쓴다.
    ...(posts.length ? { posts } : {}),
    // 🔍 **어떤 검색어로 센 수치인지**를 같이 적는다 (2026-07-26 신설).
    //    같은 가게라도 "의정부 그때그집"과 "의정부동 그때그집"은 수치가 열 배 넘게 갈린다.
    //    수치만 남기면 나중에 왜 갑자기 줄었는지 아무도 알 수 없다 — 오늘 실제로 그랬다.
    query,
  };
  // ⚠️ '최근 글 비율'보다 **마지막 글이 언제냐**가 폐업을 더 잘 짚는다.
  //    (2026-07-26 실측: 비율+언급수 기준으로는 0건이 잡혔는데, 실제로 4년째 글이 없는
  //     은비네생고기집은 언급이 34건뿐이라 빠졌다. 조용한 집일수록 조용히 닫는다.)
  if (latestPost) {
    const twoYearsAgo = new Date(); twoYearsAgo.setFullYear(twoYearsAgo.getFullYear() - 2);
    if (new Date(latestPost) < twoYearsAgo) stale.push({ r, blogTotal, recentRatio, latestPost });
  }

  // 사용자가 직접 정한 등급(gradeLocked)은 자동 재분류가 건드리지 않는다.
  if (r.gradeLocked) { console.log(`  🔒 ${r.region} ${r.name}: ${r.grade} (사용자 지정 — 건너뜀)`); return; }

  // 🔢 못 믿을 수치로는 등급을 올리지 않는다.
  //   ⚠️ 그냥 건너뛰기만 하면 **예전에 그 수치로 받은 그린이 그대로 남는다**
  //      (2026-07-27 실측: 문턱을 조인 뒤 '행궁맛집'이 화면에 "언급 0건 + 추천"으로 떴다).
  //      그린은 블로그 수치 하나로만 정해지는 등급이라, 수치를 못 믿으면 근거가 통째로 없다.
  //      → 블랙(=우리가 아는 게 없다)으로 내린다. 레드는 유튜브라는 별도 근거가 있으므로
  //        건드리지 않고 사람이 보게 목록에만 남긴다.
  if (countUnreliable) {
    unreliable.push({ r, blogTotal, nameHitRatio, specificity });
    const note = specificity !== null && specificity < 0.05
      ? `상호가 흔한 낱말이다 (특이도 ${specificity.toFixed(3)}) — 언급 ${blogTotal.toLocaleString()}건을 안 씀`
      : `표본에 상호가 ${nameHitRatio}%만 나옴 — 언급 ${blogTotal.toLocaleString()}건을 안 씀`;
    if (r.grade === "green") {
      console.log(`→ ${r.region} ${r.name}: green ⇒ black  |  ${note}`);
      changes.push({ id: r.id, name: r.name, region: r.region, from: r.grade, to: "black" });
    } else {
      console.log(`  🔢 ${r.region} ${r.name}: ${r.grade || "수집중"} (${note})`);
    }
    return;
  }

  // 🚨 **지역 이름까지 넘긴다** (2026-07-28). 상호만 보면 흔한 이름이 가짜로 통과한다 —
  //    지동 '고향집'이 양지원의 트로트 곡 '고향집' 뮤비로, 고색동 '오사카'가 일본 여행
  //    영상으로 레드가 될 뻔했다. 자세한 것은 server/grade-rules.js의 titleMentions 주석에.
  const yt = youtubeSignal(ytData[r.id], undefined, r.name, localityWords(r.region));
  // redExempt가 켜진 항목(무한리필·프랜차이즈 등)은 조건을 넘어도 레드로 안 올린다.
  // ⚠️ ytVerified를 안 넘기고 있었다 (2026-07-26 수정). 그 탓에 제목에 상호가 안 들어가서
  //    자동 판별이 못 잡지만 사람이 확인해 둔 곳(예: 거진동태탕)이 레드에서 그린으로 끌려 내려갔다.
  // 🔎 정확검색으로 다시 센 값이 있으면 골드·블로그레드 경로가 열린다 (없으면 예전 규칙 그대로).
  //    countUnusable(이름이 너무 짧거나 상호가 곧 지명)인 곳은 **안 센 것으로 친다.**
  const ex = keepExact.countUnusable ? null : (typeof keepExact.exactRegion === "number" ? keepExact.exactRegion : null);
  const gradeInput = { blogOrganic: organic, blogTotal, yt, redExempt: r.redExempt, ytVerified: r.ytVerified, blogExact: ex, awards: r.awards };
  let next = decideGrade(gradeInput);
  const cur = r.grade;

  // 🛡️ **아직 다시 세지 않은 곳의 레드는 내리지 않는다** (2026-08-04).
  //    새 규칙은 "다시 센 블로그 수"로 레드를 주는데, 아직 안 센 곳은 그 경로를 못 쓴다.
  //    그 상태로 내려 버리면 **못 센 것을 근거로 등급을 깎는 셈**이다 —
  //    CLAUDE.md의 "확인 못 한 것은 넣지 않는다"를 등급 쪽으로 옮기면 이 줄이 된다.
  //    검증(verify-blog-counts)이 그 곳까지 닿으면 그때 제대로 판정된다.
  if (cur === "red" && ex === null && next !== "red" && next !== "gold") {
    unverifiedRedHeld.push({ r, would: next });
    next = "red";
  }

  if (next === null) { undecided.push({ r, why: "블로그 수치 없음" }); return; }
  const same = (cur || undefined) === (next || undefined);
  const line = `${same ? "  " : "→ "}${r.region} ${r.name}: ${cur || "수집중"}${same ? "" : ` ⇒ ${next || "수집중"}`}  |  ${explainGrade(next, gradeInput)}`;
  console.log(line);
  if (!same) changes.push({ id: r.id, name: r.name, region: r.region, from: cur, to: next });
}


// 🚄 **여러 곳을 동시에 돈다** (2026-08-12. 사용자: "작업 빨리 끝낼 수 있는 방향").
//
//   앞서 "곳당 두 호출을 동시에 부르면 값이 반이 된다"고 했다가 **틀렸다.**
//   실측이 2.61 → 3.53초로 오히려 늘었다(위 💸 주석에 숫자를 남겨 뒀다).
//   곳 하나를 빠르게 하는 길로는 안 된다는 뜻이다 — 시간은 거의 전부 네이버를
//   **기다리는** 데 쓰이고, 기다리는 동안 러너는 놀면서 값만 낸다.
//   그러면 **기다리는 김에 다른 곳도 같이 기다리면 된다.** 그게 이 작업자 묶음이다.
//
//   ⚠️ 몇 개까지가 좋은지는 **네이버가 정한다.** 많이 띄우면 429(속도 제한)가 나고
//      withRetry가 0.6→1.8→5.4초를 쉬어 버려 오히려 느려진다. 그래서 기본은 4로 두고
//      회차마다 실측해서 올릴지 내릴지 정한다. (--concurrency 로 바꾼다)
//
//   ⚠️ **바뀌는 것 두 가지** — 판정 결과는 안 바뀌지만 이건 알고 있어야 한다:
//      · 로그 줄 순서가 섞인다. 한 곳의 줄끼리는 붙어 나오지만 곳 사이는 뒤섞인다.
//      · "연속 실패"가 말 그대로 연속은 아니게 된다. 그래도 뜻은 같다 —
//        작업자 넷이 줄줄이 실패하면 그건 한도가 떨어진 것이다.
const CONCURRENCY = Number(args.includes("--concurrency") ? args[args.indexOf("--concurrency") + 1] : 0) || 4;
console.log(`   작업자 ${CONCURRENCY}개로 동시에 돕니다\n`);

let cursor = 0;
async function worker() {
  for (;;) {
    if ((Date.now() - startedAt) / 60000 >= MAX_MINUTES) {
      stoppedEarly = `시간 예산 ${MAX_MINUTES}분을 넘겨 여기서 멈춥니다`;
      return;
    }
    const i = cursor++;
    if (i >= targets.length) return;
    if (sinceSave >= SAVE_EVERY) { saveBlogData(BLOG_FILE, blogData); sinceSave = 0; }
    sinceSave++;
    await processOne(targets[i]);
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));


// 🚨 연속은 아니어도 **거의 다 실패**했다면 그 회차는 믿을 게 없다 (위 FAIL_STREAK_LIMIT과 짝).
//    연속 실패는 한도가 '중간에' 떨어졌을 때 잡고, 이 검사는 실패가 띄엄띄엄 섞였을 때 잡는다.
if (attempted >= 30 && failed / attempted >= 0.9) {
  console.error(`\n❌ 부른 ${attempted}건 중 ${failed}건(${Math.round((failed / attempted) * 100)}%)이 실패했습니다.`);
  console.error(`   한도를 다 썼거나 네이버가 막고 있습니다 — 이 회차의 수치는 믿을 수 없어 저장하지 않습니다.`);
  console.error(`   한도는 매일 15:00 UTC(00:00 KST)에 초기화됩니다.`);
  process.exit(1);
}

if (stoppedEarly) {
  saveBlogData(BLOG_FILE, blogData);
  console.log(`\n⏱️ ${stoppedEarly} — 여기까지 잰 것은 저장했습니다.`);
  console.log(`   남은 곳은 --skip-measured 로 다시 돌리면 그대로 이어받습니다.`);
}
console.log(`\n판정 완료 — 바뀔 등급 ${changes.length}건 / 판정 불가 ${undecided.length}건`);
if (failed) console.log(`   (부른 ${attempted}건 중 ${failed}건 실패)`);
if (unverifiedRedHeld.length) {
  console.log(`\n🛡️ **아직 다시 세지 않아 레드를 그대로 둔 곳** ${unverifiedRedHeld.length}곳`);
  console.log(`   (verify-blog-counts가 여기까지 닿으면 그때 제대로 판정된다 — 지금 내리면 못 센 걸 근거로 깎는 셈)`);
  for (const h of unverifiedRedHeld.slice(0, 20)) console.log(`   · ${h.r.region} ${h.r.name} (그냥 두면 ${h.would || "수집중"})`);
  if (unverifiedRedHeld.length > 20) console.log(`   … 그리고 ${unverifiedRedHeld.length - 20}곳 더`);
}
for (const c of changes) console.log(`  ${c.region} ${c.name}: ${c.from || "수집중"} → ${c.to || "수집중"}`);
for (const u of undecided) console.log(`  ? ${u.r.region} ${u.r.name} (${u.why})`);

// ⏳ 언급은 많은데 최근 글이 거의 없는 곳 — 등급은 안 건드리고 목록만 낸다.
//   사용자 지시(2026-07-26): 오래된 글도 언급 수로는 세되, 내용(값·위치)은 쓰지 않는다.
//   그 연장선에서 "지금도 살아 있는 집인가"를 사람이 확인할 수 있게 표시한다.
if (stale.length) {
  console.log(`\n⏳ **2년 넘게 새 글이 없는 곳** ${stale.length}곳`);
  console.log(`   (폐업·이전일 수 있다. 사람이 한 번 확인할 것 — 등급은 안 건드렸다)`);
  for (const t of stale) {
    console.log(`   · ${t.r.region} ${t.r.name} — 언급 ${t.blogTotal}건인데 표본 중 최근 글 ${t.recentRatio}%` +
      (t.latestPost ? ` (가장 최근 글 ${t.latestPost})` : ""));
  }
}

// 🔢 언급 수를 못 믿는 곳 — 등급은 안 건드리고 목록만 낸다.
//   상호가 흔한 낱말의 조합이라 검색이 엉뚱한 글까지 세어 버린 경우다.
//   화면에서도 이 수치는 감춘다(server/index.js) — 틀린 숫자보다 빈 칸이 낫다.
if (unreliable.length) {
  console.log(`\n🔢 **언급 수를 믿을 수 없는 곳** ${unreliable.length}곳`);
  console.log(`   (표본 글에 상호가 거의 안 나온다 = 상호가 흔한 낱말이라는 뜻. 등급에 안 썼다)`);
  for (const u of unreliable) {
    console.log(`   · ${u.r.region} ${u.r.name} — 언급 ${u.blogTotal.toLocaleString()}건인데 표본에 상호는 ${u.nameHitRatio}%만`);
  }
}

// 📦 블로그 수치 파일은 --apply 여부와 상관없이 항상 저장한다.
// 등급을 안 고치더라도 "센 숫자"는 서버가 바로 쓸 수 있어야 하기 때문이다.
//
// 🚨 **이 줄이 1,369곳을 블랙에 가둔 덫의 한쪽이었다** (2026-10-10).
//    맛보기(--apply 없이) 회차도 여기서 `at` 날짜 도장을 찍어 버리고, 그 다음부터
//    `--skip-measured` 가 그 곳을 건너뛴다 → 등급은 영영 안 써진다.
//    덫은 --skip-measured 쪽에서 막았다(그 주석 참고). 이 저장은 그대로 둔다 —
//    "센 숫자를 버리지 않는다"는 판단 자체는 옳다.
// 📦 --from-store 는 측정값을 **한 글자도 안 바꾸므로** 다시 쓰지 않는다.
if (!FROM_STORE) {
  saveBlogData(BLOG_FILE, blogData);
  console.log(`📦 server/blog-data.json 저장 — 누적 ${Object.keys(blogData).length}곳`);
}

if (!APPLY) {
  console.log("\n(등급은 보기만 했습니다. 실제로 고치려면 --apply 를 붙여 다시 실행하세요.)");
  process.exit(0);
}

// --apply: seed.js의 grade 값을 바꾼다. id로 항목을 찾아 그 줄의 grade만 교체한다.
let src = fs.readFileSync(SEED_FILE, "utf8");
let applied = 0;
for (const c of changes) {
  // `id: 1311, grade: "red"` 또는 `id: 1311,` (grade 없음) 두 모양을 모두 다룬다.
  const withGrade = new RegExp(`(id:\\s*${c.id},\\s*)grade:\\s*"[a-z]+",\\s*`);
  const idOnly = new RegExp(`(id:\\s*${c.id},\\s*)`);
  const replacement = c.to ? `$1grade: "${c.to}", ` : "$1";
  if (withGrade.test(src)) { src = src.replace(withGrade, replacement); applied++; }
  else if (idOnly.test(src)) { src = src.replace(idOnly, replacement); applied++; }
  else console.error(`  ⚠️ id ${c.id}(${c.name})를 seed.js에서 못 찾았습니다 — 손으로 고쳐 주세요.`);
}
fs.writeFileSync(SEED_FILE, src);
console.log(`\n✅ seed.js에 ${applied}건 반영했습니다. git diff로 확인한 뒤 커밋하세요.`);
