#!/usr/bin/env bash
# 📸🎬 스토어 스크린샷·시연 영상을 가상 폰에서 찍는다 (2026-08-13).
#
# 왜 만들었나:
#   사용자가 스토어에 올라간 스크린샷 두 장을 짚었다 — 유튜브 남의 영상·댓글이
#   그대로 있고, 홈 화면에는 **넷플릭스·카카오·국세청 같은 타사 로고와 개인 앱**이
#   전부 드러나 있었다. 메모 글씨도 "테스트"라 무엇을 보여 주는지 전달이 안 됐다.
#
#   가상 폰에는 개인 앱이 없고, 무엇보다 **진짜로 도는 앱을 찍는 것**이라
#   지어낸 그림과 달리 심사에서도 안전하다.
#
# ⚠️ 검사(에뮬레이터-검사.sh)와 갈라 둔다. 저쪽 표본(TEST_SEED)은 오른쪽 끝·이모지처럼
#    **일부러 괴롭히는 값**이라 홍보물에 쓸 그림이 아니다. 여기는 TEST_SHOT 을 쓴다.
#
# 대본은 store_assets/영상-대본.md 그대로다.
set -u

PKG=com.pyoseongo.memozzang
SVC=$PKG/.OverlayService
OUT=${1:-promo-out}
mkdir -p "$OUT"

say()  { echo "=== $* ==="; }
shot() { adb exec-out screencap -p > "$OUT/$1"; echo "  찍음: $1"; }
# ⚠️ 반드시 **검사 스크립트와 같은 형태**로 부른다 (-n 컴포넌트 -a 액션).
#    am startservice 는 안드로이드 8+ 에서 배경 제한에 걸린다 —
#    이 서비스는 포그라운드 서비스라 start-foreground-service 가 맞다.
svc()  { local a="$1"; shift; adb shell am start-foreground-service -n "$SVC" \
             -a "com.pyoseongo.memozzang.$a" "$@" >/dev/null 2>&1; }
home() { adb shell input keyevent KEYCODE_HOME; }

say "① 준비 — 알림 걷어내고 홈으로"
adb shell service call notification 1 >/dev/null 2>&1 || true
adb shell settings put global sysui_demo_allowed 1 >/dev/null 2>&1
# 상태바를 깔끔하게 고정한다 (시각 고정·배터리 100·신호 가득).
# 실제 폰으로 찍을 때도 하는 일인데, 여기서는 데모 모드가 대신해 준다.
adb shell am broadcast -a com.android.systemui.demo -e command enter >/dev/null 2>&1
adb shell am broadcast -a com.android.systemui.demo -e command clock -e hhmm 0930 >/dev/null 2>&1
adb shell am broadcast -a com.android.systemui.demo -e command battery -e level 100 -e plugged false >/dev/null 2>&1
adb shell am broadcast -a com.android.systemui.demo -e command network -e wifi show -e level 4 >/dev/null 2>&1
adb shell am broadcast -a com.android.systemui.demo -e command notifications -e visible false >/dev/null 2>&1
home; sleep 2

say "② 홍보 문구 메모 심기 (TEST_SHOT home)"
svc TEST_SHOT --es shot home
sleep 3
# 통과(초록) 모드로 — 스토어에 보여 줄 것은 '가리지 않는 상태'다
svc TEST_TOGGLE
sleep 4
shot 1-home-pass.png

say "③ 편집(노랑) 모드 — 사용자가 직접 만지는 화면"
svc TEST_TOGGLE
sleep 4
shot 2-home-edit.png
# 다시 통과로 되돌려 놓고 나머지를 찍는다
svc TEST_TOGGLE
sleep 3

say "④ 잠금화면 — 알림 메모가 보이는 장면"
svc TEST_SHOT --es shot lock
sleep 3
adb shell input keyevent KEYCODE_SLEEP
sleep 2
adb shell input keyevent KEYCODE_WAKEUP
sleep 3
shot 3-lock.png
adb shell wm dismiss-keyguard || true   # 암호가 없으니 이걸로 열린다
sleep 2
home; sleep 2

say "⑤ 다시 홈 표본으로 되돌리고 영상 준비"
svc TEST_SHOT --es shot home
sleep 3
svc TEST_TOGGLE    # 통과 모드에서 시작한다
sleep 3

say "⑥ 시연 영상 녹화 (대본: 영상-대본.md)"
# screenrecord 는 에뮬레이터에서 실패하는 일이 있다 — 실패해도 스크린샷은 이미 있으니
# 여기서 죽이지 않는다.
adb shell screenrecord --time-limit 24 --size 720x1560 --bit-rate 6000000 \
    /sdcard/memozzang-demo.mp4 &
REC=$!
sleep 2

#  0–4초 : 홈 화면에 메모가 떠 있다
sleep 4
#  4–9초 : 앱을 열어도 메모는 그대로 (설정 앱 — 타사 로고가 없다)
adb shell am start -a android.settings.SETTINGS >/dev/null 2>&1
sleep 5
#  9–14초 : 메모 위를 눌러도 아래 앱이 눌린다 (터치 통과)
adb shell input tap 540 1200
sleep 2
adb shell input swipe 540 1500 540 900 400
sleep 3
# 14–19초 : 홈으로 돌아와도 메모는 그 자리
home
sleep 5
# 19–24초 : 편집 모드로 바꿔 사용자가 제어함을 보여 준다 (심사관용)
svc TEST_TOGGLE
sleep 5

wait $REC 2>/dev/null || true
sleep 2
adb pull /sdcard/memozzang-demo.mp4 "$OUT/demo.mp4" >/dev/null 2>&1 \
    && echo "  녹화됨: demo.mp4" \
    || echo "  ⚠️ 녹화 실패 — 가상 폰이 screenrecord 를 못 하는 경우가 있다. 스크린샷은 위에 있다"

say "⑦ 마무리"
adb shell am broadcast -a com.android.systemui.demo -e command exit >/dev/null 2>&1
ls -la "$OUT"
