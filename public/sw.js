// 🎫 트래블 패스 — 오프라인 저장 (2026-08-20 사용자 결정 "프리미엄 기능 만들기").
//
//   여행자는 지하철·해외 로밍 끊김 속에서 앱을 연다. 이 워커가:
//     · 앱 껍데기(/, /app.js, 로고)를 설치 때 저장한다 — 꺼져 있어도 앱이 뜬다
//     · /api/restaurants 응답을 "보이는 대로" 저장한다 — 한 번 본 목록·찜 목록은
//       오프라인에서도 다시 열린다 (stale-while-revalidate: 저장본을 먼저 주고 뒤로 갱신)
//   ⚠️ 사진·외부 도메인은 저장하지 않는다 — 캐시가 무한히 크는 것을 막는다.
//   버전을 올리면(아래 V) 옛 캐시는 activate 때 지워진다.
const V = "kfood-v18";   // 2026-09-14 아이콘 한 벌 추가 — index.html 이 바뀌어 옛 저장본을 비운다
const SHELL = ["/", "/app.js", "/logo.png", "/logo-dark.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== V).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;

  // API: 네트워크 우선, 성공하면 저장, 실패(오프라인)하면 저장본
  if (url.pathname.startsWith("/api/restaurants")) {
    e.respondWith(
      fetch(e.request)
        .then((res) => {
          if (res.ok) { const copy = res.clone(); caches.open(V).then((c) => c.put(e.request, copy)); }
          return res;
        })
        .catch(() => caches.match(e.request))
    );
    return;
  }
  // 껍데기(/, app.js, 로고): 저장본을 먼저 주되 **뒤에서 새 버전을 받아 다음 열기에 반영**.
  // ⚠️ 2026-08-21 교훈: 처음엔 캐시 우선(갱신 없음)으로 만들었더니, 한 번 방문한 폰은
  //    새 배포가 나와도 영원히 옛 화면을 봤다 — 사용자가 "그대로인데"로 발견했다.
  if (SHELL.includes(url.pathname)) {
    e.respondWith(
      caches.match(e.request).then((hit) => {
        const refresh = fetch(e.request).then((res) => {
          if (res.ok) { const copy = res.clone(); caches.open(V).then((c) => c.put(e.request, copy)); }
          return res;
        }).catch(() => hit);
        return hit || refresh;
      })
    );
    return;
  }
  // 🐛 2026-09-09 교훈: "거의 안 바뀌고, 바뀌면 파일 이름이 바뀐다"는 가정이 깨졌다 —
  //    같은 파일명(caticons/krmeal.png 등)의 내용만 바꾸는 일이 실제로 생겨서, 캐시 우선이면
  //    한 번이라도 앱을 열어 본 사람은 새 아이콘을 영원히 못 본다("아이콘 그대로야" 신고).
  //    SHELL과 같은 방식으로 바꾼다 — 저장본을 먼저 주되 뒤에서 새 버전을 받아 다음 열기에 반영.
  if (url.pathname.startsWith("/caticons/") || url.pathname.startsWith("/img/")) {
    e.respondWith(
      caches.match(e.request).then((hit) => {
        const refresh = fetch(e.request).then((res) => {
          if (res.ok) { const copy = res.clone(); caches.open(V).then((c) => c.put(e.request, copy)); }
          return res;
        }).catch(() => hit);
        return hit || refresh;
      })
    );
  }
});
