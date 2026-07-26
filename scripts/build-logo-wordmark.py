#!/usr/bin/env python3
"""K Food 워드마크 로고 — 심볼 없이 글자만. o·o·d 속공간에 단청을 채운 7종.

  python3 scripts/build-logo-wordmark.py

를 실행하면 docs/logo-dancheong/wordmark/*.svg 를 다시 만든다.
글자 크기·자간은 아래 '글자 설계' 상수를, 문양은 s1~s7 함수를 고치면 된다.
"""
import os, math

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
                   "docs", "logo-dancheong", "wordmark")

# 단청 안료 팔레트
MUK   = "#241F1C"   # 먹
BAEK  = "#F6F1E7"   # 백(분)
HWANG = "#E0AE3A"   # 황
JANG  = "#D65A34"   # 장단
SEOK  = "#9E3B33"   # 석간주
HAYEOP= "#2E5B48"   # 하엽
NOEROK= "#6E8C74"   # 뇌록
SAMCH = "#6E9FC4"   # 삼청
YANGCH= "#28527A"   # 양청

# ---------------------------------------------------------------- 글자 설계
# 캡하이트 104, 획 두께 20. o·d 는 바깥 반지름 38 → 속공간(카운터) 반지름 28.
# 문양은 이 카운터 안에만 들어간다. d 의 기둥은 볼에 겹치지 않고 접하게 두어
# 세 카운터가 모두 온전한 원이 되도록 했다.
W    = 20                 # 획 두께
CAP  = -104               # 글자 윗선
R    = 38                 # o·d 볼 반지름(획 중심선)
RC   = R - W / 2          # 카운터 반지름 = 28
CY   = -R                 # 카운터 중심 y = -38
KX   = 0
FX   = 104
OX1, OX2, DX = 200, 302, 404
STEM = DX + R             # d 기둥 = 442 (볼의 오른쪽 획이 그대로 기둥이 됨)
LEFT, RIGHT = -W / 2, STEM + W / 2
WIDTH = RIGHT - LEFT

COUNTERS = ((OX1, CY), (OX2, CY), (DX, CY))


def letters(color=MUK):
    """'Kfood' 글자 획만. 베이스라인 y=0.
    K·f 는 clip 으로 위아래를 수평으로 잘라 획 끝이 비스듬해지지 않게 한다."""
    s = (f'fill="none" stroke="{color}" stroke-width="{W}"'
         f' stroke-linecap="butt" stroke-linejoin="miter"')
    p = [f'<clipPath id="cut"><rect x="{LEFT-30}" y="{CAP}" width="{WIDTH+60}"'
         f' height="{-CAP}"/></clipPath>',
         f'<g {s}>',
         '<g clip-path="url(#cut)">']
    a = p.append
    # K — 기둥 + 두 사선(잘라낼 만큼 길게 뺀다)
    a(f'<path d="M{KX},{CAP} L{KX},0"/>')
    a(f'<path d="M{KX+9},-40 L{KX+78},-120"/>')
    a(f'<path d="M{KX+9},-40 L{KX+87},12"/>')
    # f — 기둥 + 둥근 모서리 갈고리 + 가로대
    a(f'<path d="M{FX+36},{CAP} L{FX+16},{CAP} A16,16 0 0 0 {FX},{CAP+16} L{FX},0"/>')
    a(f'<path d="M{FX-18},-70 L{FX+30},-70"/>')
    a('</g>')
    # o o d — 둥근 글자는 베이스라인을 살짝 넘는 게 정상이라 자르지 않는다
    for cx in (OX1, OX2, DX):
        a(f'<circle cx="{cx}" cy="{CY}" r="{R}"/>')
    a(f'<path d="M{STEM},{CAP} L{STEM},0"/>')
    a('</g>')
    return "".join(p)


# ---------------------------------------------------------------- 속공간 문양
def solid(cx, cy, r, color):
    return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{color}"/>'


def yeonhwa(cx, cy, r, outer, inner, core=BAEK, n=8, lw=2.2):
    """연화문 — 겹꽃잎 연꽃."""
    o = [f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{BAEK}"/>',
         f'<g transform="translate({cx},{cy})">']
    step = 360.0 / n
    for i in range(n):
        o.append(f'<path transform="rotate({i*step + step/2:.2f})" fill="{outer}"'
                 f' stroke="{MUK}" stroke-width="{lw}" stroke-linejoin="round"'
                 f' d="M0,{-r*0.28:.1f} C{-r*0.36:.1f},{-r*0.50:.1f} {-r*0.32:.1f},{-r*0.88:.1f}'
                 f' 0,{-r:.1f} C{r*0.32:.1f},{-r*0.88:.1f} {r*0.36:.1f},{-r*0.50:.1f}'
                 f' 0,{-r*0.28:.1f} Z"/>')
    for i in range(n):
        o.append(f'<path transform="rotate({i*step:.2f})" fill="{inner}"'
                 f' stroke="{MUK}" stroke-width="{lw}" stroke-linejoin="round"'
                 f' d="M0,{-r*0.12:.1f} C{-r*0.28:.1f},{-r*0.32:.1f} {-r*0.26:.1f},{-r*0.62:.1f}'
                 f' 0,{-r*0.76:.1f} C{r*0.26:.1f},{-r*0.62:.1f} {r*0.28:.1f},{-r*0.32:.1f}'
                 f' 0,{-r*0.12:.1f} Z"/>')
    o.append(f'<circle r="{r*0.24:.1f}" fill="{core}" stroke="{MUK}" stroke-width="{lw}"/>')
    o.append('</g>')
    return "".join(o)


