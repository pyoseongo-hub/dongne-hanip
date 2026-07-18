# K Food 프로젝트 인수인계 문서 (새 세션 시작용)

> 새 세션 첫 메시지로 이렇게 입력하세요:
> **"claude/new-session-in59ck 브랜치에서 K Food 프로젝트 이어서 작업할게. docs/HANDOFF.md 읽고 시작해줘. 나는 프로그래밍을 전혀 모르니 각 단계마다 무슨 일이 일어나는지 짧게 설명해줘."**

마지막 업데이트: 2026-07-18

## 프로젝트 개요

- **K Food** (구 동네한입): 블로그·유튜브 언급 횟수를 근거로 맛집을 보여주는 웹앱
- 지역: 성수동·연남동·을지로·망원동 (실존 유명 맛집 6곳 seed)
- 사용자(개발 의뢰인)는 **프로그래밍을 전혀 모름** → 모든 단계에 짧은 비유 설명 필요
- 저장소: `pyoseongo-hub/dongne-hanip`, 모든 코드는 **`claude/new-session-in59ck` 브랜치**

## 현재 상태: 배포 완료, 실서비스 동작 중 ✅

- **공개 주소: https://kfood-t493.onrender.com** (Render 무료 호스팅)
- 실제 네이버 블로그 데이터 작동 확인됨 (예: 소문난성수감자탕 블로그 46,507건)
- 이 브랜치에 푸시하면 **자동 재배포**됨 (2~4분)
- 네이버 API 키는 Render 대시보드 Environment에 설정되어 있음 (git에는 없음, .env는 로컬용)
- 무료 플랜 특성: 15분 미사용 시 잠들고 첫 접속에 30초~1분 걸림 (정상)

## 기술 구조 (요약)

- Node.js + Express (`server/index.js`), 프론트는 React지만 빌드 도구 없이
  `public/app.jsx` → `npm start` 때 `scripts/compile-frontend.mjs`가 `app.js`로 사전 컴파일 (경량화: 6MB→200KB)
- `server/naver.js`(연결됨) · `server/kakao.js`(코드 완성, 키만 필요) · `server/youtube.js`(코드 완성, 키만 필요)
- 검색 결과 24시간 파일 캐시 (`server/cache.js`, 실패해도 메모리로 동작)
- 식당 이미지는 `/img/:seed` 라우트가 그리는 파스텔 음식 픽토그램 (저작권 안전)
- API가 실패하면 seed의 fallback 예시 데이터로 자동 전환 + 분홍 배너 표시

## 완료된 기능

- 12개 언어 UI, 브라우저 언어 자동 감지, 🌐 버튼 → 큰 버튼 언어 시트
- 영·일·중은 식당 이름/음식종류/지역/역 이름까지 현지 표기
- 가까운 지하철역 표시 + 대중교통 길찾기 (모든 언어에서 **네이버 지도 우선**, 구글은 보조 — 사용자 결정사항)
- 다크모드: **시안 A "소프트 차콜"** 적용 (차콜 배경 #1A1A1E + 카드 층 #26262B), 🌙/☀️ 토글, OLED 배터리 고려
- 언급 수 배지 분홍 강조 (타베로그 벤치마킹)
- 모바일 전체 화면 대응

## 관련 링크 (사용자의 Claude 계정 아티팩트)

- 휴대폰 데모(예시 데이터, 기본 English): https://claude.ai/code/artifact/a678a0fc-b42f-49cb-bfed-e70d444e321d
- PC 실행·키 발급·배포 가이드: https://claude.ai/code/artifact/f64cfdf4-d88f-408c-b2ba-d6aff0ca5ced
- 디자인 시안(다크·라이트): https://claude.ai/code/artifact/7c4767a1-80f7-4cf2-badb-44e7fd346b5f
- 벤치마킹 리포트(세계 맛집 앱·이미지 정책): https://claude.ai/code/artifact/7802d5d6-7be6-4c34-b757-b7a8c8e3c3e1

## 바로 다음 할 일 (대기 중)

1. **라이트모드 시안 선택 대기** — 시안 페이지의 1(에어비앤비 화이트) / 2(스칸디 웜그레이) / 3(비비드 마켓) 중 사용자가 고르면 적용. (추천: 2 — 적용된 차콜 다크와 한 세트)
2. **카카오 키** — developers.kakao.com에서 REST API 키 발급 → Render Environment에 `KAKAO_REST_API_KEY` 추가하면 다음 블로그 합산 (코드 준비 완료)
3. **유튜브 키** — Google Cloud Console에서 발급 → `YOUTUBE_API_KEY` 추가 → 유튜브 언급·출처 + **카드 이미지를 실제 영상 썸네일로 교체** 작업
4. 그 외 후보: 인플루언서 프로필 페이지, 찜 리스트 공유, AI 한줄 요약, 협찬 글 거르기 (벤치마킹 리포트의 제안 순서)

## 아직 예시(가짜) 데이터인 부분

- 메뉴별 언급 수, 인플루언서 목록(김맛있 등), FAQ 내용, 별점 — 실제 API로 채우는 건 향후 과제

## 꼭 지킬 것

- 블로그 **원문·사진 긁어오지 않기** (저작권) — API가 주는 제목·링크·요약 스니펫만
- `.env`와 API 키를 git에 올리지 않기 (이미 .gitignore 처리됨)
- 지도는 네이버 우선 (한국 정확도 — 사용자 결정), 구글은 보조 링크
- 커밋·푸시는 `claude/new-session-in59ck` 브랜치로만
