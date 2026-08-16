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
# 🩹 1차 실행(2026-08-13)에서 앞 두 장이 새까맣게 나왔다. 배운 것 둘:
#    ① `service call notification 1` 을 넣었던 게 화근으로 보인다 — 알림 셰이드를
#       닫으려던 것인데 시스템 서비스에 임의 번호로 들이받는 위험한 호출이다. 뺐다.
#    ② **고정 대기(sleep)로는 진다.** 가상 폰 검사가 20차에 걸쳐 배운 그대로다 —
#       노란 글씨가 실제로 그려질 때까지 세면서 기다린다(wait_yellow).
# 🔁 **다시 찍고 싶을 때는 이 숫자를 올린다.**
#    워크플로가 '이 스크립트가 바뀌었을 때'만 돌기 때문이다 — 앱 쪽(TEST_SHOT 의
#    메모 자리·색·크기)만 고치면 워크플로가 안 돈다. 2026-08-13 에 메모 배치를
#    고쳐 놓고 안 찍혀서 한참 기다렸다.
#    (앱 소스 전체를 트리거에 넣지는 않는다 — 푸시마다 10분짜리 촬영이 돌아 버린다)
SHOOT=21

set -u

PKG=com.pyoseongo.memozzang
SVC=$PKG/.OverlayService
OUT=${1:-promo-out}
mkdir -p "$OUT"

say()  { echo "=== $* ==="; }
# ⚠️ 반드시 **검사 스크립트와 같은 형태**로 부른다 (-n 컴포넌트 -a 액션).
#    am startservice 는 안드로이드 8+ 배경 제한에 걸린다 —
#    이 서비스는 포그라운드 서비스라 start-foreground-service 가 맞다.
svc()  { local a="$1"; shift; adb shell am start-foreground-service -n "$SVC" \
             -a "com.pyoseongo.memozzang.$a" "$@" >/dev/null 2>&1; }
home() { adb shell input keyevent KEYCODE_HOME; }
# 찍기 전에 늘 화면을 깨운다 — 새까만 캡처의 절반은 잠든 화면 때문이다
awake() {
    adb shell input keyevent KEYCODE_WAKEUP >/dev/null 2>&1 || true
    adb shell wm dismiss-keyguard >/dev/null 2>&1 || true
}

# 노란 글씨 픽셀 수를 센다 (4칸 건너). 잣대는 가상 폰 검사와 같다.
count_yellow() {
    python3 - "$1" <<'PY'
import sys
from PIL import Image
im = Image.open(sys.argv[1]).convert("RGB")
w, h = im.size; px = im.load(); n = 0
for y in range(0, h, 4):
    for x in range(0, w, 4):
        r, g, b = px[x, y]
        if r > 150 and g > 140 and b < 130 and (r - b) > 60 and (g - b) > 50: n += 1
print(n)
PY
}

# 📸 노란 글씨가 **실제로 그려질 때까지** 기다렸다 찍는다.
#    가상 폰 검사의 wait_yellow 와 같은 방식이다 (그쪽 주석에 20차에 걸친 이유가 있다):
#    ① 문턱 이상 ② 직전 캡처와 셈이 거의 같음(= 더 그릴 게 없다).
#    $1=저장 파일, $2=최소 노란 표본 수.
wait_yellow() {
    N=0; PREV=-99999
    for i in $(seq 1 20); do
        awake
        adb exec-out screencap -p > "$1"
        N=$(count_yellow "$1")
        DIFF=$((N - PREV)); [ "$DIFF" -lt 0 ] && DIFF=$((-DIFF))
        TOL=$((N / 20 + 50))
        if [ "$N" -ge "$2" ] && [ "$DIFF" -le "$TOL" ]; then
            echo "  찍음: $(basename "$1") (노랑 $N, ${i}번째 시도)"
            return 0
        fi
        PREV=$N
        sleep 2
    done
    echo "  ⚠️ $(basename "$1") 안정 못 함(마지막 $N) — 마지막 캡처로 둔다. 눈으로 볼 것"
    return 0
}

