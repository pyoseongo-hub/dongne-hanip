// 네이버 블로그 검색 API 연동.
// 문서: https://developers.naver.com/docs/serviceapi/search/blog/blog.md
// 저작권 주의: 블로그 원문은 가져오지 않는다. API가 돌려주는
// 제목/링크/짧은 요약 스니펫만 사용한다.
import { getCached, setCached } from "./cache.js";

export function naverConfigured() {
  return Boolean(process.env.NAVER_CLIENT_ID && process.env.NAVER_CLIENT_SECRET);
}

// 네이버가 검색어 일치 부분을 <b>태그로 감싸 보내므로 제거하고,
// HTML 엔티티(&quot; 등)를 원래 문자로 되돌린다.
function cleanText(s) {
  return (s || "")
    .replace(/<\/?b>/gi, "")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");
}

// 📍 네이버 **지역검색** API (2026-07-26 신설).
//   문서: https://developers.naver.com/docs/serviceapi/search/local/local.md
//
//   왜 필요한가: 블로그 검색은 "얼마나 언급됐나"만 알려 준다. 가게가 **실제로 있는지**,
//   **어느 동네인지**는 알려 주지 않는다. 그래서 지금까지 동네를 확인하지 못해 보류한 곳이
//   여러 곳 있었고(별미순대국은 그 때문에 한 번 놓쳤다), 시 대표 칩에 몰아넣은 곳도 많다.
//   지역검색은 **도로명 주소와 지번 주소를 같이** 돌려주므로 동네를 기계가 정한다.
//
//   ⚠️ display 최대 5, start 최대 1 — 한 번에 5곳까지만 준다. 그래서 발굴할 때는
//      검색어를 잘게 쪼개야 한다(시 단위 X, **동네 × 메뉴** 단위 O). 이게 밀가마를
//      놓친 원인을 구조적으로 없애 준다.
export async function searchLocal(query, display = 5) {
  const cacheKey = `naver-local:${query}:${display}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const url =
    "https://openapi.naver.com/v1/search/local.json" +
    `?query=${encodeURIComponent(query)}&display=${display}&sort=random`;
  const res = await fetch(url, {
    headers: {
      "X-Naver-Client-Id": process.env.NAVER_CLIENT_ID,
      "X-Naver-Client-Secret": process.env.NAVER_CLIENT_SECRET,
    },
  });
  if (!res.ok) {
    throw new Error(`네이버 지역검색 오류 (HTTP ${res.status}): ${await res.text()}`);
  }
  const data = await res.json();
  const result = {
    total: data.total,
    items: (data.items || []).map((it) => ({
      name: cleanText(it.title),
      category: cleanText(it.category), // 예: "음식점>한식>순대,순댓국"
      address: cleanText(it.address), // 지번 주소 — 여기서 법정동을 뽑는다
      roadAddress: cleanText(it.roadAddress),
      link: it.link,
      mapx: it.mapx,
      mapy: it.mapy,
    })),
  };
  setCached(cacheKey, result);
  return result;
}

export async function searchBlog(query, display = 10) {
  const cacheKey = `naver-blog:${query}:${display}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const url =
    "https://openapi.naver.com/v1/search/blog.json" +
    `?query=${encodeURIComponent(query)}&display=${display}&sort=sim`;
  const res = await fetch(url, {
    headers: {
      "X-Naver-Client-Id": process.env.NAVER_CLIENT_ID,
      "X-Naver-Client-Secret": process.env.NAVER_CLIENT_SECRET,
    },
  });
  if (!res.ok) {
    throw new Error(`네이버 API 오류 (HTTP ${res.status}): ${await res.text()}`);
  }
  const data = await res.json();
  const result = {
    total: data.total, // 검색 결과 전체 개수 → blogCount로 사용
    items: (data.items || []).map((it) => ({
      title: cleanText(it.title),
      link: it.link,
      description: cleanText(it.description), // API가 주는 짧은 요약 스니펫
      blogger: it.bloggername,
      date: it.postdate,
    })),
  };
  setCached(cacheKey, result);
  return result;
}
