// 협찬(광고성) 블로그 글 감지 — "일반 언급 수"와 "협찬 언급 수"를 나눠 보여주기 위한 모듈.
//
// 왜 필요한가?
//   카드의 "✎ 블로그 N"은 네이버·다음이 주는 검색 결과 전체 개수(total)라서
//   협찬·체험단 글도 섞여 있다. 저작권상 블로그 원문은 못 가져오지만, API가 주는
//   제목·요약 스니펫만으로도 협찬 고지 문구를 상당수 잡아낼 수 있다.
//   전체 개수는 total로 알고, 표본(가져온 몇십 건)에서 협찬 비율을 구해
//   total에 곱하면 "협찬 추정 수 / 일반 추정 수"를 나눌 수 있다.
//
// 점진적 완성: 아래 키워드 목록을 늘릴수록 정확해진다. 완벽하진 않아 "추정치"로 표시한다.

// 한국 공정위는 대가성 협찬 글에 고지를 의무화한다. 그 고지·표현들을 잡는다.
// (내돈내산·비협찬 같은 '협찬 아님' 신호는 협찬으로 세지 않도록 아래 EXCLUDE로 뺀다.)
const SPONSORED_PATTERNS = [
  /협찬/, /제공\s?받아/, /제공받았/, /무상\s?제공/, /제품을?\s?제공/,
  /원고료/, /소정의\s?(원고료|고료|금액|수수료)/, /고료를?\s?(받|지원)/,
  /대가(를|성)/, /체험단/, /서포터즈/, /기자단/, /리뷰어/,
  /유료\s?광고/, /광고\s?포함/, /광고성/, /협업/, /파트너스/, /쿠팡\s?파트너스/,
  /업체(로부터|에서)\s?(제공|지원|협찬)/, /초대\s?받아/, /방문\s?지원/, /AD\b/,
];
// '협찬 아님'을 명시한 글은 협찬으로 세지 않는다 (오탐 방지).
const NOT_SPONSORED_PATTERNS = [
  /내돈내산/, /비협찬/, /협찬\s?아(님|니)/, /광고\s?아(님|니)/, /돈\s?내고/,
];

export function isSponsoredPost(item) {
  const text = `${item?.title || ""} ${item?.description || ""}`;
  if (NOT_SPONSORED_PATTERNS.some((re) => re.test(text))) return false;
  return SPONSORED_PATTERNS.some((re) => re.test(text));
}

// 표본(네이버+다음 items 합침)에서 협찬 비율을 구한다.
// 표본이 너무 작으면(<4건) 추정 신뢰도가 낮아 ratio=null(=협찬 수 미표시)로 둔다.
export function sponsoredRatio(items) {
  const sample = (items || []).filter(Boolean);
  if (sample.length < 4) return null;
  const ads = sample.filter(isSponsoredPost).length;
  return ads / sample.length;
}

// 전체 개수(total)와 표본 비율로 "일반/협찬" 추정 개수를 나눈다.
// ratio가 null이면 나누지 않고 organic=total, sponsored=null(미표시)로 둔다.
export function splitCounts(total, ratio) {
  const t = Number(total) || 0;
  if (ratio == null) return { organic: t, sponsored: null };
  const sponsored = Math.round(t * ratio);
  return { organic: Math.max(0, t - sponsored), sponsored };
}
