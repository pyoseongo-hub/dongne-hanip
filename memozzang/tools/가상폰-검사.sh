#!/usr/bin/env bash
# 🤖 가상 폰 화면 검사 — **2026-08-21에 새로 지었다.**
#
# 묻는 것은 하나다: **안드로이드가 통과 모드에서 메모를 정말로 그리는가.**
# 거울 검사(상황·일관성·창순서)는 계산만 본다 — OS 가 창을 그리는지는 못 본다.
# 타겟 37이 통과 모드 메모를 통째로 지운 사고를 그래서 놓쳤다. 이 검사가 그 구멍이다.
#
# ---
# # 🪦 왜 다시 지었나 (2026-08-21, 사용자: *"이번도 해결 안됨 삭제하고 다시 만들면"*)
#
# 앞판(`에뮬레이터-검사.sh`, 636줄)은 **8/15부터 한 번도 끝까지 안 돌았다.**
# 8/19 run 32202916087 의 자료로 범인을 잡았다 — **우리 앱이 아니었다.**
#
# | 근거 | 값 |
# |---|---|
# | 죽은 뒤 러너 메모리 | **5,591MB 남음 · 스왑 0** → 메모리 부족이 아니다 |
# | dmesg OOM | **없음** → 커널이 죽인 게 아니다 |
# | crashpad 보고서 | **없음** → 에뮬레이터가 스스로 터진 게 아니다 |
# | 게스트 로그 마지막 | 01:02:51 · qemu 사라짐 01:03:48 → **안에서 먼저 굳었다** |
# | `EGL_emulation app_time_stats` | **한 장에 32초.** 1초 넘는 프레임이 38개 |
# | 느려지기 시작한 때 | **01:00:57** — 우리 앱이 깔린 01:01:25 보다 **28초 앞** |
#
# 로그가 그 28초 동안 무엇을 하고 있었는지 그대로 적어 뒀다 —
# YouTube · Gearhead · Bugle · Fitness · Icing 색인 · AiAiEcho · Chimera 모듈 갱신 ·
# googlequicksearchbox 가 **음성 모델(soda-en-US-v1001.zip)을 내려받는** 중이었다.
#
# 즉 **`google_apis` 이미지의 첫 부팅 폭풍**이다. 거기에 소프트웨어 그래픽
# (swiftshader)으로 1080x2340 을 그리라고 시키니 폰이 굳었다.
# 앞판은 그 굳은 폰에 대고 **화면을 60장 넘게** 찍으려 했다. 이길 수가 없다.
#
# ## 그래서 바꾼 것 셋
#
# 1. **이미지를 `default`(AOSP)로.** 구글 서비스가 아예 없다 → 폭풍 자체가 없다
# 2. **화면을 720x1560 으로 줄인다**(dp 는 그대로). 그릴 픽셀이 **57% 줄어든다**
# 3. **찍는 장수를 60여 장 → 10여 장으로.** 무거운 검사는 `FULL=1` 일 때만
#
# ⚠️ **`google_apis` 로 되돌리지 말 것.** 되돌리려면 위 표의 자료부터 다시 뽑을 것.
# ⚠️ 글꼴 도착 검사는 여기서 **뺐다** — 플레이 서비스가 있어야 하는데 이제 없다.
#    글꼴은 `글꼴-폰확인.txt`(진짜 폰 근거)와 `글꼴-이름-검사.mjs` 가 맡는다.
#
# 한계(정직하게): 순정 안드로이드다. 삼성 폰 특유의 동작(호환성 경고창 등)은
# 여전히 진짜 폰에서만 보인다. `docs-폰-점검표.md` 가 그 몫이다.
set -euo pipefail

T0=$(date +%s)
PKG=com.pyoseongo.memozzang
OUT=${1:-emulator-out}
FULL=${FULL:-0}          # 1 이면 무거운 검사(외국어 표본·선명도)까지 돈다
mkdir -p "$OUT"

