// 카카오(다음) 블로그 검색 API 연동.
// 문서: https://developers.kakao.com/docs/latest/ko/daum-search/dev-guide#search-blog
// 저작권 주의: 블로그 원문은 가져오지 않는다. API가 돌려주는
// 제목/링크/짧은 요약 스니펫만 사용한다.
import { getCached, setCached } from "./cache.js";

export function kakaoConfigured() {
  return Boolean(process.env.KAKAO_REST_API_KEY);
}

// 카카오도 검색어 일치 부분을 <b>태그로 감싸 보내므로 제거하고,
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

export async function searchDaumBlog(query, size = 10) {
  const cacheKey = `kakao-blog:${query}:${size}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const url =
    "https://dapi.kakao.com/v2/search/blog" +
    `?query=${encodeURIComponent(query)}&size=${size}&sort=accuracy`;
  const res = await fetch(url, {
    headers: { Authorization: `KakaoAK ${process.env.KAKAO_REST_API_KEY}` },
  });
  if (!res.ok) {
    throw new Error(`카카오 API 오류 (HTTP ${res.status}): ${await res.text()}`);
  }
  const data = await res.json();
  const result = {
    total: data.meta ? data.meta.total_count : 0, // 전체 결과 개수 → blogCount에 합산
    items: (data.documents || []).map((it) => ({
      title: cleanText(it.title),
      link: it.url,
      description: cleanText(it.contents), // API가 주는 짧은 요약 스니펫
      blogger: it.blogname,
      date: it.datetime,
    })),
  };
  setCached(cacheKey, result);
  return result;
}