say "①-0 가상 폰을 한국어로 — 스토어에 올릴 그림이다"
# 🇰🇷 4차 촬영에서 편집 창이 "Edit Memo · Modes · Font" 로 나왔다. 한국 스토어에
#    올릴 그림인데 영어면 못 쓴다. 폰 언어를 바꾸면 런처 날짜·전화 앱까지 같이 한국어가 된다.
#    ⚠️ 틀(framework)을 다시 올려야 먹는다 — 40초쯤 걸리고, 그 뒤 부팅 완료를 기다린다.
adb shell "setprop persist.sys.locale ko-KR; setprop ctl.restart zygote" >/dev/null 2>&1 || true
sleep 25
for i in $(seq 1 30); do
    [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = "1" ] && break
    sleep 3
done
adb wait-for-device
sleep 8
echo "   폰 언어: $(adb shell getprop persist.sys.locale | tr -d '\r')"
# 틀을 다시 올렸으니 앱도 다시 띄운다 (서비스가 같이 내려갔다)
adb shell appops set $PKG SYSTEM_ALERT_WINDOW allow >/dev/null 2>&1 || true
adb shell am start-foreground-service -n "$SVC" >/dev/null 2>&1 || true
sleep 6

say "① 준비 — 상태바를 깔끔하게 고정"
awake
# 실제 폰으로 찍을 때도 하는 일(시각 고정·배터리 100·신호 가득)을 데모 모드가 대신한다.
# ⚠️ 여기서 시스템 서비스에 임의 호출을 하지 않는다 — 1차 실행에서 화면을 잃었다.
adb shell settings put global sysui_demo_allowed 1 >/dev/null 2>&1
for c in "command enter" \
         "command clock -e hhmm 0930" \
         "command battery -e level 100 -e plugged false" \
         "command network -e wifi show -e level 4" \
         "command notifications -e visible false"; do
    adb shell am broadcast -a com.android.systemui.demo -e $c >/dev/null 2>&1
done
home; sleep 3

say "② 홍보 문구 메모 심기 (TEST_SHOT home)"
svc TEST_SHOT --es shot home
sleep 3
# 통과(초록) 모드로 — 스토어에 보여 줄 것은 '가리지 않는 상태'다
svc TEST_TOGGLE
# 빈 홈 화면에도 런처 노랑이 ~500 있다. 메모 셋이 뜨면 그보다 훨씬 크다.
wait_yellow "$OUT/1-home-pass.png" 1500

say "③ 다른 앱 위 — '화면이 바뀌어도 남아있는 메모'"
#
# 🚨 **설정 앱 위에서는 안 나온다. 앱 버그가 아니다.**
#    2·3차 촬영에서 설정 앱만 찍히고 메모도 초록 원도 없었다. 창이 **통째로** 없어진 것이
#    실마리였다 — 안드로이드 12(API 31)부터 앱이 `setHideOverlayWindows(true)` 로
#    **남의 오버레이를 통째로 숨길 수 있다.** 탭재킹(투명 창을 덮어 잘못 누르게 하는 공격)을
#    막는 기능이고, 설정처럼 민감한 화면이 쓴다. 우리 앱이 죽은 게 아니라 **가려진 것**이다.
#    (실제 폰에서 유튜브 위에는 잘 떠 있다 — 스토어에 올라간 그 스크린샷이 증거다.)
#
#    그래서 오버레이를 안 가리는 앱으로 바꾼다. 개인 정보가 안 나오는 순서로 시도한다:
#    전화 키패드(내용 없음) → 메시지 → 브라우저. 먼저 되는 것을 쓴다.
OVER_OK=0
for T in DIAL MESSAGING BROWSER; do
    case $T in
        DIAL)      DESC="전화 키패드"
                   adb shell am start -a android.intent.action.DIAL >/dev/null 2>&1 ;;
        MESSAGING) DESC="메시지"
                   adb shell am start -a android.intent.action.MAIN \
                       -c android.intent.category.APP_MESSAGING >/dev/null 2>&1 ;;
        BROWSER)   DESC="브라우저"
                   adb shell am start -a android.intent.action.MAIN \
                       -c android.intent.category.APP_BROWSER >/dev/null 2>&1 ;;
    esac
    sleep 5
    # 앱을 띄운 **뒤에** 심는다 — 그 사이 앱이 잘려 나갔어도 여기서 되살아난다.
    # 이 장면은 메모 **하나**다 (셋을 깔면 키패드를 뒤덮어 지저분하다).
    svc TEST_SHOT --es shot one    # 끝나면 반드시 편집 모드다 (서비스가 못 박아 준다)
    sleep 3
    svc TEST_TOGGLE                # 그러므로 한 번 누르면 언제나 통과 모드
    # ⏳ 모드를 바꾸면 안내 문구(토스트)가 몇 초 뜬다. 그게 찍히면 스토어에 못 쓴다 —
    #    가상 폰은 영어라 "Pass mode: apps are touchable" 이 그대로 박혔다. 지나갈 때까지 기다린다.
    sleep 5
    wait_yellow "$OUT/2-over-app.png" 600      # 메모 하나라 문턱도 낮춘다
    if [ "$(count_yellow "$OUT/2-over-app.png")" -ge 600 ]; then
        echo "   ✅ $DESC 위에서 메모가 보인다 — 이 장면을 쓴다"
        OVER_OK=1
        break
    fi
    echo "   ⏭ $DESC 는 오버레이를 가린다 — 다음 앱으로"
    home; sleep 2
