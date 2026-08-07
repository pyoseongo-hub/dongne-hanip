# 메모짱 (MemoZzang) — 프로젝트 인계 문서

화면 전체를 투명 메모판으로 쓰는 안드로이드 오버레이 앱.
빨간 원(편집 모드)/초록 원(활성화 모드)을 탭해서 전환하며,
활성화 모드에서는 메모가 보여도 뒤에 있는 앱 아이콘 터치가 그대로 통과된다.

**v2에서 "메모가 보이는 자리"가 하나에서 셋으로 늘었다.**

- 패키지명: **`com.pyoseongo.memozzang`** — 2026-08-07 사용자가 확정했다.
  ⚠️ 첫 업로드 이후에는 **영원히 바꿀 수 없다.** 고치자는 제안이 나오면 이 줄을 먼저 볼 것
- 앱 표시 이름: **메모짱** (해외 로케일: MemoZzang / メモちゃん / 便签酱)
- 언어: 14개 언어 (한국어, 영어, 일본어, 중국어, 스페인어, 프랑스어, 독일어, 러시아어,
  포르투갈어, 베트남어, 태국어, 인도네시아어, 힌디어, 아랍어)
- minSdk 26 (Android 8.0) / targetSdk 36 / versionCode 2 / versionName 2.0

---

## 🆕 v2에서 바뀐 것

### 새 기능 — 메모가 보이는 자리를 늘렸다

| 자리 | 필요한 권한 | 왜 |
|---|---|---|
| ① 화면 위 오버레이 (기존) | 다른 앱 위에 표시 | v1부터 있던 핵심 기능 |
| ② **알림 메모** | 없음 (알림 권한만) | **오버레이 창은 잠금화면보다 아래에 그려진다** — 폰을 잠그면 안 보인다. 알림은 잠금화면에 뜨므로 그 자리를 메운다 |
| ③ **홈 화면 위젯** | **없음** | 오버레이 권한을 주기 싫은 사용자도 앱을 쓸 수 있게 한다 |
| ④ **퀵 설정 타일** | 없음 | 알림창에서 바로 켜고 끈다. 앱을 열 필요가 없다 |

②③은 **'다른 앱 위에 표시' 권한이 전혀 필요 없다.** 이 권한을 부담스러워하는 사용자가
이탈하지 않도록 만든 두 번째 진입로다.

### 🎙 음성 메모 — 녹음은 우리가 하지 않는다

**`RECORD_AUDIO` 권한을 선언하지 않는다.** 폰에 이미 있는 녹음 앱을
`MediaStore.Audio.Media.RECORD_SOUND_ACTION` 으로 열어 주고, 그 앱이 만든 파일만 받는다.
녹음 권한은 녹음 앱이 갖고 있으므로 우리는 필요가 없다.
그 덕에 "수집하는 데이터 없음" 신고와 전체 이용가 등급이 그대로 유지된다.

구현에서 조심한 것:
- 받은 URI 권한은 **잠깐만** 산다. 결과를 받은 그 자리에서 **앱 전용 폴더로 복사**한다.
  안 그러면 나중에 재생이 안 된다.
- **서비스는 다른 앱의 결과를 받을 수 없다.** 편집창은 `OverlayService` 안에서 뜨므로
  투명한 `VoiceAttachActivity` 가 녹음 앱을 대신 열고 결과만 받아 저장한 뒤 사라진다.
- 매니페스트 `<queries>` 가 **반드시** 있어야 한다. API 30+ 패키지 가시성 제한 탓에
  없으면 녹음 앱이 깔려 있어도 `resolveActivity` 가 null 을 준다.
- 매니페스트에 `android:noHistory="true"` 를 쓰면 **안 된다.** 녹음 앱으로 넘어가는 순간
  중간 화면이 끝나 버려 결과를 영영 못 받는다.
- 메모를 지우거나 녹음을 떼면 파일도 지운다. 떨어져 나온 파일은 `purgeOrphans` 가 훑는다.

⚠️ **녹음 앱은 기기마다 다르다.** `RECORD_SOUND_ACTION` 을 받는 앱이 없는 폰도 있다
(AOSP 계열 등). 그런 기기에서는 안내만 띄우고 버튼이 동작하지 않는다.
**실기기에서 반드시 확인할 것.**

### 고친 출시 블로커

