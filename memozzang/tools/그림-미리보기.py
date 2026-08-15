#!/usr/bin/env python3
"""🖊️ **스티커·메모지 모양을 빌드 전에 눈으로 본다** (2026-08-15).

## 왜 만들었나

스티커와 메모지 모양은 전부 `Path` 셈이라 **코드만 봐서는 어떻게 생겼는지 모른다.**
그런데 이 환경은 `dl.google.com` 이 막혀 있어 **여기서 컴파일할 수 없다** —
확인하려면 깃허브 빌드 10분 + 가상 폰 촬영 20분을 기다려야 한다.

그래서 Kotlin 의 Path 셈을 파이썬으로 **그대로 옮겨** PNG 로 그린다. 1초 걸린다.
처음 돌린 날 바로 **셋이 잘못돼 있었다**:

| | 코드로는 멀쩡했는데, 그림으로 보니 |
|---|---|
| 🐾 발자국 | 발가락 넷이 붙어 울퉁불퉁한 띠 하나. 발바닥은 딴 덩어리 |
| 🍀 클로버 | 잎 넉 장이 겹쳐 그냥 동그란 덩어리 |
| 🦋 나비 | 날개 넉 장이 같은 크기라 동그라미 네 개 |

셋 다 **잘 돌아가는 코드**였다. 틀린 것은 숫자가 아니라 **보이는 모습**이고,
그건 단위 검사도 거울 검사도 못 잡는다 — 눈으로만 보인다.

## ⚠️ 주의 세 가지

1. **이건 그림이지 앱이 아니다.** 진짜는 폰이 그린다. 마지막 확인은 언제나 가상 폰이다.
2. **Kotlin 을 고치면 여기도 고칠 것.** 안 그러면 이 그림이 거짓말을 한다.
   (한 벌 개수를 손으로 적어 뒀다가 파는 화면이 거짓말을 할 뻔한 것과 같은 줄기다.)
3. **크기를 진짜와 맞출 것.** 처음에 메모 높이를 62px 로 잡았다가 물결이 너무
   깊어 보였다 — 진짜는 약 129px 다(26sp · 배율 2.75 · 여백 8+8dp).
   크기를 틀리면 멀쩡한 것을 고치려다 망친다.
   그리고 **작은 크기로도 같이 본다.** 스티커는 글자 높이의 72% 라 실제로는 작다.

돌리는 법:  python3 memozzang/tools/그림-미리보기.py
나오는 것:  memozzang/시안-그림/스티커.png · 모양.png
"""
import math
import os

from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "시안-그림")

D = 2.75                       # dp → px (Pixel 5, 440dpi)
MEMO_H = 129                   # 26sp 메모의 실제 높이 (위 주의 3 참고)
NARROW_W = 198                 # "구름" 두 글자짜리 짧은 메모의 실제 폭 — 여기서 깨졌다
BG = (24, 30, 42, 255)
RIM = (255, 255, 255, 235)     # MemoShape.rimOf — 테는 진하다
FILL = (255, 255, 255, 14)     # 바닥값 5 ≈ 2%. 사용자 지시로 거의 투명하다
LABEL = (190, 200, 220)

# Stickers.colorOf 와 같아야 한다
COLOR = {
    "heart": (255, 92, 122), "star": (255, 213, 79), "check": (105, 240, 174),
    "flower": (255, 179, 199), "ribbon": (255, 138, 101), "paw": (255, 175, 197),
    "clover": (123, 227, 139), "moon": (255, 224, 130), "crown": (255, 201, 77),
    "butterfly": (201, 167, 255),
}


# ══ 스티커 — Stickers.kt 를 옮긴 것 ═══════════════════════════════
def heart(dr, cx, cy, r, c):
    pts = []

    # Kotlin 의 cubicTo 두 개를 잘게 쪼개 다각형으로 (PIL 에는 곡선이 없다)
    def cub(p0, p1, p2, p3, n=24):
        for i in range(n + 1):
            t = i / n; m = 1 - t
            pts.append((m**3*p0[0] + 3*m*m*t*p1[0] + 3*m*t*t*p2[0] + t**3*p3[0],
                        m**3*p0[1] + 3*m*m*t*p1[1] + 3*m*t*t*p2[1] + t**3*p3[1]))
    s = (cx, cy + r*0.85)
    cub(s, (cx-r*1.7, cy-r*0.25), (cx-r*0.55, cy-r*1.2), (cx, cy-r*0.35))
    cub((cx, cy-r*0.35), (cx+r*0.55, cy-r*1.2), (cx+r*1.7, cy-r*0.25), s)
    dr.polygon(pts, fill=c)


