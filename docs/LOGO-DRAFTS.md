# K Food 로고 시안 6종 — SVG 제작본

마지막 업데이트: 2026-07-25

> ⚠️ 이 문서는 **참고자료 기반 시안**입니다. 이후 참고자료를 쓰지 않고 단청 문양·안료색으로
> 새로 창작한 6종이 있습니다 → **[docs/LOGO-DANCHEONG.md](LOGO-DANCHEONG.md)**

참고자료(`docs/LOGO-REFERENCE.md`)의 시안 6종을 **직접 SVG로 다시 그린 결과물**입니다.
아직 앱에는 적용하지 않았습니다 — 파일만 만들어 둔 단계입니다.

| | 파일 | 미리보기 |
|---|---|---|
| 01 | [`logo-drafts/01-hanok-seal-spoon.svg`](logo-drafts/01-hanok-seal-spoon.svg) | ![01](logo-drafts/preview/01-hanok-seal-spoon.png) |
| 02 | [`logo-drafts/02-norigae-tassel.svg`](logo-drafts/02-norigae-tassel.svg) | ![02](logo-drafts/preview/02-norigae-tassel.png) |
| 03 | [`logo-drafts/03-changsal-lattice.svg`](logo-drafts/03-changsal-lattice.svg) | ![03](logo-drafts/preview/03-changsal-lattice.png) |
| 04 | [`logo-drafts/04-dancheong-medallion.svg`](logo-drafts/04-dancheong-medallion.svg) | ![04](logo-drafts/preview/04-dancheong-medallion.png) |
| 05 | [`logo-drafts/05-hanok-dancheong-band.svg`](logo-drafts/05-hanok-dancheong-band.svg) | ![05](logo-drafts/preview/05-hanok-dancheong-band.png) |
| 06 | [`logo-drafts/06-dancheong-band-only.svg`](logo-drafts/06-dancheong-band-only.svg) | ![06](logo-drafts/preview/06-dancheong-band-only.png) |

> `preview/*.png`는 그냥 눈으로 보기 위한 사진입니다. **실제로 쓰는 건 `.svg` 파일**이고,
> SVG는 아무리 확대해도 뭉개지지 않습니다.

---

## 참고자료 이미지와 무엇이 다른가

| | 참고자료 PNG | 이번 SVG |
|---|---|---|
| 형식 | 래스터(픽셀) — 확대하면 뭉개짐 | 벡터 — 어떤 크기에도 선명 |
| 색 수정 | 불가 | 코드에서 색상값만 바꾸면 즉시 반영 |
| 글자 | 이미지에 구워져 있음 | **글자도 도형으로 직접 그림** — 폰트 설치 없이 어디서나 같게 보임 |
| 워터마크 | 06번에 "AI로 생성한 콘텐츠" 박혀 있음 | 없음 (처음부터 새로 그림) |
| 용량 | 장당 400~500KB | 장당 2~17KB |

워드마크(`Kfood` 글자)는 폰트를 불러오지 않고 **직접 그린 도형**입니다.
폰트 파일이 없는 환경(다른 PC, 인쇄소, 브라우저)에서도 모양이 절대 바뀌지 않고,
글꼴 라이선스 문제도 생기지 않습니다. 두 가지 스타일을 만들었습니다.

- **하이컨트라스트 세리프** (01·02·05·06) — 굵은 세로획 + 머리카락처럼 얇은 가로획. 고급 다이닝 느낌.
- **기하학 산세리프** (03·04) — 원과 직선으로만 만든 글자. 03은 가늘게, 04는 굵게.

## 색상값

| 시안 | 색 |
|---|---|
| 01 | 먹색 `#222325` · 금색 `#B49967` |
| 02 | 브라운 `#9C8168` |
| 03 | 브라운 `#916D4A` |
| 04 | 진녹 `#096038` · 연녹 `#43A865` · 적 `#F13C2E` · 청 `#327EBA` · 감청 `#022646` · 주황 `#F5A623` |
| 05·06 | 먹색 `#393430` · 테라코타 `#A05B4E` · 세이지 `#667668` · 골드 `#C1A26B` |

## 크기(비율)

| 시안 | viewBox | 비율 | 성격 |
|---|---|---|---|
| 01 | 480×516 | 거의 정사각 | 세로형 조합 |
| 02 | 480×700 | 세로로 김 | 헤더에는 부적합, 포스터·배너용 |
| 03 | 480×470 | 정사각 | 아이콘 + 워드마크 |
| 04 | 480×552 | 세로형 | 컬러풀, SNS용 |
| 05 | 480×462 | 가로로 넓음 | 헤더에 가장 잘 맞음 |
| 06 | 480×286 | 가로로 아주 넓음 | 헤더 한 줄용 |

---

## 아직 안 한 것 (채택 후 필요한 작업)

- [ ] **파비콘·앱 아이콘용 축소판** — 지금 6종은 전부 "심볼 + 글자" 한 세트입니다.
      16px 파비콘에는 글자가 안 보이므로, 채택 시안의 **심볼만 떼어내 굵게 다시 그린**
      별도 파일이 필요합니다. 03은 원래 아이콘 모양이라 이 작업이 가장 쉽습니다.
- [ ] **다크모드 색** — 01·05·06의 먹색 선은 다크 배경(`#131316`)에서 안 보입니다.
      다크용 대체색(밝은 골드 또는 오프화이트) 지정 필요.
- [ ] **가로 배치(심볼 옆에 글자) 버전** — 지금은 전부 세로 배치입니다.
      앱 헤더는 높이가 좁아 가로 배치가 더 맞을 수 있습니다.
- [ ] **앱 적용** — `public/index.html` 파비콘, `public/app.jsx:3435` 워드마크 교체.
- [ ] 상표 확인 (`Kfood`는 일반명사에 가까워 심볼과 묶어서 검토 권장).

## 파일을 고치고 싶을 때

시안의 색이나 크기를 바꾸려면 생성 스크립트를 고친 뒤 다시 실행하면 6개가 한 번에 갱신됩니다.

```bash
python3 scripts/build-logo-drafts.py
```

(SVG 파일을 직접 열어 고쳐도 되지만, 다음에 스크립트를 돌리면 덮어써집니다.)
