// Google Places API (New)를 이용해 식당의 실제 사진을 찾는다.
// 문서: https://developers.google.com/maps/documentation/places/web-service/place-photos
//
// 왜 필요한가?
//   지금까지는 유튜브 썸네일(먹방 영상 캡처) 아니면 서버가 그린 파스텔 그림(픽토그램)만 썼다.
//   유튜브 썸네일은 사람·매장 간판이 크게 나오거나, 가끔 부정적인 문구가 박혀 있기도 하다.
//   Google 지도에 등록된 실제 사진(대부분 음식·매장 사진)을 한 번만 받아서 저장해두면
//   더 먹음직스럽고 안전한 이미지를 보여줄 수 있다.
//
// 💸 비용: Text Search(찾기) + Photo(사진) 호출이 **전부 과금**이다.
//   ⚠️ 예전 주석에 "매달 무료 한도(Essentials 10,000 + Pro 5,000)"라고 적혀 있었는데,
//   **2026-08-03 사용자가 실제 결제 화면으로 확인한 결과 이 계정에 그런 무료는 없다.**
//   그 주석을 근거로 전량 수집을 돌리다 무료 크레딧 $300을 태웠다. 검증 안 된 지식을
//   코드 주석에 사실처럼 적으면 다음 사람이 그걸 믿고 돈을 쓴다 — 아래 호출 대장(ledger)이
//   기본 상한 0으로 잠그는 이유다.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export function placesConfigured() {
  return Boolean(process.env.GOOGLE_PLACES_API_KEY);
}

// 💸 **호출 대장(ledger) — 예산 없이는 한 번도 안 부른다** (2026-08-03 신설, 같은 날 잠금 강화).
//
//   왜: 무료 크레딧 $300을 사진 전량 수집(검증 없음, 갤러리 6장씩)으로 태웠고,
//   "매달 무료 쿼터가 있다"는 검증 안 된 가정으로 재검증을 돌리다 사용자가 결제 화면으로
//   **이 계정에 무료는 없다**는 것을 확인해 줬다. "조심히 쓰자"는 다짐은 장치가 아니다.
//
//   규칙: **기본 상한 0.** 즉 아무 예산도 명시하지 않으면 구글 호출이 한 번도 안 나간다.
//   사진 작업을 돌리려면 사용자가 감수할 호출 수를 PLACES_TEXTSEARCH_CAP /
//   PLACES_PHOTO_CAP 환경변수(워크플로 입력)로 **직접** 정해야 한다.
//   매달 몇 번 불렀는지는 places-usage.json에 적는다 — 요금 대조용.
const USAGE_FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), "places-usage.json");
const USAGE_CAPS = {
  textSearch: Number(process.env.PLACES_TEXTSEARCH_CAP || 0),
  photoBytes: Number(process.env.PLACES_PHOTO_CAP || 0),
};
let usageCache = null;
function loadUsage() {
  if (usageCache === null) {
    try { usageCache = JSON.parse(fs.readFileSync(USAGE_FILE, "utf8")); } catch { usageCache = {}; }
  }
  return usageCache;
}
const monthKey = () => new Date().toISOString().slice(0, 7); // "2026-08"
export function placesUsageThisMonth() {
  const u = loadUsage()[monthKey()];
  return { textSearch: (u && u.textSearch) || 0, photoBytes: (u && u.photoBytes) || 0 };
}
function bumpUsage(kind) {
  const all = loadUsage();
  const m = monthKey();
  all[m] = all[m] || {};
  all[m][kind] = (all[m][kind] || 0) + 1;
  fs.writeFileSync(USAGE_FILE, JSON.stringify(all, null, 2) + "\n");
}
function guardUsage(kind) {
  const used = placesUsageThisMonth()[kind];
  if (used >= USAGE_CAPS[kind]) {
    const err = new Error(
      USAGE_CAPS[kind] === 0
        ? `구글 ${kind} 호출은 전부 과금이라 기본 잠금 상태다 — 사용자가 예산(호출 수)을 정해 ` +
          `PLACES_TEXTSEARCH_CAP/PLACES_PHOTO_CAP으로 넘겨야만 돈다.`
        : `이번 달 구글 ${kind} 호출이 ${used}회 — 사용자가 정한 상한 ${USAGE_CAPS[kind]}회에 닿아 멈춘다.`
    );
    err.fatal = true; // 부르는 쪽의 '즉시 멈춤' 갈래를 탄다
    throw err;
  }
}

// ⏱️ **응답이 안 오면 끊는다** (2026-08-01).
//   Node의 fetch는 **기본 시간 제한이 없다.** 구글이 응답을 안 주면 스크립트가
//   영원히 매달려 있고, GitHub Actions는 기본 6시간을 다 쓰고서야 죽는다.
//   1,929곳을 돌리는 작업에서 이건 '느린 것'이 아니라 '멈춘 것'이다.
const TIMEOUT_MS = Number(process.env.PLACES_TIMEOUT_MS || 20000);

