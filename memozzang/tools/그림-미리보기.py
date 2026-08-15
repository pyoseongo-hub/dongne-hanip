#!/usr/bin/env python3
"""🖊️ **메모지 모양을 빌드 전에 눈으로 본다** (2026-08-15, 2026-08-16 다시 씀).

## 왜 만들었나

메모지 모양은 `Path` 셈이라 **코드만 봐서는 어떻게 생겼는지 모른다.**
그런데 이 환경은 `dl.google.com` 이 막혀 있어 **여기서 컴파일할 수 없다** —
확인하려면 깃허브 빌드 10분 + 가상 폰 촬영 20분을 기다려야 한다.

그래서 Kotlin 의 Path 셈을 파이썬으로 **그대로 옮겨** PNG 로 그린다. 1초 걸린다.
처음 돌린 날 바로 셋이 잘못돼 있었다(발자국·클로버·나비). 셋 다 **잘 돌아가는 코드**
였다. 틀린 것은 숫자가 아니라 **보이는 모습**이고, 그건 단위 검사도 못 잡는다.

## 🔧 2026-08-16 에 그리는 방식을 통째로 바꿨다

예전 미리보기는 **덩어리마다 테두리를 따로 그렸다.** 그래서 구름이 '구슬 목걸이'로
보였는데 — 앱은 `Path.op(UNION)` 으로 합친 뒤 바깥 실루엣만 두른다.
**미리보기가 앱보다 못 그리고 있었던 것**이고, 없는 문제를 고치러 갈 뻔했다.

→ 이제 **마스크(흑백 그림)에 덩어리를 전부 채워 넣어 합친 다음**, 그 마스크를
  한 칸 깎아(`MinFilter`) 뺀 테두리 띠를 그린다. 합치기·빼기(구멍·반달)가
  앱과 같은 결과가 된다. 다이컷 흰 테는 거꾸로 **부풀려서**(`MaxFilter`) 만든다.
  그러데이션·윤기도 같은 마스크로 통과시키므로 **색까지 앱과 같게** 보인다.

## ⚠️ 주의

1. **이건 그림이지 앱이 아니다.** 진짜는 폰이 그린다. 마지막 확인은 언제나 가상 폰이다.
2. **Kotlin 을 고치면 여기도 고칠 것.** 안 그러면 이 그림이 거짓말을 한다.
3. **크기를 진짜와 맞출 것.** 처음에 메모 높이를 62px 로 잡았다가 물결이 너무
   깊어 보였다 — 진짜는 약 129px 다(26sp · 배율 2.75 · 여백 8+8dp).
   그리고 **덤 여백([MemoShape].extra*Dp)을 반드시 더한다.** 구름이 깨진 것이
   바로 이 자리였다 — 덤을 안 더해 실제보다 낮은 메모를 그렸고, 그림은 멀쩡했다.
4. **짧은 메모를 꼭 같이 본다.** 긴 메모에서 멀쩡하고 짧은 데서만 무너지는 것이 있다.
5. 여기서는 진하기를 **130/200** 으로 두고 그린다. 기본값(5)은 거의 투명해서
   모양이 안 보이기 때문이다 — 이 그림은 **모양과 색**을 보는 것이지 기본 진하기가 아니다.

돌리는 법:  python3 memozzang/tools/그림-미리보기.py
나오는 것:  memozzang/시안-그림/모양.png
"""
import math
import os

from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "시안-그림")

D = 2.75                       # dp → px (Pixel 5, 440dpi)
MEMO_H = 129                   # 26sp 메모의 실제 높이 (위 주의 3 참고)
NARROW_W = 198                 # "구름" 두 글자짜리 짧은 메모의 실제 폭 — 여기서 깨졌다
WIDE_W = 300
BG = (24, 30, 42, 255)
LABEL = (190, 200, 220)
ALPHA = 130                    # 진하기 슬라이더 0~200 중 (주의 5)
GLOSS = 74                     # MemoShape.GLOSS
CUT = 3.4                      # MemoShape.CUT — 다이컷 흰 테(dp)


