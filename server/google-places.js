// Google Places API (New)를 이용해 식당의 실제 사진을 찾는다.
// 문서: https://developers.google.com/maps/documentation/places/web-service/place-photos
//
// 왜 필요한가?
//   지금까지는 유튜브 썸네일(먹방 영상 캡처) 아니면 서버가 그린 파스텔 그림(픽토그램)만 썼다.
//   유튜브 썸네일은 사람·매장 간판이 크게 나오거나, 가끔 부정적인 문구가 박혀 있기도 하다.
//   Google 지도에 등록된 실제 사진(대부분 음식·매장 사진)을 한 번만 받아서 저장해두면
//   더 먹음직스럽고 안전한 이미지를 보여줄 수 있다.
//
// 비용: Text Search(찾기) + Photo(사진) 호출 각각 과금되지만, 2025년 3월부터
//   매달 무료 한도(Essentials 10,000회 + Pro 5,000회)가 있어 138곳을 한 번 받는 정도는 무료.

export function placesConfigured() {
  return Boolean(process.env.GOOGLE_PLACES_API_KEY);
}

// 식당 이름+지역으로 Google Places를 검색해 첫 번째 사진 정보를 찾는다.
// 반환: { photoName, authorName, authorUri } 또는 사진이 없으면 null.
export async function findPlacePhoto(query) {
  const key = process.env.GOOGLE_PLACES_API_KEY;
  const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": key,
      "X-Goog-FieldMask": "places.id,places.displayName,places.photos",
    },
    body: JSON.stringify({ textQuery: query, languageCode: "ko", maxResultCount: 1 }),
  });
  if (!res.ok) {
    throw new Error(`Google Places 검색 오류 (HTTP ${res.status}): ${await res.text()}`);
  }
  const data = await res.json();
  const place = data.places && data.places[0];
  const photo = place && place.photos && place.photos[0];
  if (!photo) return null;
  const author = photo.authorAttributions && photo.authorAttributions[0];
  return {
    photoName: photo.name, // 예: "places/PLACE_ID/photos/PHOTO_REF"
    authorName: (author && author.displayName) || null,
    authorUri: (author && author.uri) || null,
  };
}

// 사진 실제 이미지 바이트를 받아온다 (Buffer + content-type).
export async function fetchPhotoBytes(photoName, maxWidthPx = 1200) {
  const key = process.env.GOOGLE_PLACES_API_KEY;
  const url = `https://places.googleapis.com/v1/${photoName}/media?maxWidthPx=${maxWidthPx}&key=${key}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Google Places 사진 오류 (HTTP ${res.status}): ${await res.text()}`);
  }
  const contentType = res.headers.get("content-type") || "image/jpeg";
  const buffer = Buffer.from(await res.arrayBuffer());
  return { buffer, contentType };
}
