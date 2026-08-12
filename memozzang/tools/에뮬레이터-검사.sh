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

PKG=com.pyoseongo.memozzang
OUT=${1:-emulator-out}
mkdir -p "$OUT"

echo "⓪ 준비 — adb 루트·화면 깨우기"
# OverlayService 는 exported=false 다 (다른 앱이 못 부르게 일부러 잠갔다).
# adb 가 대신 부르려면 루트가 필요하다 — 에뮬레이터(userdebug)라서 가능하다.
adb root >/dev/null 2>&1 || true
adb wait-for-device
# 잠금 화면이 덮고 있으면 캡처가 까맣게 나온다
adb shell input keyevent KEYCODE_WAKEUP || true
adb shell wm dismiss-keyguard || true
# 🚨 8차 실행의 범인: 느린 에뮬레이터가 띄우는 "System UI isn't responding"
#    대화상자가 화면 전체를 ~50% 어둡게 덮어, 노랑 #FFEB3B 가 (127,117,29)쯤으로
#    어두워져 픽셀 셈이 전부 0이 됐다 (캡처에는 메모가 멀쩡히 보였는데!).
#    오류 대화상자 표시를 끄고, 이미 떠 있는 것은 BACK 으로 닫는다.
adb shell settings put global hide_error_dialogs 1 || true
adb shell input keyevent KEYCODE_BACK || true

echo "⓪-2 기준선 캡처 — 앱을 켜기 전의 화면"
# 3차 실행(2026-08-12)에서 배운 것: 바탕화면(런처)에도 노란 픽셀이 있다.
# 그걸 메모로 잘못 세면 검사가 헛돈다. 켜기 전을 찍어 두고 **늘어난 만큼만** 앱 것으로 센다.
# ⚠️ 5차 실행의 교훈: 막 깨어난 화면은 벽지·아이콘이 아직 안 그려져 새까맣다.
#    그 상태를 기준선으로 삼으면 나중에 그려진 런처 아이콘이 전부 '앱 것'으로 잘못
#    잡힌다(+2062 가짜 통과). 홈을 누르고 런처가 다 그려질 때까지 기다린 뒤 찍는다.
adb shell input keyevent KEYCODE_HOME || true
sleep 8
adb exec-out screencap -p > "$OUT/0-baseline.png"
adb shell wm size || true
adb shell wm density || true

echo "① 설치"
adb install -r app/build/outputs/apk/debug/app-debug.apk
# 🐌 7차 실행의 원인: 에뮬레이터가 앱 클래스를 초당 수백 바이트코드로 검증하느라
#    (Memo.equals 하나에 257ms) 시작이 수십 초 걸렸고, 검사는 그리기 전만 찍었다.
#    실폰은 설치 때 미리 컴파일해서 이 문제가 없다 — 같은 것을 여기서 해 준다.
adb shell cmd package compile -m speed -f $PKG || true
# 이 검사 이전의 크래시 기록이 섞이지 않게 비운다
adb logcat -c || true

echo "② 오버레이 권한 허용 (사람이 설정에서 켜는 것을 adb 로 대신한다)"
adb shell appops set $PKG SYSTEM_ALERT_WINDOW allow
adb shell pm grant $PKG android.permission.POST_NOTIFICATIONS 2>/dev/null || true

echo "③ 서비스 시작 (편집 모드로 뜬다)"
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
adb exec-out screencap -p > "$OUT/1-edit.png"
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
adb shell dumpsys SurfaceFlinger > "$OUT/표면-편집.txt" 2>&1 || true

echo "④ 통과(초록) 모드로 전환"
adb shell am start-foreground-service -n $PKG/.OverlayService -a com.pyoseongo.memozzang.TEST_TOGGLE
sleep 6
adb exec-out screencap -p > "$OUT/2-pass.png"
adb shell dumpsys window windows > "$OUT/창덤프-통과.txt" 2>&1 || true

echo "⑤ 다시 편집으로 (왕복해도 사는지)"
adb shell am start-foreground-service -n $PKG/.OverlayService -a com.pyoseongo.memozzang.TEST_TOGGLE
sleep 6
adb exec-out screencap -p > "$OUT/3-edit-again.png"

echo "⑥ 크래시 검사"
# FATAL EXCEPTION 줄에는 패키지 이름이 없다 — 바로 다음 "Process: ..." 줄에 있다.
# 그래서 -A 3 으로 묶어서 본다.
if adb logcat -d | grep -A 3 "FATAL EXCEPTION" | grep -q "$PKG"; then
    echo "❌ 앱이 죽었다:"
    adb logcat -d | grep -A 30 "FATAL EXCEPTION" | head -60
    exit 1