# ══ Paper.kt 의 색표 ═══════════════════════════════════════════
def rgb(v):
    return ((v >> 16) & 255, (v >> 8) & 255, v & 255)


PAPER = {
    "메모지": 0xF7EEDC, "포스트잇": 0xF6E9A8, "말풍선": 0xF8F8FA, "생각풍선": 0xFBE3DC,
    "구름": 0xE9F1FB, "찢은 종이": 0xFBEFC4, "꼬리표": 0xF4EBDC, "알약": 0xE7D8F0,
    "물결": 0xDDEFE4, "금테": 0xF9F0DC, "점선": 0xF7F7F7, "배너": 0xE9808A,
    "하트": 0xF8CBD8, "티켓": 0xDCE8F7,
}
RIM = {
    "메모지": 0xB89B70, "포스트잇": 0xC9A94A, "말풍선": 0x7C8394, "생각풍선": 0xCF8F86,
    "구름": 0x8FA9C6, "찢은 종이": 0xC8A85A, "꼬리표": 0xA98E6C, "알약": 0x9A78B0,
    "물결": 0x7BA893, "금테": 0xC9A24B, "점선": 0x9A9A9A, "배너": 0xFFF0DC,
    "하트": 0xD98BA6, "티켓": 0x8AA6C7,
}
LINE_RIM = 0x6E6E76            # 선 장식(겹테·모서리·밑줄)
DIECUT = {"하트", "구름", "생각풍선", "배너", "알약", "물결", "티켓", "말풍선"}


def tint(c, f):
    """MemoShape.tint — 밝히거나(f>0) 어둡게(f<0)."""
    return tuple(int(v + (255 - v) * f) if f >= 0 else int(v * (1 + f)) for v in c)


# ══ 곡선을 점으로 펴는 도우미 — PIL 에는 곡선이 없어서 잘게 쪼갠다 ══
def quad(pts, p0, p1, p2, n=16):
    for i in range(1, n + 1):
        t = i / n; m = 1 - t
        pts.append((m*m*p0[0] + 2*m*t*p1[0] + t*t*p2[0],
                    m*m*p0[1] + 2*m*t*p1[1] + t*t*p2[1]))


def cub(pts, p0, c1, c2, p3, n=22):
    for i in range(1, n + 1):
        t = i / n; m = 1 - t
        pts.append((m**3*p0[0] + 3*m*m*t*c1[0] + 3*m*t*t*c2[0] + t**3*p3[0],
                    m**3*p0[1] + 3*m*m*t*c1[1] + 3*m*t*t*c2[1] + t**3*p3[1]))


class Shape:
    """한 모양이 그려 놓는 것들. **앱의 path/back/shade/deco 와 같은 네 칸**이다."""

    def __init__(self, w, h, rimw, diecut):
        self.w, self.h, self.rimw, self.diecut = w, h, rimw, diecut
        self.s = rimw / 2 + (CUT * D / 2 if diecut else 0)
        self.mask = Image.new("L", (int(w) + 2, int(h) + 2), 0)
        self.back = Image.new("L", (int(w) + 2, int(h) + 2), 0)
        self.m = ImageDraw.Draw(self.mask)      # 실루엣 — 채우면 합쳐지고 0 으로 칠하면 뚫린다
        self.b = ImageDraw.Draw(self.back)      # 뒤에 깔리는 조각
        self.shade = []                         # 어둡게 칠할 폴리곤
        self.deco = []                          # 가늘게 그을 선


# ══ 모양들 — MemoShape.kt 를 그대로 옮긴 것 ═════════════════════
def sh_memo(g):
    s, w, h = g.s, g.w, g.h
    off, r = 5 * D, 10 * D
    g.b.rounded_rectangle([off + s, off + s, w - s, h - s], radius=r, fill=255)
    g.m.rounded_rectangle([s, s, w - off - s, h - off - s], radius=r, fill=255)


