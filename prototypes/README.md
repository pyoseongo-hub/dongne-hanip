# prototypes — 작은 앱을 찍어 내는 자리

왜 이게 있는지, 무엇을 골랐는지는 **`docs/양산형-실험.md`** 에 있다.
여기는 **어떻게 돌리고 어떻게 늘리나**만 적는다.

## 돌려 보기

```bash
node prototypes/serve.mjs          # http://localhost:5173/
```

딸린 꾸러미가 없다. `file://` 로 열면 서비스워커와 `fetch` 가 막히니 **꼭 이 서버로** 열 것.

## 지금 있는 것

| 자리 | 앱 | 자료 | 자료 만드는 법 |
|---|---|---|---|
| `kmenu/` | K-Menu — 한국 음식 낱말 522개 | `dict.json` | `node scripts/build-kmenu-data.mjs` (Kfood seed에서 뽑는다) |
| `kcard/` | K-Card — 보여 주는 문장 카드 59개 | `phrases.json` | `phrases.src.json` 을 고치고 `node scripts/build-kcard-data.mjs` |
| `hangulme/` | Hangul Me — 이름을 한글로 | 없음 | `translit.js` 가 규칙만으로 만든다 |

⚠️ **`dict.json` 과 `phrases.json` 은 손으로 고치지 않는다.** 원본은 각각
`server/seed.js` 와 `phrases.src.json` 이다. 손으로 고치면 다음 빌드에 덮인다.

## 네 번째 앱 만들기

```bash
node prototypes/new-app.mjs --key subway --name "K-Subway" --emoji 🚇 --color '#3f7a3f'
```

찍혀 나오는 것: `index.html` · `app.js` · `data.json` · `manifest.webmanifest` · `sw.js` · `icon.svg`.
그다음 할 일은 셋뿐이다 — **자료를 넣고 · `app.js` 의 `T`(화면 문구)를 고치고 ·
`prototypes/index.html` 에 한 줄 넣는다.**

## 껍데기(`_kit`)가 대신 해 주는 것

- `kit.css` — 밝은/어두운 화면, 카드, 칩, 큰 글씨 보여 주기 화면. **색만 바꾸면 다른 앱이 된다**
  (각 앱의 `index.html` 안에서 `--accent` 를 덮어쓴다)
- `kit.js` — 언어 고르기(`en·ko·ja·zh`) · 저장 · 보여 주기 화면 · 서비스워커 등록
- `sw-template.js` — `__CACHE__` 와 `__FILES__` 두 자리만 바꿔 쓰는 서비스워커

### 알아 둘 것 두 가지

1. **저장 열쇠는 `kk.` 로 시작한다.** 앱들이 한 도메인 아래 폴더로 올라가면
   `localStorage` 를 공유한다 → **한 앱에서 고른 언어가 다른 앱에도 적용된다.**
   같은 식구니까 그대로 뒀다. 앱마다 따로 두고 싶으면 열쇠에 앱 이름을 넣을 것.
2. **`localStorage` 는 시크릿 창·차단 설정에서 예외를 던진다.** `kit.js` 의 `store` 가
   전부 `try/catch` 로 감싸고 있다 — 직접 `localStorage` 를 부르지 말고 `store` 를 쓸 것.

## 검사

브라우저로 실제로 눌러 보는 검사가 있다(플레이라이트). 이 저장소에는 안 넣었고,
scratchpad 에서 돌린다 — 15개 항목(검색·거르개·언어 바꾸기·즐겨찾기 유지·그림 저장·**오프라인**).

**3일차에 이걸 꼭 돌릴 것.** 눈으로는 안 보이는 것을 잡는다:
이번에도 ① 일본어인데 영어가 나오던 것, ② 앱끼리 언어가 옮아 가던 것을 여기서 찾았다.

## 아직 안 정한 것

**어디에 올릴지.** 정적 파일뿐이라 어디든 올라가고, 정하기 전까지 고정비는 0원이다.
