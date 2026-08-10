#!/usr/bin/env python3
"""
🎨 앱 아이콘 후보를 그린다 — 스토어 512 와 '폰에서 보이는 모습'을 한 번에.

왜 코드로 그리나 (2026-08-10):
  · 아이콘은 **두 군데**에 쓰인다 — 스토어 512 PNG, 폰 홈 화면(앱 안에 박힘).
    그림 파일 하나를 받아 손으로 자르면 두 개가 어긋난다
  · 안드로이드는 108 중 **가운데 지름 72 원만** 보여 준다. 나머지는 잘린다.
    눈으로 맞추면 반드시 틀린다 — 재서 넣어야 한다
  · 색·글자를 바꿀 일이 계속 생긴다. 한 줄 고치고 다시 돌리면 끝이다

돌리는 법:  python3 memozzang/tools/아이콘-만들기.py
"""
import math
import os
import re
import urllib.parse
import urllib.request

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(__file__)
OUT = os.path.join(HERE, "..", "store_assets", "icon")
CACHE = os.path.join(HERE, ".font-cache")

VIEWPORT = 108      # 안드로이드 적응형 아이콘의 판 크기
SAFE_D = 72         # 그중 실제로 보이는 원의 지름
SIZE = 512          # Play 가 요구하는 크기
SS = 3              # 3배로 그린 뒤 줄인다 (계단 없애기)

YELLOW = (0xFF, 0xD1, 0x0E)     # 1번 후보의 노랑
INK = (0x3A, 0x3A, 0x3C)        # 글자 먹색
APP_YELLOW = (0xFF, 0xCB, 0x4D)  # 앱 안에서 쓰는 노랑
BG_TOP = (0x1B, 0x24, 0x36)
BG_BOTTOM = (0x0A, 0x0D, 0x13)


def google_font(family: str, subset="latin") -> str:
    os.makedirs(CACHE, exist_ok=True)
    key = re.sub(r"[^A-Za-z0-9]", "", family)
    path = os.path.join(CACHE, key + ".ttf")
    if os.path.exists(path):
        return path
    url = ("https://fonts.googleapis.com/css?family="
           + urllib.parse.quote(family) + "&subset=" + subset)
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/4.0"})
    css = urllib.request.urlopen(req, timeout=30).read().decode()
    ttf = re.search(r"url\((https://[^)]+\.ttf)\)", css).group(1)
    urllib.request.urlretrieve(ttf, path)
    return path


def gradient(size, top, bottom, angle_deg=135):
    w, h = size
    img = Image.new("RGB", (w, h))
    px = img.load()
    a = math.radians(angle_deg)
    dx, dy = math.cos(a), -math.sin(a)
    lo = min(0, w * dx) + min(0, h * dy)
    hi = max(0, w * dx) + max(0, h * dy)
    for y in range(h):
        for x in range(w):
            t = ((x * dx + y * dy) - lo) / max(1e-6, hi - lo)
            px[x, y] = tuple(int(top[i] + (bottom[i] - top[i]) * t) for i in range(3))
    return img


def fits(half_w, half_h):
    """가운데 원(반지름 36) 안에 들어오나. 모서리까지 재야 한다."""
    return math.hypot(half_w, half_h) <= SAFE_D / 2


# ─────────────────────────────────────────────────────────────
def biggest_fitting(d, s):
    """원 안에 들어오는 가장 큰 'memo'. **눈대중 금지** — 재서 정한다."""
    font_path = google_font("Baloo 2:800")
    best = None
    for pt in range(10, 3000, 2):
        f = ImageFont.truetype(font_path, pt)
        l, t, r, b = d.textbbox((0, 0), "memo", font=f)
        if not fits((r - l) / 2 / s, (b - t) / 2 / s):
            break
        best = (f, l, t, r, b)
    return best


def draw_1(img, s):
    """후보 1 — 노란 판에 memo 글자만. 대비가 가장 세다."""
    d = ImageDraw.Draw(img)
    f, l, t, r, b = biggest_fitting(d, s)
    d.text(((img.width - (r - l)) / 2 - l, (img.height - (b - t)) / 2 - t),
           "memo", font=f, fill=INK)
    return f"글자 폭 {(r - l) / s:.0f}/108"


