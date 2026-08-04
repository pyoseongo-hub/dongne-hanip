// 🔴 레드 등급 전수 검증 (2026-08-04 사용자 지시).
//
// 왜 만들었나 — 사용자가 서서갈비 화면으로 짚어 준 사고:
//   id 542 「연남서서갈비」(연남동·레드)의 화면에
//     · 사진은 **신촌서서갈비집 / 신촌 서서갈비 오대리식당** 간판
//     · 블로그 글은 **미사직영점(하남)·정자직영점(분당)** 이야기
//     · 유튜브 근거 영상은 **하나도 없는데 레드**
//   세 가지가 한 화면에 섞여 있었다. 그런데 유튜브에서 "서서갈비"를 치면 스크롤이 안 끝난다 —
//   **진짜 유명한데 우리 데이터만 엉뚱했다.**
//
// 그동안 감사(audit-seed)는 '있는 것끼리 어긋나는지'를 봤지, **이 가게가 맞는 가게인지**를
// 안 봤다. 이 스크립트가 그 자리다. 레드는 이 앱이 "여기는 진짜"라고 말하는 등급이라
// 가장 먼저·가장 꼼꼼히 본다.
//
// 검사 항목 (전부 저장된 데이터만 쓴다 — API 호출 0):
//   ❌ R1  레드·골드인데 근거가 하나도 없다          — 유튜브 영상 0개 + 정확검색 블로그 미달 + 배지 없음
//   ❌ R2  상호 속 지역명이 태그된 동네와 어긋남      — "신촌서서갈비"가 충무로2가에 있다는 식
//   ❌ R3  블로그 글이 **다른 지점**을 가리킴         — 연남동 가게인데 글은 미사·정자 직영점
//   ⚠️ R4  블로그 수치를 못 믿는다고 표시됨(unreliable)
//   ⚠️ R5  사진이 미검증(googleName 없음)           — 남의 가게 사진일 수 있다
//   ⚠️ R6  유튜브 추정 총계 1만 이상               — 확인된 영상 수와 차이가 크면 상호가 흔한 낱말이다
//
// 쓰는 법:
//   node scripts/audit-red.mjs               # 요약
//   node scripts/audit-red.mjs --verbose     # 곳마다 전부
//   node scripts/audit-red.mjs --check R2    # 한 항목만
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SEED_RESTAURANTS } from "../server/seed.js";
import { REGION_TREE, localityWords } from "./lib/app-consts.mjs";
import { THRESHOLDS, hasRedFloorAward } from "../server/grade-rules.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => {
  try { return JSON.parse(fs.readFileSync(path.join(__dirname, "..", "server", f), "utf8")); }
  catch { return {}; }
};
const yt = read("youtube-data.json");
const bl = read("blog-data.json");
const ph = read("photos-data.json");

const args = process.argv.slice(2);
const VERBOSE = args.includes("--verbose");
const ONLY = args.includes("--check") ? args[args.indexOf("--check") + 1] : null;

const nfc = (s) => String(s || "").normalize("NFC");

// ── 지역명 사전 ───────────────────────────────────────────────────
// 🚨 **법정동을 통째로 넣으면 못 쓴다** (2026-08-04 첫판에서 확인). 상호 자체에 든 낱말이
//    지명과 겹쳐 오탐이 쏟아졌다 — 광장시장(종로)의 '광장'이 광장동으로, 진주집(여의도)의
//    '진주'가 진주시로, 대림창고(성수동)의 '대림'이 대림동으로 잡혔다. 전부 멀쩡한 곳이다.
//    → **손님이 위치를 알리려고 상호 앞에 붙이는 통칭만** 쓴다. "신촌서서갈비"의 신촌처럼
//      그 낱말이 곧 "거기 있는 집"이라는 뜻으로 통하는 이름들이다.
//    ⚠️ 늘릴 때는 반드시 오탐을 다시 세어 볼 것. 넓힐수록 쓸모가 준다.
const AREA_WORDS = new Set([
  "신촌", "홍대", "강남", "명동", "이태원", "가로수길", "성수", "연남", "망원",
  "북촌", "서촌", "익선동", "을지로", "여의도", "잠실", "건대", "혜화", "대학로",
  "압구정", "청담", "노량진", "신림", "사당", "왕십리", "합정", "연희",
  "해운대", "서면", "광안리", "남포동", "동성로", "미사", "판교",
]);
// 광역시·특별시 이름도 넣는다 — "부산돼지국밥"이 서울에 태그돼 있으면 확실한 사고다.
for (const p of REGION_TREE) {
  if (!/도$/.test(p.name)) AREA_WORDS.add(p.name.replace(/(특별시|광역시|특별자치시|특별자치도)$/, ""));
}

// 상호에서 지역명처럼 보이는 낱말을 뽑는다. 긴 것부터 찾아 "연남동"이 "연남"보다 먼저 잡히게 한다.
const AREA_LIST = [...AREA_WORDS].filter((w) => w.length >= 2).sort((a, b) => b.length - a.length);
function areasInName(name) {
  const n = nfc(name);
  const found = [];
  for (const w of AREA_LIST) {
    if (n.includes(w) && !found.some((f) => f.includes(w))) found.push(w);
  }
  return found;
}

// ── 지점 표기 뽑기 ─────────────────────────────────────────────────
// "미사직영점", "정자직영점", "호매실점", "2호점" 같은 꼬리표. 앞에 붙은 낱말이 지역이면
// **그 글은 다른 지점 이야기**다.
const BRANCH_RE = /([가-힣]{2,6})(직영점|지점|점)(?![가-힣])/g;
function branchAreas(text) {
  const out = new Set();
  const t = nfc(text);
  let m;
  while ((m = BRANCH_RE.exec(t))) {
    const w = m[1];
    // 뒤쪽 2~3글자가 지역명이면 그것을 쓴다 ("원조1953연남" → "연남")
    for (const cand of [w, w.slice(-2), w.slice(-3)]) {
      if (AREA_WORDS.has(cand)) { out.add(cand); break; }
    }
  }
  return out;
}

