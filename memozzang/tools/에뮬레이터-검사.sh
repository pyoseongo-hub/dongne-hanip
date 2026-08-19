#!/usr/bin/env bash
# 🤖 가상 폰 화면 검사 (2026-08-12 사용자: "오류 테스트를 몇 번을 했는데 항상 없다고
#    나오는데 왜 내가 하면 나올까" → "오류를 줄이려면 해야겠지").
#
# 거울 검사(상황-검사)는 계산만 본다 — 안드로이드가 창을 실제로 그리는지는 못 본다.
# 그래서 통과 모드 메모가 통째로 사라진 사고(타겟 37)를 놓쳤다. 이 검사는 그 구멍을 막는다:
# 진짜 안드로이드(에뮬레이터)에 앱을 깔고, 모드를 바꿔 가며 **화면을 캡처해 픽셀로 확인**한다.
#
# 에뮬레이터(GitHub Actions) 안에서 도는 것을 전제로 한다 — adb 가 이미 붙어 있다.
# 한계(정직하게): 순정 안드로이드다. 삼성 특유의 동작(경고창 등)은 여전히 폰에서만 보인다.
set -euo pipefail

# ⏱️ **어느 단계가 시간을 먹는지 찍는다** (2026-08-17).
#
# 🚨 이 검사가 **네 번 내리 시간 초과로 잘렸다.** 한도를 35→55분으로 올렸는데
#    그 55분짜리도 **51분을 돌다** 또 잘렸다. 즉 한도가 문제가 아니라
#    **어딘가 훨씬 오래 걸리는 자리가 있다.**
#    그런데 로그에는 시각이 없어서 **어디인지 알 수가 없었다** — 짐작으로 두 번 고쳤고
#    두 번 다 틀렸다. 그래서 재게 만든다. 다음 실행 한 번이면 범인이 나온다.
T0=$(date +%s)

# 🚨 **죽은 폰을 기다리다 45분을 버렸다** (2026-08-18, run 32150447058).
#
#    그날 자취는 이랬다 — 표본 메모까지 잘 그려 놓고([84초] 노란 표본 3197 안정),
#    바로 다음 진단 덤프에서 `adb: device offline` 이 세 줄 찍히더니
#    `adb logcat` 이 **"- waiting for device -"** 를 뱉고 **멈춰 섰다.**
#    14:57:23 부터 15:42:15 까지 **45분**을 그 한 줄에서 보내고 작업 한도에 잘렸다.
#
#    잃은 것이 시간만이 아니다. **글꼴 검사(③-3)가 그 뒤에 있어서 답을 또 못 받았고**,
#    목록에는 결과가 `cancelled` 로 남아 *누가 취소한 것처럼* 보였다.
#    (이 앱에서 이 오해로 헤맨 것이 벌써 세 번째다.)
#
#    그래서 두 가지를 못 박는다:
#    ① **모든 adb 호출에 시간 한도**를 씌운다. 멈춰 서는 adb 는 없다
#    ② **단계마다 폰이 살아 있는지 본다.** 죽었으면 그 자리에서 멈추고 알린다 —
#       죽은 폰에 대고 남은 검사를 다 돌려 봐야 나오는 건 거짓 결과뿐이다
#
#    ⚠️ `|| true` 는 이 사고를 못 막는다. 멈춰 선 명령은 실패한 적이 없기 때문이다.
ADB_BIN="$(command -v adb)"
ADB_TIMEOUT=${ADB_TIMEOUT:-60}
adb() { timeout -k 5 "$ADB_TIMEOUT" "$ADB_BIN" "$@"; }

# 폰이 살아 있나. `adb get-state` 는 죽은 폰에도 곧바로 답한다(offline/not found).
alive() { [ "$(timeout 20 "$ADB_BIN" get-state 2>/dev/null)" = "device" ]; }

