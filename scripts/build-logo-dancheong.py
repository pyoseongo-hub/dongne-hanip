#!/usr/bin/env python3
"""K Food 단청 로고 — 전통 단청 문양·안료색으로 새로 설계한 6종."""
import os, math

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
                   "docs", "logo-dancheong")

# ---------------------------------------------------------------- 단청 안료 팔레트
MUK   = "#241F1C"   # 먹      — 윤곽선
BAEK  = "#F6F1E7"   # 백      — 분(粉), 여백·테두리
HWANG = "#E0AE3A"   # 황      — 노랑
JANG  = "#D65A34"   # 장단    — 주홍
SEOK  = "#9E3B33"   # 석간주  — 산화철 적갈
HAYEOP= "#2E5B48"   # 하엽    — 짙은 연잎녹
NOEROK= "#6E8C74"   # 뇌록    — 회녹, 단청의 바탕색
SAMCH = "#6E9FC4"   # 삼청    — 옅은 하늘
YANGCH= "#28527A"   # 양청    — 짙은 청


# ---------------------------------------------------------------- 워드마크 (현판체)
def hyeonpan(color, w=18, cap=100):
    """현판(懸板)체 'Kfood' — 굵기가 일정하고 끝을 곧게 자른 각진 글자.
    베이스라인 y=0, 캡하이트 100. (color, w) → (svg, width)"""
    e = w - 18
    fx  = 96  + e * 1.1
    ox1 = 172 + e * 2.4
    ox2 = 250 + e * 3.8
    dx  = 328 + e * 5.2
    s = (f'fill="none" stroke="{color}" stroke-width="{w}"'
         f' stroke-linecap="butt" stroke-linejoin="miter"')
    p = [f'<g transform="translate({w/2},0) scale({cap/100:.4f})"><g {s}>']
    a = p.append
    # K — 곧은 기둥 + 두 사선
    a('<path d="M0,-100 L0,0"/>')
    a(f'<path d="M{w*0.42:.1f},-42 L54,-100"/>')
    a(f'<path d="M{w*0.42:.1f},-42 L58,0"/>')
    # f — 각진 갈고리 + 가로대
    a(f'<path transform="translate({fx:.1f},0)" d="M30,-100 L8,-100 L0,-92 L0,0"/>')
    a(f'<path transform="translate({fx:.1f},0)" d="M-14,-58 L30,-58"/>')
    # o o — 모서리를 굴린 사각 고리
    for tx in (ox1, ox2):
        a(f'<rect x="{tx-33:.1f}" y="-66" width="66" height="66" rx="21"/>')
    # d — 사각 고리 + 곧은 기둥
    a(f'<rect x="{dx-33:.1f}" y="-66" width="66" height="66" rx="21"/>')
    a(f'<path d="M{dx+33:.1f},-104 L{dx+33:.1f},0"/>')
    a('</g></g>')
    return "".join(p), (dx + 33 + w) * cap / 100.0


def place(mark, width, cx, baseline):
    return f'<g transform="translate({cx - width/2:.1f},{baseline})">{mark}</g>'


# ---------------------------------------------------------------- 단청 부재
def whi(x0, H, bands, direction=1, depth=30):
    """휘(暉) — 겹겹이 포개진 꺾쇠 색띠. 단청 부재 끝을 감싸는 그 무늬.
    bands=[(색, 두께)] · 반환 (svg, 끝 x)"""
    out, x = [], x0
    d = depth * direction
    for color, wd in bands:
        wdx = wd * direction
        out.append(f'<path fill="{color}" d="M{x:.1f},{-H} L{x+d:.1f},0 L{x:.1f},{H}'
                   f' L{x+wdx:.1f},{H} L{x+wdx+d:.1f},0 L{x+wdx:.1f},{-H} Z"/>')
        x += wdx
    return "".join(out), x