def sh_postit(g):
    s, w, h = g.s, g.w, g.h
    f, r = 15 * D, 2.5 * D
    pts = [(s + r, s)]
    quad(pts, (w - s - r, s), (w - s, s), (w - s, s + r))
    pts += [(w - s, h - s - f), (w - s - f, h - s), (s + r, h - s)]
    quad(pts, (s + r, h - s), (s, h - s), (s, h - s - r))
    pts.append((s, s + r))
    quad(pts, (s, s + r), (s, s), (s + r, s))
    g.m.polygon(pts, fill=255)
    cx, cy = w - s - f * 0.40, h - s - f * 0.40
    curl = [(w - s, h - s - f)]
    quad(curl, (w - s, h - s - f), (cx, cy), (w - s - f, h - s))
    g.shade.append(curl)
    g.deco.append(curl)


def sh_bubble(g):
    s, w, h = g.s, g.w, g.h
    tail = 13 * D
    r = max(4 * D, min(16 * D, (h - 2*s - tail) * 0.45))
    g.m.rounded_rectangle([s, s, w - s, h - s - tail], radius=r, fill=255)
    by = h - s - tail
    tw = min(19 * D, (w - 2*s) * 0.34)
    bx = max(s + D, min(s + r + 9*D, w - s - tw - 3*D))
    top = max(s + D, by - r * 0.55)
    pts = [(bx, top)]
    cub(pts, (bx, top), (bx + tw*.10, by + tail*.50), (bx + tw*.17, by + tail*.82),
        (bx + tw*.06, h - s))
    cub(pts, (bx + tw*.06, h - s), (bx + tw*.52, by + tail*.60),
        (bx + tw*.80, by + tail*.20), (bx + tw, top))
    g.m.polygon(pts, fill=255)


def sh_torn(g):
    s, w, h = g.s, g.w, g.h
    t = 9 * D
    jag = [.22, .86, .41, 1.00, .31, .72, .16, .93, .48, .66, .27]
    n = len(jag)
    step = (w - 2*s) / (n - 1)
    r = 3 * D
    pts = [(s + r, s)]
    quad(pts, (w - s - r, s), (w - s, s), (w - s, s + r))
    pts.append((w - s, h - s - t * jag[-1]))
    for i in range(n - 2, -1, -1):
        x = s + step * i
        quad(pts, pts[-1], (x + step * 0.5, h - s), (x, h - s - t * jag[i]))
    pts.append((s, s + r))
    quad(pts, (s, s + r), (s, s), (s + r, s))
    g.m.polygon(pts, fill=255)


def sh_cloud(g):
    s, w, h = g.s, g.w, g.h
    base = s + (h - 2*s) * 0.58
    g.m.rounded_rectangle([s, base, w - s, h - s], radius=(h - s - base) * 0.5, fill=255)
    rmax = min(base - s, (w - 2*s) / 3.4)
    if rmax <= 1:
        return
    lobes = min(20, max(3, round((w - 2*s) / (rmax * 1.15))))
    step = (w - 2*s) / lobes
    mul = [.75, 1.00, .64, .89, .72]
    for i in range(lobes):
        r = rmax * mul[i % 5]
        cx = s + step * i + step / 2
        g.m.ellipse([cx - r, base - r, cx + r, base + r], fill=255)


def sh_tag(g):
    s, w, h = g.s, g.w, g.h
    n, r = 17 * D, 10 * D
    pts = [(n, s)]
    quad(pts, (w - s - r, s), (w - s, s), (w - s, s + r))
    pts.append((w - s, h - s - r))
    quad(pts, (w - s, h - s - r), (w - s, h - s), (w - s - r, h - s))
    pts.append((n, h - s))
    quad(pts, (n, h - s), (s + 2*D, h/2 + 3.5*D), (s, h/2))
    quad(pts, (s, h/2), (s + 2*D, h/2 - 3.5*D), (n, s))
    g.m.polygon(pts, fill=255)
    hr = 3.4 * D
    cx = n * 0.62 + s
    g.m.ellipse([cx - hr, h/2 - hr, cx + hr, h/2 + hr], fill=0)   # 구멍은 **뺀다**


