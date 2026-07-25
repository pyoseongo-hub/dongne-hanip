// 🔴🟢⚫ 매장 등급 판정 규칙 (2026-07-25 사용자 지시로 전면 개정).
//
// 예전 기준은 "독립 출처 2개 이상" 같은 사람 판단이라 회차마다 흔들렸다.
// 새 기준은 **유튜브 언급**과 **블로그 언급**이라는 두 숫자만 본다 → 누가 돌려도 같은 답이 나온다.
//
//   🔴 레드  : 유튜브 다수 언급(실버 이상 음식 유튜버 or 연예인 먹방) + 블로그 '일반' 언급 다수(협찬 제외)
//   🟢 그린  : 유튜브 없어도 됨 + 블로그 언급 다수(광고 포함해서 세도 됨)
//   ⚫ 블랙  : 유튜브 없어도 됨 + 블로그 언급은 있고 그린에 못 미침 (문턱을 낮게 둔다)
//   (등급 없음) : 그 외. 실존만 확인되면 '리뷰 수집 중' 줄 카드로 등록한다.
//
// 협찬 판별은 server/blog-ads.js의 isSponsoredPost가 이미 해준다 →
// blogOrganic(협찬 제외 추정) / blogTotal(광고 포함 전체)로 나눠 쓴다.

// ── 문턱값. 여기만 고치면 전체 판정이 바뀐다 ────────────────────────────────
export const THRESHOLDS = {
  // 레드: 유튜브 조건과 블로그 조건을 모두 만족해야 한다
  redSilverVideos: 2, // 구독자 10만(실버) 이상 채널의 영상이 몇 개 이상이면 "다수 언급"인지
  redCelebVideos: 1, // 연예인 먹방 채널은 1개만 잡혀도 인정
  // 저장 영상 표본이 상위 5개뿐이라 실버 2개 조건이 지나치게 빡빡할 때가 있다(예: 오뎅식당은
  // 실버 1개인데 유튜브 언급이 22,787건). 그래서 "실버 1개 + 언급 다수"도 통과로 인정한다.
  // (2026-07-25 사용자 결정)
  redSilverWithBuzz: 1,
  redYtCountForBuzz: 1000,
  redBlogOrganic: 30, // 협찬 제외한 '일반' 블로그 언급 수
  // 그린: 블로그만 본다 (광고 포함 전체 수)
  greenBlogTotal: 20,
  // 블랙: 언급이 있기만 하면 된다 (사용자 지시 — 기준을 너무 높이지 말 것)
  blackBlogTotal: 1,
  silverSubscribers: 100000, // '실버 버튼' = 구독자 10만
};

// 연예인·대형 먹방 채널. 채널명에 이 낱말이 들어가면 구독자 수와 무관하게 '연예인 먹방'으로 본다.
// 사용자가 예로 든 성시경·풍자·최자를 포함해 두고, 새 채널은 여기에 추가하면 된다.
export const CELEB_CHANNELS = [
  "성시경", "먹을텐데",
  "풍자", "또간집",
  "최자", "최자로드",
  "쯔양", "히밥", "입짧은햇님", "백종원", "이영자", "정지선", "김풍", "허영만",
];

export function isCelebChannel(channelName) {
  const name = String(channelName || "");
  return CELEB_CHANNELS.some((c) => name.includes(c));
}

// 저장된 유튜브 데이터(server/youtube-data.json의 한 항목)에서 유튜브 신호를 뽑는다.
export function youtubeSignal(ytEntry, th = THRESHOLDS) {
  const videos = (ytEntry && ytEntry.videos) || [];
  const silver = videos.filter((v) => Number(v.subscriberCount || 0) >= th.silverSubscribers);
  const celeb = videos.filter((v) => isCelebChannel(v.channel));
  // ⚠️ ytCount는 '검색 결과 총 개수'라 이름이 흔하면 부풀려진다
  // (예: 의정부 '골목식당' 344,773건 — 백종원 프로그램 때문). 그래서 단독 조건으로는 절대 쓰지 않고,
  // 실버 채널이 최소 1개 확인된 곳에 한해 보조 근거로만 더한다.
  const ytCount = Number((ytEntry && ytEntry.ytCount) || 0);
  return {
    hasData: Boolean(ytEntry),
    videoCount: videos.length,
    ytCount,
    silverCount: silver.length,
    celebCount: celeb.length,
    silverChannels: silver.map((v) => `${v.channel}(${Math.round((v.subscriberCount || 0) / 10000)}만)`),
    celebChannels: celeb.map((v) => v.channel),
    // 레드의 유튜브 조건 — 셋 중 하나면 통과
    //   ① 실버 이상 채널 2개+  ② 연예인 먹방 1개+  ③ 실버 1개+ 이면서 언급이 아주 많음
    passesRed:
      silver.length >= th.redSilverVideos ||
      celeb.length >= th.redCelebVideos ||
      (silver.length >= th.redSilverWithBuzz && ytCount >= th.redYtCountForBuzz),
  };
}

// 최종 등급을 고른다.
//   blogOrganic : 협찬 제외 추정 언급 수 (모르면 null)
//   blogTotal   : 광고 포함 전체 언급 수 (모르면 null)
//   yt          : youtubeSignal() 결과
// 판정에 쓸 블로그 수치가 없으면 null을 돌려준다 → 호출한 쪽이 "판정 불가"로 남겨 둔다.
export function decideGrade({ blogOrganic, blogTotal, yt }, th = THRESHOLDS) {
  if (blogTotal == null) return null;
  const organic = blogOrganic == null ? blogTotal : blogOrganic;

  if (yt && yt.passesRed && organic >= th.redBlogOrganic) return "red";
  if (blogTotal >= th.greenBlogTotal) return "green";
  if (blogTotal >= th.blackBlogTotal) return "black";
  return undefined; // 등급 없음 = 리뷰 수집 중 (줄 카드로 등록)
}

// 왜 그 등급이 됐는지 사람이 읽을 한 줄.
export function explainGrade(grade, { blogOrganic, blogTotal, yt }, th = THRESHOLDS) {
  const ytPart = !yt || !yt.hasData
    ? "유튜브 데이터 없음"
    : `실버 ${yt.silverCount}개${yt.celebCount ? ` · 연예인 ${yt.celebCount}개` : ""}`;
  const blogPart = `블로그 일반 ${blogOrganic == null ? "?" : blogOrganic} / 전체 ${blogTotal == null ? "?" : blogTotal}`;
  if (grade === "red") return `레드 — ${ytPart}, ${blogPart} (일반 ${th.redBlogOrganic}+ 충족)`;
  if (grade === "green") return `그린 — ${blogPart} (전체 ${th.greenBlogTotal}+ 충족, 유튜브 불문)`;
  if (grade === "black") return `블랙 — ${blogPart} (언급 있음, 그린 미만)`;
  if (grade === undefined) return `등급 없음(수집 중) — ${blogPart}`;
  return `판정 불가 — 블로그 수치를 못 구함`;
}