def star(dr, cx, cy, r, c):
    pts = []
    for i in range(10):
        rad = r if i % 2 == 0 else r * 0.42
        a = math.radians(-90 + i * 36)
        pts.append((cx + math.cos(a)*rad, cy + math.sin(a)*rad))
    dr.polygon(pts, fill=c)


def check(dr, cx, cy, r, c):
    dr.line([(cx-r*.72, cy+r*.02), (cx-r*.18, cy+r*.6), (cx+r*.74, cy-r*.62)],
            fill=c, width=int(r*0.42), joint="curve")


def flower(dr, cx, cy, r, c):
    for i in range(5):
        a = math.radians(-90 + i * 72)
        x, y = cx + math.cos(a)*r*0.55, cy + math.sin(a)*r*0.55
        dr.ellipse([x-r*.45, y-r*.45, x+r*.45, y+r*.45], fill=c)
    dr.ellipse([cx-r*.3, cy-r*.3, cx+r*.3, cy+r*.3], fill=(255, 213, 79))


def ribbon(dr, cx, cy, r, c):
    dr.polygon([(cx, cy), (cx-r, cy-r*.7), (cx-r, cy+r*.7)], fill=c)
    dr.polygon([(cx, cy), (cx+r, cy-r*.7), (cx+r, cy+r*.7)], fill=c)
    dr.ellipse([cx-r*.3, cy-r*.3, cx+r*.3, cy+r*.3], fill=c)


def paw(dr, cx, cy, r, c):
    dr.ellipse([cx-r*.66, cy-r*.10, cx+r*.66, cy+r*.86], fill=c)
    for tx, ty, tr in ((-.74, -.30, .24), (-.26, -.66, .27),
                       (.26, -.66, .27), (.74, -.30, .24)):
        dr.ellipse([cx+r*tx-r*tr, cy+r*ty-r*tr, cx+r*tx+r*tr, cy+r*ty+r*tr], fill=c)


def clover(dr, cx, cy, r, c):
    dr.polygon([(cx-r*.07, cy+r*.34), (cx+r*.07, cy+r*.34),
                (cx+r*.03, cy+r*.98), (cx-r*.11, cy+r*.98)], fill=c)
    for i in range(4):
        a = math.radians(45 + i * 90)
        x, y = cx + math.cos(a)*r*.54, cy + math.sin(a)*r*.54
        dr.ellipse([x-r*.40, y-r*.40, x+r*.40, y+r*.40], fill=c)


def moon(dr, cx, cy, r, c):
    # Path.op(DIFFERENCE) 을 그림으로: 보름달을 그리고 비낀 원을 바탕색으로 덮는다
    dr.ellipse([cx-r*.92, cy-r*.92, cx+r*.92, cy+r*.92], fill=c)
    dr.ellipse([cx+r*.42-r*.86, cy-r*.20-r*.86,
                cx+r*.42+r*.86, cy-r*.20+r*.86], fill=BG)


def crown(dr, cx, cy, r, c):
    top, mid, bot = cy-r*.72, cy+r*.08, cy+r*.66
    dr.polygon([(cx-r*.92, mid), (cx-r*.92, top), (cx-r*.42, mid+r*.06),
                (cx, top-r*.18), (cx+r*.42, mid+r*.06), (cx+r*.92, top),
                (cx+r*.92, mid), (cx+r*.80, bot), (cx-r*.80, bot)], fill=c)


def butterfly(dr, cx, cy, r, c):
    for sx in (-1, 1):
        for b in ((-1.05, -.95, -.08, .02), (-.68, .04, -.08, .74)):
            x1, x2 = cx + r*b[0]*sx, cx + r*b[2]*sx
            dr.ellipse([min(x1, x2), cy+r*b[1], max(x1, x2), cy+r*b[3]], fill=c)
    dr.rounded_rectangle([cx-r*.10, cy-r*.68, cx+r*.10, cy+r*.62],
                         radius=r*.10, fill=(111, 79, 168))


STICKERS = [("heart", heart), ("star", star), ("check", check),
            ("flower", flower), ("ribbon", ribbon), ("paw", paw),
            ("clover", clover), ("moon", moon), ("crown", crown),
            ("butterfly", butterfly)]


# ══ 메모지 모양 — MemoShape.kt 를 옮긴 것 ═════════════════════════
def quad_pts(pts, p0, p1, p2, n=16):
    for i in range(1, n + 1):
        t = i / n; m = 1 - t
        pts.append((m*m*p0[0] + 2*m*t*p1[0] + t*t*p2[0],
                    m*m*p0[1] + 2*m*t*p1[1] + t*t*p2[1]))