const food = SEED_RESTAURANTS.filter(Boolean);
// 🥇 골드도 함께 본다 — 골드는 레드보다 위라 근거가 더 확실해야 한다.
const reds = food.filter((r) => r.grade === "red" || r.grade === "gold");

const findings = { R1: [], R2: [], R3: [], R4: [], R5: [], R6: [] };

for (const r of reds) {
  const y = yt[String(r.id)];
  const b = bl[String(r.id)];
  const p = ph[String(r.id)];
  const loc = localityWords(r.region);
  const vids = (y && y.videos) || [];

  // R1 — 레드인데 근거가 하나도 없다.
  // 🔎 **유튜브만 보지 않는다** (2026-08-04 사용자 지시: "유튜브 없어도 블로그 숫자가
  //    압도적이면 레드"). 근거로 인정하는 것은 셋 —
  //      ① 유튜브 근거 영상  ② 다시 세어 확인한 블로그 언급(exactRegion ≥ redBlogExact)
  //      ③ 남이 확인해 준 배지(미쉐린·블루리본·백년가게)
  //    ⚠️ blogTotal은 여기서도 근거가 아니다. 부풀려진 수를 근거로 세면 검사가 거짓말을 한다.
  const exact = b && !b.countUnusable && typeof b.exactRegion === "number" ? b.exactRegion : null;
  const blogProof = exact !== null && exact >= THRESHOLDS.redBlogExact;
  const awardProof = hasRedFloorAward(r.awards);
  if (vids.length === 0 && !blogProof && !awardProof) {
    findings.R1.push({
      r,
      why: `${y ? "저장된 영상 0개" : "유튜브 데이터 없음"} · 블로그 ${exact === null ? "아직 안 셈" : exact.toLocaleString()} · 배지 없음`,
    });
  }

  // R2 — 상호 속 지역명이 태그된 동네와 어긋남
  const nameAreas = areasInName(r.name);
  if (nameAreas.length) {
    const ok = nameAreas.some((w) => [...loc].some((l) => nfc(l).includes(w) || w.includes(nfc(l))));
    if (!ok) findings.R2.push({ r, why: `상호의 '${nameAreas.join("·")}' vs 태그 '${r.region}'` });
  }

  // R3 — 블로그 글이 다른 지점을 가리킴
  const posts = (b && b.posts) || [];
  if (posts.length) {
    const other = new Set();
    for (const po of posts) {
      for (const a of branchAreas(po.title || "")) {
        const mine = [...loc].some((l) => nfc(l).includes(a) || a.includes(nfc(l)));
        if (!mine) other.add(a);
      }
    }
    if (other.size) findings.R3.push({ r, why: `글이 가리키는 다른 지점: ${[...other].join("·")} (태그 ${r.region})` });
  }

  // R4 — 블로그 수치 못 믿음
  if (b && b.unreliable) findings.R4.push({ r, why: `blogTotal ${b.blogTotal} 을 못 믿는 것으로 표시` });

  // R5 — 사진 미검증
  if (p && p.photo && !p.googleName && !p.manual && p.source !== "tour") {
    findings.R5.push({ r, why: "googleName 없음 — 이름 대조를 안 거친 사진" });
  }

  // R6 — 저장된 ytCount(유튜브의 추정 총계)와 실제 확인된 영상 수의 차이.
  //   2026-08-04부터 **화면에는 검증 영상 수만 나간다**(server/index.js). 그래도 이 항목은 남긴다 —
  //   차이가 크면 그 상호가 흔한 낱말이라는 뜻이라, 블로그 쪽 수치도 의심해 볼 신호가 된다.
  if (y && y.ytCount >= 10000) {
    findings.R6.push({ r, why: `유튜브 추정 총계 ${Number(y.ytCount).toLocaleString()} vs 확인된 영상 ${vids.length}개 — 상호가 흔한 낱말일 수 있다` });
  }
}

const TITLES = {
  R1: "❌ R1  레드·골드인데 근거가 하나도 없다 (유튜브·정확검색 블로그·배지 전부 없음)",
  R2: "❌ R2  상호 속 지역명이 태그된 동네와 어긋남",
  R3: "❌ R3  블로그 글이 다른 지점을 가리킴",
  R4: "⚠️ R4  블로그 수치를 못 믿는다고 표시됨",
  R5: "⚠️ R5  사진이 미검증(googleName 없음)",
  R6: "⚠️ R6  유튜브 추정 총계가 1만 이상 — 확인된 영상 수와 견줘 볼 것",
};

console.log(`🔴 레드·🥇 골드 ${reds.length}곳 전수 검증\n`);
let blocking = 0;
for (const k of ["R1", "R2", "R3", "R4", "R5", "R6"]) {
  if (ONLY && ONLY !== k) continue;
  const list = findings[k];
  console.log(`${TITLES[k]} — ${list.length}곳`);
  if (k[0] === "R" && ["R1", "R2", "R3"].includes(k)) blocking += list.length;
  const show = VERBOSE ? list : list.slice(0, 8);
  for (const f of show) console.log(`      · ${f.r.id} ${f.r.name} (${f.r.region}) — ${f.why}`);
  if (!VERBOSE && list.length > show.length) console.log(`      … 그리고 ${list.length - show.length}곳 더 (--verbose)`);
  console.log("");
}
console.log(`손봐야 할 곳(R1~R3): ${blocking}건`);