// 🚦 **오류를 세 갈래로 나눈다.** 지금까지는 전부 똑같이 "실패 1건"으로 셌는데,
//   그러면 한도가 끊긴 뒤에도 남은 1,900번을 헛으로 때리며 시간만 쓴다.
//     · quota  — 한도 초과. **즉시 멈춰야 한다.** 더 때려도 다 실패한다.
//     · fatal  — 열쇠가 틀렸거나 API가 안 켜져 있다. 역시 즉시 멈춘다.
//     · 그 외  — 이 가게만의 문제(또는 일시적). 다음 가게로 넘어가면 된다.
//   부르는 쪽이 err.quota / err.fatal / err.transient를 보고 판단한다.
function classifyError(status, body) {
  const text = String(body || "");
  const isQuota = status === 429 || /RESOURCE_EXHAUSTED|rateLimitExceeded|dailyLimitExceeded|quota/i.test(text);
  // ⚠️ `API[_ ]KEY` — 밑줄만 보면 안 된다. 열쇠가 틀렸을 때 구글은
  //    **HTTP 400 "API key not valid"**(띄어쓰기)로 답한다. 밑줄만 찾으면 이게 안 잡혀
  //    '이 가게만의 문제'로 분류되고, 1,929곳을 전부 헛으로 때리게 된다.
  const isFatal = !isQuota && (status === 401 || status === 403 || /API[_ ]KEY|PERMISSION_DENIED|not enabled|billing/i.test(text));
  const err = new Error(
    `${isQuota ? "한도 초과" : isFatal ? "열쇠·권한 문제" : "요청 실패"} (HTTP ${status}): ${text.slice(0, 300)}`
  );
  err.quota = isQuota;
  err.fatal = isFatal;
  err.transient = !isQuota && !isFatal && status >= 500;
  return err;
}

// 시간 제한을 건 fetch. 제한에 걸리면 '일시적 실패'로 표시해 재시도할 수 있게 한다.
async function fetchWithTimeout(url, options = {}) {
  try {
    return await fetch(url, { ...options, signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (e) {
    const err = new Error(
      e.name === "TimeoutError" || e.name === "AbortError"
        ? `${TIMEOUT_MS}ms 안에 응답이 없어 끊었다`
        : `연결 실패: ${e.message}`
    );
    err.transient = true;   // 그물이 잠깐 나간 것일 수 있다 — 재시도 대상
    throw err;
  }
}

// 식당 이름+지역으로 Google Places를 검색해 첫 번째 사진 정보를 찾는다.
// 반환: { photoName, authorName, authorUri } 또는 사진이 없으면 null.
//
// ⚠️ 주의: Google이 반환하는 photos[0]은 대부분 "매장 대표 사진"(간판·건물 외관)이라
//   음식 사진이 아닐 확률이 높다. 실제 음식 사진이 필요하면 findPlacePhotoCandidates로
//   여러 장을 받아 사람이(또는 AI가 이미지를 직접 보고) 골라야 한다.
export async function findPlacePhoto(query) {
  const candidates = await findPlacePhotoCandidates(query, 1);
  return candidates[0] || null;
}

// 🏷️ **구글이 돌려준 가게가 정말 그 가게인가** (2026-08-02 신설 — 유튜브 사고와 같은 구조).
//   지금까지는 텍스트 검색 첫 결과의 사진을 **이름 대조 없이** 그대로 썼다.
//   구글이 그 가게를 못 찾으면 근처 다른 가게를 돌려주는데, 그 사진이 카드에 떴다.
//   비교 규칙: NFC 정규화 + 소문자 + 공백·괄호 제거 뒤, 한쪽이 다른 쪽을 품으면 같은 가게로
//   본다("가보정"↔"가보정 본점"). 둘 다 아니면 다른 가게다 — 사진을 쓰지 않는다.
const squeezeName = (s) =>
  String(s || "").normalize("NFC").toLowerCase().replace(/\(.*?\)/g, "").replace(/[\s·.,'"\-]/g, "");
export function placeNameMatches(googleName, seedName) {
  const a = squeezeName(googleName);
  const b = squeezeName(seedName);
  if (!a || !b) return false;
  return a.includes(b) || b.includes(a);
}

// 식당 이름+지역으로 Google Places를 검색해 등록된 사진 여러 장의 정보를 받아온다.
// 반환: [{ photoName, authorName, authorUri }, ...] (사진이 없으면 빈 배열)
export async function findPlacePhotoCandidates(query, maxCandidates = 6) {
  const key = process.env.GOOGLE_PLACES_API_KEY;
  guardUsage("textSearch");
  bumpUsage("textSearch");
  const res = await fetchWithTimeout("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": key,
      "X-Goog-FieldMask": "places.id,places.displayName,places.photos",
    },
    body: JSON.stringify({ textQuery: query, languageCode: "ko", maxResultCount: 1 }),
  });
  if (!res.ok) {
    throw classifyError(res.status, await res.text());
  }
  const data = await res.json();
  const place = data.places && data.places[0];
  const photos = (place && place.photos) || [];
  // 구글이 돌려준 가게 이름을 같이 넘긴다 — 받는 쪽이 상호와 대조해 다른 가게면 버려야 한다.
  const placeName = (place && place.displayName && place.displayName.text) || null;
  return photos.slice(0, maxCandidates).map((photo) => {
    const author = photo.authorAttributions && photo.authorAttributions[0];
    return {
      photoName: photo.name, // 예: "places/PLACE_ID/photos/PHOTO_REF"
      placeName,
      authorName: (author && author.displayName) || null,
      authorUri: (author && author.uri) || null,
    };
  });
}

// 사진 실제 이미지 바이트를 받아온다 (Buffer + content-type).
export async function fetchPhotoBytes(photoName, maxWidthPx = 1200) {
  const key = process.env.GOOGLE_PLACES_API_KEY;
  guardUsage("photoBytes");
  bumpUsage("photoBytes");
  const url = `https://places.googleapis.com/v1/${photoName}/media?maxWidthPx=${maxWidthPx}&key=${key}`;
  const res = await fetchWithTimeout(url);
  if (!res.ok) {
    throw classifyError(res.status, await res.text());
  }
  const contentType = res.headers.get("content-type") || "image/jpeg";
  const buffer = Buffer.from(await res.arrayBuffer());
  return { buffer, contentType };
}