| # | v1 문제 | v2 |
|---|---|---|
| 1 | `applicationId "com.example.memooverlay"` — **구글 플레이가 `com.example.*` 를 업로드 단계에서 거부한다** | `com.pyoseongo.memozzang` |
| 2 | `targetSdk 34` — 신규 앱 요구 수준 미달 | `compileSdk 36` / `targetSdk 36` |
| 3 | 런처 아이콘이 `mipmap-anydpi-v26` 에만 있는데 `minSdk 24` → API 24·25에서 아이콘 리소스를 못 찾음 | `minSdk 26` 으로 올려 해소 (PNG 폴백 대신) |
| 4 | `gradlew` / `gradle-wrapper.jar` 없음 → 명령줄·CI 빌드 불가 | Gradle 8.13 wrapper 추가 |
| 5 | 매니페스트 `android:label` 이 "메모짱" 으로 **고정** — README는 로케일별 이름을 주장했지만 실제로는 어느 나라에서든 한국어로 떴다 | `@string/app_name` + `values-ko/ja/zh` |

### 고친 버그

- **메모를 천천히 끌면 편집창이 뜨던 문제.**
  `moved` 판정을 직전 프레임(`m.x`)과 비교하고 있었는데, `m.x` 를 매 MOVE 마다 덮어써서
  천천히 끌면 문턱을 한 번도 못 넘었다. **누른 지점 기준**으로 바꾸고
  기기의 `scaledTouchSlop` 을 쓰도록 했다.
- **옮긴 메모 위치가 되돌아가던 문제.** 저장이 모드 전환 시점에만 일어났다.
  이제 드래그를 놓는 순간 저장한다.
- 오버레이 권한이 없는 상태로 서비스가 뜨면 `addView` 에서 조용히 죽던 것 →
  안내 후 정상 종료.

---

## 폴더 구조
```
project/                          ← 안드로이드 스튜디오 프로젝트 루트 (이 폴더를 Open)
  gradlew, gradle/wrapper/        ← v2 추가. 명령줄 빌드 가능
  app/src/main/
    AndroidManifest.xml           ← 오버레이 권한, 서비스·리시버·타일 등록
    java/com/pyoseongo/memozzang/
      MainActivity.kt             ← 첫 화면 (설명 카드, 언어 선택, 알림 고정 토글)
      OverlayService.kt           ← 화면 위 오버레이, 메모 생성/이동/편집
      MemoStore.kt                ← v2. 메모를 읽고 쓰는 유일한 곳 (세 화면이 공유)
      MemoPin.kt                  ← v2. 알림 메모 (= 잠금화면 메모)
      MemoWidgetProvider.kt       ← v2. 홈 화면 위젯
      MemoTileService.kt          ← v2. 퀵 설정 타일
      MemoActionReceiver.kt       ← v2. 알림의 '고정 해제' 버튼
      VoiceMemo.kt                ← v2. 음성 메모 (폰의 녹음 앱 연동, 파일 보관)
      VoiceAttachActivity.kt      ← v2. 녹음 결과를 받는 투명 중간 화면
      Lang.kt                     ← 14개 언어 문자열 테이블
    res/
      values*/strings.xml                ← 런처에 보이는 앱 이름 (로케일별)
      layout/widget_memo.xml             ← 위젯 화면
      xml/memo_widget_info.xml           ← 위젯 정의
      drawable/ic_memo.xml               ← 앱 아이콘 포그라운드 (포스트잇+압정)
      drawable/ic_tile_memo.xml          ← 타일·알림 아이콘 (단색 실루엣)
      drawable/ic_launcher_background.xml
      mipmap-anydpi-v26/ic_launcher.xml

store_assets/
  스토어_등록정보.md              ← 플레이 등록용 문구 + 데이터 안전성 + 특수 권한 사유
  privacy-policy.html             ← 개인정보처리방침 (호스팅 필요, URL 발급 후 콘솔에 등록)
```

---

## ⚠️ 아직 확인 안 된 것 (중요)

**v2 코드는 컴파일 검증을 거치지 않았다.** 작성 환경에 안드로이드 SDK가 없었고
`dl.google.com` 이 막혀 있어 설치도 불가능했다. 기계적으로 확인한 것은 여기까지다:

- ✅ 코드가 쓰는 `Lang` 키 46개가 모두 정의돼 있고, **48개 전부 14개 언어를 갖췄다**
- ✅ 코드·XML의 `R.*` / `@drawable` / `@string` / `@layout` 참조가 전부 실제 파일과 맞는다
- ✅ Kotlin 10개 파일 괄호 균형, XML 문법, 안 쓰는 import 없음
- ❌ **컴파일·실행·실기기 동작은 확인하지 못했다**