def samtaegeuk(cx, cy, r, cols=(JANG, YANGCH, HWANG), rot=-90):
    """삼태극 — 천·지·인 세 갈래 소용돌이."""
    o = [f'<g transform="translate({cx},{cy}) rotate({rot})">']
    h = r / 2.0
    for i, c in enumerate(cols):
        a0, a1 = math.radians(i * 120), math.radians(i * 120 + 120)
        p0 = (math.cos(a0) * r, math.sin(a0) * r)
        p1 = (math.cos(a1) * r, math.sin(a1) * r)
        o.append(f'<path fill="{c}" d="M0,0 A{h},{h} 0 0 1 {p0[0]:.2f},{p0[1]:.2f}'
                 f' A{r},{r} 0 0 1 {p1[0]:.2f},{p1[1]:.2f} A{h},{h} 0 0 0 0,0 Z"/>')
    o.append('</g>')
    return "".join(o)


def rings(cx, cy, r, colors):
    """휘(暉) 동심원 — 바깥에서 안으로 색을 겹쳐 쌓는다."""
    o, step = [], r / len(colors)
    for i, c in enumerate(colors):
        o.append(f'<circle cx="{cx}" cy="{cy}" r="{r - i*step:.2f}" fill="{c}"'
                 f' stroke="{MUK}" stroke-width="1.6"/>')
    return "".join(o)


def stripes(cx, cy, r, colors, cid):
    """색동 — 가로 색띠를 속공간 원으로 잘라낸다."""
    n = len(colors)
    band = (2 * r) / n
    o = [f'<clipPath id="{cid}"><circle cx="{cx}" cy="{cy}" r="{r}"/></clipPath>',
         f'<g clip-path="url(#{cid})">']
    for i, c in enumerate(colors):
        o.append(f'<rect x="{cx-r}" y="{cy-r + i*band:.2f}" width="{2*r}"'
                 f' height="{band + 0.6:.2f}" fill="{c}"/>')
    o.append('</g>')
    return "".join(o)


def gwigap(cx, cy, r, cid, cols=(JANG, HAYEOP, SAMCH, HWANG, SEOK, YANGCH, NOEROK)):
    """귀갑문 — 육각 벌집을 속공간 원으로 잘라낸다."""
    s = r * 0.46
    dy = s * math.sqrt(3) / 2
    pts = " L".join(f"{math.cos(math.radians(60*i-90))*s:.2f},"
                    f"{math.sin(math.radians(60*i-90))*s:.2f}" for i in range(6))
    cells = [(0, 0), (0, -2*dy), (0, 2*dy), (s*1.5, -dy), (s*1.5, dy),
             (-s*1.5, -dy), (-s*1.5, dy)]
    o = [f'<clipPath id="{cid}"><circle cx="{cx}" cy="{cy}" r="{r}"/></clipPath>',
         f'<g clip-path="url(#{cid})"><circle cx="{cx}" cy="{cy}" r="{r}" fill="{NOEROK}"/>']
    for (dx, dyy), c in zip(cells, cols):
        o.append(f'<path transform="translate({cx+dx:.2f},{cy+dyy:.2f})" d="M{pts} Z"'
                 f' fill="{c}" stroke="{MUK}" stroke-width="2" stroke-linejoin="round"/>')
    o.append('</g>')
    return "".join(o)


def gukhwa(cx, cy, r, petal, core, n=12, lw=1.8):
    """국화문 — 가는 꽃잎이 촘촘한 국화."""
    o = [f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{BAEK}"/>',
         f'<g transform="translate({cx},{cy})">']
    for i in range(n):
        o.append(f'<ellipse transform="rotate({i*360/n:.2f}) translate(0,{-r*0.58:.1f})"'
                 f' rx="{r*0.15:.1f}" ry="{r*0.38:.1f}" fill="{petal}"'
                 f' stroke="{MUK}" stroke-width="{lw}"/>')
    o.append(f'<circle r="{r*0.26:.1f}" fill="{core}" stroke="{MUK}" stroke-width="{lw}"/>')
    o.append('</g>')
    return "".join(o)