step() {
    if ! alive; then
        echo ""
        echo "🚨 에뮬레이터가 죽었다 — [$(( $(date +%s) - T0 ))초]에 확인. 다음 단계로 못 간다:"
        echo "   $*"
        echo "   여기까지 찍은 캡처는 남아 있다($OUT). 죽은 폰에 대고 더 재 봐야 거짓 결과다."
        timeout 20 "$ADB_BIN" devices || true

        # 🔍 **왜 죽었는지는 폰 밖에서만 알 수 있다** (2026-08-18).
        #    폰이 죽은 뒤라 adb 로는 아무것도 못 묻는다. 그래서 **러너 쪽**을 적는다.
        #    두 번 다 같은 자리(표본 메모를 그린 직후 창·표면 덤프)에서 죽었는데,
        #    짐작이 셋이라 자료 없이는 못 고른다 —
        #      ① 러너가 메모리가 모자라 에뮬레이터를 죽였다 (OOM)  → dmesg·free 가 답한다
        #      ② 에뮬레이터가 스스로 터졌다 (SwiftShader/gfxstream) → 프로세스 유무·crash db
        #      ③ adb 만 끊겼고 폰은 살아 있다                      → qemu 가 그대로 떠 있다
        #    ⚠️ 이 자료를 안 남기면 다음 회차에도 똑같이 "죽었다"까지만 알게 된다.
        {
            echo "===== 죽은 뒤 러너 상태 ====="
            # ⏱️ dmesg 는 '부팅 뒤 몇 초'로 적힌다. 벽시계와 맞춰 봐야
            #    커널 메시지가 **죽은 그 순간의 것인지**를 말할 수 있다.
            echo "--- 시각 맞추기 ---"
            echo "지금: $(date '+%H:%M:%S')  ·  러너가 켜진 때: $(uptime -s 2>/dev/null || echo '모름')"
            echo "--- 에뮬레이터(qemu) 프로세스가 아직 있나 ---"
            # ⚠️ 이름이 15자를 넘어 `pgrep -a` 로는 못 찾는다 — 명령줄 전체로(-f) 찾는다
            pgrep -af "qemu-system" || echo "(없다 — 에뮬레이터 자체가 사라졌다)"
            echo "--- 메모리 ---"
            free -m || true
            echo "--- 디스크 ---"
            df -h / /home/runner 2>/dev/null || true
            echo "--- 커널이 무엇을 죽였나 (OOM) ---"
            # ⚠️ 빈 칸이 두 가지 뜻이면 못 읽는 자료다 (2026-08-18 1차에서 겪었다) —
            #    "OOM 이 없다" 와 "dmesg 를 못 읽었다" 를 갈라 적는다.
            if sudo dmesg >/tmp/dmesg.txt 2>/dev/null || dmesg >/tmp/dmesg.txt 2>/dev/null; then
                if grep -iE "oom|killed process|out of memory" /tmp/dmesg.txt | tail -20; then :
                else echo "(dmesg 는 읽었다. OOM 줄은 없다 — 커널이 죽인 게 아니다)"; fi
                echo "--- dmesg 마지막 15줄 (OOM 말고 다른 것이 보일 수 있다) ---"
                tail -15 /tmp/dmesg.txt
            else
                echo "(dmesg 를 못 읽었다 — 이 자리는 판단 근거가 못 된다)"
            fi
            echo "--- 에뮬레이터가 스스로 터졌나 (crashpad 기록) ---"
            # 🎯 여기가 지금 남은 단 하나의 짐작을 가른다.
            #    보고서 파일이 있으면 **에뮬레이터가 제 손으로 죽은 것**이고,
            #    비어 있으면 밖에서 죽은 것이다(그런데 OOM 은 아니라고 위에서 갈렸다).
            find /tmp/android-runner -type f 2>/dev/null | head -30 || true
            echo "--- 보고서 크기 ---"
            find /tmp/android-runner -type f -name "*.dmp" -o -type f -name "*.meta" 2>/dev/null \
                | xargs -r ls -la 2>/dev/null | head -20 || echo "(보고서 파일 없음)"
        } 2>&1 | tee "$OUT/죽은뒤-러너상태.txt" || true
        exit 1
    fi
    echo "[$(( $(date +%s) - T0 ))초] $*"
}

# 🚨 **이 파일을 고쳐도 검사는 안 돈다** (2026-08-18에 바로잡음).
#    2026-08-15에 `RUN=1` 이라는 셈을 두고 "숫자만 올려 커밋하면 검사가 다시 돈다"고
#    적어 뒀었다. 그런데 2026-08-17에 **워크플로에서 push 방아쇠를 뺐다**
#    (memozzang-emulator.yml 의 `on:` 은 이제 `workflow_dispatch` 하나뿐이다).
#    그 순간 이 셈은 **아무 일도 안 하는 셈**이 됐는데 설명만 그대로 남아 있었다.
#    → 검사를 돌리는 길은 **workflow_dispatch 하나뿐이다.** 셈은 지웠다.
#    ⚠️ "돌린 줄 알았는데 안 돈 것"이 이 앱에서 가장 비싼 실수다. 되살리지 말 것.

PKG=com.pyoseongo.memozzang
OUT=${1:-emulator-out}
mkdir -p "$OUT"

# 📈 **메모리를 5초마다 적어 둔다** (2026-08-18).
#    죽은 뒤에 `free` 를 재 봐야 늦다 — 그때는 에뮬레이터가 이미 사라져서
#    메모리가 도로 넉넉해 보인다(1차에서 "5.7GB 남음"으로 찍혔다).
#    죽기 **직전**의 압력을 보려면 흐름을 재야 한다. 5초에 한 줄, 비용은 없는 것과 같다.
( while :; do
      printf "%s " "$(date +%H:%M:%S)"
      free -m | awk '/^Mem:/{printf "mem_used=%s mem_free=%s ", $3, $4} /^Swap:/{print "swap_used=" $3}'
      sleep 5
  done ) > "$OUT/메모리-흐름.txt" 2>&1 &
MEM_LOGGER=$!
trap 'kill $MEM_LOGGER 2>/dev/null || true' EXIT

# 📸 **화면을 찍는다 — 온전한 그림이 나올 때까지.**
#
# 🚨 2026-08-16 에 세 번째로 여기서 졌다. 남은 것은 **336KB 짜리 1-edit.png** 였는데
#    PIL 이 `image file is truncated` 로 죽었다. 그래서 이 워크플로가 통째로 실패했다.
#
#    막아 뒀다고 생각한 자리다 — `[ ! -s ]` 로 **0바이트**를 걸렀으니까.
#    그런데 진짜로 나는 사고는 **잘리다 만 파일**이다. 크기가 0 이 아니라 그 그물을
#    그대로 빠져나간다. "비었나"를 물으면 안 되고 **"열리나"를 물어야 했다.**
#
#    PNG 는 반드시 IEND 조각(`49 45 4E 44 AE 42 60 82`)으로 끝난다. 그 여덟 바이트가
#    있으면 끝까지 받은 것이다 — PIL 을 부르지 않고도 값싸게 가른다.
#    ⚠️ 앞으로 화면을 찍을 때는 `adb exec-out screencap` 을 직접 부르지 말고
#       **반드시 이 함수를 쓸 것.** 직접 부르면 이 그물을 우회한다.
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
        echo "   → **가상 폰(에뮬레이터)이 죽었다.** adb 가 기기에 못 붙는다."
    elif ! adb shell pidof "$PKG" >/dev/null 2>&1; then
        echo "   → **앱이 죽었다.** 아래는 마지막 죽은 자리:"
        adb logcat -d -b crash -t 80 2>/dev/null | tail -50 || true
    else
        echo "   → 둘 다 살아 있다. 캡처만 실패했다."
    fi
    return 1
}