# ─────────────────────────────────────────────────────────────────────
# 🚨 멈춰 서는 adb 를 없앤다 (2026-08-18에 45분을 여기서 버렸다)
#
#    그날 자취: 표본 메모까지 잘 그려 놓고 → `adb: device offline` 세 줄 →
#    `adb logcat` 이 **"- waiting for device -"** 를 뱉고 **멈춰 섰다.**
#    14:57 부터 15:42 까지 45분을 그 한 줄에서 보내고 작업 한도에 잘렸다.
#    목록에는 `cancelled` 로 남아 *누가 취소한 것처럼* 보였다.
#
#    ⚠️ `|| true` 는 이 사고를 못 막는다. **멈춰 선 명령은 실패한 적이 없다.**
# ─────────────────────────────────────────────────────────────────────
ADB_BIN="$(command -v adb)"
ADB_TIMEOUT=${ADB_TIMEOUT:-60}
adb() { timeout -k 5 "$ADB_TIMEOUT" "$ADB_BIN" "$@"; }

# 폰이 살아 있나. `adb get-state` 는 죽은 폰에도 곧바로 답한다(offline/not found).
alive() { [ "$(timeout 20 "$ADB_BIN" get-state 2>/dev/null)" = "device" ]; }

step() {
    if ! alive; then
        echo ""
        echo "🚨 가상 폰이 죽었다 — [$(( $(date +%s) - T0 ))초]에 확인. 다음 단계로 못 간다:"
        echo "   $*"
        echo "   여기까지 찍은 캡처는 남아 있다($OUT). 죽은 폰에 대고 더 재 봐야 거짓 결과다."
        timeout 20 "$ADB_BIN" devices || true
        # 🔍 왜 죽었는지는 폰 밖에서만 알 수 있다 — 폰이 죽은 뒤엔 물어볼 상대가 없다.
        #    이 자료가 8/21에 범인(구글 서비스 폭풍)을 잡아 줬다. 빼지 말 것.
        {
            echo "===== 죽은 뒤 러너 상태 ====="
            echo "--- 시각 맞추기 (dmesg 는 '부팅 뒤 몇 초'라 벽시계와 맞춰야 읽힌다) ---"
            echo "지금: $(date '+%H:%M:%S')  ·  러너가 켜진 때: $(uptime -s 2>/dev/null || echo '모름')"
            echo "--- 에뮬레이터(qemu) 가 아직 있나 ---"
            pgrep -af "qemu-system" || echo "(없다 — 에뮬레이터 자체가 사라졌다)"
            echo "--- 메모리 ---"; free -m || true
            echo "--- 디스크 ---"; df -h / 2>/dev/null || true
            echo "--- 커널이 죽였나 (OOM) ---"
            # ⚠️ "OOM 이 없다"와 "dmesg 를 못 읽었다"를 갈라 적는다. 안 그러면 못 읽는 자료다.
            if sudo dmesg >/tmp/dmesg.txt 2>/dev/null || dmesg >/tmp/dmesg.txt 2>/dev/null; then
                grep -iE "oom|killed process|out of memory" /tmp/dmesg.txt | tail -20 \
                    || echo "(dmesg 는 읽었다. OOM 줄은 없다 — 커널이 죽인 게 아니다)"
                echo "--- dmesg 마지막 10줄 ---"; tail -10 /tmp/dmesg.txt
            else
                echo "(dmesg 를 못 읽었다 — 있는지 없는지 모른다)"
            fi
            echo "--- 스스로 터졌나 (crashpad) ---"
            find /tmp/android-runner -name "*crash*" 2>/dev/null | head -10 || echo "(기록 없음)"
            echo "--- 게스트가 마지막으로 한 말 ---"
            tail -30 "$OUT/가상폰-로그.txt" 2>/dev/null || echo "(로그 없음)"
            echo "--- 한 장 그리는 데 걸린 시간 (1초 넘는 것) ---"
            grep -o "app_time_stats: avg=[0-9.]*" "$OUT/가상폰-로그.txt" 2>/dev/null \
                | awk -F= '$2+0>1000' | tail -15 || echo "(없음 — 그리기는 안 느렸다)"
        } 2>&1 | tee "$OUT/죽은뒤-러너상태.txt" || true
        exit 1
    fi
    echo "[$(( $(date +%s) - T0 ))초] $*"
}

# 📈 메모리를 5초마다 적는다. 죽은 뒤에 재면 늦다 — 그땐 에뮬레이터가 사라져
#    도로 넉넉해 보인다(1차에서 "5.7GB 남음"으로 찍혀 한참 헤맸다).
( while :; do
      printf "%s " "$(date +%H:%M:%S)"
      free -m | awk '/^Mem:/{printf "mem_used=%s mem_free=%s ", $3, $4} /^Swap:/{print "swap_used=" $3}'
      sleep 5
  done ) > "$OUT/메모리-흐름.txt" 2>&1 &