def sh_pill(g):
    s, w, h = g.s, g.w, g.h
    g.m.rounded_rectangle([s, s, w - s, h - s], radius=(h - 2*s)/2, fill=255)


def sh_wave(g):
    """🌊 물결(스캘럽) — 반원을 네 변에 두른다. 앱과 같이 **안으로 들여서** 만든다."""
    s, w, h = g.s, g.w, g.h
    r = max(5.5 * D, min(12 * D, min(w, h) * 0.11))
    l, t, rr, bb = s + r, s + r, w - s - r, h - s - r
    if rr <= l or bb <= t:
        g.m.rounded_rectangle([s, s, w - s, h - s], radius=r, fill=255)
        return
    g.m.rectangle([l, t, rr, bb], fill=255)
    nx = min(18, max(1, round((rr - l) / (r * 2))))
    ny = min(14, max(1, round((bb - t) / (r * 2))))
    for i in range(nx + 1):
        x = l + (rr - l) * i / nx
        g.m.ellipse([x - r, t - r, x + r, t + r], fill=255)
        g.m.ellipse([x - r, bb - r, x + r, bb + r], fill=255)
    for j in range(1, ny):
        y = t + (bb - t) * j / ny
        g.m.ellipse([l - r, y - r, l + r, y + r], fill=255)
        g.m.ellipse([rr - r, y - r, rr + r, y + r], fill=255)


def sh_heart(g):
    """💗 하트 — **칸에 안 맞춘다.** 제 비율(1:0.92)을 지키고 남는 자리는 비운다."""
    s, w, h = g.s, g.w, g.h
    iw, ih = w - 2*s, h - 2*s
    hw = min(iw, ih / 0.92)
    hh = hw * 0.92
    ox, oy = s + (iw - hw)/2, s + (ih - hh)/2

    def X(f): return ox + hw * f
    def Y(f): return oy + hh * f
    pts = [(X(.50), Y(1.00))]
    cub(pts, pts[-1], (X(.05), Y(.62)), (X(.00), Y(.26)), (X(.25), Y(.13)))
    cub(pts, pts[-1], (X(.40), Y(.05)), (X(.48), Y(.15)), (X(.50), Y(.24)))
    cub(pts, pts[-1], (X(.52), Y(.15)), (X(.60), Y(.05)), (X(.75), Y(.13)))
    cub(pts, pts[-1], (X(1.00), Y(.26)), (X(.95), Y(.62)), (X(.50), Y(1.00)))
    g.m.polygon(pts, fill=255)


def sh_ticket(g):
    s, w, h = g.s, g.w, g.h
    g.m.rounded_rectangle([s, s, w - s, h - s], radius=9*D, fill=255)
    r = min((h - 2*s) * 0.24, (w - 2*s) * 0.16)
    if r > 1:                                   # 반달은 **뺀다** (앱의 DIFFERENCE)
        g.m.ellipse([s - r, h/2 - r, s + r, h/2 + r], fill=0)
        g.m.ellipse([w - s - r, h/2 - r, w - s + r, h/2 + r], fill=0)


def sh_banner(g):
    """🎀 제비꼬리는 **맨 바깥 끝**에만. 안쪽에 파면 나비넥타이가 된다(여기서 잡았다)."""
    s, w, h = g.s, g.w, g.h
    n = min((w - 2*s) * 0.09, (h - 2*s) * 0.34)
    fx = min((w - 2*s) * 0.16, 16 * D)
    g.m.polygon([(s, s), (w - s, s), (w - s - n, h/2), (w - s, h - s), (s, h - s),
                 (s + n, h/2)], fill=255)
    l, r = s + fx, w - s - fx
    if r <= l:
        return
    g.shade.append([(s, s), (l, s), (l, h - s), (s, h - s)])
    g.shade.append([(r, s), (w - s, s), (w - s, h - s), (r, h - s)])
    g.deco.append([(l, s), (l, h - s)])
    g.deco.append([(r, s), (r, h - s)])