# 노란 표본을 센다(4칸 건너). 파일 하나 → 숫자 하나.
# ⚠️ 잘린 그림이 들어오면 **0 을 준다.** 예전에는 PIL 이 그대로 죽으면서 검사 전체가
#    멈췄다 — 판정이 하나 틀리는 것보다 검사가 통째로 죽는 쪽이 훨씬 나쁘다.
count_yellow() {
    python3 - "$1" <<'PY'
import sys
from PIL import Image, ImageFile
ImageFile.LOAD_TRUNCATED_IMAGES = True    # 잘린 그림도 있는 데까지는 읽는다
try:
    im = Image.open(sys.argv[1]).convert("RGB")
except Exception as e:
    print(0); sys.exit(0)                 # 검사를 죽이지 않는다 (위 주석 참고)
w, h = im.size; px = im.load(); n = 0
for y in range(0, h, 4):
    for x in range(0, w, 4):
        r, g, b = px[x, y]
        if r > 150 and g > 140 and b < 130 and (r - b) > 60 and (g - b) > 50: n += 1
print(n)
PY
}

# 🚨 **화면에 노랑이 있다고 메모가 있는 게 아니다** (23차, 2026-08-14).
#    문턱을 1500 으로 못 박아 뒀는데, 앱을 깔면 **런처에 뜨는 노란 앱 아이콘**만으로
#    1,752 가 나왔다. 메모가 한 장도 안 그려진 화면이 문턱을 넘어 '안정'으로 통과했고,
#    그 캡처로 판정이 돌아 엉뚱한 항목(예약 메모)이 빨간불로 잡혔다.
#    진짜 메모 화면은 4,700~5,200 이다 — 사이가 세 배나 벌어져 있는데도 못 갈랐다.
#    → 숫자를 못 박지 않는다. **앱을 깐 뒤·서비스를 켜기 전**의 화면을 재서
#      그 위로 얼마나 늘었는지로 본다([YFLOOR]). 런처가 바뀌어도 따라간다.
YFLOOR=0

# 📸 노란 표본이 **실제로 화면에 나올 때까지** 기다렸다가 찍는다.
#    고정 대기(3초→7초)는 15차·17차 두 번 졌다 — 에뮬레이터 속도가 실행마다 다르다.
#    $1=저장 파일, $2=바닥([YFLOOR]) 위로 더 있어야 할 표본 수.
#    못 채워도 마지막 캡처로 진행한다 — 판정은 픽셀 검사가 한다.
wait_yellow() {
    NEED=$((YFLOOR + $2))
    # 19차의 교훈: 문턱만으로는 진다 — 느린 에뮬레이터는 메모를 **한 장씩** 그려서,
    # 첫 장만 나온 시점에도 문턱을 넘는다. 그래서 두 조건을 다 본다:
    # ① 문턱 이상 ② 직전 캡처와 셈이 거의 같음(= 더 그릴 게 없음, 안정).
    N=0; PREV=-99999
    for i in $(seq 1 12); do
        # 🩺 캡처가 잘리거나 비면 [capture] 가 **누가 죽었는지 적고** 실패를 준다.
        #    (예전에는 그 판단이 여기 있었는데, 화면 찍는 자리가 다섯 군데라
        #     한 곳만 고치면 나머지는 그대로 뚫려 있었다 — 그래서 찍는 쪽으로 옮겼다.)
        capture "$1" || return 0
        N=$(count_yellow "$1")
        DIFF=$((N - PREV)); [ "$DIFF" -lt 0 ] && DIFF=$((-DIFF))
        TOL=$((N / 20 + 50))
        if [ "$N" -ge "$NEED" ] && [ "$DIFF" -le "$TOL" ]; then
            echo "   노란 표본 $N (바닥 $YFLOOR · 필요 $NEED) 안정 (${i}번째 시도)"
            return 0
        fi
        PREV=$N
        # 🐢 **5초에 한 번만 찍는다** (2026-08-19에 2초에서 늘렸다).
        #    전체 화면 한 장(1080x2340)을 읽어 내리는 것은 소프트웨어 그래픽에
        #    가장 비싼 일이다. 폰이 굳기 직전 로그가 그걸 그대로 말했다 —
        #    한 장 그리는 데 351ms → **3,298ms**. 우리가 2초마다 다시 찍으면
        #    아직 앞엣것도 못 끝낸 폰에 계속 새 일을 얹는 꼴이다.
        sleep 5
    done
    # ⚠️ 12번(약 60초)이면 못 그리는 것이다. 예전 20번은 **못 그리는 화면을 붙들고
    #    80초씩** 버렸다 — 그런 자리가 셋이라 그것만 4분이다.
    echo "   ⚠️ 안정 못 함(마지막 $N · 필요 $NEED) — 마지막 캡처로 진행 (판정은 픽셀 검사가 한다)"
    return 0
}