def sh_cloud(dr, ox, oy, w, h):
    """☁️ 뭉게구름.

    🚨 **여기서 한 번 놓쳤다** (2026-08-15). 혹 크기를 높이로만 잡았더니 짧은 메모에서
       혹 하나가 메모보다 넓어져 **좌우가 잘리고 위·아래 호만 남았다.** 미리보기는
       멀쩡했는데 — 구름의 **덤 여백 20dp** 를 안 더해 메모를 실제보다 낮게 그렸기
       때문이다. 가상 폰이 잡아 줬다. 이제 혹 크기에 **폭도 함께** 물린다.
    """
    base = h * 0.56
    dr.rounded_rectangle([ox, oy+base, ox+w, oy+h], radius=(h-base)*.5,
                         fill=FILL, outline=RIM, width=3)
    mul = [.75, 1.00, .64, .89, .72]          # 가장 큰 혹을 1 로 본 비율
    rmax = min(h * .53, w / 3.4)              # 높이로도 폭으로도 안 넘치게
    lobes = min(24, max(3, round(w / (rmax * 1.15))))
    step = w / lobes
    for i in range(lobes):
        r = rmax * mul[i % 5]
        cx = step*i + step/2
        dr.ellipse([ox+cx-r, oy+base-r, ox+cx+r, oy+base+r],
                   fill=FILL, outline=RIM, width=3)


def sh_wave(dr, ox, oy, w, h):
    a = 4.5 * D
    n = max(2, round(w / (26 * D)))
    s = w / n
    pts = [(0, a)]
    cur = (0, a)
    for i in range(n):
        x = s * i
        quad_pts(pts, cur, (x+s*.25, a-a*1.7), (x+s*.5, a)); cur = (x+s*.5, a)
        quad_pts(pts, cur, (x+s*.75, a+a*1.7), (x+s, a)); cur = (x+s, a)
    pts.append((w, h-a)); cur = (w, h-a)
    for i in range(n, 0, -1):
        x = s * i
        quad_pts(pts, cur, (x-s*.25, h-a+a*1.7), (x-s*.5, h-a)); cur = (x-s*.5, h-a)
        quad_pts(pts, cur, (x-s*.75, h-a-a*1.7), (x-s, h-a)); cur = (x-s, h-a)
    dr.polygon([(ox+p[0], oy+p[1]) for p in pts], fill=FILL, outline=RIM)


def sh_postit(dr, ox, oy, w, h):
    f = 16 * D
    dr.polygon([(ox, oy), (ox+w, oy), (ox+w, oy+h-f), (ox+w-f, oy+h), (ox, oy+h)],
               fill=FILL, outline=RIM)
    dr.polygon([(ox+w-f, oy+h), (ox+w-f, oy+h-f), (ox+w, oy+h-f)], fill=RIM)


def sh_bubble(dr, ox, oy, w, h):
    tail, r = 11*D, 14*D
    dr.rounded_rectangle([ox, oy, ox+w, oy+h-tail], radius=r,
                         fill=FILL, outline=RIM, width=3)
    x = r + 8*D
    dr.polygon([(ox+x, oy+h-tail-r), (ox+x+16*D, oy+h-tail-r), (ox+x+2*D, oy+h)],
               fill=FILL, outline=RIM)


def sh_torn(dr, ox, oy, w, h):
    t = 7*D
    pts = [(0, 0), (w, 0), (w, h-t)]
    teeth = 9; step = w/teeth; x = w
    for _ in range(teeth):
        x -= step
        pts += [(x+step/2, h), (x, h-t)]
    dr.polygon([(ox+p[0], oy+p[1]) for p in pts], fill=FILL, outline=RIM)


def sh_tag(dr, ox, oy, w, h):
    n = 15*D
    dr.polygon([(ox+n, oy), (ox+w, oy), (ox+w, oy+h), (ox+n, oy+h), (ox, oy+h/2)],
               fill=FILL, outline=RIM)
    dr.ellipse([ox+n*.95-3.2*D, oy+h/2-3.2*D, ox+n*.95+3.2*D, oy+h/2+3.2*D], fill=BG)


def sh_pill(dr, ox, oy, w, h):
    dr.rounded_rectangle([ox, oy, ox+w, oy+h], radius=h/2,
                         fill=FILL, outline=RIM, width=3)


def sh_frame(dr, ox, oy, w, h):
    dr.rounded_rectangle([ox+4, oy+4, ox+w-4, oy+h-4], radius=12*D,
                         outline=RIM, width=7)