def sh_thought(g):
    s, w, h = g.s, g.w, g.h
    tail = 15 * D
    bh = h - s - tail
    r = min((bh - s) * 0.24, (w - 2*s) * 0.12)
    ax, ay = (w - 2*s)/2 - r, (bh - s)/2 - r
    if r <= 1 or ax <= r*0.3 or ay <= r*0.3:
        g.m.rounded_rectangle([s, s, w - s, bh], radius=(bh - s)/2, fill=255)
    else:
        # ⚠️ 판 끝이 아니라 **혹 반지름만큼 들인** 타원. 안 들이면 혹이 파묻혀 안 보인다
        g.m.ellipse([s + r, s + r, w - s - r, bh - r], fill=255)
        cx, cy = w/2, (s + bh)/2
        n = min(18, max(6, round((ax + ay) * 3.1 / (r * 1.7))))
        mul = [1.00, .76, .92, .68]
        for i in range(n):
            a = math.pi * 2 * i / n
            bx, by, br = cx + ax*math.cos(a), cy + ay*math.sin(a), r * mul[i % 4]
            g.m.ellipse([bx - br, by - br, bx + br, by + br], fill=255)
    for i, (fx, fr) in enumerate([(.22, .42), (.13, .26), (.07, .16)]):
        br = tail * fr
        bx, by = w * fx, bh + tail * (.30 + i * .30)
        g.m.ellipse([bx - br, by - br, bx + br, by + br], fill=255)


def sh_frame(g):
    s, w, h = g.s, g.w, g.h
    r, gp = 12 * D, 4.5 * D
    g.m.rounded_rectangle([s, s, w - s, h - s], radius=r, fill=255)
    if w - 2*(s + gp) > 2*D and h - 2*(s + gp) > 2*D:
        g.deco.append(("rrect", s + gp, s + gp, w - s - gp, h - s - gp,
                       max(2*D, r - gp*0.5)))


def sh_dash(g):
    s, w, h = g.s, g.w, g.h
    g.m.rounded_rectangle([s, s, w - s, h - s], radius=13*D, fill=255)


# ── 선 장식 셋 — 속이 없다 ────────────────────────────────────
def sh_double(g):
    s, w, h = g.s, g.w, g.h
    gp = 5.5 * D
    g.deco.append(("rrect", s, s, w - s, h - s, 13*D))
    g.deco.append(("rrect", s + gp, s + gp, w - s - gp, h - s - gp, 9*D))


def sh_corner(g):
    s, w, h = g.s, g.w, g.h
    a, c = min(w, h) * 0.24, 5 * D
    l, t, r, b = s, s, w - s, h - s
    for p in ([(l, t+a), (l, t+c)], [(l+c, t), (l+a, t)],
              [(r-a, t), (r-c, t)], [(r, t+c), (r, t+a)],
              [(l, b-a), (l, b-c)], [(l+c, b), (l+a, b)],
              [(r-a, b), (r-c, b)], [(r, b-c), (r, b-a)]):
        g.deco.append(p)
    for p0, c0, p2 in ([(l, t+c), (l, t), (l+c, t)], [(r-c, t), (r, t), (r, t+c)],
                       [(l, b-c), (l, b), (l+c, b)], [(r-c, b), (r, b), (r, b-c)]):
        arc = [p0]; quad(arc, p0, c0, p2); g.deco.append(arc)


def sh_under(g):
    w, h, rw = g.w, g.h, g.rimw
    g.deco.append([(rw, h - rw), (w - rw, h - rw)])


# ══ 그리기 — 마스크로 합치고, 깎아서 테를 뽑는다 ═════════════════
def odd(v):
    v = max(3, int(round(v)) | 1)
    return v