step "⓪ 준비 — adb 루트·화면 깨우기"
# OverlayService 는 exported=false 다 (다른 앱이 못 부르게 일부러 잠갔다).
# adb 가 대신 부르려면 루트가 필요하다 — 에뮬레이터(userdebug)라서 가능하다.
adb root >/dev/null 2>&1 || true
ADB_TIMEOUT=120 adb wait-for-device   # adb root 로 흔들린 직후다. 여기만 넉넉히

# 🗣️ **가상 폰의 말을 처음부터 받아 적는다** (2026-08-19).
#
#    네 번을 죽였는데 우리는 늘 **죽은 뒤에** 물어봤다 — 그때는 대답할 폰이 없다.
#    러너 쪽은 이제 다 봤다(메모리 · OOM · crashpad · 커널). 넷 다 아니었다.
#    안 본 곳은 하나, **폰 자신의 로그**다. 게스트가 스스로 꺼졌거나(안드로이드 재시동),
#    메모리에 밀려 뭔가를 죽였다면 그 말이 여기 남는다.
#
#    ⚠️ 흘려 받는 logcat 에는 **시간 한도를 씌우면 안 된다** — 60초에 끊긴다.
#       그래서 감싼 adb 가 아니라 **원래 adb** 를 직접 부른다.
"$ADB_BIN" logcat -v time > "$OUT/가상폰-로그.txt" 2>&1 &
PHONE_LOG=$!
trap 'kill $MEM_LOGGER $PHONE_LOG 2>/dev/null || true' EXIT
# 잠금 화면이 덮고 있으면 캡처가 까맣게 나온다
adb shell input keyevent KEYCODE_WAKEUP || true
adb shell wm dismiss-keyguard || true
# 🚨 8차 실행의 범인: 느린 에뮬레이터가 띄우는 "System UI isn't responding"
#    대화상자가 화면 전체를 ~50% 어둡게 덮어, 노랑 #FFEB3B 가 (127,117,29)쯤으로
#    어두워져 픽셀 셈이 전부 0이 됐다 (캡처에는 메모가 멀쩡히 보였는데!).
#    오류 대화상자 표시를 끄고, 이미 떠 있는 것은 BACK 으로 닫는다.
adb shell settings put global hide_error_dialogs 1 || true
adb shell input keyevent KEYCODE_BACK || true

# 😴 **구글 서비스 첫 부팅이 잦아들기를 기다린다** (2026-08-19).
#    폰이 굳던 순간마다 로그는 늘 같은 일로 붐볐다 — Icing 색인 · Chimera 모듈 내려받기 ·
#    역할 부여. 첫 부팅 때만 하는 일이다. 우리가 그 위에 화면 찍기를 얹으니
#    소프트웨어 그래픽이 못 버틴다. **먼저 잦아들게 두고 시작한다.**
#    ⚠️ 무한정 기다리지 않는다 — 최대 90초. 그 안에 안 잦아들어도 그냥 간다
#       (기다리다 못 끝내는 것이 굳는 것보다 나을 게 없다).
step "⓪-1 구글 서비스가 잦아들기를 기다린다 (최대 90초)"
for i in $(seq 1 9); do
    LOAD=$(adb shell cat /proc/loadavg 2>/dev/null | cut -d" " -f1)
    # 못 읽으면 **기다리지 않는다.** 읽을 수 없는 값을 두고 90초를 버리는 것은
    # 기다림이 아니라 낭비다 (가짜 adb 로 시험하다 이 자리를 찾았다).
    case "$LOAD" in ""|*[!0-9.]*)
        echo "   부하를 못 읽었다 — 기다리지 않고 간다"; break;;
    esac
    # 정수 부분만 본다(셸에 소수 비교가 없다). 4 미만이면 잦아든 것으로 본다.
    if [ "${LOAD%%.*}" -lt 4 ]; then
        echo "   부하 $LOAD — 잦아들었다 (${i}번째 확인)"
        break
    fi
    [ "$i" = 9 ] && echo "   ⚠️ 90초를 기다려도 부하 $LOAD — 그냥 간다"
    sleep 10
done

step "⓪-2 기준선 캡처 — 앱을 켜기 전의 화면"
# 3차 실행(2026-08-12)에서 배운 것: 바탕화면(런처)에도 노란 픽셀이 있다.
# 그걸 메모로 잘못 세면 검사가 헛돈다. 켜기 전을 찍어 두고 **늘어난 만큼만** 앱 것으로 센다.
# ⚠️ 5차 실행의 교훈: 막 깨어난 화면은 벽지·아이콘이 아직 안 그려져 새까맣다.
#    그 상태를 기준선으로 삼으면 나중에 그려진 런처 아이콘이 전부 '앱 것'으로 잘못
#    잡힌다(+2062 가짜 통과). 홈을 누르고 런처가 다 그려질 때까지 기다린 뒤 찍는다.
adb shell input keyevent KEYCODE_HOME || true
sleep 8
capture "$OUT/0-baseline.png" || true
adb shell wm size || true
adb shell wm density || true

step "① 설치"
adb install -r app/build/outputs/apk/debug/app-debug.apk
# 🐌 7차 실행의 원인: 에뮬레이터가 앱 클래스를 초당 수백 바이트코드로 검증하느라
#    (Memo.equals 하나에 257ms) 시작이 수십 초 걸렸고, 검사는 그리기 전만 찍었다.
#    실폰은 설치 때 미리 컴파일해서 이 문제가 없다 — 같은 것을 여기서 해 준다.
adb shell cmd package compile -m speed -f $PKG || true
# 이 검사 이전의 크래시 기록이 섞이지 않게 비운다
adb logcat -c || true