done
[ "$OVER_OK" = 1 ] || echo "   ⚠️ 세 앱 모두 실패 — 마지막 캡처가 남는다. 눈으로 볼 것"

say "④ 편집(노랑) 모드 — 사용자가 직접 만지는 화면"
home; sleep 3
svc TEST_SHOT --es shot home     # 편집 모드로 못 박고
# 모드가 바뀌면 안내 문구(토스트)가 뜬다 — 지나갈 때까지 기다렸다 찍는다 (③과 같은 이유)
sleep 6
wait_yellow "$OUT/3-home-edit.png" 1500   # 그대로 찍는다 (편집이 기본 모드다)
# 영상은 통과 모드에서 시작한다
svc TEST_TOGGLE
sleep 3

say "④-2 설정 화면 — 글꼴 고르기 · 알람 (설명 5·6번을 보여 줄 화면)"
# 사용자가 정리해 준 설명에 "알람으로 특정 시간에 소리와 점멸", "다양한 폰트로 꾸밈"이
# 있는데 **그걸 보여 줄 화면이 없었다.** 편집 창을 열어 쓸어올려 가며 찍는다.
home; sleep 2
svc TEST_SHOT --es shot edit
sleep 6
adb exec-out screencap -p > "$OUT/4-panel-font.png"
echo "  찍음: 4-panel-font.png"
# 🩹 알람 자리는 **쓸어올려서 못 간다** — 편집 모드에서 메모 층이 터치를 받아
#    창까지 안 닿는다 (4차 촬영에서 두 장이 똑같이 나와 알았다).
#    그래서 앱에게 "알람 자리로 굴려 달라"고 시킨다 (TEST_SHOT --es shot alarm).
adb shell input keyevent KEYCODE_BACK; sleep 2
home; sleep 2
svc TEST_SHOT --es shot alarm
sleep 7
adb exec-out screencap -p > "$OUT/5-panel-alarm.png"
echo "  찍음: 5-panel-alarm.png"
adb shell input keyevent KEYCODE_BACK; sleep 2
# 🟡 금줄 — 프리미엄 칸에 두른 금색 테두리가 실제로 어떻게 보이는지
#    (2026-08-15 사용자: "금줄 스샷 찍어서 보여 줘").
#    꾸미기 칸으로 굴려 놓고 찍는다 — 금줄이 네 칸 연달아 나오는 자리다.
home; sleep 2
svc TEST_SHOT --es shot decor
sleep 7
adb exec-out screencap -p > "$OUT/6-panel-금줄.png"
echo "  찍음: 6-panel-금줄.png"
adb shell input keyevent KEYCODE_BACK; sleep 2
# 영상은 홈 표본으로 다시 돌려놓고 찍는다
svc TEST_SHOT --es shot home
sleep 3
svc TEST_TOGGLE
sleep 5

say "⑤ 시연 영상 녹화 (대본: store_assets/영상-대본.md)"
# screenrecord 는 가상 폰에서 실패하는 일이 있다 — 실패해도 스크린샷은 이미 있으니
# 여기서 죽이지 않는다.
awake
adb shell screenrecord --time-limit 24 --size 720x1560 --bit-rate 6000000 \
    /sdcard/memozzang-demo.mp4 &
