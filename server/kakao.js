// 🟡 카카오 로컬 API — 발굴 '검색'만 네이버에서 이관하기 위한 클라이언트 (2026-08-17).
//
//   왜 만들었나 (사용자 결정: "카카오 병행 아주 좋은데"):
//   전국 발굴의 병목이 네이버 검색 한도(25,000/일)였다. 하루 소모의 85%가
//   지역검색(발굴)이고 나머지가 블로그(등급 근거)다. 카카오 로컬 키워드 검색은
//   같은 일(상호·지번 주소 반환)을 하면서 무료 쿼터가 일 10만 회라, 발굴을
//   카카오로 옮기면 네이버 한도 전부를 블로그·verify·coords에 쓸 수 있다.
//
//   ⚠️ 등급(레드·그린·블랙)의 근거인 **블로그 언급 수는 계속 네이버다.**
//      여기를 바꾸면 "광고를 걸러낸 언급"이라는 데이터 잣대 자체가 바뀐다 — 안 바꾼다.
//
//   네이버 지역검색과 다른 점 (discover-local.mjs가 흡수한다):
//     · 한 번에 15곳(size), 페이지 3까지 = 검색어당 최대 45곳 — 네이버(5곳×정렬2=10곳)보다 깊다
//     · meta.is_end 가 true면 다음 페이지가 없다 — 헛 호출을 아낄 수 있다
//     · category_name: "음식점 > 한식 > 국밥" 꼴 (네이버는 "음식점>한식>순대,순댓국")
//     · address_name(지번)이 "인천 서구 …" 처럼 시·도 축약형으로 시작한다
//       (네이버는 "인천광역시 …") — 주소 거르개가 includes()라 둘 다 걸린다
export async function searchLocalKakao(query, size = 15, page = 1) {
  const url =
    "https://dapi.kakao.com/v2/local/search/keyword.json" +
    `?query=${encodeURIComponent(query)}&size=${size}&page=${page}`;
  const res = await fetch(url, {
    headers: { Authorization: `KakaoAK ${process.env.KAKAO_REST_API_KEY}` },
  });
  if (!res.ok) {
    throw new Error(`카카오 로컬검색 오류 (HTTP ${res.status}): ${await res.text()}`);
  }
  const data = await res.json();
  return {
    total: data.meta?.total_count ?? 0,
    isEnd: data.meta?.is_end !== false, // 필드가 없으면 안전하게 '끝'으로 본다
    // 네이버 searchLocal과 같은 모양으로 돌려준다 — 발굴 코드가 엔진을 몰라도 되게.
    items: (data.documents || []).map((d) => ({
      name: d.place_name,
      category: d.category_name || "", // 예: "음식점 > 한식 > 국밥"
      address: d.address_name || "",   // 지번 주소 — 여기서 법정동을 뽑는다
      roadAddress: d.road_address_name || "",
      link: d.place_url,
      mapx: d.x,
      mapy: d.y,
    })),
  };
}

export function kakaoConfigured() {
  return Boolean(process.env.KAKAO_REST_API_KEY);
}