step "② 오버레이 권한 허용 (사람이 설정에서 켜는 것을 adb 로 대신한다)"
adb shell appops set $PKG SYSTEM_ALERT_WINDOW allow
adb shell pm grant $PKG android.permission.POST_NOTIFICATIONS 2>/dev/null || true

step "②-2 노랑 바닥 재기 — 앱을 깐 뒤·켜기 전. 이 위로 늘어난 것만 메모다"
# 23차의 범인이 여기 있었다: 런처에 뜬 **노란 앱 아이콘**만으로 1,752 가 나와
# 못 박아 둔 문턱 1,500 을 넘었다 (메모는 한 장도 없었다).
# 🚨 **24차의 고침이 25차에서 헛돌았다** (2026-08-15). 바닥이 **0** 으로 나왔다 —
#    설치·컴파일에 시간이 걸리는 사이 **화면이 꺼져** 새까만 것을 찍었기 때문이다.
#    바닥 0 이면 문턱이 다시 1,500 으로 돌아가, 고치기 전과 똑같아진다.
#    (검사를 고쳐 놓고 **고쳐졌는지는 안 본** 셈이다 — CLAUDE.md 의 "수정한 뒤에는
#     반드시 다시 돌려 숫자가 실제로 바뀌었는지 확인한다"가 여기에도 해당한다.)
#    → ① 찍기 전에 화면을 깨운다  ② 바닥은 **앱 깔기 전 화면보다 낮을 수 없다** —
#      앱 아이콘은 더하기만 하지 빼지 않는다. 낮게 나오면 그건 잘못 찍은 것이다.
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
#    7차까지는 6초 뒤에 무조건 찍었는데, 에뮬레이터에서는 그때까지 첫 프레임이
#    안 나와 있었다. 상태를 보고 기다려야 폰이 빨라도 느려도 맞는다.
for i in $(seq 1 30); do
    if adb shell dumpsys window windows | grep -A 20 "package=$PKG" | grep -q "mHasSurface=true"; then
        echo "   창 표면 확인 (${i}번째 시도)"
        break
    fi
    sleep 2
done
sleep 3   # 표면이 생긴 뒤 한 박자 — 글자까지 그려질 시간

step "③-2 표본 메모 심기 — 사용자 폰의 '통과에서만 줄바뀜' 그림(2026-08-12 밤) 재현"
# 오른쪽 끝에 붙는 "새 메모" + 이모지 메모. 편집·통과에서 자리가 같아야 정상이다.
adb shell am start-foreground-service -n $PKG/.OverlayService -a com.pyoseongo.memozzang.TEST_SEED
# 표본(노랑 대량)이 실제로 그려질 때까지. 숫자는 **바닥 위로 얼마나** 늘었는지다 —
# 실측: 바닥 ~1,750(런처+앱 아이콘) · 메모가 다 그려진 화면 ~5,100 → 늘어난 값 ~3,350.
wait_yellow "$OUT/1-edit.png" 1500
# 어느 창이 실제로 붙었는지 + 권한·서비스·앱 로그 근거를 남긴다 (5차 '창이 하나도
# 없는데 서비스는 살아 있는' 모순을 가리기 위한 진단)
{
    echo "--- appops (오버레이 허용 상태) ---"
    adb shell appops get $PKG SYSTEM_ALERT_WINDOW
    echo "--- 창 목록 ---"
    adb shell dumpsys window windows | grep -iE "Window #|$PKG"
    echo "--- 서비스 상세 ---"
    adb shell dumpsys activity services $PKG | head -25
    echo "--- 앱 로그 ---"
    adb logcat -d | grep -iE "memozzang|OverlayService" | tail -40
} 2>&1 | tee "$OUT/진단.txt" || true
# 6차의 수수께끼(창은 붙었다는데 화면엔 없음)를 가릴 전체 덤프 — 크기·자리·보임 상태까지
adb shell dumpsys window windows > "$OUT/창덤프-편집.txt" 2>&1 || true
# 🗑️ **SurfaceFlinger 통째 덤프는 2026-08-19에 뺐다.**
#    6차의 수수께끼(창은 붙었다는데 화면엔 없음)를 가리려고 넣은 것인데, 그 수수께끼는
#    그 뒤 픽셀 검사로 풀렸고, 이 덤프는 **굳기 직전 폰에 시키는 가장 무거운 일** 중
#    하나다(2,274줄이 나온 적도 있다). 창 목록(dumpsys window)만으로 충분하다.
#    필요해지면 그때 한 줄 되살리면 된다 — 무엇을 왜 뺐는지 여기 남겨 둔다.

