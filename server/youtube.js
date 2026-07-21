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
      videoId: it.id.videoId,
      title: it.snippet.title,
      link: `https://www.youtube.com/watch?v=${it.id.videoId}`,
      thumbnail: it.snippet.thumbnails?.medium?.url || it.snippet.thumbnails?.default?.url,
      channel: it.snippet.channelTitle,
      channelId: it.snippet.channelId,
      publishedAt: it.snippet.publishedAt,
    })),
  };
  setCached(cacheKey, result);
  return result;
}

// ISO 8601 길이(예: "PT1M5S", "PT48S")를 초로 바꾼다.
function parseDurationSec(iso) {
  const m = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(iso || "");
  if (!m) return 0;
  return (Number(m[1] || 0) * 3600) + (Number(m[2] || 0) * 60) + Number(m[3] || 0);
}

// 영상들의 길이(초)를 한 번에 받아온다. videos.list는 호출 1회 1유닛(검색의 1/100), 50개씩.
// 길이가 60초 이하면 쇼츠(세로 영상)로 보고, 카드 썸네일에서 제외하는 데 쓴다.
export async function fetchVideoDurations(videoIds) {
  const ids = [...new Set((videoIds || []).filter(Boolean))];
  if (ids.length === 0) return {};
  const result = {};
  for (let i = 0; i < ids.length; i += 50) {
    const batch = ids.slice(i, i + 50);
    const url =
      "https://www.googleapis.com/youtube/v3/videos" +
      `?part=contentDetails&id=${batch.join(",")}&key=${process.env.YOUTUBE_API_KEY}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`유튜브 영상 API 오류 (HTTP ${res.status}): ${await res.text()}`);
    const data = await res.json();
    for (const v of data.items || []) {
      result[v.id] = parseDurationSec(v.contentDetails && v.contentDetails.duration);
    }
  }
  return result;
}

// 정치인이 나온 영상 판별: 카드 썸네일에 정치인 얼굴이 뜨지 않도록,
// 영상 제목·채널명에 주요 정치인 이름이나 정치 용어가 있으면 썸네일 후보에서 제외한다.
// (사진 자체를 인식할 수는 없어 제목·채널명 기준으로 거른다. '관련 영상' 목록에서는 빼지 않는다.)
const POLITICAL_WORDS = [
  // 주요 정치인 이름 (전·현직 대통령, 당 대표급)
  "이재명", "윤석열", "문재인", "박근혜", "이명박", "노무현", "김대중", "김영삼",
  "한동훈", "홍준표", "오세훈", "안철수", "이준석", "조국", "김문수", "나경원",
  "원희룡", "유승민", "심상정", "추미애", "김동연", "김경수", "김부겸", "황교안", "우원식",
  // 정치 일반 용어·정당명
  "대통령", "국회의원", "대선", "총선", "지방선거", "선거 유세", "유세",
  "민주당", "국민의힘", "개혁신당", "정의당", "진보당", "조국혁신당", "청와대",
];
export function isPoliticalVideo(v) {
  const text = `${(v && v.title) || ""} ${(v && v.channel) || ""}`;
  return POLITICAL_WORDS.some((w) => text.includes(w));
}

// 부정적 내용 영상 판별: 위생 논란·폐업·혹평 같은 제목의 썸네일이 카드에 뜨지 않게 한다.
// 주의: '후회'(안 가면 후회), '충격'(충격적인 맛)처럼 먹방에서 칭찬으로 쓰이는 낚시성 단어는
// 넣지 않는다. 실제 데이터로 검사해 오탐이 없는 단어만 골랐다.
const NEGATIVE_WORDS = [
  "논란", "위생", "식중독", "바퀴벌레", "곰팡이", "이물질", "불량",
  "폐업", "영업정지", "문 닫", "철거", "망했",
  "사망", "사건", "화재", "고발", "사기", "갑질", "불친절",
  "최악", "실망", "맛없", "노맛", "비추", "환불", "욕설", "혐오",
];
export function isNegativeVideo(v) {
  const text = `${(v && v.title) || ""} ${(v && v.channel) || ""}`;
  return NEGATIVE_WORDS.some((w) => text.includes(w));
}

// 카드 썸네일로 쓰면 안 되는 영상: 정치인 등장 또는 부정적 내용.
export function isBlockedThumbnail(v) {
  return isPoliticalVideo(v) || isNegativeVideo(v);
}

// 채널들의 구독자(팔로워) 수를 한 번에 받아온다.
// channels.list는 호출 1회에 1유닛(검색의 1/100)이고 한 번에 50개까지 조회 가능.
// '관련 유튜브 영상'을 구독자 많은 순으로 정렬하는 데 쓴다.
export async function fetchSubscriberCounts(channelIds) {
  const ids = [...new Set((channelIds || []).filter(Boolean))];
  if (ids.length === 0) return {};
  const cacheKey = `yt-subs:${ids.slice().sort().join(",")}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const result = {};
  for (let i = 0; i < ids.length; i += 50) {
    const batch = ids.slice(i, i + 50);
    const url =
      "https://www.googleapis.com/youtube/v3/channels" +
      `?part=statistics&id=${batch.join(",")}&key=${process.env.YOUTUBE_API_KEY}`;
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`유튜브 채널 API 오류 (HTTP ${res.status}): ${await res.text()}`);
    }
    const data = await res.json();
    for (const ch of data.items || []) {
      // 일부 채널은 구독자 수 비공개(hiddenSubscriberCount) → 0으로 취급
      result[ch.id] = Number((ch.statistics && ch.statistics.subscriberCount) || 0);
    }
  }
  setCached(cacheKey, result);
  return result;
}