MEM_LOGGER=$!
trap 'kill $MEM_LOGGER ${PHONE_LOG:-} 2>/dev/null || true' EXIT

# 📸 **화면을 찍는다 — 온전한 그림이 나올 때까지.**
#
#    2026-08-16에 여기서 졌다. 남은 것은 336KB 짜리 `1-edit.png` 였는데
#    PIL 이 `image file is truncated` 로 죽어 워크플로가 통째로 실패했다.
#    막아 뒀다고 생각한 자리다 — `[ ! -s ]` 로 **0바이트**를 걸렀으니까.
#    그런데 진짜 사고는 **잘리다 만 파일**이라 그 그물을 그냥 빠져나간다.
#    "비었나"가 아니라 **"열리나"** 를 물어야 했다.
#    PNG 는 반드시 IEND(`49 45 4E 44 AE 42 60 82`)로 끝난다 — 그 여덟 바이트로 가른다.
#
# ⚠️ 화면을 찍을 때 `adb exec-out screencap` 을 직접 부르지 말 것. 이 그물을 우회한다.
capture() {
    for _try in 1 2 3; do
        adb exec-out screencap -p > "$1" 2>/dev/null
        if [ -s "$1" ] && [ "$(tail -c 8 "$1" | od -An -tx1 | tr -d ' \n')" = "49454e44ae426082" ]; then
            return 0
        fi
        echo "   ⚠️ 캡처가 잘렸다($(wc -c < "$1" 2>/dev/null || echo 0)바이트, ${_try}번째) — 다시 찍는다"
        sleep 2
    done
    echo "   🚨 세 번 다 잘렸다 — 누가 죽었는지 본다"
    if ! adb shell true >/dev/null 2>&1; then
        echo "   → **가상 폰이 죽었다.** adb 가 기기에 못 붙는다."
    elif ! adb shell pidof "$PKG" >/dev/null 2>&1; then
        echo "   → **앱이 죽었다.** 아래는 마지막 죽은 자리:"
        adb logcat -d -b crash -t 80 2>/dev/null | tail -50 || true
    else
        echo "   → 둘 다 살아 있다. 캡처만 실패했다."
    fi
    return 1
}

# 노란 표본을 센다(4칸 건너). 파일 하나 → 숫자 하나.
# ⚠️ 잘린 그림이 들어오면 **0 을 준다.** 판정 하나가 틀리는 것보다 검사가 통째로
#    죽는 쪽이 훨씬 나쁘다 (2026-08-16에 그렇게 졌다).
count_yellow() {
    python3 - "$1" <<'PY'
import sys
from PIL import Image, ImageFile
ImageFile.LOAD_TRUNCATED_IMAGES = True
try:
    im = Image.open(sys.argv[1]).convert("RGB")
except Exception:
    print(0); sys.exit(0)
w, h = im.size; px = im.load(); n = 0
for y in range(0, h, 4):
    for x in range(0, w, 4):
        r, g, b = px[x, y]
        if r > 150 and g > 140 and b < 130 and (r - b) > 60 and (g - b) > 50: n += 1
print(n)
PY
}

# 🚨 **화면에 노랑이 있다고 메모가 있는 게 아니다** (2026-08-14).
#    문턱을 1500 으로 못 박아 뒀는데, 앱을 깔면 **런처의 노란 앱 아이콘**만으로
#    1,752 가 나왔다. 메모가 한 장도 없는 화면이 '안정'으로 통과했다.
#    → 숫자를 못 박지 않는다. **서비스를 켜기 전** 화면을 재서 그 위로 늘어난 만큼만 본다.
YFLOOR=0