def yeonhwa(cx, cy, r, outer=JANG, inner=HWANG, core=BAEK, n=8, line=MUK, lw=3):
    """연화문(蓮花紋) — 겹꽃잎 연꽃."""
    o = [f'<g transform="translate({cx},{cy})">']
    a = o.append
    step = 360.0 / n
    for i in range(n):                                    # 바깥 꽃잎
        a(f'<path transform="rotate({i*step + step/2:.2f})" fill="{outer}"'
          f' stroke="{line}" stroke-width="{lw}" stroke-linejoin="round"'
          f' d="M0,{-r*0.30:.1f} C{-r*0.38:.1f},{-r*0.52:.1f} {-r*0.34:.1f},{-r*0.90:.1f}'
          f' 0,{-r:.1f} C{r*0.34:.1f},{-r*0.90:.1f} {r*0.38:.1f},{-r*0.52:.1f}'
          f' 0,{-r*0.30:.1f} Z"/>')
    for i in range(n):                                    # 안쪽 꽃잎
        a(f'<path transform="rotate({i*step:.2f})" fill="{inner}"'
          f' stroke="{line}" stroke-width="{lw}" stroke-linejoin="round"'
          f' d="M0,{-r*0.14:.1f} C{-r*0.30:.1f},{-r*0.34:.1f} {-r*0.28:.1f},{-r*0.66:.1f}'
          f' 0,{-r*0.80:.1f} C{r*0.28:.1f},{-r*0.66:.1f} {r*0.30:.1f},{-r*0.34:.1f}'
          f' 0,{-r*0.14:.1f} Z"/>')
    a(f'<circle r="{r*0.26:.1f}" fill="{core}" stroke="{line}" stroke-width="{lw}"/>')
    for i in range(6):                                    # 씨방 점
        ang = math.radians(i * 60)
        a(f'<circle cx="{math.cos(ang)*r*0.13:.1f}" cy="{math.sin(ang)*r*0.13:.1f}"'
          f' r="{r*0.045:.1f}" fill="{line}"/>')
    a('</g>')
    return "".join(o)


def nokhwa(cx, cy, h, color=HAYEOP, line=MUK, lw=3, flip=1):
    """녹화(綠花) — 휘와 연화 사이에 끼는 녹색 잎 문양."""
    return (f'<g transform="translate({cx},{cy}) scale({flip},1)">'
            f'<path fill="{color}" stroke="{line}" stroke-width="{lw}"'
            f' stroke-linejoin="round" d="M0,{-h} C{h*0.9},{-h*0.72} {h*1.05},{-h*0.26}'
            f' {h*0.62},0 C{h*1.05},{h*0.26} {h*0.9},{h*0.72} 0,{h}'
            f' C{-h*0.16},{h*0.5} {-h*0.16},{-h*0.5} 0,{-h} Z"/></g>')


def unmun(color=SAMCH, line=MUK, lw=3.5):
    """운문(雲紋) — 단청 구름. 원점에서 위로 뻗는 소용돌이 구름 한 덩이."""
    return (f'<path fill="{color}" stroke="{line}" stroke-width="{lw}"'
            f' stroke-linejoin="round" d="M0,0 C22,-3 42,-15 52,-36'
            f' C62,-57 56,-80 36,-86 C20,-91 4,-81 6,-65 C8,-52 22,-46 31,-53'
            f' C38,-58 37,-69 29,-71 C41,-68 46,-54 40,-40'
            f' C32,-22 16,-11 -3,-8 Z"/>')


def yeouidu(cx, cy, s, color=JANG, line=MUK, lw=3.5):
    """여의두(如意頭) — 구름·영지 모양의 머리 장식."""
    return (f'<path transform="translate({cx},{cy}) scale({s})" fill="{color}"'
            f' stroke="{line}" stroke-width="{lw/s:.2f}" stroke-linejoin="round"'
            f' d="M0,34 C-16,23 -34,11 -34,-6 C-34,-21 -22,-29 -12,-22'
            f' C-15,-35 -7,-42 0,-42 C7,-42 15,-35 12,-22'
            f' C22,-29 34,-21 34,-6 C34,11 16,23 0,34 Z"/>')


def banyeonhwa(cx, cy, r, outer=JANG, inner=HWANG, base=BAEK, line=MUK, lw=3.5):
    """반연화(半蓮花) — 바닥에서 부채꼴로 피어오르는 반쪽 연꽃. 궁창·아치 장식."""
    o = [f'<g transform="translate({cx},{cy})">']
    for ang in (-74, -37, 0, 37, 74):
        o.append(f'<path transform="rotate({ang})" fill="{outer}" stroke="{line}"'
                 f' stroke-width="{lw}" stroke-linejoin="round"'
                 f' d="M0,0 C{-r*0.34:.1f},{-r*0.34:.1f} {-r*0.30:.1f},{-r*0.80:.1f}'
                 f' 0,{-r:.1f} C{r*0.30:.1f},{-r*0.80:.1f} {r*0.34:.1f},{-r*0.34:.1f}'
                 f' 0,0 Z"/>')
    for ang in (-55, -18, 18, 55):
        o.append(f'<path transform="rotate({ang})" fill="{inner}" stroke="{line}"'
                 f' stroke-width="{lw}" stroke-linejoin="round"'
                 f' d="M0,0 C{-r*0.24:.1f},{-r*0.26:.1f} {-r*0.22:.1f},{-r*0.54:.1f}'
                 f' 0,{-r*0.68:.1f} C{r*0.22:.1f},{-r*0.54:.1f} {r*0.24:.1f},{-r*0.26:.1f}'
                 f' 0,0 Z"/>')
    o.append(f'<path fill="{base}" stroke="{line}" stroke-width="{lw}"'
             f' d="M{-r*0.42:.1f},0 A{r*0.42:.1f},{r*0.42:.1f} 0 0 1 {r*0.42:.1f},0 Z"/>')
    o.append('</g>')
    return "".join(o)