step "③-3 글꼴이 진짜로 오는가 (보고만 한다 — 빨간불은 안 낸다)"
# 🔤 구글 폰트 이름을 한 글자라도 틀리면 그 글꼴은 **영영 안 온다.** 그런데 화면은
#    조용히 시스템 글꼴로 대체돼서 **틀린 줄도 모른다** (2026-08-10 "글꼴도 안 보이는데").
#    가상 폰에는 플레이 서비스가 있으니 여기서 전부 받아 보고 결과를 적어 둔다.
#    ⚠️ **실패해도 검사를 죽이지 않는다** — CI 네트워크가 흔들리면 헛 빨간불이 된다.
#    사람이 목록을 보고 판단한다.
#
# 🚨 **앞으로 옮겼다** (2026-08-17). 원래 ⑤-3, 즉 맨 뒤였는데 그 자리까지 못 갔다 —
#    에뮬레이터 단계가 35분 한도에 걸려 끊기면서 **세 번 내리 글꼴 답을 못 받았다.**
#    (끊긴 자리가 "취소"로 적혀서 누가 취소한 줄 알고 한참 헤맸다.)
#    글꼴은 **파는 물건**이라 다른 어떤 검사보다 답이 먼저 나와야 한다.
#    ⚠️ 뒤에 있는 ④-2 가 `adb logcat -c` 로 로그를 지우지만,
#       여기서 이미 파일로 받아 두므로 상관없다. **순서를 되돌리지 말 것.**
adb shell am start-foreground-service -n $PKG/.OverlayService \
    -a com.pyoseongo.memozzang.TEST_FONTS >/dev/null 2>&1 || true
sleep 32
adb logcat -d -s memozzang | grep FONTCHECK | tee "$OUT/글꼴-확인.txt" || true
FAILED=$(grep -c "FONTCHECK FAIL" "$OUT/글꼴-확인.txt" 2>/dev/null || echo 0)
GOT=$(grep -c "FONTCHECK ok" "$OUT/글꼴-확인.txt" 2>/dev/null || echo 0)
echo "   받은 글꼴: $GOT 개 · 못 받은 글꼴: $FAILED 개 (자세한 것은 글꼴-확인.txt)"

step "④ 통과(초록) 모드로 전환"
adb shell am start-foreground-service -n $PKG/.OverlayService -a com.pyoseongo.memozzang.TEST_TOGGLE
sleep 2
wait_yellow "$OUT/2-pass.png" 1500
adb shell dumpsys window windows > "$OUT/창덤프-통과.txt" 2>&1 || true

step "④-2 🎚️ 통과 선명도가 **정말** 화면을 바꾸는가 (30% vs 100%)"
# 🚨 2026-08-16 사용자: *"선명도 다시 확인. 100에서 눌리고, 진해진 차이가 안 나."*
#    사람 눈으로는 "덜 진한 것 같기도 하고"가 되어 판정이 안 된다. 그래서 **센다.**
#    창 알파가 먹으면 30% 에서 노란 점이 뚜렷하게 줄어야 한다 —
#    안 줄면 슬라이더가 창까지 못 닿는 것이고, 그것이 사용자가 본 그대로다.
adb logcat -c || true
for PCT in 30 100; do
    adb shell am start-foreground-service -n $PKG/.OverlayService \
        -a com.pyoseongo.memozzang.TEST_PASS_ALPHA --ei pct $PCT
    sleep 3
    capture "$OUT/2-pass-alpha$PCT.png" || true
done
Y30=$(count_yellow "$OUT/2-pass-alpha30.png")
Y100=$(count_yellow "$OUT/2-pass-alpha100.png")
echo "   노란 점: 30%→$Y30 · 100%→$Y100 (바닥 $YFLOOR)"
adb logcat -d -s memozzang | grep PASSALPHA | tee "$OUT/선명도-로그.txt" || true
# 아래 앱 터치가 정말 막히는지 — 안드로이드가 직접 로그를 남긴다 (docs-안드로이드12 참고)
adb shell input tap 540 700 || true
sleep 1
adb logcat -d | grep -i "Untrusted touch" | tee "$OUT/터치막힘-로그.txt" || true
if [ "$Y100" -le "$((Y30 + (Y30 - YFLOOR) / 5))" ]; then
    echo "   ⚠️ 30% 와 100% 의 차이가 거의 없다 — 창 알파가 안 먹고 있을 수 있다"
else
    echo "   ✅ 선명도가 화면에 반영된다"
fi
# 원래대로 돌려놓고 이어서 검사한다 (뒤 단계가 기본값을 전제로 한다)
adb shell am start-foreground-service -n $PKG/.OverlayService \
    -a com.pyoseongo.memozzang.TEST_PASS_ALPHA --ei pct 78
sleep 2

step "⑤ 다시 편집으로 (왕복해도 사는지)"
adb shell am start-foreground-service -n $PKG/.OverlayService -a com.pyoseongo.memozzang.TEST_TOGGLE
sleep 2
wait_yellow "$OUT/3-edit-again.png" 1500

step "⑤-2 외국어 표본 — 오른쪽 끝 메모의 줄바뀜이 언어마다 두 모드에서 같은가"
# 아랍어(오른쪽→왼쪽)·태국어(조합 문자)·러시아어·독일어·일본어. 문장은 앱 안에 있다.
for L in ar th ru de ja; do
    adb shell am start-foreground-service -n $PKG/.OverlayService \
        -a com.pyoseongo.memozzang.TEST_LANG --es lang $L
    # ⏳ 2초로는 이전 언어가 화면에 남은 채 찍혔다 (15차 태국어 오탐). 3초면 된다.
    sleep 3
    capture "$OUT/lang-$L-edit.png" || true
    adb shell am start-foreground-service -n $PKG/.OverlayService -a com.pyoseongo.memozzang.TEST_TOGGLE
    sleep 3
    capture "$OUT/lang-$L-pass.png" || true
    adb shell am start-foreground-service -n $PKG/.OverlayService -a com.pyoseongo.memozzang.TEST_TOGGLE
    sleep 3
