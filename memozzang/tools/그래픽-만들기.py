#!/usr/bin/env python3
"""
🎨 플레이 스토어 '그래픽 이미지'(1024×500) 만들기.

왜 코드로 만드나 (2026-08-09):
  · 이 그림은 **스토어 목록 맨 위에 크게 뜬다.** 없으면 등록 자체가 안 된다
  · 그런데 문구가 자주 바뀐다 — 손으로 그리면 바꿀 때마다 처음부터 다시 그려야 한다
  · 코드로 두면 **한 줄 고치고 다시 돌리면 끝**이다

⚠️ 글꼴은 저장소에 안 넣는다. 돌릴 때 구글 폰트에서 받는다 (OFL, 상업 이용 자유).
   앱이 쓰는 글꼴과 같은 것이라 **그림과 앱의 인상이 어긋나지 않는다.**

돌리는 법:
    pip install Pillow
    python3 memozzang/tools/그래픽-만들기.py
"""
import os
import re
import urllib.parse
import urllib.request

from PIL import Image, ImageDraw, ImageFont

OUT_DIR = os.path.join(os.path.dirname(__file__), "..", "store_assets")
CACHE = os.path.join(os.path.dirname(__file__), ".font-cache")

# 앱 첫 화면과 같은 색을 쓴다 — 스토어에서 보고 앱을 열었을 때 같은 앱으로 느껴져야 한다
BG_TOP = (22, 28, 41)      # #161C29
BG_BOTTOM = (10, 13, 19)   # #0A0D13
YELLOW = (255, 203, 77)    # #FFCB4D
WHITE = (242, 244, 248)
GREY = (154, 163, 181)
MEMO_YELLOW = (255, 235, 59)


def google_font(name: str) -> str:
    """구글 폰트에서 ttf 를 받아 온다. 이미 받아 뒀으면 그걸 쓴다."""
    os.makedirs(CACHE, exist_ok=True)
    path = os.path.join(CACHE, name.replace(" ", "") + ".ttf")
    if os.path.exists(path):
        return path
    url = "https://fonts.googleapis.com/css?family=" + urllib.parse.quote(name) + "&subset=korean"
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/4.0"})
    css = urllib.request.urlopen(req, timeout=30).read().decode()
    ttf = re.search(r"url\((https://[^)]+\.ttf)\)", css).group(1)
    urllib.request.urlretrieve(ttf, path)
    return path


def vertical_gradient(size, top, bottom):
    w, h = size
    img = Image.new("RGB", (1, h))
    for y in range(h):
        t = y / max(1, h - 1)
        img.putpixel((0, y), tuple(int(top[i] + (bottom[i] - top[i]) * t) for i in range(3)))
    return img.resize((w, h))


def rounded(draw, box, radius, fill, outline=None, width=1):
    draw.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)


def make_feature_graphic():
    W, H = 1024, 500
    img = vertical_gradient((W, H), BG_TOP, BG_BOTTOM)
    d = ImageDraw.Draw(img)

    big = ImageFont.truetype(google_font("Black Han Sans"), 62)
    mid = ImageFont.truetype(google_font("Noto Sans KR"), 27)
    memo_f = ImageFont.truetype(google_font("Do Hyeon"), 30)
    small = ImageFont.truetype(google_font("Noto Sans KR"), 20)

    # ── 왼쪽: 말 ─────────────────────────────────────────────
    x = 62
    d.text((x, 118), "절대 까먹을 수 없는", font=mid, fill=GREY)
    d.text((x, 158), "메모 짱", font=big, fill=YELLOW)

    # 이 앱이 남과 갈리는 지점 한 줄. 기능이 아니라 **얻는 것**을 말한다.
    d.text((x, 252), "다른 앱을 가리지 않는", font=mid, fill=WHITE)
    d.text((x, 288), "화면 위 메모", font=mid, fill=WHITE)

    # 배지 세 개를 가로로. 경쟁 앱과 갈리는 지점이라 작아도 꼭 넣는다.
    bx = x
    for tag in ["광고 없음", "수집 없음", "인터넷 권한 없음"]:
        tw = d.textlength(tag, font=small)
        rounded(d, (bx, 356, bx + tw + 26, 396), 20, None, outline=(58, 66, 84), width=2)
        d.text((bx + 13, 366), tag, font=small, fill=GREY)
        bx += tw + 38

    # ── 오른쪽: 폰 그림 ──────────────────────────────────────
    # 밑에 깔린 '다른 앱' → 그 위에 뜬 메모. 이 그림 하나가 앱 설명의 전부다.
    px, py, pw, ph = 660, 46, 300, 408
    rounded(d, (px - 6, py - 6, px + pw + 6, py + ph + 6), 40, (36, 42, 56))
    rounded(d, (px, py, px + pw, py + ph), 34, (26, 31, 42))

    # 아래 앱인 척하는 줄들 (무슨 앱인지 안 밝힌다 — 남의 상표를 쓰지 않는다)
    rounded(d, (px + 22, py + 30, px + pw - 22, py + 96), 12, (44, 51, 66))
    for i in range(4):
        top = py + 118 + i * 62
        rounded(d, (px + 22, top, px + pw - 22, top + 46), 10, (38, 44, 58))
        rounded(d, (px + 34, top + 14, px + 34 + 120 - i * 18, top + 22), 4, (60, 68, 86))

    # 그 위에 떠 있는 메모 — 배경 없이 글자만. 이게 이 앱의 전부다.
    d.text((px + 34, py + 150), "가스불 껐나?", font=memo_f,
           fill=MEMO_YELLOW, stroke_width=5, stroke_fill=(0, 0, 0))
    d.text((px + 34, py + 250), "10시 약속", font=memo_f,
           fill=MEMO_YELLOW, stroke_width=5, stroke_fill=(0, 0, 0))

    # 모드 원 (앱에서 실제로 보이는 것)
    cx, cy, r = px + pw - 42, py + 70, 13
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(67, 160, 71), outline=(255, 255, 255), width=3)

    os.makedirs(OUT_DIR, exist_ok=True)
    out = os.path.join(OUT_DIR, "feature-graphic-1024x500.png")
    img.save(out, "PNG")
    print("만들었습니다:", os.path.relpath(out), img.size)


if __name__ == "__main__":
    make_feature_graphic()