def samtaegeuk(cx, cy, R, cols=(JANG, YANGCH, HWANG), line=MUK, lw=3.5, rot=-90):
    """삼태극(三太極) — 천·지·인 세 갈래 소용돌이."""
    o = [f'<g transform="translate({cx},{cy}) rotate({rot})">']
    r = R / 2.0
    for i, c in enumerate(cols):
        a0 = math.radians(i * 120)
        a1 = math.radians(i * 120 + 120)
        p0 = (math.cos(a0) * R, math.sin(a0) * R)
        p1 = (math.cos(a1) * R, math.sin(a1) * R)
        o.append(f'<path fill="{c}" d="M0,0 A{r},{r} 0 0 1 {p0[0]:.2f},{p0[1]:.2f}'
                 f' A{R},{R} 0 0 1 {p1[0]:.2f},{p1[1]:.2f}'
                 f' A{r},{r} 0 0 0 0,0 Z"/>')
    o.append(f'<circle r="{R}" fill="none" stroke="{line}" stroke-width="{lw}"/>')
    o.append('</g>')
    return "".join(o)


def gukhwa(cx, cy, r, n=12, petal=JANG, core=HWANG, line=MUK, lw=2.6):
    """국화문(菊花紋) — 가는 꽃잎이 촘촘한 국화."""
    o = [f'<g transform="translate({cx},{cy})">']
    for i in range(n):
        o.append(f'<ellipse transform="rotate({i*360/n:.2f}) translate(0,{-r*0.62:.1f})"'
                 f' rx="{r*0.16:.1f}" ry="{r*0.38:.1f}" fill="{petal}"'
                 f' stroke="{line}" stroke-width="{lw}"/>')
    o.append(f'<circle r="{r*0.26:.1f}" fill="{core}" stroke="{line}" stroke-width="{lw}"/>')
    o.append('</g>')
    return "".join(o)


# ================================================================ ① 머리초 띠
def d1():
    """단청 머리초(부재 끝 문양)를 그대로 옮긴 가로 띠 + 현판체 워드마크."""
    H = 42
    p = ['<g transform="translate(240,124)">']
    a = p.append
    a(f'<rect x="-220" y="{-H}" width="440" height="{H*2}" fill="{NOEROK}"/>')
    bands = [(BAEK, 10), (HWANG, 14), (JANG, 16), (SEOK, 18), (HAYEOP, 14)]
    for sgn in (-1, 1):
        # 휘 — 띠 끝에서 안쪽(-sgn 방향이 아니라 +안쪽)으로 겹겹이
        svg, end = whi(sgn * 220, H, bands, direction=-sgn, depth=34)
        a(svg)
        a(f'<path d="M{end:.0f},{-H} L{end - sgn*34:.0f},0 L{end:.0f},{H}" fill="none"'
          f' stroke="{MUK}" stroke-width="4.5" stroke-linejoin="round"/>')
        # 녹화 — 휘와 연화 사이의 녹색 잎
        a(nokhwa(sgn * 118, 0, 34, flip=-sgn))
        a(f'<path d="M{sgn*84},{-H} L{sgn*84},{H}" stroke="{MUK}" stroke-width="4"/>')
        a(f'<circle cx="{sgn*68}" cy="0" r="7" fill="{HWANG}" stroke="{MUK}"'
          f' stroke-width="3"/>')
    a(yeonhwa(0, 0, 38))
    a(f'<rect x="-220" y="{-H}" width="440" height="{H*2}" fill="none"'
      f' stroke="{MUK}" stroke-width="5"/>')
    a('</g>')
    wm, w = hyeonpan(MUK, 18, cap=90)
    a(place(wm, w, 240, 302))
    return 'viewBox="0 0 480 342"', "".join(p)