REC=$!
sleep 2

#  0–4초 : 홈 화면에 메모가 떠 있다
sleep 4
#  4–9초 : 앱을 열어도 메모는 그대로
#  ⚠️ 설정 앱은 쓰면 안 된다 — 오버레이를 일부러 가린다(위 ③ 주석 참고).
#     영상 한가운데가 메모 없는 화면이 되어 버린다. ③에서 통한 앱을 그대로 쓴다.
case ${T:-DIAL} in
    MESSAGING) adb shell am start -a android.intent.action.MAIN \
                   -c android.intent.category.APP_MESSAGING >/dev/null 2>&1 ;;
    BROWSER)   adb shell am start -a android.intent.action.MAIN \
                   -c android.intent.category.APP_BROWSER >/dev/null 2>&1 ;;
    *)         adb shell am start -a android.intent.action.DIAL >/dev/null 2>&1 ;;
esac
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
    || echo "  ⚠️ 녹화 실패 — 가상 폰이 screenrecord 를 못 하는 경우가 있다"

say "⑥ 마무리 — 스스로 검사한다"
# 🩹 두 번 데였다. 두 조건을 **다** 본다:
#    ① 1차: 새까만 캡처를 그대로 반출했다 → 그려진 비율을 본다
#    ② 2차: 설정 앱만 있고 메모가 없는 장면을 **검사가 통과시켰다** → 노란 글씨도 센다.
# 🧪 시험판 — 모양 열·스티커 열·효과 셋을 한 장씩. 눈으로 확인하려고 찍는다
#    (2026-08-15 사용자: "효과 하나씩 같이 켜지는 거 없는지 등 테스트해 보고 수정").
#    ⚠️ 홍보물이 아니다. 스토어에 올릴 그림과 갈라 둔다.
#    ⚠️ 앱이 목록(Memo.SHAPES 등)을 그대로 도니, 여기서 개수를 셀 필요가 없다.
say "⑤-2 시험판 — 모양·스티커·효과"
# 🚨 **여기만 기다리지 않고 찍고 있었다** (2026-08-16). 다른 장면은 전부
#    [wait_yellow] 로 "글씨가 실제로 그려질 때까지" 기다리는데, 시험지 셋만
#    `sleep 6` 뒤에 무조건 찍었다. 그래서 모양 17개짜리 시험지가 **통째로 비어**
#    나왔고, 스티커는 열둘 중 넷만 찍혔다 — 앱은 멀쩡한데 사진만 이른 것이다.
#    ⚠️ 이게 고약한 이유: 빈 시험지는 **"모양이 안 그려진다"** 로 읽힌다.
#       멀쩡한 코드를 뜯으러 갈 뻔했다. 찍는 쪽을 의심할 것.
#
# 📄 쪽 나누기: 앱이 한 쪽에 열 개까지만 올린다(SHEET_PER_PAGE). 모양 18개(잣대 포함)
#    = 두 쪽, 스티커 13개 = 두 쪽, 효과 4개 = 한 쪽.
for sheet in shapes shapes2 stickers stickers2 fx modes; do
    home; sleep 2
    svc TEST_SHOT --es shot "$sheet"
    case "$sheet" in
        shapes)    name="시험-모양.png" ;;
        shapes2)   name="시험-모양2.png" ;;
        stickers)  name="시험-스티커.png" ;;
        stickers2) name="시험-스티커2.png" ;;
        modes)     name="시험-모드.png" ;;
        *)         name="시험-효과.png" ;;
    esac
    adb logcat -c >/dev/null 2>&1 || true
    # 문턱 120: 메모 넉 장이면 노랑이 300 을 넘는다. 낮게 잡아도 '안정' 조건이
    # 함께 걸리므로 **더 그릴 게 없을 때까지** 기다린다.
    wait_yellow "$OUT/$name" 120
    # 🔎 **빈 시험지가 나오면 앱이 뭐라고 했는지 남긴다** (2026-08-16).
    #    모양 1쪽이 통째로 비어 나왔는데 크래시가 없어서 **원인을 알 길이 없었다.**
    #    창 붙이기가 조용히 실패하면(runCatching) 앱은 멀쩡하고 화면만 빈다 —
    #    그 로그가 유일한 단서다. 추측으로 고치면 다음에 또 여기 선다.
    if [ "$(count_yellow "$OUT/$name")" -lt 400 ]; then
        echo "  🔎 $name 이 비었다 — 앱 로그를 남긴다"
        adb logcat -d -s memozzang:* AndroidRuntime:E 2>/dev/null | tail -40 || true
    fi
    # 🩺 **빈 시험지를 말없이 넘기지 않는다** (2026-08-15).
    #    스티커 시험지가 통째로 비어 나왔는데, 앱이 죽은 건지 안 그려진 건지
    #    **로그가 없어서 알 수가 없었다.** 추측으로 고치면 다음에 또 여기 선다.
    #    → 찍은 뒤 바로 앱이 살아 있는지 보고, 죽었으면 죽은 자리를 적어 둔다.
    if ! adb shell pidof "$PKG" >/dev/null 2>&1; then
        echo "  🚨 $sheet 찍은 뒤 앱이 죽어 있다 — 아래는 마지막 죽은 자리"
        adb logcat -d -b crash -t 60 2>/dev/null | tail -40 || true
    fi