def taegeuk(cx, cy, r, c1=JANG, c2=YANGCH, rot=-45):
    """양태극(兩太極) — 두 갈래 소용돌이."""
    h = r / 2.0
    return (f'<g transform="translate({cx},{cy}) rotate({rot})">'
            f'<circle r="{r}" fill="{c2}"/>'
            f'<path fill="{c1}" d="M0,{-r} A{r},{r} 0 0 1 0,{r}'
            f' A{h},{h} 0 0 1 0,0 A{h},{h} 0 0 0 0,{-r} Z"/></g>')


# ---------------------------------------------------------------- 시안 7종
def wrap(body):
    pad = 40
    vb = (f'viewBox="{LEFT-pad:.0f} {-104-pad} {WIDTH+pad*2:.0f} {104+pad*2}"')
    return vb, body


def s1():
    """연화 3색 — 속공간마다 색을 달리한 연꽃."""
    m = [yeonhwa(OX1, CY, RC, JANG, HWANG),
         yeonhwa(OX2, CY, RC, HAYEOP, SAMCH),
         yeonhwa(DX,  CY, RC, YANGCH, HWANG)]
    return wrap("".join(m) + letters())


def s2():
    """삼태극 3개 — 가장 한국적인 기호."""
    m = [samtaegeuk(OX1, CY, RC),
         samtaegeuk(OX2, CY, RC, (HAYEOP, HWANG, JANG)),
         samtaegeuk(DX,  CY, RC, (YANGCH, JANG, HWANG))]
    return wrap("".join(m) + letters())


def s3():
    """휘 동심원 — 단청 색띠를 그대로 원에 겹쳐 쌓음."""
    order = [BAEK, HWANG, JANG, SEOK, HAYEOP]
    m = [rings(OX1, CY, RC, order),
         rings(OX2, CY, RC, [BAEK, HWANG, JANG, SEOK, YANGCH]),
         rings(DX,  CY, RC, [BAEK, HWANG, JANG, SEOK, HAYEOP])]
    return wrap("".join(m) + letters())


def s4():
    """색동 줄무늬 — 가로 색띠."""
    m = [stripes(OX1, CY, RC, [JANG, HWANG, BAEK, HAYEOP, YANGCH], "c4a"),
         stripes(OX2, CY, RC, [HAYEOP, SAMCH, BAEK, HWANG, JANG], "c4b"),
         stripes(DX,  CY, RC, [YANGCH, SAMCH, BAEK, HWANG, SEOK], "c4c")]
    return wrap("".join(m) + letters())


def s5():
    """단색 면 — 가장 단순하고 작은 크기에서 가장 잘 버팀."""
    m = [solid(OX1, CY, RC, JANG),
         solid(OX2, CY, RC, HAYEOP),
         solid(DX,  CY, RC, YANGCH)]
    return wrap("".join(m) + letters())


def s6():
    """귀갑 벌집 — 육각 격자."""
    m = [gwigap(OX1, CY, RC, "c6a"),
         gwigap(OX2, CY, RC, "c6b", (HAYEOP, JANG, HWANG, YANGCH, SAMCH, SEOK, NOEROK)),
         gwigap(DX,  CY, RC, "c6c", (YANGCH, HWANG, JANG, HAYEOP, SEOK, SAMCH, NOEROK))]
    return wrap("".join(m) + letters())


def s7():
    """문양 3종 — 연화·국화·태극을 하나씩."""
    m = [yeonhwa(OX1, CY, RC, JANG, HWANG),
         gukhwa(OX2, CY, RC, HAYEOP, HWANG),
         taegeuk(DX, CY, RC)]
    return wrap("".join(m) + letters())


LOGOS = [
    ("w1-yeonhwa", "연화 3색", s1),
    ("w2-samtaegeuk", "삼태극", s2),
    ("w3-whi-rings", "휘 동심원", s3),
    ("w4-saekdong", "색동 줄무늬", s4),
    ("w5-solid", "단색 면", s5),
    ("w6-gwigap", "귀갑 벌집", s6),
    ("w7-mixed", "문양 3종", s7),
]


def main():
    os.makedirs(OUT, exist_ok=True)
    for name, title, fn in LOGOS:
        vb, body = fn()
        svg = (f'<svg xmlns="http://www.w3.org/2000/svg" {vb} role="img" '
               f'aria-label="Kfood">\n<title>Kfood — {title}</title>\n{body}\n</svg>\n')
        open(os.path.join(OUT, name + ".svg"), "w", encoding="utf-8").write(svg)
        print("wrote", name + ".svg", len(svg))


if __name__ == "__main__":
    main()