def sh_dash(dr, ox, oy, w, h):
    """점선 테 — 앱은 둥근 네모 **전체**에 점선을 두른다(DashPathEffect).

    ⚠️ PIL 에는 점선이 없어 여기서는 **곧은 변만** 끊어 그리고 모서리는 잇는다.
       주의 2("Kotlin 을 고치면 여기도 고칠 것")의 반대쪽 함정이라 적어 둔다 —
       **미리보기가 앱보다 못 그리는 자리**다. 모서리 모양은 앱에서 볼 것.
    """
    r = 12 * D
    dr.arc([ox+4, oy+4, ox+4+2*r, oy+4+2*r], 180, 270, fill=RIM, width=7)
    dr.arc([ox+w-4-2*r, oy+4, ox+w-4, oy+4+2*r], 270, 360, fill=RIM, width=7)
    dr.arc([ox+4, oy+h-4-2*r, ox+4+2*r, oy+h-4], 90, 180, fill=RIM, width=7)
    dr.arc([ox+w-4-2*r, oy+h-4-2*r, ox+w-4, oy+h-4], 0, 90, fill=RIM, width=7)
    step = (7 + 5) * D
    for y in (oy + 4, oy + h - 4):                       # 위·아래 변
        x = ox + 4 + r
        while x < ox + w - 4 - r:
            dr.line([x, y, min(x + 7*D, ox+w-4-r), y], fill=RIM, width=7)
            x += step
    for x in (ox + 4, ox + w - 4):                       # 왼·오른 변
        y = oy + 4 + r
        while y < oy + h - 4 - r:
            dr.line([x, y, x, min(y + 7*D, oy+h-4-r)], fill=RIM, width=7)
            y += step


def sh_under(dr, ox, oy, w, h):
    dr.line([ox+7, oy+h-7, ox+w-7, oy+h-7], fill=RIM, width=7)


# 모양마다 **덤 여백**이 다르다 (MemoShape.extraTopDp/extraBottomDp/extraLeftDp).
# 🚨 이걸 안 더하면 미리보기가 실제보다 **낮고 좁은** 메모를 그리고, 높이·폭에
#    기대는 모양(구름·물결)이 실제와 다르게 나온다 — 2026-08-15 에 구름을 그렇게 놓쳤다.
#    (dp 단위. 그림에서는 × D 해서 쓴다)
SHAPES = [("포스트잇", sh_postit, 0, 0), ("말풍선", sh_bubble, 0, 12),
          ("찢은 종이", sh_torn, 0, 8), ("뭉게구름", sh_cloud, 10, 10),
          ("꼬리표", sh_tag, 0, 0), ("알약", sh_pill, 0, 0),
          ("테만", sh_frame, 0, 0), ("점선 테", sh_dash, 0, 0),
          ("물결", sh_wave, 0, 6), ("밑줄", sh_under, 0, 8)]


def sticker_sheet():
    img = Image.new("RGBA", (1120, 340), BG)
    dr = ImageDraw.Draw(img)
    dr.text((16, 10), "스티커 10 — 위: 크게(96px)  아래: 진짜에 가깝게(40px)", fill=LABEL)
    for i, (name, fn) in enumerate(STICKERS):
        x = 70 + i * 105
        fn(dr, x, 120, 48, COLOR[name])          # 크게
        fn(dr, x, 250, 20, COLOR[name])          # 진짜 크기 언저리
        dr.text((x - 26, 290), name, fill=LABEL)
    return img


def shape_sheet():
    img = Image.new("RGBA", (1120, 5 * 230 + 40), BG)
    dr = ImageDraw.Draw(img)
    dr.text((16, 10), f"메모지 모양 10 — 긴 메모(300px) · 짧은 메모({NARROW_W}px, "
                      f'"구름" 두 글자 실측)', fill=LABEL)
    for i, (name, fn, top, bot) in enumerate(SHAPES):
        col, row = i % 2, i // 2
        ox, oy = 40 + col * 540, 66 + row * 230
        h = MEMO_H + (top + bot) * D          # 그 모양의 덤 여백까지 더한 진짜 높이
        dr.text((ox, oy - 22), name, fill=LABEL)
        fn(dr, ox, oy, 300, h)
        # 🚨 **짧은 메모를 꼭 같이 볼 것.** 구름이 깨진 것이 바로 이 자리였다 —
        #    긴 메모에서는 멀쩡하고 짧은 메모에서만 무너진다
        fn(dr, ox + 340, oy, NARROW_W, h)
    return img


os.makedirs(OUT, exist_ok=True)
for name, img in (("스티커.png", sticker_sheet()), ("모양.png", shape_sheet())):
    img.save(os.path.join(OUT, name))
    print("만듦:", name)
print("\n⚠️ 이건 그림이지 앱이 아니다. 마지막 확인은 가상 폰이 한다.")
