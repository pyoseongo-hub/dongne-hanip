#!/usr/bin/env python3
"""
🎨 사용자 컨펌용 UI 샘플 (2026-08-10 피드백).

"이미지 샘플 컴펌받고 적용 / 색지정도 다른 스타일로 샘플 컴펌 받고 적용" —
코드에 넣기 전에 그림으로 먼저 보여 주고 고르게 한다.

셋을 만든다:
  1. 녹음 단추 — "녹음 붙이기" → "녹음" + 빨간 단추. 모양 세 가지
  2. 색 직접 맞추기 — RGB 슬라이더 대신 쓸 세 가지
  3. 깜박이기 시간 — 10/20/30분·1시간 칩 줄 (해석이 맞는지 확인용)

돌리는 법:  python3 memozzang/tools/샘플-만들기.py
"""
import os

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(__file__)
OUT = os.path.join(HERE, "..", "store_assets", "샘플")
CACHE = os.path.join(HERE, ".font-cache")

# 앱 편집창과 같은 톤
BG = (18, 22, 32)
CARD = (28, 34, 47)
TEXT = (240, 243, 248)
MUTED = (150, 158, 173)
YELLOW = (255, 203, 77)
RED = (229, 57, 53)
DARKCHIP = (44, 51, 66)


def f(size, bold=False):
    name = "NotoSansKR"
    return ImageFont.truetype(os.path.join(CACHE, name + ".ttf"), size)


def chip(d, x, y, label, font, on=False, pad=26, h=64):
    w = d.textlength(label, font=font) + pad * 2
    d.rounded_rectangle((x, y, x + w, y + h), radius=h // 2,
                        fill=YELLOW if on else DARKCHIP)
    d.text((x + pad, y + (h - font.size) / 2 - 4), label, font=font,
           fill=(30, 30, 30) if on else TEXT)
    return x + w + 18


def sheet(h, title):
    img = Image.new("RGB", (900, h), BG)
    d = ImageDraw.Draw(img)
    d.text((40, 30), title, font=f(34), fill=TEXT)
    return img, d


def label_row(d, y, tag, desc):
    d.ellipse((40, y, 88, y + 48), fill=YELLOW)
    tw = d.textlength(tag, font=f(28))
    d.text((64 - tw / 2, y + 6), tag, font=f(28), fill=(30, 30, 30))
    d.text((104, y + 8), desc, font=f(25), fill=TEXT)


# ── 1. 녹음 단추 ─────────────────────────────────────────────
def record_button():
    img, d = sheet(760, "1. 녹음 단추 — 어떤 모양으로 할까요")
    d.text((40, 80), "지금 \"녹음 붙이기\" 를 \"녹음\" + 빨간 단추로 바꿉니다", font=f(23), fill=MUTED)

    # 가: 빨간 원 + '녹음' 글자 (알약)
    label_row(d, 150, "가", "알약 단추 안에 빨간 원 + 녹음")
    d.rounded_rectangle((104, 210, 400, 292), radius=41, fill=CARD, outline=DARKCHIP, width=2)
    d.ellipse((136, 227, 184, 275), fill=RED)
    d.text((208, 224), "녹음", font=f(34), fill=TEXT)

    # 나: 녹음기처럼 빨간 원 단추만 크게
    label_row(d, 340, "나", "녹음기처럼 — 빨간 원 단추만, 밑에 작은 글자")
    cx, cy, r = 170, 460, 56
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=RED)
    d.ellipse((cx - r + 10, cy - r + 10, cx + r - 10, cy + r - 10),
              outline=(255, 255, 255), width=4)
    d.text((cx - d.textlength("녹음", font=f(24)) / 2, cy + r + 12), "녹음", font=f(24), fill=MUTED)

    # 다: 빨간 알약 통단추
    label_row(d, 580, "다", "단추 전체를 빨갛게 — 제일 눈에 띈다")
    d.rounded_rectangle((104, 640, 360, 722), radius=41, fill=RED)
    d.ellipse((140, 662, 178, 700), fill=(255, 255, 255))
    d.ellipse((150, 672, 168, 690), fill=RED)
    d.text((202, 654), "녹음", font=f(34), fill=(255, 255, 255))

    return img, "샘플1-녹음단추.png"