# 🔢 **문턱은 화면 넓이를 따라간다** (2026-08-21에 새로 넣었다).
#    앞판의 문턱 1500 은 1080x2340 에서 잰 값이다. 이번엔 화면을 720x1560 으로
#    줄이므로 **그대로 쓰면 영영 못 넘는다** — 픽셀이 57% 적기 때문이다.
#    기준선을 찍은 뒤 실제 넓이를 재서 배율을 잡는다.
#    ⚠️ 숫자를 손으로 고쳐 맞추지 말 것. 화면 크기를 또 바꾸면 또 틀린다.
AREA_SCALE_NUM=1000     # 1080x2340 대비 넓이 비율 × 1000 (기준선을 찍은 뒤 정해진다)
scaled() { echo $(( $1 * AREA_SCALE_NUM / 1000 )); }

# 📸 노란 표본이 **실제로 나올 때까지** 기다렸다 찍는다.
#    고정 대기(3초→7초)로 두 번 졌다 — 에뮬레이터 속도가 실행마다 다르다.
#    $1=저장 파일, $2=바닥 위로 더 있어야 할 표본 수(1080x2340 기준. 자동으로 환산된다)
wait_yellow() {
    NEED=$((YFLOOR + $(scaled "$2")))
    # 문턱만으로는 진다 — 느린 폰은 메모를 **한 장씩** 그려서 첫 장만 나와도 문턱을 넘는다.
    # 그래서 둘을 다 본다: ① 문턱 이상 ② 직전 캡처와 셈이 거의 같음(= 더 그릴 게 없다).
    N=0; PREV=-99999
    for i in $(seq 1 10); do
        capture "$1" || return 0
        N=$(count_yellow "$1")
        DIFF=$((N - PREV)); [ "$DIFF" -lt 0 ] && DIFF=$((-DIFF))
        TOL=$((N / 20 + 50))
        if [ "$N" -ge "$NEED" ] && [ "$DIFF" -le "$TOL" ]; then
            echo "   노란 표본 $N (바닥 $YFLOOR · 필요 $NEED) 안정 (${i}번째)"
            return 0
        fi
        PREV=$N
        # 🐢 4초에 한 번. 전체 화면을 읽어 내리는 것은 소프트웨어 그래픽에 가장 비싼 일이다.
        #    너무 자주 찍으면 아직 앞엣것도 못 끝낸 폰에 계속 새 일을 얹는 꼴이 된다.
        sleep 4
    done
    echo "   ⚠️ 안정 못 함(마지막 $N · 필요 $NEED) — 마지막 캡처로 진행 (판정은 픽셀 검사가 한다)"
    return 0
}

# ═════════════════════════════════════════════════════════════════════
step "⓪ 준비 — adb 루트·화면 깨우기"
# OverlayService 는 exported=false 다(다른 앱이 못 부르게 일부러 잠갔다).
# adb 가 대신 부르려면 루트가 필요하다 — 에뮬레이터(userdebug)라서 가능하다.
adb root >/dev/null 2>&1 || true
ADB_TIMEOUT=120 adb wait-for-device   # adb root 로 흔들린 직후다. 여기만 넉넉히

# 🗣️ 폰의 말을 처음부터 받아 적는다. 네 번을 죽였는데 우리는 늘 **죽은 뒤에** 물어봤다 —
#    그때는 대답할 폰이 없다. 8/21에 범인을 잡은 것이 바로 이 로그다.
# ⚠️ 흘려 받는 logcat 에는 시간 한도를 씌우면 안 된다(60초에 끊긴다). 원래 adb 를 부른다.
"$ADB_BIN" logcat -v time > "$OUT/가상폰-로그.txt" 2>&1 &
PHONE_LOG=$!

adb shell input keyevent KEYCODE_WAKEUP || true
adb shell wm dismiss-keyguard || true
# 🚨 느린 폰이 띄우는 "System UI isn't responding" 대화상자가 화면 전체를 ~50%
#    어둡게 덮어, 노랑 #FFEB3B 가 (127,117,29)쯤으로 죽어 픽셀 셈이 전부 0이 된 적이 있다
#    (캡처에는 메모가 멀쩡히 보였는데도!). 오류 대화상자를 끄고 떠 있는 것은 닫는다.
adb shell settings put global hide_error_dialogs 1 || true
adb shell input keyevent KEYCODE_BACK || true