# ================================================================ ② 휘 타일 K
def d2():
    """휘 색띠로 채운 타일 위에 K를 얹은 모노그램 — 파비콘·앱아이콘용."""
    S = 128
    p = ['<g transform="translate(240,168)">']
    a = p.append
    a(f'<clipPath id="tile"><rect x="{-S}" y="{-S}" width="{S*2}" height="{S*2}"'
      f' rx="46"/></clipPath>')
    a('<g clip-path="url(#tile)">')
    a(f'<rect x="{-S}" y="{-S}" width="{S*2}" height="{S*2}" fill="{NOEROK}"/>')
    bands = [(HAYEOP, 20), (SEOK, 22), (JANG, 22), (HWANG, 18), (BAEK, 14)]
    for sgn in (-1, 1):
        svg, _ = whi(sgn * (S + 6), S + 40, bands, direction=-sgn, depth=38)
        a(svg)
    a('</g>')
    a(f'<rect x="{-S}" y="{-S}" width="{S*2}" height="{S*2}" rx="46" fill="none"'
      f' stroke="{MUK}" stroke-width="7"/>')
    # 가운데 K — 백색 획에 먹 윤곽
    a(f'<g transform="translate(-34,52) scale(1.06)" fill="none" stroke-linecap="butt"'
      f' stroke-linejoin="miter">')
    for col, wd in ((MUK, 34), (BAEK, 22)):
        a(f'<g stroke="{col}" stroke-width="{wd}">'
          f'<path d="M0,-100 L0,0"/><path d="M8,-42 L54,-100"/><path d="M8,-42 L58,0"/></g>')
    a('</g>')
    a('</g>')
    wm, w = hyeonpan(MUK, 18, cap=84)
    a(place(wm, w, 240, 386))
    return 'viewBox="0 0 480 424"', "".join(p)


# ================================================================ ③ 삼태극 밥그릇
def d3():
    """단청 삼태극을 담은 밥그릇 — 한국 + 음식이 한 형태로."""
    p = ['<g transform="translate(240,180)">']
    a = p.append
    a(f'<path fill="{BAEK}" stroke="{MUK}" stroke-width="6" stroke-linejoin="round"'
      f' d="M-96,-16 C-96,52 -54,96 0,96 C54,96 96,52 96,-16 Z"/>')
    a(samtaegeuk(0, 34, 46))
    a(f'<path d="M-108,-16 L108,-16" stroke="{MUK}" stroke-width="7"'
      f' stroke-linecap="round"/>')
    a(f'<path fill="{SEOK}" stroke="{MUK}" stroke-width="5" stroke-linejoin="round"'
      f' d="M-30,94 L-34,116 L34,116 L30,94 Z"/>')
    # 김 — 단청 운문 세 갈래
    for sgn in (-1, 1):
        a(f'<g transform="translate({sgn*36},-24) scale({sgn*0.52},0.52)">'
          f'{unmun(SAMCH, MUK, 6)}</g>')
        a(f'<g transform="translate({sgn*86},-22) scale({sgn*0.34},0.34)">'
          f'{unmun(JANG, MUK, 8)}</g>')
    a('</g>')
    wm, w = hyeonpan(MUK, 18, cap=86)
    a(place(wm, w, 240, 400))
    return 'viewBox="0 0 480 440"', "".join(p)


# ================================================================ ④ 연화 전각
def d4():
    """전각 도장 안에 단청 연화문 — 정사각 아이콘."""
    S = 126
    p = ['<g transform="translate(240,168)">']
    a = p.append
    a(f'<rect x="{-S}" y="{-S}" width="{S*2}" height="{S*2}" rx="30" fill="{SEOK}"/>')
    a(f'<rect x="{-S+20}" y="{-S+20}" width="{S*2-40}" height="{S*2-40}" rx="16"'
      f' fill="{BAEK}" stroke="{MUK}" stroke-width="4"/>')
    for i in range(4):
        a(f'<g transform="rotate({45+i*90}) translate(0,-78) rotate(180)">'
          f'{yeouidu(0, 0, 0.74, HAYEOP)}</g>')
    a(yeonhwa(0, 0, 72, outer=JANG, inner=HWANG, core=BAEK, n=8, lw=3.5))
    a('</g>')
    wm, w = hyeonpan(MUK, 18, cap=84)
    a(place(wm, w, 240, 380))
    return 'viewBox="0 0 480 418"', "".join(p)