def wordmark(px):
    """앱 아이콘 앞면 — 배경 없이 글자만. 뒷면은 노란 판이 따로 깐다."""
    img = Image.new("RGBA", (px, px), (0, 0, 0, 0))
    draw_1(img, px / VIEWPORT)
    return img


def draw_5(img, s):
    """후보 5 — 어두운 판 위에 노란 메모지. 앱 첫 화면과 같은 색이다."""
    d = ImageDraw.Draw(img)

    def R(x0, y0, x1, y1, rad, fill):
        d.rounded_rectangle((x0 * s, y0 * s, x1 * s, y1 * s), radius=rad * s, fill=fill)

    # 메모지 — 원 안에 들어오게 재어서 잡은 값
    pw, ph = 48, 46
    x0, y0 = (VIEWPORT - pw) / 2, (VIEWPORT - ph) / 2 + 3
    ring_up = 5
    assert fits(pw / 2, (ph + ring_up) / 2), "메모지가 원 밖으로 나간다"

    # 스프링 (메모지 뒤에 먼저 그린다)
    # ⚠️ 어두운 판 위라 어두운 색을 쓰면 아예 안 보인다 — 밝은 회색으로 둔다
    for i in range(4):
        cx = x0 + pw * (i + 0.5) / 4
        d.rounded_rectangle(((cx - 1.8) * s, (y0 - ring_up) * s, (cx + 1.8) * s, (y0 + 6) * s),
                            radius=1.8 * s, fill=(0xC3, 0xC9, 0xD4))

    R(x0, y0, x0 + pw, y0 + ph, 6, APP_YELLOW)

    # 줄 — 글자를 뺀 자리에만
    for gy in (0.26, 0.42, 0.72, 0.86):
        yy = y0 + ph * gy
        d.line(((x0 + 5) * s, yy * s, (x0 + pw - 5) * s, yy * s),
               fill=(0xE0, 0xAE, 0x3A), width=max(1, int(0.9 * s)))

    # memo 글자 — 메모지 폭의 76% 안에
    font_path = google_font("Baloo 2:800")
    best = None
    for pt in range(8, 3000, 2):
        f = ImageFont.truetype(font_path, pt)
        l, t, r, b = d.textbbox((0, 0), "memo", font=f)
        if (r - l) / s > pw * 0.76:
            break
        best = (f, l, t, r, b)
    f, l, t, r, b = best
    cy = y0 + ph * 0.57
    d.text(((img.width - (r - l)) / 2 - l, cy * s - (b - t) / 2 - t), "memo", font=f, fill=INK)
    return f"메모지 {pw}×{ph}/108"


CANDIDATES = {
    "1": ("노란 판 + memo", lambda: Image.new("RGB", (SIZE * SS,) * 2, YELLOW), draw_1),
    "5": ("어두운 판 + 노란 메모지", lambda: gradient((SIZE * SS,) * 2, BG_TOP, BG_BOTTOM), draw_5),
}


def circle_masked(img):
    """런처가 씌우는 원. '실제로 폰에서 보이는 것' 을 확인하려고 그린다."""
    big = img.width
    m = Image.new("L", (big, big), 0)
    r = SAFE_D / 2 * (big / VIEWPORT)
    c = big / 2
    ImageDraw.Draw(m).ellipse((c - r, c - r, c + r, c + r), fill=255)
    out = Image.new("RGB", (big, big), (247, 248, 250))
    out.paste(img, (0, 0), m)
    return out


def size_check(masked):
    """진짜 크기로 나란히 놓아 본다.

    **이게 결정적인 시험이다.** 512 로 보면 뭐든 예뻐 보인다.
    홈 화면 아이콘은 48dp — 폰에서는 손톱만 하다. 거기서 안 읽히면 진 것이다."""
    dps = [48, 72, 108, 192]
    gap, pad, lane = 40, 40, 150
    W = pad * 2 + 70 + sum(dps) + gap * (len(dps) - 1)
    H = pad * 2 + lane * len(masked) + 30
    sheet = Image.new("RGB", (W, H), (232, 234, 238))
    d = ImageDraw.Draw(sheet)
    f = ImageFont.truetype(google_font("Noto Sans KR", "korean"), 20)

    for row, (key, im) in enumerate(masked.items()):
        y = pad + row * lane
        d.text((pad, y + lane / 2 - 12), f"{key}번", font=f, fill=(60, 66, 78))
        x = pad + 70
        for dp in dps:
            sheet.paste(im.resize((dp, dp), Image.LANCZOS), (int(x), int(y + (110 - dp) / 2)))
            if row == len(masked) - 1:
                d.text((x, y + 118), f"{dp}dp", font=f, fill=(130, 138, 152))
            x += dp + gap
    p = os.path.join(OUT, "크기비교.png")
    sheet.save(p, "PNG")
    print("   ", os.path.relpath(p))