step "⓪-1 🪶 화면을 720x1560 으로 줄인다 — 그릴 픽셀을 57% 덜어 낸다"
# 8/19 로그가 말한 것: 한 장 그리는 데 **32초**. 소프트웨어 그래픽(swiftshader)에
# 1080x2340 은 너무 크다. dp 는 그대로 두고(440 × 2/3 = 293) 픽셀만 줄인다 —
# **앱이 보는 화면 크기(411x886dp)는 안 바뀌므로 배치도 그대로다.**
# ⚠️ 밀도를 같이 안 줄이면 dp 가 바뀌어 **글자만 커진 다른 화면**을 재게 된다.
adb shell wm size 720x1560 || echo "   ⚠️ 화면 크기를 못 바꿨다 — 원래 크기로 간다"
adb shell wm density 293 || echo "   ⚠️ 밀도를 못 바꿨다"
sleep 3
adb shell wm size || true
adb shell wm density || true

step "⓪-2 부하가 잦아들기를 기다린다 (최대 40초)"
# AOSP 이미지라 구글 서비스 폭풍은 없다. 그래도 부팅 직후 일이 남아 있을 수 있어
# 짧게만 본다. ⚠️ 못 읽으면 **기다리지 않는다** — 읽을 수 없는 값을 두고 시간을
#    버리는 것은 기다림이 아니라 낭비다.
for i in $(seq 1 4); do
    LOAD=$(adb shell cat /proc/loadavg 2>/dev/null | cut -d" " -f1)
    case "$LOAD" in ""|*[!0-9.]*) echo "   부하를 못 읽었다 — 기다리지 않고 간다"; break;; esac
    if [ "${LOAD%%.*}" -lt 4 ]; then echo "   부하 $LOAD — 잦아들었다 (${i}번째)"; break; fi
    [ "$i" = 4 ] && echo "   ⚠️ 40초를 기다려도 부하 $LOAD — 그냥 간다"
    sleep 10
done

step "⓪-3 기준선 캡처 — 앱을 켜기 전의 화면"
# 바탕화면(런처)에도 노란 픽셀이 있다. 그걸 메모로 세면 검사가 헛돈다.
# ⚠️ 막 깨어난 화면은 벽지·아이콘이 아직 안 그려져 새까맣다. 그 상태를 기준선으로
#    삼으면 나중에 그려진 런처 아이콘이 전부 '앱 것'으로 잡힌다(+2062 가짜 통과).
adb shell input keyevent KEYCODE_HOME || true
sleep 8
capture "$OUT/0-baseline.png" || true

# 🔢 실제 화면 넓이로 문턱 배율을 잡는다 (위 [scaled] 참고)
AREA_SCALE_NUM=$(python3 - "$OUT/0-baseline.png" <<'PY'
import sys
from PIL import Image, ImageFile
ImageFile.LOAD_TRUNCATED_IMAGES = True
try:
    w, h = Image.open(sys.argv[1]).size
    print(max(1, round(w * h / (1080 * 2340) * 1000)))
except Exception:
    print(1000)          # 못 재면 원래 크기로 친다 — 문턱이 높아질 뿐 거짓 통과는 없다
PY
)
echo "   문턱 배율: ${AREA_SCALE_NUM}/1000 (1080x2340 기준 대비 화면 넓이)"

step "① 설치"
adb install -r app/build/outputs/apk/debug/app-debug.apk
# 🐌 에뮬레이터가 앱 클래스를 초당 수백 바이트코드로 검증하느라(Memo.equals 하나에
#    257ms) 시작이 수십 초 걸렸고, 검사는 그리기 전만 찍었다. 실폰은 설치 때 미리
#    컴파일해서 이 문제가 없다 — 같은 것을 여기서 해 준다.
adb shell cmd package compile -m speed -f $PKG || true
adb logcat -c || true     # 이 검사 이전의 크래시 기록이 섞이지 않게

step "② 오버레이 권한 허용 (사람이 설정에서 켜는 것을 adb 로 대신한다)"
adb shell appops set $PKG SYSTEM_ALERT_WINDOW allow
adb shell pm grant $PKG android.permission.POST_NOTIFICATIONS 2>/dev/null || true