# ================================================================ ⑤ 귀갑 육각
def d5():
    """귀갑문(거북등) 육각 벌집 + 가운데 국화문."""
    def hexpath(r):
        pts = [(math.cos(math.radians(60*i - 90)) * r,
                math.sin(math.radians(60*i - 90)) * r) for i in range(6)]
        return "M" + " L".join(f"{x:.2f},{y:.2f}" for x, y in pts) + " Z"

    p = ['<g transform="translate(240,168)">']
    a = p.append
    R = 46
    a(f'<path d="{hexpath(R*2.62)}" fill="{NOEROK}" stroke="{MUK}" stroke-width="6"'
      f' stroke-linejoin="round"/>')
    dy = R * math.sqrt(3) / 2
    cells = [(0, 0, BAEK), (0, -2*dy, JANG), (0, 2*dy, JANG),
             (R*1.5, -dy, SAMCH), (R*1.5, dy, HAYEOP),
             (-R*1.5, -dy, HAYEOP), (-R*1.5, dy, SAMCH)]
    for cx, cy, col in cells:
        a(f'<g transform="translate({cx:.1f},{cy:.1f})">'
          f'<path d="{hexpath(R-4)}" fill="{col}" stroke="{MUK}" stroke-width="4"'
          f' stroke-linejoin="round"/></g>')
    for cx, cy, col in cells[1:]:
        a(f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{R*0.26:.1f}" fill="{HWANG}"'
          f' stroke="{MUK}" stroke-width="3"/>')
    a(gukhwa(0, 0, R*0.86, n=12, petal=SEOK, core=HWANG))
    a('</g>')
    wm, w = hyeonpan(MUK, 18, cap=84)
    a(place(wm, w, 240, 380))
    return 'viewBox="0 0 480 418"', "".join(p)


# ================================================================ ⑥ 운문 아치
def d6():
    """단청 구름문이 좌우로 뻗는 아치 — 가로로 넓어 앱 헤더용."""
    p = ['<g transform="translate(240,150)">']
    a = p.append
    for sgn in (-1, 1):
        for tx, sc, col in ((188, 0.66, NOEROK), (126, 0.86, YANGCH), (58, 1.06, SAMCH)):
            a(f'<g transform="translate({sgn*tx},44) scale({sgn*sc},{sc})">'
              f'{unmun(col, MUK, 4.2)}</g>')
    a(banyeonhwa(0, 44, 74))
    a(f'<path d="M-212,44 L212,44" stroke="{MUK}" stroke-width="7"'
      f' stroke-linecap="round"/>')
    a('</g>')
    wm, w = hyeonpan(MUK, 18, cap=92)
    a(place(wm, w, 240, 322))
    return 'viewBox="0 0 480 360"', "".join(p)


def palette():
    """단청 안료 9색 색표."""
    swatches = [
        (MUK, "먹", "墨", "#241F1C"), (BAEK, "백", "粉", "#F6F1E7"),
        (HWANG, "황", "黃", "#E0AE3A"), (JANG, "장단", "長丹", "#D65A34"),
        (SEOK, "석간주", "石間硃", "#9E3B33"), (HAYEOP, "하엽", "荷葉", "#2E5B48"),
        (NOEROK, "뇌록", "磊碌", "#6E8C74"), (SAMCH, "삼청", "三靑", "#6E9FC4"),
        (YANGCH, "양청", "洋靑", "#28527A"),
    ]
    p, W, H = [], 148, 150
    for i, (col, ko, hanja, hexv) in enumerate(swatches):
        x, y = 28 + (i % 3) * W, 28 + (i // 3) * H
        p.append(f'<g transform="translate({x},{y})">'
                 f'<rect width="120" height="96" rx="10" fill="{col}"'
                 f' stroke="{MUK}" stroke-width="3"/>'
                 f'<text x="0" y="118" font-family="sans-serif" font-size="17"'
                 f' font-weight="700" fill="{MUK}">{ko} <tspan font-size="13"'
                 f' font-weight="400">{hanja}</tspan></text>'
                 f'<text x="0" y="136" font-family="monospace" font-size="13"'
                 f' fill="{MUK}">{hexv}</text></g>')
    return 'viewBox="0 0 480 500"', "".join(p)


LOGOS = [
    ("d1-meoricho-band", "머리초 띠", d1),
    ("d2-whi-tile-k", "휘 타일 K", d2),
    ("d3-samtaegeuk-bowl", "삼태극 밥그릇", d3),
    ("d4-yeonhwa-seal", "연화 전각", d4),
    ("d5-gwigap-hex", "귀갑 육각", d5),
    ("d6-unmun-arch", "운문 아치", d6),
    ("palette", "단청 안료 9색", palette),
]


def main():
    os.makedirs(OUT, exist_ok=True)
    for name, title, fn in LOGOS:
        vb, body = fn()
        svg = (f'<svg xmlns="http://www.w3.org/2000/svg" {vb} role="img" '
               f'aria-label="K Food">\n<title>K Food — {title}</title>\n{body}\n</svg>\n')
        open(os.path.join(OUT, name + ".svg"), "w", encoding="utf-8").write(svg)
        print("wrote", name + ".svg", len(svg))


if __name__ == "__main__":
    main()
