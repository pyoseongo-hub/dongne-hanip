# 메모짱 (MemoZzang) - 프로젝트 인계 문서

## 앱 소개
화면 전체를 투명 메모판으로 쓰는 안드로이드 오버레이 앱.
빨간 원(편집 모드)/초록 원(활성화 모드)을 탭해서 전환하며,
활성화 모드에서는 메모가 보여도 뒤에 있는 앱 아이콘 터치가 그대로 통과된다.

- 패키지명: `com.example.memooverlay`
- 앱 표시 이름: **메모짱** (해외 로케일: MemoZzang / メモちゃん / 便签酱)
- 언어: 14개 언어 지원 (한국어, 영어, 일본어, 중국어, 스페인어, 프랑스어, 독일어, 러시아어, 포르투갈어, 베트남어, 태국어, 인도네시아어, 힌디어, 아랍어)

## 폴더 구조
```
project/                          ← 안드로이드 스튜디오 프로젝트 루트 (이 폴더를 Open)
  app/src/main/
    AndroidManifest.xml           ← 오버레이 권한, 서비스 등록
    java/com/example/memooverlay/
      MainActivity.kt             ← 첫 화면 (설명 카드 UI, 언어 선택, 시작/종료 버튼)
      OverlayService.kt           ← 핵심 로직: 전체화면 오버레이, 메모 생성/이동/편집, 폰트, 저장
      Lang.kt                     ← 14개 언어 문자열 테이블
    res/
      drawable/ic_memo.xml               ← 앱 아이콘 포그라운드 (포스트잇+압정)
      drawable/ic_launcher_background.xml← 앱 아이콘 배경 그라데이션
      mipmap-anydpi-v26/ic_launcher.xml  ← adaptive icon 정의
  build.gradle                    ← 프로젝트 레벨 (AGP + Kotlin 플러그인 버전)
  app/build.gradle                ← 앱 모듈 레벨

store_assets/
  스토어_등록정보.md              ← 구글 플레이 등록용 앱 이름/설명/카테고리 문구
  privacy-policy.html             ← 개인정보처리방침 페이지 (호스팅 필요, URL 발급 후 콘솔에 등록)
```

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
- [ ] 출시용 서명 AAB 빌드 (아직 안 함)
- [ ] 실제 스크린샷 촬영 (스토어 등록용)
- [ ] 개인정보처리방침 페이지 실제 호스팅 (GitHub Pages 등)
- [ ] 구글 플레이 비공개 테스트 12명 모집

## 최근 겪었던 빌드 이슈 (참고용)
1. **AGP 8.2.2 → 8.13.2 업그레이드 필요** — Android Studio의 "AGP Upgrade Assistant" 실행으로 해결.
2. **AGP만 업그레이드하고 Kotlin 플러그인은 그대로 두면 에러 발생**:
   `Cannot mutate the dependencies of configuration ':app:debugCompileClasspath' after the configuration has been resolved.`
   → 프로젝트 레벨 `build.gradle`에서 Kotlin 플러그인 버전도 같이 올려야 함:
   ```
   id 'org.jetbrains.kotlin.android' version '2.0.21' apply false
   ```
3. 무선 디버깅(ADB over Wi-Fi) 사용 시 폰 화면이 꺼지면 연결이 끊김 → 빌드 중 화면 켜둘 것.
4. 삼성 "보안 위험 자동 차단"이 USB/무선 디버깅을 다시 잠글 수 있음 → 설정 > 보안 및 개인정보 보호 > 자동 차단에서 확인.

## 다음 작업 후보 (원하면 이어서 진행)
1. 출시용 서명 키(keystore) 생성 + AAB 빌드
2. 실기기 스크린샷 3장 이상 촬영
3. 개인정보처리방침 GitHub Pages 등에 호스팅해서 URL 확보
4. 구글 플레이 콘솔 스토어 등록정보 입력 (store_assets 폴더 내용 사용)
5. 비공개 테스트 12명 모집 후 14일 유지 → 프로덕션 출시 신청

## 빌드 방법 (요약)
1. `project` 폴더를 Android Studio에서 Open
2. Gradle sync 대기
3. 실기기 USB 또는 무선 디버깅 연결
4. 상단 ▶ (Run) 클릭 → 폰에 자동 설치