step "②-2 노랑 바닥 재기 — 앱을 깐 뒤·켜기 전. 이 위로 늘어난 것만 메모다"
# 🚨 이 고침이 한 번 헛돌았다(2026-08-15): 바닥이 **0** 으로 나왔다 — 설치·컴파일에
#    시간이 걸리는 사이 **화면이 꺼져** 새까만 것을 찍었기 때문이다. 바닥 0 이면
#    문턱이 원래대로 돌아가 고치기 전과 똑같아진다.
#    → ① 찍기 전에 깨운다 ② 바닥은 **앱 깔기 전보다 낮을 수 없다**(아이콘은 더하기만
#      한다). 낮게 나오면 잘못 찍은 것이다.
adb shell input keyevent KEYCODE_WAKEUP || true
adb shell wm dismiss-keyguard || true
adb shell input keyevent KEYCODE_HOME || true
sleep 5
capture "$OUT/0-바닥.png" || true
YFLOOR=$(count_yellow "$OUT/0-바닥.png")
YBASE=$(count_yellow "$OUT/0-baseline.png")
if [ "${YFLOOR:-0}" -lt "${YBASE:-0}" ]; then
    echo "   ⚠️ 바닥이 앱 깔기 전($YBASE)보다 낮다($YFLOOR) — 잘못 찍었다. 기준선으로 대신한다"
    YFLOOR=$YBASE
fi
echo "   노랑 바닥 $YFLOOR (런처 + 노란 앱 아이콘 · 앱 깔기 전 $YBASE)"

step "③ 서비스 시작 (편집 모드로 뜬다)"
adb shell am start-foreground-service -n $PKG/.OverlayService
# ⏳ 시간을 추측하지 않는다 — **창이 실제로 그려질 때까지**(mHasSurface=true) 기다린다.
#    예전엔 6초 뒤에 무조건 찍었는데 에뮬레이터에서는 그때까지 첫 프레임이 안 나왔다.
for i in $(seq 1 25); do
    if adb shell dumpsys window windows | grep -A 20 "package=$PKG" | grep -q "mHasSurface=true"; then
        echo "   창 표면 확인 (${i}번째)"
        break
    fi
    sleep 2
done
sleep 3   # 표면이 생긴 뒤 한 박자 — 글자까지 그려질 시간

step "③-2 표본 메모 심기"
# 오른쪽 끝에 붙는 "새 메모" + 이모지 메모. 편집·통과에서 자리가 같아야 정상이다
# (사용자 폰 2026-08-12 밤: 같은 메모가 편집은 한 줄, 통과는 두 줄로 갈렸다).
adb shell am start-foreground-service -n $PKG/.OverlayService -a com.pyoseongo.memozzang.TEST_SEED
wait_yellow "$OUT/1-edit.png" 1500
# 어느 창이 실제로 붙었는지 근거를 남긴다 (창은 붙었다는데 화면엔 없던 수수께끼용)
{
    echo "--- appops (오버레이 허용 상태) ---"; adb shell appops get $PKG SYSTEM_ALERT_WINDOW
    echo "--- 창 목록 ---"; adb shell dumpsys window windows | grep -iE "Window #|$PKG"
    echo "--- 서비스 상세 ---"; adb shell dumpsys activity services $PKG | head -25
    echo "--- 앱 로그 ---"; adb logcat -d | grep -iE "memozzang|OverlayService" | tail -40
} 2>&1 | tee "$OUT/진단.txt" || true

step "④ 통과(초록) 모드로 전환"
adb shell am start-foreground-service -n $PKG/.OverlayService -a com.pyoseongo.memozzang.TEST_TOGGLE
sleep 2
wait_yellow "$OUT/2-pass.png" 1500

step "⑤ 다시 편집으로 (왕복해도 사는지)"
adb shell am start-foreground-service -n $PKG/.OverlayService -a com.pyoseongo.memozzang.TEST_TOGGLE
sleep 2
wait_yellow "$OUT/3-edit-again.png" 1500