def render(img, ox, oy, fn, w, h, name, outline_only):
    paper = rgb(PAPER[name]) if name in PAPER else None
    rimc = rgb(RIM[name]) if name in RIM else rgb(LINE_RIM)
    diecut = (name in DIECUT) and not outline_only
    rimw = 2.4*D if outline_only else (2.6*D if name == "금테" else
                                       (2.2*D if name == "점선" else 1.6*D))
    g = Shape(w, h, rimw, diecut)
    fn(g)
    W, H = g.mask.size
    a = int(ALPHA * 255 / 200)

    def paste(mask, color, alpha=255):
        lay = Image.new("RGBA", (W, H), color + (alpha,))
        img.paste(lay, (int(ox), int(oy)), mask)

    if not outline_only:
        # ① 뒤에 깔리는 조각 (메모지 뒷장 · 리본 자락)
        if g.back.getbbox():
            paste(g.back, tint(paper, -0.13), a)
            ring = ImageChops_sub(g.back, g.back.filter(ImageFilter.MinFilter(odd(rimw))))
            paste(ring, rimc)
        # ② 다이컷 흰 테 — 마스크를 **부풀려** 만든다
        if diecut:
            grown = g.mask.filter(ImageFilter.MaxFilter(odd(CUT * D)))
            paste(ImageChops_sub(grown, g.mask), (255, 255, 255), a)
        # ③ 속 — 위가 밝고 아래가 진한 그러데이션
        grad = Image.new("RGBA", (W, H))
        top, bot = tint(paper, 0.09), tint(paper, -0.08)
        gd = ImageDraw.Draw(grad)
        for y in range(H):
            f = y / max(1, H - 1)
            gd.line([(0, y), (W, y)],
                    fill=tuple(int(top[i] + (bot[i] - top[i]) * f) for i in range(3)) + (a,))
        img.paste(grad, (int(ox), int(oy)), g.mask)
        # ④ 윤기 — 위 62% 에만, 마스크 안으로 잘라 넣는다
        #    🚨 여기서 한 번 틀렸다: paste 에 마스크를 주면 **그림 자신의 투명도는 무시된다.**
        #       그래서 윤기의 옅어지는 결이 통째로 날아가고 모든 메모지가 **하얗게** 떴다.
        #       색을 보러 만든 그림이 색을 못 보게 만든 셈이다.
        #       → 윤기의 투명도와 실루엣 마스크를 **곱해서** 하나의 마스크로 넘긴다.
        from PIL import ImageChops
        ramp = Image.new("L", (W, H), 0)
        rd = ImageDraw.Draw(ramp)
        lim = max(1, H * 0.62)
        for y in range(int(lim)):
            rd.line([(0, y), (W, y)], fill=int(GLOSS * a / 255 * (1 - y / lim)))
        img.paste(Image.new("RGBA", (W, H), (255, 255, 255, 255)), (int(ox), int(oy)),
                  ImageChops.multiply(ramp, g.mask))
        # ⑤ 접힌 귀의 그늘
        for poly in g.shade:
            sm = Image.new("L", (W, H), 0)
            ImageDraw.Draw(sm).polygon(poly, fill=255)
            paste(Image.composite(sm, Image.new("L", (W, H), 0), g.mask),
                  tint(paper, -0.17), a)
        # ⑥ 테 — 마스크를 깎아 뺀 띠
        ring = ImageChops_sub(g.mask, g.mask.filter(ImageFilter.MinFilter(odd(rimw))))
        paste(ring, rimc)

    # ⑦ 가는 덧줄 (금테 안쪽 줄 · 접힌 자국) / 선 장식(겹테·모서리·밑줄)
    dr = ImageDraw.Draw(img)
    dw = max(1, int(rimw if outline_only else max(D, rimw * 0.62)))
    for item in g.deco:
        if isinstance(item, tuple) and item[0] == "rrect":
            _, x0, y0, x1, y1, r = item
            dr.rounded_rectangle([ox + x0, oy + y0, ox + x1, oy + y1],
                                 radius=r, outline=rimc, width=dw)
        else:
            dr.line([(ox + p[0], oy + p[1]) for p in item], fill=rimc, width=dw,
                    joint="curve")


def ImageChops_sub(a, b):
    """a 에서 b 를 뺀 띠 — 테두리를 뽑는 한 줄."""
    from PIL import ImageChops
    return ImageChops.subtract(a, b)


