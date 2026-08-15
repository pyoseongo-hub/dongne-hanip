#!/usr/bin/env python3
"""🖊️ **메모지 모양을 빌드 전에 눈으로 본다** (2026-08-15).

## 왜 만들었나

메모지 모양은 `Path` 셈이라 **코드만 봐서는 어떻게 생겼는지 모른다.**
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
3. **못 보는 것도 있다 — 이 그림은 속을 하얗게 칠한다.** 진짜 메모지는 거의 투명하다
   (바닥값 5). 여기서 보는 것은 **실루엣**이지 진하기가 아니다. 진하기는 가상 폰이 본다.
4. **크기를 진짜와 맞출 것.** 처음에 메모 높이를 62px 로 잡았다가 물결이 너무
   깊어 보였다 — 진짜는 약 129px 다(26sp · 배율 2.75 · 여백 8+8dp).
   크기를 틀리면 멀쩡한 것을 고치려다 망친다.
   그리고 **작은 크기로도 같이 본다.** 스티커는 글자 높이의 72% 라 실제로는 작다.

돌리는 법:  python3 memozzang/tools/그림-미리보기.py
나오는 것:  memozzang/시안-그림/모양.png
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


# 🧩 곡선을 점으로 펴는 도우미 — PIL 에는 곡선이 없어서 잘게 쪼갠다
def quad_chain(start, segs, steps=14):
    pts = [start]; cur = start
    for c, e in segs:
        for i in range(1, steps + 1):
            t = i / steps; m = 1 - t
            pts.append((m*m*cur[0] + 2*m*t*c[0] + t*t*e[0],
                        m*m*cur[1] + 2*m*t*c[1] + t*t*e[1]))
        cur = e
    return pts


def cub_chain(start, segs, steps=20):
    pts = [start]; cur = start
    for c1, c2, e in segs:
        for i in range(1, steps + 1):
            t = i / steps; m = 1 - t
            pts.append((m**3*cur[0] + 3*m*m*t*c1[0] + 3*m*t*t*c2[0] + t**3*e[0],
                        m**3*cur[1] + 3*m*m*t*c1[1] + 3*m*t*t*c2[1] + t**3*e[1]))
        cur = e
    return pts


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
def sh_heart(dr, ox, oy, w, h):
    """💗 하트 메모지 — 사용자가 콕 집어 요청한 것.

    글자는 **가운데 띠**에만 앉는다(위는 파이고 아래는 한 점으로 모이므로).
    여백 표에 위 22 · 아래 26 · 좌우 24dp 를 넣어 그 자리를 비워 뒀다.
    """
    def X(f): return ox + w * f
    def Y(f): return oy + h * f
    dr.polygon(cub_chain((X(.50), Y(1.00)), [
        ((X(.05), Y(.62)), (X(.00), Y(.26)), (X(.25), Y(.13))),
        ((X(.40), Y(.05)), (X(.48), Y(.15)), (X(.50), Y(.24))),
        ((X(.52), Y(.15)), (X(.60), Y(.05)), (X(.75), Y(.13))),
        ((X(1.00), Y(.26)), (X(.95), Y(.62)), (X(.50), Y(1.00)))]),
        fill=FILL, outline=RIM)


def sh_ticket(dr, ox, oy, w, h):
    """🎟 티켓 — 양옆을 반달로 **파낸다**.

    ⚠️ 앱은 Path.op(DIFFERENCE) 로 진짜 파낸다. 여기서 배경색 원을 위에 덮으면
       **검은 얼룩**이 되어 미리보기가 거짓말을 한다 — 테두리를 점으로 직접 돈다.
    """
    r = h * 0.22
    cy = oy + h / 2
    pts = [(ox, oy), (ox + w, oy)]
    for i in range(21):                         # 오른쪽 반달 (안쪽으로 파고든다)
        a = math.radians(-90 + i * 9)
        pts.append((ox + w - r * math.cos(a), cy + r * math.sin(a)))
    pts += [(ox + w, oy + h), (ox, oy + h)]
    for i in range(21):                         # 왼쪽 반달 (되돌아 올라온다)
        a = math.radians(90 + i * 9)
        pts.append((ox + r * math.cos(a), cy + r * math.sin(a)))
    dr.polygon(pts, fill=FILL, outline=RIM)


def sh_banner(dr, ox, oy, w, h):
    n = min(w*.10, h*.42)
    dr.polygon([(ox, oy), (ox+w, oy), (ox+w-n, oy+h/2), (ox+w, oy+h),
                (ox, oy+h), (ox+n, oy+h/2)], fill=FILL, outline=RIM)


def sh_thought(dr, ox, oy, w, h):
    tail = 13 * D
    body = h - tail
    dr.rounded_rectangle([ox, oy, ox+w, oy+body], radius=body*.46,
                         fill=FILL, outline=RIM, width=3)
    lobes = min(14, max(3, round(w / (body*.62))))
    step = w / lobes
    mul = [.30, .22, .27]
    for i in range(lobes):
        r = body * mul[i % 3]
        cx = step*i + step/2
        dr.ellipse([ox+cx-r, oy+body*.30-r, ox+cx+r, oy+body*.30+r],
                   fill=FILL, outline=RIM, width=3)
    for i, (fx, fr) in enumerate([(.22, .42), (.13, .26), (.07, .16)]):
        r = tail * fr
        cy = oy + body + tail * (.30 + i*.30)
        dr.ellipse([ox+w*fx-r, cy-r, ox+w*fx+r, cy+r], fill=FILL, outline=RIM, width=3)


def sh_double(dr, ox, oy, w, h):
    dr.rounded_rectangle([ox+4, oy+4, ox+w-4, oy+h-4], radius=12*D, outline=RIM, width=7)
    g = 5 * D
    dr.rounded_rectangle([ox+4+g, oy+4+g, ox+w-4-g, oy+h-4-g], radius=8*D,
                         outline=RIM, width=7)


def sh_corner(dr, ox, oy, w, h):
    a = min(w, h) * 0.24
    l, t, r, b = ox+4, oy+4, ox+w-4, oy+h-4
    for pts in ([(l, t+a), (l, t), (l+a, t)], [(r-a, t), (r, t), (r, t+a)],
                [(l, b-a), (l, b), (l+a, b)], [(r-a, b), (r, b), (r, b-a)]):
        dr.line(pts, fill=RIM, width=7, joint="curve")


# (이름, 그리는 함수, 위 덤, 아래 덤, 좌우 덤) — dp. MemoShape 의 extra*Dp 와 같아야 한다.
# 🚨 **덤 여백을 안 더하면 미리보기가 거짓말을 한다.** 2026-08-15 에 구름을 그렇게 놓쳤다
#    (높이를 안 더해 멀쩡해 보였는데 폰에서 깨졌다). 하트·티켓·배너는 **좌우**도 파이므로
#    폭에도 더해야 한다 — 안 그러면 실제보다 홀쭉한 하트를 보고 판단하게 된다.
SHAPES = [("하트", sh_heart, 22, 26, 24), ("포스트잇", sh_postit, 0, 0, 0),
          ("말풍선", sh_bubble, 0, 12, 0), ("생각풍선", sh_thought, 8, 15, 0),
          ("찢은 종이", sh_torn, 0, 8, 0), ("뭉게구름", sh_cloud, 10, 10, 4),
          ("꼬리표", sh_tag, 0, 0, 8), ("티켓", sh_ticket, 0, 0, 12),
          ("리본 배너", sh_banner, 0, 0, 14), ("알약", sh_pill, 0, 0, 10),
          ("물결", sh_wave, 0, 6, 0), ("테만", sh_frame, 0, 0, 0),
          ("두 겹 테", sh_double, 0, 0, 0), ("점선 테", sh_dash, 0, 0, 0),
          ("모서리만", sh_corner, 0, 0, 0), ("밑줄", sh_under, 0, 8, 0)]


def shape_sheet():
    img = Image.new("RGBA", (1120, 8 * 230 + 40), BG)
    dr = ImageDraw.Draw(img)
    dr.text((16, 10), f"메모지 모양 10 — 긴 메모(300px) · 짧은 메모({NARROW_W}px, "
                      f'"구름" 두 글자 실측)', fill=LABEL)
    for i, (name, fn, top, bot, side) in enumerate(SHAPES):
        col, row = i % 2, i // 2
        ox, oy = 40 + col * 540, 66 + row * 230
        h = MEMO_H + (top + bot) * D          # 그 모양의 덤 여백까지 더한 진짜 높이
        wide = 300 + side * 2 * D
        narrow = NARROW_W + side * 2 * D      # 좌우 덤은 폭에도 더해야 진짜다
        dr.text((ox, oy - 22), name, fill=LABEL)
        fn(dr, ox, oy, wide, h)
        # 🚨 **짧은 메모를 꼭 같이 볼 것.** 구름이 깨진 것이 바로 이 자리였다 —
        #    긴 메모에서는 멀쩡하고 짧은 메모에서만 무너진다
        fn(dr, ox + 360, oy, narrow, h)
    return img


os.makedirs(OUT, exist_ok=True)
for name, img in (("모양.png", shape_sheet()),):
    img.save(os.path.join(OUT, name))
    print("만듦:", name)
print("\n⚠️ 이건 그림이지 앱이 아니다. 마지막 확인은 가상 폰이 한다.")