done

# ✍️ 음각 서명 — 첫 화면 맨 아래. **맨 마지막에 찍는다.**
#
# 🚨 두 번 헛찍고 알았다 (2026-08-15). 쓸어올려도 화면이 안 내려갔다 —
#    **편집 모드에서는 메모 층이 터치를 통째로 받는다.** 손가락이 첫 화면까지
#    닿질 않으니 쓸어도 아무 일이 없다. (알람 자리를 못 찍었던 것과 같은 함정이다.
#    그때는 앱에게 "굴려 달라"고 시켜 풀었는데, 첫 화면은 우리 손잡이가 없다.)
#    → **오버레이를 끄고** 찍는다. 그래서 다른 촬영이 다 끝난 뒤로 옮겼다.
say "⑥ 음각 서명 — 첫 화면 맨 아래 (오버레이를 끄고 찍는다)"
adb shell am stopservice -n $PKG/.OverlayService >/dev/null 2>&1 || true
sleep 3
home; sleep 2
adb shell am start -n $PKG/.MainActivity >/dev/null 2>&1 || true
sleep 5
# 첫 화면은 길다 — 여러 번 쓸어올린다
for _ in 1 2 3 4 5 6; do
    adb shell input swipe 540 1900 540 300 250
    sleep 1
done
sleep 3
adb exec-out screencap -p > "$OUT/7-음각서명.png"
echo "  찍음: 7-음각서명.png"


#       "안 검다"만 보면 남의 앱 화면을 스토어에 올리게 된다. 잣대가 반쪽이면 반쪽만 잡는다.
python3 - "$OUT" <<'PY'
import sys, glob, os
from PIL import Image
bad = []
for f in sorted(glob.glob(os.path.join(sys.argv[1], "*.png"))):
    im = Image.open(f).convert("RGB"); w, h = im.size; px = im.load()
    tot = lit = yellow = 0
    for y in range(0, h, 8):
        for x in range(0, w, 8):
            r, g, b = px[x, y]; tot += 1
            if r + g + b > 30: lit += 1
            if r > 150 and g > 140 and b < 130 and (r - b) > 60 and (g - b) > 50: yellow += 1
    pct = 100 * lit // tot
    name = os.path.basename(f)
    print(f"  {name}: 그려진 비율 {pct}% · 노란 글씨 {yellow}")
    if pct < 50:    bad.append(f"{name}(새까맣다)")
    # 메모가 나올 자리인 그림만 노란 글씨를 따진다.
    # 설정 창(panel)·음각 서명(첫 화면)에는 애초에 메모가 없다 —
    # 여기서 안 갈라 두면 멀쩡한 그림이 빨간불로 잡힌다.
    elif yellow < 60 and not any(k in name for k in ("panel", "서명", "시험")):
        bad.append(f"{name}(메모가 없다)")
if bad:
    print("  ❌ 스토어에 못 쓸 그림:", ", ".join(bad))
    sys.exit(1)
print("  ✅ 홍보용 그림이 전부 제대로 그려졌고, 메모가 나올 자리에는 메모가 보인다")
PY
adb shell am broadcast -a com.android.systemui.demo -e command exit >/dev/null 2>&1
ls -la "$OUT"