done

step "⑥ 크래시 검사"
# FATAL EXCEPTION 줄에는 패키지 이름이 없다 — 바로 다음 "Process: ..." 줄에 있다.
# 그래서 -A 3 으로 묶어서 본다.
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
python3 - "$OUT" "$PKG" <<'EOF'
import sys, os, re
from PIL import Image

out = sys.argv[1]
PKG = sys.argv[2]          # 🫀 터치 통과 검사에서 우리 창을 가려내는 데 쓴다

# 글자는 획이라 픽셀이 성기다. 첫 실행(2026-08-12)에서 4칸 건너뛰기로는 28개밖에
# 안 잡혔다(테두리 14가 노란 속을 더 깎는다). 2칸으로 촘촘히 센다.
STEP = 2

def scan(path):
    """노란 표본 좌표 '집합'을 돌려준다 — 집합이어야 기준선(런처 노랑)을 빼고
    앱 몫만 남길 수 있다 (개수 빼기로는 자리 비교가 안 된다)."""
    im = Image.open(path).convert("RGB")
    w, h = im.size
    px = im.load()
    pts = set()
    # 기본 메모색 #FFEB3B 가 통과 창(알파 0.78)에서 배경과 섞여도 살아남는 느슨한 노랑 판정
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
box_e1 = describe("편집 (기준선 뺌)", e1, size)
box_pa = describe("통과 (기준선 뺌)", pa, size)
box_e2 = describe("다시 편집 (기준선 뺌)", e2, size)

edit1, passc, edit2 = len(e1), len(pa), len(e2)
fails = []
if edit1 < 40:
    fails.append(f"편집 모드에서 메모가 안 보인다 (+{edit1})")