fi

echo "⑦ 서비스 생존 검사"
if ! adb shell dumpsys activity services $PKG | grep -q "OverlayService"; then
    echo "❌ 서비스가 내려가 있다"
    exit 1
fi

echo "⑧ 화면 픽셀 검사 — 노란 메모가 세 화면 모두에 보여야 한다"
python3 - "$OUT" <<'EOF'
import sys, os
from PIL import Image

out = sys.argv[1]

# 글자는 획이라 픽셀이 성기다. 첫 실행(2026-08-12)에서 4칸 건너뛰기로는 28개밖에
# 안 잡혔다(테두리 14가 노란 속을 더 깎는다). 2칸으로 촘촘히 센다.
STEP = 2

def scan(path):
    im = Image.open(path).convert("RGB")
    w, h = im.size
    px = im.load()
    n = 0
    xs, ys = [], []
    # 기본 메모색 #FFEB3B 가 통과 창(알파 0.78)에서 배경과 섞여도 살아남는 느슨한 노랑 판정
    for y in range(0, h, STEP):
        for x in range(0, w, STEP):
            r, g, b = px[x, y]
            if r > 150 and g > 140 and b < 130 and (r - b) > 60 and (g - b) > 50:
                n += 1
                xs.append(x); ys.append(y)
    box = (min(xs), min(ys), max(xs), max(ys)) if xs else None
    # 어디에 노란 것이 있는지 24×48 지도로 로그에 남긴다 — 캡처를 못 열어도
    # "메모 자리(왼쪽 위)인가, 엉뚱한 단추인가"를 로그만으로 가릴 수 있다.
    rows, cols = 24, 48
    grid = [[0] * cols for _ in range(rows)]
    for x, y in zip(xs, ys):
        grid[min(y * rows // h, rows - 1)][min(x * cols // w, cols - 1)] += 1
    art = "\n".join("".join("#" if c else "." for c in row) for row in grid)
    return n, box, art, (w, h)

r0 = scan(os.path.join(out, "0-baseline.png"))
r1 = scan(os.path.join(out, "1-edit.png"))
r2 = scan(os.path.join(out, "2-pass.png"))
r3 = scan(os.path.join(out, "3-edit-again.png"))
for name, (n, box, art, size) in [("기준선(앱 없음)", r0), ("편집", r1), ("통과", r2), ("다시 편집", r3)]:
    print(f"\n[{name}] 화면 {size[0]}x{size[1]} · 노란 픽셀(2칸 건너 셈) {n} · 자리 {box}")
    print(art)

base = r0[0]
# 바탕화면(런처)에도 노란 픽셀이 있다(3차 실행에서 확인). 기준선을 빼고
# **앱이 보태는 노란 픽셀**만 센다 — 이게 곧 메모다.
edit1 = max(0, r1[0] - base)
passc = max(0, r2[0] - base)
edit2 = max(0, r3[0] - base)
print(f"\n기준선 {base} → 앱이 보탠 노란 픽셀: 편집 +{edit1} · 통과 +{passc} · 다시 편집 +{edit2}")

# 잣대는 '편집 대비 비율'이다. 타겟 37 사고 = 편집은 멀쩡한데 통과만 0이 되는 유형 —
# 절대 개수는 글꼴·해상도 따라 흔들리지만, "통과가 편집의 몇 분의 일인가"는 안 흔들린다.
fails = []
if edit1 < 40:
    fails.append(f"편집 모드에서 메모가 안 보인다 (+{edit1})")
# 🚨 이 줄이 오늘 사고(타겟 37: 통과 모드 메모 통째로 사라짐)를 잡는 자리다
if passc < max(20, edit1 // 4):
    fails.append(f"통과 모드에서 메모가 안 보인다 (통과 +{passc} vs 편집 +{edit1}) - 타겟 37 사고 유형")
if edit2 < max(20, edit1 // 2):
    fails.append(f"통과→편집 왕복 후 메모가 안 보인다 (왕복 +{edit2} vs 처음 +{edit1})")

if fails:
    print("❌ " + " / ".join(fails))
    sys.exit(1)
print("✅ 세 화면 모두 메모가 실제로 그려졌다 (기준선 대비)")
EOF

echo "✅ 가상 폰 검사 전부 통과"