# ─────────────────────────────────────────────────────────────────────
# 🏋️ 무거운 검사 — `FULL=1` 일 때만 돈다
#
# 둘 다 진짜 사고에서 나온 검사라 **지우지 않았다.** 다만 화면을 12장 더 찍으므로
# 기본으로 돌리면 다시 폰이 굳는다. 가벼운 판이 초록으로 자리 잡은 뒤에 켤 것.
# ─────────────────────────────────────────────────────────────────────
if [ "$FULL" = "1" ]; then
    step "⑤-F1 🎚️ 통과 선명도가 정말 화면을 바꾸는가 (30% vs 100%)"
    # 2026-08-16 사용자: *"선명도 다시 확인. 100에서 눌리고, 진해진 차이가 안 나."*
    #    사람 눈으로는 "덜 진한 것 같기도" 가 되어 판정이 안 된다. 그래서 **센다.**
    for PCT in 30 100; do
        adb shell am start-foreground-service -n $PKG/.OverlayService \
            -a com.pyoseongo.memozzang.TEST_PASS_ALPHA --ei pct $PCT
        sleep 3
        capture "$OUT/2-pass-alpha$PCT.png" || true
    done
    Y30=$(count_yellow "$OUT/2-pass-alpha30.png")
    Y100=$(count_yellow "$OUT/2-pass-alpha100.png")
    echo "   노란 점: 30%→$Y30 · 100%→$Y100 (바닥 $YFLOOR)"
    if [ "$Y100" -le "$((Y30 + (Y30 - YFLOOR) / 5))" ]; then
        echo "   ⚠️ 30% 와 100% 의 차이가 거의 없다 — 창 알파가 안 먹고 있을 수 있다"
    else
        echo "   ✅ 선명도가 화면에 반영된다"
    fi
    adb shell am start-foreground-service -n $PKG/.OverlayService \
        -a com.pyoseongo.memozzang.TEST_PASS_ALPHA --ei pct 78
    sleep 2

    step "⑤-F2 외국어 표본 — 줄바뀜이 언어마다 두 모드에서 같은가"
    # 아랍어(오른쪽→왼쪽)·태국어(조합 문자)·러시아어·독일어·일본어.
    for L in ar th ru de ja; do
        adb shell am start-foreground-service -n $PKG/.OverlayService \
            -a com.pyoseongo.memozzang.TEST_LANG --es lang $L
        sleep 3     # 2초로는 이전 언어가 화면에 남은 채 찍혔다 (태국어 오탐)
        capture "$OUT/lang-$L-edit.png" || true
        adb shell am start-foreground-service -n $PKG/.OverlayService -a com.pyoseongo.memozzang.TEST_TOGGLE
        sleep 3
        capture "$OUT/lang-$L-pass.png" || true
        adb shell am start-foreground-service -n $PKG/.OverlayService -a com.pyoseongo.memozzang.TEST_TOGGLE
        sleep 3
    done
fi

step "⑥ 크래시 검사"
# FATAL EXCEPTION 줄에는 패키지 이름이 없다 — 바로 다음 "Process: ..." 줄에 있다.
if adb logcat -d | grep -A 3 "FATAL EXCEPTION" | grep -q "$PKG"; then
    echo "❌ 앱이 죽었다:"
    adb logcat -d | grep -A 30 "FATAL EXCEPTION" | head -60
    exit 1
fi

step "⑦ 서비스 생존 검사"
if ! adb shell dumpsys activity services $PKG | grep -q "OverlayService"; then
    echo "❌ 서비스가 내려가 있다"
    exit 1
fi

step "⑧ 화면 픽셀 검사 — 노란 메모가 세 화면 모두에 보여야 한다"
python3 - "$OUT" <<'EOF'
import sys, os
from PIL import Image, ImageFile
ImageFile.LOAD_TRUNCATED_IMAGES = True

out = sys.argv[1]

# 글자는 획이라 픽셀이 성기다. 4칸 건너뛰기로는 28개밖에 안 잡혔다
# (테두리 14가 노란 속을 더 깎는다). 2칸으로 촘촘히 센다.
STEP = 2

def scan(path):
    """노란 표본 좌표 '집합'을 돌려준다 — 집합이어야 기준선(런처 노랑)을 빼고
    앱 몫만 남길 수 있다 (개수 빼기로는 자리 비교가 안 된다)."""
    im = Image.open(path).convert("RGB")
    w, h = im.size
    px = im.load()
    pts = set()
    # 기본 메모색 #FFEB3B 가 통과 창(알파 0.78)에서 배경과 섞여도 살아남는 느슨한 판정
    for y in range(0, h, STEP):
        for x in range(0, w, STEP):
            r, g, b = px[x, y]
            if r > 150 and g > 140 and b < 130 and (r - b) > 60 and (g - b) > 50:
                pts.add((x, y))
    return pts, (w, h)

