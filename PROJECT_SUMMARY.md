# Kfood — 한 장 요약

외국인 관광객에게 **광고·협찬을 걸러낸** 한국 맛집을 보여주는 웹앱. 12개 언어.
공개 주소 **https://kfood-t493.onrender.com**

- **규모** — 실존 맛집 **207,312곳** (전국 17개 시·도)
- **등급** — `gold` 21 · `red` 529 · `green` 3,791 · `black` 202,929
  블로그 언급 수와 유튜브 영상으로 매긴다. **식당에서 돈을 받고 올려 주지 않는다** — 이 앱의 존재 이유다.
- **고정비** — 월 약 11,500원(Render + 도메인, 외부 API는 무료 범위)

> 더 깊은 배경과 작업 규칙은 `CLAUDE.md`, 전체 기록은 `docs/HANDOFF.md`.
> ⚠️ 저장소는 **비공개로 유지**한다 (`docs/` 안에 외부에 드러나면 안 되는 운영 기록이 있다).
> ⚠️ 루트의 `README.md` 는 오래된 구조를 설명한다(`public/index.html` 이 앱 화면이라고 적혀 있다).
>    실제 화면은 `public/app.jsx` 다 — 이 문서를 기준으로 볼 것.

---

## 폴더 구조

```
dongne-hanip/
├── public/              프론트엔드 (빌드 도구 없음)
│   ├── app.jsx          ★ 화면 전체가 이 한 파일. React + JSX, 약 9,900줄
│   ├── app.js           app.jsx 를 Babel 로 변환한 결과 (git 에 없음 — 서버가 만든다)
│   ├── index.html       껍데기. vendor/react*.js 와 app.js 를 불러온다
│   └── vendor/          React·ReactDOM 를 직접 넣어 둠 (npm 번들러 안 씀)
├── server/
│   ├── index.js         ★ 서버 본체 (Express). API·SEO 페이지·딥링크
│   ├── catalog.js       목록 거르기·정렬·검색
│   ├── seed.js          ★ 가게 자료 본체 (62 MB, 약 106만 줄)
│   ├── *-store.js       딸린 자료를 읽어 들이는 얇은 층 (coords·station·photos·blog·youtube·cuisine)
│   ├── *-data.json      그 자료들 (아래 «장소 데이터» 참고)
│   ├── naver.js kakao.js youtube.js google-places.js   외부 API 호출
│   ├── grade-rules.js   등급 판정 규칙 (광고 글 거르기 포함)
│   └── seo-*.js         언어별 SEO 페이지·사이트맵
├── scripts/             55개. 발굴·번역·사진·감사 등 손이나 Actions 로 돌리는 것들
├── data/                사전·장부 (대부분 gitignore, 예외는 .gitignore 주석 참고)
│   └── cuisine-i18n.json  음식 종류 번역 사전 1,104가지
├── docs/                작업 기록·계획·조사 (한국어)
├── .github/workflows/   26개. 발굴·번역·사진 받기·감사·요금 감시
└── render.yaml          배포 설정
```

## 사용 기술

| | |
|---|---|
| 서버 | **Node.js 18+**, **Express 4**, ESM(`"type": "module"`) |
| 화면 | **React 18 + JSX**. 번들러·프레임워크 없음 — `@babel/standalone` 으로 서버가 변환 |
| 자료 | **파일 기반**. 데이터베이스가 없다. seed.js(자바스크립트) + JSON 몇 개를 메모리에 올린다 |
| 외부 API | 네이버 검색(블로그·지역) · 카카오 지역검색 · 유튜브 Data · 구글 Places · 구글 번역 |
| 의존성 | `express` `compression` `dotenv` `@babel/standalone` — **네 개가 전부** |

**빌드 방식** — `npm start` 가 `prestart` 로 `scripts/compile-frontend.mjs` 를 돌려
`public/app.jsx → public/app.js` 를 만든다. `app.js` 는 git 에 없다(빌드 결과물).
그래서 **`app.jsx` 를 고치면 반드시 다시 빌드**해야 화면에 반영된다.

## 배포 방식

- **Render.com** 에 `render.yaml`(Blueprint)로 올린다. `plan: standard`(2 GB) —
  자료가 커지며 512 MB 에서 죽은 적이 있어 올렸다.
