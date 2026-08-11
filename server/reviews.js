// ✍️ 손님이 쓰는 리뷰 — 받고, 거르고, 저장한다 (2026-08-11 신설. 사용자 요청 "리뷰창 만들기").
//
// 🧭 **왜 이 파일이 조심스러운가.**
//   이 앱의 존재 이유는 "광고·협찬을 걸러낸 진짜 언급"이다(CLAUDE.md 초심 1).
//   리뷰창은 그 자산에 **누구나 글을 넣을 수 있는 구멍**을 내는 일이다. 그래서 세 줄을 긋는다:
//
//   ① **리뷰는 등급(레드·그린·블랙)에 영향을 주지 않는다.**
//      등급은 지금처럼 regrade가 블로그·유튜브로만 정한다. 가게가 리뷰를 만들어 넣어도
//      노출 순위가 안 올라간다 — "식당에게 돈을 받고 노출을 올려주지 않는다"와 같은 선이다.
//   ② **화면에서 블로그 언급과 뚜렷이 갈라 놓는다.** 손님 글은 손님 글로 보여야 한다.
//   ③ **지어낸 리뷰는 저장하지 않는다.** 시험용 가상 손님이 쓴 글은 시험용 저장소에만 남는다
//      (REVIEWS_FILE 환경변수로 갈라 둔 이유다). 진짜 저장소에 섞이면 이 앱이 걸러내겠다던
//      바로 그것이 된다.
//
// 💾 **저장 위치가 아직 임시다.** Render는 다시 배포하면 디스크가 지워진다 —
//    지금 이 파일 저장소는 **서버가 다시 뜨면 사라진다.** 진짜로 손님을 받으려면
//    지워지지 않는 저장소가 필요하다(Render Disk 또는 외부 DB). 사용자와 정할 일이다.
//    그때까지는 이 구조 그대로 두고 파일 경로만 바꿔 끼우면 된다.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const REVIEWS_FILE =
  process.env.REVIEWS_FILE || path.join(__dirname, "..", "data", "reviews.json");

// ── 한도 ────────────────────────────────────────────────────────────────────
// 길이는 넉넉하되 무한하지 않게. 짧은 글이 대부분이고, 긴 글은 대개 붙여넣기(광고)다.
export const LIMITS = { body: 600, nickname: 24, menu: 40, perDay: 5 };

// 🚫 **광고로 보이는 글은 받지 않는다.**
//   blog-ads.js가 블로그에서 하던 일을 여기서도 한다. 완벽할 수 없지만,
//   가장 흔한 형태(링크·연락처·협찬 문구)는 막아야 첫날부터 무너지지 않는다.
const AD_PATTERNS = [
  /https?:\/\//i,                    // 링크 — 리뷰에 링크가 필요한 경우는 거의 없다
  /www\./i,
  /(카카오톡|카톡|텔레그램|telegram|line\s*id|디엠|dm)\s*[:：]?\s*\S/i,
  /01[016-9][-. ]?\d{3,4}[-. ]?\d{4}/,   // 휴대폰 번호
  /(협찬|제공받|원고료|체험단|서포터즈|광고입니다|소정의)/,
  /(sponsored|paid\s+partnership|affiliate)/i,
];

/** 광고로 보이면 그 이유를 돌려준다. 깨끗하면 null. */
export function adReason(text) {
  for (const re of AD_PATTERNS) if (re.test(text)) return String(re);
  return null;
}

// ── 저장소 ──────────────────────────────────────────────────────────────────
let store = null;   // { "<가게id>": [리뷰, …] }

export function loadReviews() {
  try {
    store = JSON.parse(fs.readFileSync(REVIEWS_FILE, "utf8"));
  } catch {
    store = {};
  }
  return reviewCount();
}

function ensure() { if (!store) loadReviews(); return store; }

export function reviewCount() {
  return Object.values(ensure()).reduce((a, list) => a + list.length, 0);
}

function save() {
  // 통째로 다시 쓰기 전에 임시 파일에 쓰고 바꿔 끼운다 —
  // 쓰는 도중에 서버가 죽으면 파일이 반토막 나서 **전부** 못 읽게 된다.
  fs.mkdirSync(path.dirname(REVIEWS_FILE), { recursive: true });
  const tmp = REVIEWS_FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(ensure(), null, 2) + "\n");
  fs.renameSync(tmp, REVIEWS_FILE);
}

/** 그 가게의 리뷰 — 최신순. */
export function getReviews(id, limit = 20) {
  const list = ensure()[String(id)] || [];
  return list.slice().sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, limit);
}

/** 그 가게 리뷰의 개수와 평균 별점. 목록 화면에서 쓴다. */
export function reviewSummary(id) {
  const list = ensure()[String(id)] || [];
  if (!list.length) return { count: 0, avg: null };
  const sum = list.reduce((a, r) => a + (r.rating || 0), 0);
  return { count: list.length, avg: Math.round((sum / list.length) * 10) / 10 };
}

/**
 * 리뷰 한 건 받기. 문제가 있으면 { error } 를 돌려준다(던지지 않는다).
 * @param {object} input  { id, rating, body, nickname, lang, menu, visitedAt }
 * @param {string} who    같은 사람인지 가릴 표시(지금은 IP 해시). 하루 한도에 쓴다.
 */
export function addReview(input, who = "anon") {
  const id = String(input.id ?? "").trim();
  if (!id) return { error: "가게를 알 수 없습니다" };

  const rating = Number(input.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5)
    return { error: "별점은 1~5 사이여야 합니다" };

  const body = String(input.body ?? "").trim();
  if (body.length < 5) return { error: "조금만 더 적어 주세요 (5자 이상)" };
  if (body.length > LIMITS.body) return { error: `${LIMITS.body}자까지 쓸 수 있습니다` };

  const ad = adReason(body);
  if (ad) return { error: "링크·연락처·협찬 문구는 넣을 수 없습니다" };

  // 🚦 하루 한도 — 한 사람이 같은 날 쏟아붓는 것을 막는다.
  const today = new Date().toISOString().slice(0, 10);
  const mine = Object.values(ensure()).flat()
    .filter((r) => r.who === who && String(r.at).slice(0, 10) === today);
  if (mine.length >= LIMITS.perDay)
    return { error: `하루에 ${LIMITS.perDay}건까지 쓸 수 있습니다` };

  const review = {
    // 🔀 id는 시각+무작위로 만든다. 가게 id와 헷갈리지 않게 접두사를 붙인다.
    rid: `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`,
    rating,
    body,
    nickname: String(input.nickname ?? "").trim().slice(0, LIMITS.nickname) || null,
    lang: String(input.lang ?? "en").slice(0, 5),
    menu: String(input.menu ?? "").trim().slice(0, LIMITS.menu) || null,
    at: new Date().toISOString(),
    who,
    // 🧪 시험용 표시. 가상 손님이 쓴 글에는 이게 붙는다 —
    //    진짜 저장소에 섞여도 화면에서 걸러낼 수 있게 남겨 둔다.
    test: Boolean(input.test) || undefined,
  };

  const s = ensure();
  (s[id] = s[id] || []).push(review);
  save();
  return { review };
}