# (이름, 그리는 함수, 위 덤, 아래 덤, 왼 덤, 오른 덤, 선장식인가) — dp.
# 🚨 **덤 여백은 MemoShape.extra*Dp 와 같아야 한다.** 안 그러면 이 그림이 거짓말을 한다.
SHAPES = [
    ("메모지", sh_memo, 0, 10, 0, 10, False),
    ("포스트잇", sh_postit, 0, 6, 0, 12, False),
    ("말풍선", sh_bubble, 0, 15, 0, 0, False),
    ("생각풍선", sh_thought, 10, 17, 0, 0, False),
    ("구름", sh_cloud, 12, 4, 8, 0, False),
    ("찢은 종이", sh_torn, 0, 9, 0, 0, False),
    ("꼬리표", sh_tag, 0, 0, 20, 0, False),
    ("알약", sh_pill, 0, 0, 12, 12, False),
    ("물결", sh_wave, 9, 9, 9, 9, False),
    ("금테", sh_frame, 7, 7, 8, 8, False),
    ("점선", sh_dash, 0, 0, 0, 0, False),
    ("배너", sh_banner, 0, 0, 22, 22, False),
    ("하트", sh_heart, 22, 26, 10, 10, False),
    ("티켓", sh_ticket, 0, 0, 12, 12, False),
    ("겹테", sh_double, 9, 9, 10, 10, True),
    ("모서리만", sh_corner, 0, 0, 0, 0, True),
    ("밑줄", sh_under, 0, 9, 0, 0, True),
]


def shape_sheet():
    """🚨 **칸 넓이를 넉넉히 잡을 것.** 처음에 칸을 좁게 잡았다가 긴 메모가 옆 칸을
    덮어써서 어느 것이 어느 모양인지 알 수 없었다 — 그림을 보러 만든 것이
    그림을 못 보게 만들면 안 된다. 칸 = 가장 넓은 메모 + 덤 + 여유."""
    pad_max = max(l + r for _, _, _, _, l, r, _ in SHAPES)
    tall_max = max(t + b for _, _, t, b, _, _, _ in SHAPES)
    cell_w = int(WIDE_W + NARROW_W + pad_max * 2 * D + 120)
    # 🚨 줄 높이도 **가장 키 큰 모양**(하트: 위 22 + 아래 26dp)에 맞춘다.
    #    고정값 250 을 쓰다가 하트가 아랫줄을 덮어썼다 — 칸 넓이와 똑같은 실수다.
    cell_h = int(MEMO_H + tall_max * D + 70)
    rows = (len(SHAPES) + 1) // 2
    img = Image.new("RGBA", (cell_w * 2 + 40, rows * cell_h + 70), BG)
    dr = ImageDraw.Draw(img)
    dr.text((16, 12), f"메모지 {len(SHAPES)}가지 — 긴 메모({WIDE_W}px) · "
                      f'짧은 메모({NARROW_W}px, "구름" 두 글자 실측) / 진하기 {ALPHA}',
            fill=LABEL)
    for i, (name, fn, top, bot, left, right, only) in enumerate(SHAPES):
        col, row = i % 2, i // 2
        ox, oy = 30 + col * cell_w, 84 + row * cell_h
        h = MEMO_H + (top + bot) * D
        wide = WIDE_W + (left + right) * D
        narrow = NARROW_W + (left + right) * D
        dr.text((ox, oy - 24), name, fill=LABEL)
        render(img, ox, oy, fn, wide, h, name, only)
        # 🚨 **짧은 메모를 꼭 같이 볼 것.** 구름이 깨진 것이 바로 이 자리였다
        render(img, ox + wide + 50, oy, fn, narrow, h, name, only)
    return img


os.makedirs(OUT, exist_ok=True)
img = shape_sheet()
img.save(os.path.join(OUT, "모양.png"))
print("만듦: 시안-그림/모양.png")
print("\n⚠️ 이건 그림이지 앱이 아니다. 마지막 확인은 가상 폰이 한다.")