# 🚨 이 줄이 타겟 37 사고(통과 모드 메모 통째로 사라짐)를 잡는 자리다
if passc < max(20, edit1 // 4):
    fails.append(f"통과 모드에서 메모가 안 보인다 (통과 +{passc} vs 편집 +{edit1}) - 타겟 37 사고 유형")
if edit2 < max(20, edit1 // 2):
    fails.append(f"통과→편집 왕복 후 메모가 안 보인다 (왕복 +{edit2} vs 처음 +{edit1})")

# 📐 편집·통과의 메모 '자리'가 같은가 — 사용자 폰(2026-08-12 밤)에서 같은 메모가
#    편집은 한 줄, 통과는 두 줄로 갈라졌다. 줄이 갈리면 상자 높이가 글줄 하나만큼
#    (50sp ≈ 130px+) 커지고, 자리가 어긋나면 좌표가 밀린다 — 둘 다 여기서 잡는다.
# ⚠️ 10·11차의 오탐 교훈: 편집 화면 아래에는 메모 말고 **편집 바(➕ 노란 단추)**가
#    있고 통과에는 없다. 그걸 메모로 세면 늘 "편집이 178px 크다"가 나온다.
#    표본 메모(첫 메모·a·b)는 전부 화면 위쪽 절반에 심으니, 자리 비교는 그 위쪽만 본다.
cut = size[1] * 52 // 100
def top_box(pts):
    up = [p for p in pts if p[1] < cut]
    if not up: return None
    xs = [p[0] for p in up]; ys = [p[1] for p in up]
    return (min(xs), min(ys), max(xs), max(ys))
tb_e1, tb_pa, tb_e2 = top_box(e1), top_box(pa), top_box(e2)
if tb_e1 and tb_pa:
    dmax = max(abs(tb_e1[i] - tb_pa[i]) for i in range(4))
    h1 = tb_e1[3] - tb_e1[1]; h2 = tb_pa[3] - tb_pa[1]
    print(f"\n📐 편집·통과 상자 비교(위쪽 52%): 좌표 차 최대 {dmax}px · 높이 {h1} vs {h2}")
    if dmax > 80 or abs(h1 - h2) > 70:
        fails.append(f"편집과 통과의 메모 자리가 다르다 (좌표 차 {dmax}px, 높이 {h1}→{h2}) - 줄바뀜/이동 유형")
# 왕복(통과→편집) 뒤에도 자리가 처음 편집과 같아야 한다
if tb_e1 and tb_e2:
    dmax2 = max(abs(tb_e1[i] - tb_e2[i]) for i in range(4))
    if dmax2 > 80:
        fails.append(f"왕복 후 메모 자리가 처음과 다르다 (좌표 차 {dmax2}px)")

# ⏰ 예약 표본(y=500dp 띠) — 통과에서는 숨고, 편집에서는 흐리게+⏰시각으로 보여야
#    정상이다 (2026-08-12 밤 사용자가 '안 보임'을 오류로 오해한 그 동작을 못박는다).
#    편집의 예약 메모는 45% 흐림이라 위의 센 노랑 판정에 안 잡힌다 — 이 띠만
#    흐린 노랑도 세는 느슨한 판정을 쓴다.
# 58~76%: 54%에서 시작하면 이모지 메모(b)의 통과 창 아랫자락(~56%)이 걸린다
#    (15차: 그 잡음이 +133). 실측 보정: 이 띠에서 기준선 588=통과 588, 편집 +4481.
y0, y1 = size[1] * 58 // 100, size[1] * 76 // 100
def dim_yellow_band(path):
    im = Image.open(path).convert("RGB"); px = im.load()
    n = 0
    for y in range(y0, y1, STEP):
        for x in range(0, size[0], STEP):
            r, g, b = px[x, y]
            if r > 100 and (r - b) > 50 and (g - b) > 40:
                n += 1
    return n
c_edit = dim_yellow_band(os.path.join(out, "1-edit.png"))
c_pass = dim_yellow_band(os.path.join(out, "2-pass.png"))
c_base = dim_yellow_band(os.path.join(out, "0-baseline.png"))
print(f"⏰ 예약 표본 띠(54~70%): 기준선 {c_base} · 편집 {c_edit} · 통과 {c_pass}")
if c_edit - c_base < 500:
    fails.append(f"예약 메모가 편집 모드에서 안 보인다 (띠 +{c_edit - c_base}) - ⏰시각 표시가 사라졌을 수 있다")
if c_pass - c_base > max(80, (c_edit - c_base) // 5):
    fails.append(f"예약 메모가 통과 모드에 보인다 (띠 +{c_pass - c_base}) - 뜰 시각 전에는 숨어야 한다")

# 🌍 외국어 표본 — 언어별로 편집·통과 자리가 같은가 (오른쪽 끝 줄바뀜 위험군)
for L in ["ar", "th", "ru", "de", "ja"]:
    try:
        eL, _ = scan(os.path.join(out, f"lang-{L}-edit.png"))
        pL, _ = scan(os.path.join(out, f"lang-{L}-pass.png"))
    except FileNotFoundError:
        fails.append(f"{L} 표본 캡처가 없다")
        continue
    eL -= base; pL -= base
    tE, tP = top_box(eL), top_box(pL)
    nE = sum(1 for p in eL if p[1] < cut)
    if not tE or nE < 40:
        fails.append(f"{L}: 편집에서 표본이 안 보인다 (+{nE})")
        continue
    if not tP:
        fails.append(f"{L}: 통과에서 표본이 안 보인다")
        continue
    d = max(abs(tE[i] - tP[i]) for i in range(4))
    hE = tE[3] - tE[1]; hP = tP[3] - tP[1]
    print(f"🌍 {L}: 편집 {nE}표본 · 좌표 차 {d}px · 높이 {hE} vs {hP}")
    if d > 80 or abs(hE - hP) > 70:
        fails.append(f"{L}: 편집과 통과의 자리가 다르다 (차 {d}px, 높이 {hE}→{hP}) - 줄바뀜 유형")

# 🫀 **터치 통과 — 이 앱의 목숨줄** (2026-08-15에 뒤늦게 넣었다)
#
# 🚨 여태 **한 번도 기계가 안 봤다.** 픽셀 검사는 "그려지는가"만 봤고, 터치가
#    통과하는지는 사람이 폰에서 눌러 보는 것이 전부였다. 타겟 37이 통과 모드를
#    통째로 지운 사고를 놓쳤던 것과 같은 종류의 구멍이다.
#    꾸미기(불투명한 메모지)를 넣으면서 이 구멍이 위험해졌다 — 종이를 진하게
#    칠하면 안드로이드가 "가려진 터치"로 보고 아래 앱을 못 누르게 만들 수 있다.
#
# 안드로이드가 통과를 정하는 기준은 창(window)의 두 값뿐이다:
#   ① FLAG_NOT_TOUCHABLE — 이 창은 터치를 안 받는다
#   ② 합산 불투명도 0.8 **이하** — 넘으면 아래 앱이 "가려졌다"며 터치를 거부한다
# 둘 다 dumpsys 덤프에 그대로 찍힌다. 실제 안드로이드가 적어 준 값이라 추측이 아니다.
dump = os.path.join(out, "창덤프-통과.txt")
if not os.path.exists(dump):
    fails.append("통과 모드 창 덤프가 없다 - 터치 통과를 확인할 방법이 없다")
else:
    txt = open(dump, encoding="utf-8", errors="ignore").read().split("\n")
    mine = False          # 지금 보고 있는 창이 우리 것인가
    touchable = notouch = 0
    for i, line in enumerate(txt):
        if "Window{" in line and line.rstrip().endswith(":"):
            mine = PKG in line
        if not mine or "mAttrs=" not in line:
            continue
        attrs = line + " " + (txt[i + 1] if i + 1 < len(txt) else "")
        m = re.search(r"alpha=([0-9.]+)", attrs)
        if m and float(m.group(1)) > 0.80:
            fails.append(f"통과 창의 불투명도가 {m.group(1)} - 0.8을 넘으면 아래 앱이 안 눌린다")
        if "NOT_TOUCHABLE" in attrs:
            notouch += 1
        else:
            touchable += 1
    print(f"🫀 통과 모드 창: 터치 안 받음 {notouch} · 터치 받음 {touchable} (원 하나는 정상)")
    if notouch < 1:
        fails.append("통과 모드에 NOT_TOUCHABLE 창이 하나도 없다 - 터치가 통과하지 않는다")
    # 터치를 받는 창은 **모드 원 하나뿐**이어야 한다.
    # (확인 대기 메모도 터치를 받지만, 이 검사 표본에는 없다.)
    if touchable > 1:
        fails.append(f"통과 모드에 터치를 받는 창이 {touchable}개 - 원 말고는 다 통과해야 한다")

if fails:
    print("❌ " + " / ".join(fails))
    sys.exit(1)
print("✅ 통과 그리기 · 자리 일치 · 왕복 보존 · 예약 숨김 · 외국어 5종 · 터치 통과까지 전부 통과")
EOF

echo "✅ 가상 폰 검사 전부 통과"
