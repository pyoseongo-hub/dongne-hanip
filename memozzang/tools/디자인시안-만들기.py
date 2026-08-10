#!/usr/bin/env python3
"""
🎨 편집창 디자인 시안 3종 (2026-08-10 사용자: "UI나 디자인 편하고 보기 좋게,
서치해서 샘플 세 가지, 삼성 테마나 이런 거 참조").

One UI 조사에서 가져온 뼈대 (design.samsung.com / developer.samsung.com):
  · '포커스 블록' — 큰 둥근 모서리 카드로 섹션을 묶어 눈을 모은다
  · 여백 최소 24dp, 원형·곡선 모티프
  · 다크 모드는 '눈이 편한 것'이 기준

셋 다 **같은 내용**(모드·확인·시간·글꼴·색·크기·녹음)을 다른 옷으로 입힌다.
돌리는 법:  python3 memozzang/tools/디자인시안-만들기.py
"""
import os

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(__file__)
OUT = os.path.join(HERE, "..", "store_assets", "샘플")
CACHE = os.path.join(HERE, ".font-cache")

W, H = 900, 1780


def f(size, name="NotoSansKR"):
    return ImageFont.truetype(os.path.join(CACHE, name + ".ttf"), size)


def rr(d, box, r, fill, outline=None, w=1):
    d.rounded_rectangle(box, radius=r, fill=fill, outline=outline, width=w)


def chips(d, x, y, items, on_idx, C, small=False):
    fnt = f(22 if small else 24)
    for i, label in enumerate(items):
        tw = d.textlength(label, fnt)
        wpill = tw + 44
        on = i == on_idx
        rr(d, (x, y, x + wpill, y + 56), 28, C["accent"] if on else C["chip"])
        d.text((x + 22, y + 13), label, font=fnt,
               fill=C["on_accent"] if on else C["chip_text"])
        x += wpill + 14
    return y + 56


def theme_sheet(C, title, badge, name):
    img = Image.new("RGB", (W, H), C["bg"])
    d = ImageDraw.Draw(img)

    # 위 1/3 은 크게 비운 제목 — One UI 가 엄지 닿는 곳에 내용을 내리는 방식
    d.text((44, 40), badge, font=f(24), fill=C["muted"])
    d.text((44, 78), "메모 편집", font=f(52, "BlackHanSans"), fill=C["title"])

    # 미리보기 카드 — 실제 메모가 어떻게 보일지 맨 위에서 바로 보여 준다
    rr(d, (44, 170, W - 44, 300), C["r"], C["preview_bg"])
    d.text((84, 205), "가스불 껐나?", font=f(46, "DoHyeon"), fill=(255, 235, 59),
           stroke_width=4, stroke_fill=(20, 20, 20))
    y = 340

    def card(height):
        nonlocal y
        top = y
        rr(d, (44, top, W - 44, top + height), C["r"], C["card"])
        y = top + height + 22
        return top

    def label(top, text):
        d.text((76, top + 22), text, font=f(26), fill=C["text"])

    # 모드
    t = card(150)
    label(t, "모드")
    chips(d, 76, t + 68, ["큰글씨", "손글씨", "형광", "또렷", "파스텔"], 1, C, small=True)

    # 확인 받기
    t = card(150)
    label(t, "확인 받기  ·  가스불·문단속처럼")
    chips(d, 76, t + 68, ["안 씀", "한 번만", "매일 다시"], 1, C)

    # 시간 (오늘/내일 + 예고 깜박임까지)
    t = card(320)
    label(t, "시간")
    yy = chips(d, 76, t + 68, ["안 씀", "그때 띄우기", "계속 + 소리"], 1, C)
    rr(d, (76, yy + 18, 260, yy + 84), 33, C["accent"])
    d.text((110, yy + 30), "08:00", font=f(34), fill=C["on_accent"])
    chips(d, 286, yy + 22, ["내일"], 0, C)
    d.text((76, yy + 104), "미리 깜박여 예고", font=f(22), fill=C["muted"])
    chips(d, 76, yy + 140, ["안 씀", "10분 전", "30분 전"], 1, C, small=True)

    # 글자 색 + 무지개
    t = card(240)
    label(t, "글자 색")
    for i, col in enumerate([(255, 220, 60), (255, 255, 255), (30, 30, 30),
                             (240, 82, 82), (98, 212, 140), (86, 180, 245), (255, 152, 0)]):
        cx = 84 + i * 78
        d.ellipse((cx, t + 70, cx + 58, t + 128), fill=col, outline=C["chip"], width=3)
    import colorsys
    for i in range(W - 44 - 76):
        tt = i / (W - 120)
        rgb = tuple(int(v * 255) for v in colorsys.hsv_to_rgb(tt, 1, 1))
        d.line((76 + i, t + 156, 76 + i, t + 192), fill=rgb)
    d.ellipse((330, t + 148, 374, t + 200), outline=C["title"], width=5)

    # 크기 + 녹음 을 한 줄 카드 둘로
    t = card(120)
    label(t, "글자 크기  77")
    rr(d, (300, t + 52, W - 90, t + 62), 5, C["chip"])
    rr(d, (300, t + 52, 600, t + 62), 5, C["accent"])
    d.ellipse((586, t + 38, 626, t + 78), fill=C["accent"])

    t = card(120)
    d.ellipse((80, t + 36, 128, t + 84), fill=(229, 57, 53))
    d.text((150, t + 42), "녹음", font=f(28), fill=C["text"])
    d.text((W - 330, t + 42), "삭제   취소   저장", font=f(28), fill=C["muted"])

    os.makedirs(OUT, exist_ok=True)
    p = os.path.join(OUT, name)
    img.save(p, "PNG")
    print("만들었습니다:", os.path.relpath(p))