# ── 2. 색 직접 맞추기 ────────────────────────────────────────
def color_picker():
    img, d = sheet(1180, "2. 색 직접 맞추기 — RGB 대신 어떤 스타일로")

    # 가: 색 견본판 (프리셋 칩과 같은 문법)
    label_row(d, 90, "가", "색 견본판 — 24색 중에 하나를 콕 누른다")
    palette = []
    for hue_row in [
        [(244, 67, 54), (255, 112, 67), (255, 152, 0), (255, 202, 40), (255, 235, 59), (212, 225, 87)],
        [(139, 195, 74), (76, 175, 80), (38, 166, 154), (0, 188, 212), (3, 169, 244), (33, 150, 243)],
        [(63, 81, 181), (103, 58, 183), (156, 39, 176), (233, 30, 99), (121, 85, 72), (158, 158, 158)],
        [(255, 255, 255), (224, 224, 224), (117, 117, 117), (66, 66, 66), (33, 33, 33), (0, 0, 0)],
    ]:
        palette.append(hue_row)
    for r, row in enumerate(palette):
        for c, col in enumerate(row):
            x = 104 + c * 88
            y = 160 + r * 88
            d.rounded_rectangle((x, y, x + 72, y + 72), radius=16, fill=col,
                                outline=(70, 78, 94), width=2)
    d.text((104, 520), "누르면 바로 그 색. 제일 빠르고, 지금 색 칩과 문법이 같다",
           font=f(22), fill=MUTED)

    # 나: 무지개 띠 + 밝기 (슬라이더 2개)
    label_row(d, 590, "나", "무지개 띠 + 밝기 — 슬라이더 2개로 아무 색이나")
    x0, x1, y0 = 104, 800, 660
    for i in range(x1 - x0):
        t = i / (x1 - x0)
        # 무지개
        import colorsys
        rgb = tuple(int(v * 255) for v in colorsys.hsv_to_rgb(t, 1, 1))
        d.line((x0 + i, y0, x0 + i, y0 + 44), fill=rgb)
    d.ellipse((430, y0 - 8, 470, y0 + 52), outline=(255, 255, 255), width=5)
    y2 = y0 + 90
    for i in range(x1 - x0):
        t = i / (x1 - x0)
        d.line((x0 + i, y2, x0 + i, y2 + 44), fill=tuple(int(255 * t) for _ in range(3)))
    d.ellipse((640, y2 - 8, 680, y2 + 52), outline=YELLOW, width=5)
    d.text((104, y2 + 70), "RGB 세 줄보다 직관적 — 첫 줄에서 색, 둘째 줄에서 밝기",
           font=f(22), fill=MUTED)

    # 다: 견본판 + 무지개 (가+나 합침)
    label_row(d, 920, "다", "가 + 나 합치기 — 견본판 아래 무지개 띠 하나")
    for c, col in enumerate(palette[0] + palette[1][:2]):
        x = 104 + c * 88
        if x + 72 > 850: break
        d.rounded_rectangle((x, 990, x + 72, 1062), radius=16, fill=col,
                            outline=(70, 78, 94), width=2)
    for i in range(700):
        import colorsys
        t = i / 700
        rgb = tuple(int(v * 255) for v in colorsys.hsv_to_rgb(t, 1, 1))
        d.line((104 + i, 1086, 104 + i, 1118), fill=rgb)
    d.text((104, 1130), "평소엔 견본을 누르고, 미세 조정만 띠로", font=f(22), fill=MUTED)

    return img, "샘플2-색지정.png"


# ── 3. 깜박이기 시간 ─────────────────────────────────────────
def blink_time():
    img, d = sheet(560, "3. 깜박이기 시간 — 이렇게 이해했습니다")
    d.text((40, 84), "\"알림 깜박이기는 10 20 30 1시간\" 을 이렇게 만들려 합니다:", font=f(24), fill=TEXT)
    d.text((40, 128), "확인 메모가 깜박이는 걸 정한 시간이 지나면 멈춘다", font=f(24), fill=YELLOW)
    d.text((40, 172), "(멈춰도 메모와 확인 단추는 그대로 — 깜박임만 쉰다)", font=f(22), fill=MUTED)

    d.rounded_rectangle((40, 240, 860, 430), radius=24, fill=CARD)
    d.text((72, 264), "깜박이기", font=f(26), fill=TEXT)
    x = 72
    y = 320
    x = chip(d, x, y, "안 씀", f(26))
    x = chip(d, x, y, "10분", f(26), on=True)
    x = chip(d, x, y, "20분", f(26))
    x = chip(d, x, y, "30분", f(26))
    x = chip(d, x, y, "1시간", f(26))

    d.text((40, 470), "다르게 생각하셨으면 말씀해 주세요 (예: 알람 울린 뒤 깜박이는 시간)",
           font=f(22), fill=MUTED)
    return img, "샘플3-깜박임시간.png"


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for maker in (record_button, color_picker, blink_time):
        img, name = maker()
        p = os.path.join(OUT, name)
        img.save(p, "PNG")
        print("만들었습니다:", os.path.relpath(p))