- **배포 브랜치는 `claude/new-session-in59ck`** 다. 여기에 푸시하면 Render 가 자동 배포한다.
  (작업 브랜치는 회차마다 따로 있고, **두 곳 다 푸시**해야 앱에 반영된다.)
- 커밋 메시지에 `[skip render]` 가 있으면 배포를 건너뛴다(자동 자료 갱신 커밋에 쓴다).
- 실행: `buildCommand: npm install` → `startCommand: npm start`

**열쇠(비밀값)는 저장소에 없다.** `render.yaml` 에는 **이름만** 적혀 있고(`sync: false`),
값은 Render 대시보드와 GitHub Actions Secrets 에만 넣는다. 쓰는 이름:
`NAVER_CLIENT_ID` · `NAVER_CLIENT_SECRET` · `KAKAO_REST_API_KEY` ·
`YOUTUBE_API_KEY` · `GOOGLE_PLACES_API_KEY` · `GOOGLE_TRANSLATE_API_KEY`.
`.env` 는 gitignore 에 있다. **어떤 값도 코드·문서에 적지 않는다.**

---

## 장소 데이터의 형태

가게 하나는 **여러 파일에 나뉘어** 있고 **`id` 하나로 이어진다.**
서버가 켜질 때 이것들을 메모리에서 합쳐 하나의 객체로 만든다(`enrichRestaurant`).

### ① `server/seed.js` — 본체 (207,312곳)

```js
{
  id: 1,
  grade: "red",                  // gold · red · green · black
  region: "성수동",               // 법정동. 화면의 동네 이름
  category: "food",              // food · cafe · dessert …
  name: "소문난성수감자탕",
  nameEn: "Somunnan Seongsu Gamjatang",
  nameJa: "ソムンナン聖水カムジャタン",   // 한자 이름이 있는 곳만 (1,332곳)
  nameZh: "闻名圣水脊骨土豆汤",          // 없으면 앱이 nameEn 으로 대신 보여 준다
  cuisine: "감자탕",              // ★ 음식 종류의 한국어 원문 — 번역은 사전에서 붙인다
  cuisineEn: "Gamjatang",        // 그 집만의 값일 때만 여기 있다 (9,542칸)
  rating: 4.6,
  station: { … },                // 손으로 확인해 둔 역 (201곳) — ③ 보다 우선
  image: "/img/gamjatang1?e=🍲",
  summary: "성수동에서 오래 자리를 지킨…",   // 손으로 쓴 소개글 (1,213곳)
  summaryEn / summaryJa / summaryZh / summaryZhTW / summaryVi,
  menu: [ … ], faqs: [ … ], awards: [ … ],
  solo: true, spice: 1, naverPlaceId: "11721256",
}
```

**소개글의 98.5%(204,163곳)는 seed.js 에 없다.** `{동네}에 있는 {음식} 집.` 이라는 틀이라
**앱이 그 자리에서 언어별로 만들어 낸다**(`localSummary()` in `public/app.jsx`).
그래서 번역도, 파일 용량도 들지 않는다.

### ② `data/cuisine-i18n.json` — 음식 종류 번역 사전 (1,104가지 · 0.2 MB)

```json
{ "감자탕": { "cuisineEn": "Gamjatang (pork bone stew)", "cuisineJa": "カムジャタン",
             "cuisineZh": "脊骨土豆汤", "cuisineZhTW": "脊骨土豆湯", "cuisineVi": "Canh xương heo" } }
```

서로 다른 값이 1,104가지뿐인데 207,312번 저장돼 있어서 seed.js 가 **28.9 MB** 컸다.
사전으로 빼고 `server/cuisine-store.js` 가 서버 시작 때 **빈 칸만** 채운다.
덕분에 **새 언어를 넣어도 seed.js 는 안 커진다.**

### ③ 딸린 자료 — 전부 `id` 를 열쇠로 하는 JSON

| 파일 | 담긴 것 | 곳 수 |
|---|---|---|
| `server/coords-data.json` | **좌표와 지번 주소** | 158,200 |
| `server/station-data.json` | **가장 가까운 지하철역** | 35,678 |
| `server/blog-data.json` | 블로그 언급 수·글 목록 (등급의 근거) | — |
| `server/youtube-data.json` | 관련 유튜브 영상 | — |
| `server/photos-data.json`, `photo-gallery.json` | 사진과 출처 | 5,673 |
| `server/badges-data.json` | 백년가게·착한가격업소 등 공공 인증 | — |