# 가 — One UI 다크: 포커스 블록 카드, 큰 모서리, 차분한 남색 계열
theme_sheet({
    "bg": (13, 17, 25), "card": (27, 33, 47), "preview_bg": (20, 25, 36),
    "chip": (44, 52, 70), "chip_text": (205, 212, 226), "text": (238, 241, 247),
    "muted": (140, 149, 166), "title": (255, 255, 255),
    "accent": (255, 203, 77), "on_accent": (25, 25, 25), "r": 30,
}, "시안 가", "One UI 다크 — 카드로 묶고 크게 둥글게", "sian1-oneui-dark.png")

# 나 — One UI 라이트: 밝은 회색 바탕 + 흰 카드 (삼성 설정 화면 그대로의 문법)
theme_sheet({
    "bg": (242, 244, 247), "card": (255, 255, 255), "preview_bg": (40, 45, 56),
    "chip": (233, 236, 241), "chip_text": (60, 66, 78), "text": (28, 32, 40),
    "muted": (120, 128, 142), "title": (17, 20, 26),
    "accent": (255, 193, 42), "on_accent": (30, 25, 10), "r": 30,
}, "시안 나", "One UI 라이트 — 밝은 바탕에 흰 카드", "sian2-oneui-light.png")

# 다 — 포스트잇 톤: 경쟁 앱이 전부 회색 설정 목록이라 '포스트잇 감성'이 빈자리다
#      (스토어_등록정보.md 경쟁 조사). 어두운 바탕 + 노란 종이 카드.
theme_sheet({
    "bg": (24, 22, 18), "card": (48, 44, 34), "preview_bg": (36, 33, 26),
    "chip": (70, 63, 46), "chip_text": (230, 222, 200), "text": (248, 243, 230),
    "muted": (170, 160, 135), "title": (255, 224, 130),
    "accent": (255, 214, 90), "on_accent": (40, 32, 10), "r": 14,
}, "시안 다", "포스트잇 톤 — 노란 종이 감성, 각진 모서리", "sian3-postit.png")