**안드로이드 스튜디오에서 Gradle sync → Run 부터 해 볼 것.**

---

## 핵심 기능 구현 상태
- [x] 전체화면 오버레이 레이어 (터치 통과/차단 토글)
- [x] 빨간 원(편집) ↔ 초록 원(활성화) 모드 전환, 길게 누르면 서비스 종료
- [x] 메모 생성·드래그 이동·탭하여 편집
- [x] 편집창에서 글자 크기·배경 투명도 슬라이더 (숫자 실시간 표시 + 미리보기)
- [x] 폰트 6종 선택 (기본/명조/타자기/손글씨/슬림/굵은체) - 실시간 미리보기
- [x] 메모 배경을 둥근 카드 형태로 (테두리 은은하게)
- [x] SharedPreferences로 메모 데이터 로컬 저장 (JSON)
- [x] 14개 언어 지원 + 첫 화면 언어 선택 스피너
- [x] 앱 이름 "메모짱"으로 변경, 아이콘 리디자인
- [x] **v2: 알림 메모 / 홈 화면 위젯 / 퀵 설정 타일**
- [x] **v2: 음성 메모 (마이크 권한 없이 폰의 녹음 앱 연동)**
- [x] **v2: 출시 블로커 5개 + 드래그 버그 수정**
- [ ] **v2 코드 실기기 동작 확인** ← 여기부터
- [ ] 출시용 서명 키(keystore) 생성 + AAB 빌드
- [ ] 실제 스크린샷 촬영 (스토어 등록용)
- [ ] 개인정보처리방침 페이지 실제 호스팅 (GitHub Pages 등)
- [ ] `privacy-policy.html` 8번 문의처에 **본인 이메일 입력** (지금은 빈칸)
- [ ] 구글 플레이 비공개 테스트 12명 모집

---

## 다음 작업 순서
1. **안드로이드 스튜디오에서 열고 빌드가 되는지부터 확인** (v2 코드 미검증)
2. 실기기에서 네 자리(오버레이·알림·위젯·타일)가 다 뜨는지 확인
   - **음성 메모는 특히 눈여겨볼 것.** 폰마다 녹음 앱이 달라서 안 열릴 수 있다
   - 녹음 후 돌아왔을 때 메모에 🎙 가 붙는지, ▶ 재생이 되는지
3. 출시용 서명 키(keystore) 생성 + AAB 빌드
   - ⚠️ keystore 파일과 비밀번호를 잃어버리면 **앱 업데이트가 영원히 불가능**하다. 반드시 백업할 것
   - `.gitignore` 에 `*.keystore` / `*.jks` 를 넣어 뒀다. 저장소에 올리지 말 것
4. 실기기 스크린샷 4장 촬영 (첫 화면 / 오버레이 / 잠금화면 알림 / 홈 위젯)
5. 개인정보처리방침 GitHub Pages 등에 호스팅해서 URL 확보
6. 구글 플레이 콘솔 스토어 등록정보 입력 (store_assets 폴더 내용 사용)
7. 비공개 테스트 12명 모집 후 14일 유지 → 프로덕션 출시 신청

---

## 빌드 방법
1. `project` 폴더를 Android Studio에서 Open
2. Gradle sync 대기 (SDK 36을 안 받았으면 받으라고 뜬다 — 받으면 된다)
3. 실기기 USB 또는 무선 디버깅 연결
4. 상단 ▶ (Run) 클릭 → 폰에 자동 설치

명령줄로도 된다:
```bash
cd project
./gradlew assembleDebug
```

---

## 과거에 겪었던 빌드 이슈 (참고용)
1. **AGP 8.2.2 → 8.13.2 업그레이드 필요** — Android Studio의 "AGP Upgrade Assistant" 실행으로 해결.
2. **AGP만 업그레이드하고 Kotlin 플러그인은 그대로 두면 에러 발생**:
   `Cannot mutate the dependencies of configuration ':app:debugCompileClasspath' after the configuration has been resolved.`
   → 프로젝트 레벨 `build.gradle`에서 Kotlin 플러그인 버전도 같이 올려야 함:
   ```
   id 'org.jetbrains.kotlin.android' version '2.0.21' apply false
   ```
3. 무선 디버깅(ADB over Wi-Fi) 사용 시 폰 화면이 꺼지면 연결이 끊김 → 빌드 중 화면 켜둘 것.
4. 삼성 "보안 위험 자동 차단"이 USB/무선 디버깅을 다시 잠글 수 있음 → 설정 > 보안 및 개인정보 보호 > 자동 차단에서 확인.