# ─────────────────────────────────────────────────────────────
RES = os.path.join(HERE, "..", "project", "app", "src", "main", "res")
DENSITIES = {"mdpi": 108, "hdpi": 162, "xhdpi": 216, "xxhdpi": 324, "xxxhdpi": 432}


def apply_to_app():
    """고른 것(1번)을 앱과 스토어에 실제로 넣는다.

    앞면만 PNG 로 낸다 — 뒷면은 색 하나라 XML 이 싸고, 앞면 글자는
    벡터로 옮기려면 글꼴을 path 로 바꿔야 해서 값이 안 맞는다."""
    for name, px in DENSITIES.items():
        folder = os.path.join(RES, f"mipmap-{name}")
        os.makedirs(folder, exist_ok=True)
        # 앞면은 4배로 그린 뒤 줄인다 — 작은 크기에서 글자가 거칠어지지 않게
        big = wordmark(px * 4).resize((px, px), Image.LANCZOS)
        big.save(os.path.join(folder, "ic_launcher_foreground.png"), "PNG")
    print(f"    앞면 PNG {len(DENSITIES)}종 → res/mipmap-*/ic_launcher_foreground.png")

    # 스토어용 512 — 뒷면 색까지 합쳐 한 장으로
    store = Image.new("RGB", (SIZE * SS,) * 2, YELLOW)
    draw_1(store, SIZE * SS / VIEWPORT)
    p = os.path.join(OUT, "스토어-512.png")
    store.resize((SIZE, SIZE), Image.LANCZOS).save(p, "PNG")
    print("    스토어 512 →", os.path.relpath(p))

    # 🔎 **써 놓은 파일을 다시 읽어** 검사한다.
    #    그릴 때 잰 값이 아니라 앱이 실제로 쓸 파일을 재야 뜻이 있다.
    fg = Image.open(os.path.join(RES, "mipmap-xxxhdpi", "ic_launcher_foreground.png"))
    n = fg.size[0]
    a = fg.split()[-1].getbbox()
    s = n / VIEWPORT
    hw, hh = (a[2] - a[0]) / 2 / s, (a[3] - a[1]) / 2 / s
    far = math.hypot(hw, hh)
    off = math.hypot((a[0] + a[2]) / 2 - n / 2, (a[1] + a[3]) / 2 - n / 2) / s
    print(f"    검사: 중심에서 {far:.1f} (한계 {SAFE_D / 2}), 치우침 {off:.1f}")
    assert far <= SAFE_D / 2, "글자가 원 밖으로 나간다 — 폰에서 양끝이 잘린다"
    assert off <= 1.0, "글자가 가운데에서 벗어났다"

    # 앱이 합치는 방식 그대로 합쳐 눈으로도 볼 수 있게 남긴다
    comp = Image.new("RGB", (n, n), YELLOW)
    comp.paste(fg, (0, 0), fg)
    p = os.path.join(OUT, "최종-폰에서.png")
    circle_masked(comp).save(p, "PNG")
    print("    합쳐 본 것 →", os.path.relpath(p))


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    masked = {}
    for key, (label, bg, draw) in CANDIDATES.items():
        img = bg()
        info = draw(img, img.width / VIEWPORT)
        print(f"[{key}번] {label} — {info}")
        masked[key] = circle_masked(img).resize((SIZE, SIZE), Image.LANCZOS)
        for suffix, im in (("스토어", img.resize((SIZE, SIZE), Image.LANCZOS)),
                           ("폰에서", masked[key])):
            p = os.path.join(OUT, f"{key}번-{suffix}.png")
            im.save(p, "PNG")
            print("   ", os.path.relpath(p))
    size_check(masked)
    print("[적용] 1번 (2026-08-10 사용자 결정)")
    apply_to_app()
