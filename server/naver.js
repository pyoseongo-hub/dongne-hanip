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
