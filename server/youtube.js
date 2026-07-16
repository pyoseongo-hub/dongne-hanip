// 유튜브 Data API v3 연동 (search.list).
// 문서: https://developers.google.com/youtube/v3/docs/search/list
// search.list는 호출 1번에 100유닛을 쓰고 하루 무료 할당량이 10,000유닛이므로
// 하루 최대 100회 검색 가능 → cache.js의 24시간 캐시가 필수다.
import { getCached, setCached } from "./cache.js";

export function youtubeConfigured() {
  return Boolean(process.env.YOUTUBE_API_KEY);
}

export async function searchVideos(query, maxResults = 10) {
  const cacheKey = `youtube:${query}:${maxResults}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const url =
    "https://www.googleapis.com/youtube/v3/search" +
    `?part=snippet&type=video&maxResults=${maxResults}` +
    `&q=${encodeURIComponent(query)}` +
    `&key=${process.env.YOUTUBE_API_KEY}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`유튜브 API 오류 (HTTP ${res.status}): ${await res.text()}`);
  }
  const data = await res.json();
  const result = {
    // totalResults는 유튜브가 알려주는 대략적인 전체 개수 → ytCount로 사용
    total: data.pageInfo ? data.pageInfo.totalResults : 0,
    items: (data.items || []).map((it) => ({
      title: it.snippet.title,
      link: `https://www.youtube.com/watch?v=${it.id.videoId}`,
      thumbnail: it.snippet.thumbnails?.medium?.url || it.snippet.thumbnails?.default?.url,
      channel: it.snippet.channelTitle,
      publishedAt: it.snippet.publishedAt,
    })),
  };
  setCached(cacheKey, result);
  return result;
}
