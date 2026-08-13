#!/usr/bin/env bash
# 🧰 홍보물 찍기 전 준비 — 앱 설치·권한·서비스 시작.
#
# 에뮬레이터-검사.sh 의 ⓪~③ 과 같은 일이다. 그 검사는 표본(TEST_SEED)을 심고
# 픽셀을 세는 것이 목적이라 뒤가 다르고, 여기는 홍보물을 찍는 것이 목적이라
# 뒤가 다르다. **앞부분(준비)만 같아서** 따로 떼어 뒀다.
#
# ⚠️ 준비 단계에서 얻은 교훈은 그쪽 주석에 다 적혀 있다 — 여기서는 요점만 적는다.
set -euo pipefail

PKG=com.pyoseongo.memozzang

echo "⓪ adb 루트·화면 깨우기"
# OverlayService 는 exported=false 라 adb 루트라야 부를 수 있다 (에뮬레이터는 가능)
adb root >/dev/null 2>&1 || true
adb wait-for-device
adb shell input keyevent KEYCODE_WAKEUP || true
adb shell wm dismiss-keyguard || true
# 느린 에뮬레이터가 띄우는 "System UI isn't responding" 이 화면을 어둡게 덮는다 (8차 교훈)
adb shell settings put global hide_error_dialogs 1 || true
adb shell input keyevent KEYCODE_BACK || true

echo "① 설치"
adb install -r app/build/outputs/apk/debug/app-debug.apk
# 클래스 검증이 느려 첫 실행이 수십 초 걸린다 — 실폰처럼 미리 컴파일해 준다 (7차 교훈)
adb shell cmd package compile -m speed -f $PKG || true
adb logcat -c || true

echo "② 오버레이·알림 권한 (사람이 설정에서 켜는 것을 대신한다)"
adb shell appops set $PKG SYSTEM_ALERT_WINDOW allow
adb shell pm grant $PKG android.permission.POST_NOTIFICATIONS 2>/dev/null || true

echo "③ 서비스 시작 — 창이 실제로 그려질 때까지 기다린다"
adb shell am start-foreground-service -n $PKG/.OverlayService
for i in $(seq 1 30); do
    if adb shell dumpsys window windows | grep -A 20 "package=$PKG" | grep -q "mHasSurface=true"; then
        echo "   창 표면 확인 (${i}번째 시도)"
        break
    fi
    sleep 2
done
sleep 3   # 표면이 생긴 뒤 한 박자 — 글자까지 그려질 시간
echo "   준비 끝"