def describe(name, pts, size):
    w, h = size
    box = None
    if pts:
        xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
        box = (min(xs), min(ys), max(xs), max(ys))
    rows, cols = 24, 48
    grid = [[0] * cols for _ in range(rows)]
    for x, y in pts:
        grid[min(y * rows // h, rows - 1)][min(x * cols // w, cols - 1)] += 1
    print(f"\n[{name}] 화면 {w}x{h} · 노란 표본 {len(pts)} · 자리 {box}")
    print("\n".join("".join("#" if c else "." for c in row) for row in grid))
    return box

base, size = scan(os.path.join(out, "0-baseline.png"))
e1, _ = scan(os.path.join(out, "1-edit.png"))
pa, _ = scan(os.path.join(out, "2-pass.png"))
e2, _ = scan(os.path.join(out, "3-edit-again.png"))
# 기준선(런처 노랑) 좌표를 통째로 뺀다 — 남는 것이 곧 앱(메모)이다
e1 -= base; pa -= base; e2 -= base
describe("기준선(앱 없음)", base, size)
describe("편집 (기준선 뺌)", e1, size)
describe("통과 (기준선 뺌)", pa, size)
describe("다시 편집 (기준선 뺌)", e2, size)

# 🔢 문턱도 화면 넓이를 따라간다 (셸 쪽 [scaled] 와 같은 잣대. 둘이 어긋나면 안 된다)
scale = size[0] * size[1] / (1080 * 2340)
need_edit = max(12, int(40 * scale))

edit1, passc, edit2 = len(e1), len(pa), len(e2)
fails = []
if edit1 < need_edit:
    fails.append(f"편집 모드에서 메모가 안 보인다 (+{edit1}, 필요 {need_edit})")
# 🚨 이 줄이 타겟 37 사고(통과 모드 메모 통째로 사라짐)를 잡는 자리다
if passc < max(need_edit // 2, edit1 // 4):
    fails.append(f"통과 모드에서 메모가 안 보인다 (통과 +{passc} vs 편집 +{edit1}) - 타겟 37 사고 유형")
if edit2 < max(need_edit // 2, edit1 // 2):
    fails.append(f"통과→편집 왕복 후 메모가 안 보인다 (왕복 +{edit2} vs 처음 +{edit1})")

# 📐 편집·통과의 메모 '자리'가 같은가 — 사용자 폰(2026-08-12 밤)에서 같은 메모가
#    편집은 한 줄, 통과는 두 줄로 갈라졌다. 줄이 갈리면 상자 높이가 글줄 하나만큼
#    커지고, 자리가 어긋나면 좌표가 밀린다 — 둘 다 여기서 잡는다.
# ⚠️ 오탐 교훈: 편집 화면 아래에는 메모 말고 **편집 바(➕ 노란 단추)** 가 있고
#    통과에는 없다. 그걸 메모로 세면 늘 "편집이 178px 크다"가 나온다.
#    표본 메모는 전부 화면 위쪽 절반에 심으니 자리 비교는 위쪽만 본다.
cut = size[1] * 52 // 100
def top_box(pts):
    up = [p for p in pts if p[1] < cut]
    if not up: return None
    xs = [p[0] for p in up]; ys = [p[1] for p in up]
    return (min(xs), min(ys), max(xs), max(ys))
tb_e1, tb_pa = top_box(e1), top_box(pa)
if tb_e1 and tb_pa:
    dh = abs((tb_e1[3] - tb_e1[1]) - (tb_pa[3] - tb_pa[1]))
    # 글줄 하나(50sp)를 화면 넓이에 맞춰 환산한다
    line = int(130 * (size[1] / 2340))
    print(f"\n[자리 비교] 위쪽 상자 높이 편집 {tb_e1[3]-tb_e1[1]} vs 통과 {tb_pa[3]-tb_pa[1]} (차 {dh} · 글줄 {line})")
    if dh > line:
        fails.append(f"편집과 통과의 메모 높이가 글줄 하나 넘게 다르다 (차 {dh}px) - 줄바뀜이 갈린다")

print(f"\n편집 +{edit1} · 통과 +{passc} · 다시편집 +{edit2}")
if fails:
    print("\n❌ 화면 검사 실패:")
    for f in fails: print("  -", f)
    sys.exit(1)
print("\n✅ 세 화면 모두 메모가 보인다")
EOF

step "🎉 끝 — 전부 통과"
