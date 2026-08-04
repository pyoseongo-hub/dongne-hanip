# 같이 점수판 — 작업 전에 읽을 것

보드게임 점수를 대신 세어 주는 안드로이드 앱(React + TypeScript → Capacitor).
쓰는 사람은 초등 고학년과 가족이다. **1차는 한 폰 모드** — 서버도 계정도 없다.

## 손대는 자리

| 무엇을 고치려면 | 어디를 본다 |
|---|---|
| 점수·라운드·차례 계산 | `src/game/engine.ts` (순수 함수) |
| 상태 바꾸기·저장 | `src/game/store.ts` |
| 화면 | `src/screens/*.tsx` |
| 버튼·숫자판·시트 | `src/components/*.tsx` |
| 색·글씨·버튼 규격 | `src/styles/global.css` (`:root` 변수) |
| 화면별 모양·가로모드 | `src/styles/components.css` |

## 지킬 것

- **상태를 바꾸는 길은 `store.ts` 하나뿐이다.** 화면은 `useStore()`로 읽기만 한다.
- **점수를 상태로 들고 있지 않는다.** move 목록을 `replay()`로 다시 더해서 낸다.
  그래야 기록시트에서 중간 줄을 지워도 합계·라운드·차례가 어긋나지 않는다.
  새 조작을 만들면 move 종류를 늘리고 `replay()`에 가지를 더한다.
- **디자인 규격은 명세에 못 박혀 있다.** 배경 `#1A2138`, 판 `#252E4D`, 강조 `#FFD600`,
  플레이어 6색은 `types.ts`의 `PLAYER_COLORS`. 제목·숫자는 Jua, 본문은 Noto Sans KR.
  **유아용 파스텔 금지** — 게임 로비 느낌으로.
- **버튼은 아랫면이 있는 3D(`.btn3d`)다.** 누르면 그 두께만큼 내려간다. 새 버튼도 같은 규격으로.
- **글씨 16px 아래로 내리지 않는다**(입력 칸). 안드로이드·iOS가 화면을 확대해 버린다.
- **폰트는 한글·라틴 조각만 담는다.** 전체를 넣으면 파일 600개에 12MB가 된다(`main.tsx` 주석 참고).
- **기록은 그 폰의 localStorage에만 둔다.** 서버로 보내지 않는 것이 이 앱의 전제다.
  저장 형식을 바꾸면 `store.ts`의 `version`을 올리고 `migrate()`에 옛 형식을 읽는 가지를 더한다.
  한 번 못 읽으면 아이들 전적이 그대로 사라진다.
- **되돌리기(↩)와 기록시트(📜)는 건드리지 않는다.** 없으면 앱을 못 쓰는 기능이다.
  가로모드에서도 되돌리기는 남긴다.
- **`android/`는 Capacitor가 만든 것이지만 손댄 자리가 있다** — 아이콘(`ic_launcher_foreground.xml`),
  색(`colors.xml`), 뜰 때 배경(`styles.xml`), 앱 이름(`strings.xml`).
  `cap sync`는 이 파일들을 덮어쓰지 않지만, 프로젝트를 지우고 다시 만들면 날아간다.

## 확인

**고치고 나면 반드시 돌린다.** 만든 dist를 브라우저로 한 판 돌려 보는 검사다(29가지).

```bash
npx playwright install chromium   # 처음 한 번
npm run build && npm run test:e2e
```

화면을 바꿨으면 눈으로도 볼 것: `npm run dev` → http://localhost:5173.
가로 전광판은 창을 눕혀서(예: 844×390) 확인한다.
새 기능을 넣었으면 `test/e2e.mjs`에 한 줄 더한다.

안드로이드 실기 확인은 윈도우에서 `npm run android`(안드로이드 스튜디오 필요).
이 저장소의 개발 환경에는 Android SDK가 없어서 APK까지는 만들지 못한다.