**좌표 (`coords-data.json`)** — `scripts/fetch-coords.mjs` 가 채운다.

```json
"1": { "lat": 37.542837, "lng": 127.054387,
       "matchedName": "소문난성수감자탕",
       "address": "서울특별시 성동구 성수동2가 315-100",
       "at": "2026-08-04" }
```

- `lat`/`lng` → 길찾기 딥링크가 **목적지를 확정**하는 데 쓴다(이름만으로는 엉뚱한 곳이 열린다).
- `address` 는 **한국어 지번 주소**다. 상세 화면의 **택시 카드**(기사님께 보여 주는 화면)가 쓴다.
- `matchedName` 은 검색이 돌려준 진짜 상호다. 새 가게를 넣기 전 **상호가 맞는지 대조**하는 데 쓴다.
- 좌표가 없는 곳은 이름으로 길찾기가 열린다 — **빈 칸이 틀린 좌표보다 낫다.**

**가까운 역 (`station-data.json`)** — `scripts/find-nearest-station.mjs` 가 채운다.

```json
"45": { "name": "칠성시장역", "line": "대구1호선", "distance": 565,
        "lat": 35.876101, "lng": 128.605134, "at": "2026-09-11" }
```

- `distance` 는 미터. 화면에 "가까운 역"으로 뜨고, 그 역까지의 길찾기 버튼이 함께 나온다.
- seed.js 에 손으로 넣은 `station` **객체**가 있으면 **그게 이긴다**(201곳).
  그쪽은 역 이름의 번역(`nameEn`·`nameJa`·`nameZh`)까지 있어 기계가 받은 것보다 낫다.
- 다만 seed 의 `station` 이 **문자열**인 곳이 293곳 있다("속리산 법주사" 같은 랜드마크).
  지하철역이 아니므로 **이쪽은 받아 둔 값으로 덮는다.** (둘을 합쳐 494곳)

---

## 길찾기 버튼은 어디 있나

**전부 `public/app.jsx` 안에 있다.** (줄 번호는 파일이 바뀌면 밀리니 함수 이름으로 찾을 것)

| 무엇 | 위치 | 하는 일 |
|---|---|---|
| **길찾기 칸(UI)** | `public/app.jsx` · 상세 화면, `t.transitDirections`(전철·버스로 가기) 근처 **≈ 8014–8030줄** | **카카오맵 / 네이버지도** 버튼 두 개 |
| `openNaverMap()` | `public/app.jsx` **≈ 6429줄** | 네이버 지도 딥링크를 만들어 연다. `mode: "route"`면 길찾기, `"search"`면 검색 |
| `kakaoMapRouteUrl()` | `public/app.jsx` **≈ 6490줄** | 카카오맵 길찾기 주소를 만든다 |
| `kakaoMapSearchUrl()` | `public/app.jsx` **≈ 4370줄** | 카카오맵 검색 주소 |
| `mapSearchQuery(r)` | `public/app.jsx` **≈ 4377줄** | 목적지 문자열 = `r.mapQuery` 또는 `이름 + " " + 동네` |
| 역까지 길찾기 | 같은 파일 · 가까운 역 카드 안 (`onNaver={() => openNaverMap(...)}`) | 그 역으로 길찾기 |
| 여행 계획 화면의 🧭 | 같은 파일 **≈ 6935줄** | 목록에서 바로 길찾기 |

길찾기에 넘기는 값은 **좌표(`r.lat`/`r.lng`)와 표시 이름**이다.
좌표는 위 ③ `coords-data.json` 에서 오고, 서버가 응답에 실어 보낸다.

---

## 처음 돌려 보려면

```bash
npm install
npm start          # http://localhost:3000
```

열쇠가 없어도 돈다 — 저장된 자료만 쓰고 외부 API 는 안 부른다(시작 화면에 "키 없음"이라고 뜬다).
`public/app.jsx` 를 고쳤으면 `node scripts/compile-frontend.mjs` 를 돌리거나 `npm start` 를 다시 한다.

자세한 실행·배포 안내는 `docs/PC에서-실행하기.md` 와 `docs/배포하기.md`.
