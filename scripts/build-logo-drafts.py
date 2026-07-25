#!/usr/bin/env python3
"""K Food 로고 시안 6종 SVG 생성기.

  python3 scripts/build-logo-drafts.py

를 실행하면 docs/logo-drafts/*.svg 를 다시 만든다. 색·크기·자간을 바꾸고 싶으면
아래 상수를 고친 뒤 다시 실행하면 된다. (미리보기 PNG는 별도로 만든 것이라
이 스크립트가 갱신하지 않는다.)
"""
import os, math

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
                   "docs", "logo-drafts")

# ---------------------------------------------------------------- 워드마크
def didone(fill, weight=1.0):
    """하이컨트라스트 세리프 'Kfood'. 베이스라인 y=0, 캡하이트 100, 폭 ≈383."""
    T = 21 * weight          # 굵은 획
    h = 4.5 * weight         # 머리카락 획
    p = []
    a = p.append
    # --- K (tx=0)
    a(f'<rect x="0" y="-100" width="{T}" height="100"/>')
    a(f'<rect x="-7" y="-104" width="{T+14}" height="{h}"/>')
    a(f'<rect x="-7" y="{-h}" width="{T+14}" height="{h}"/>')
    a(f'<path d="M{T},-56 L66,-100 L80,-100 L{T},-44 Z"/>')                 # 얇은 위 팔
    a(f'<rect x="60" y="-104" width="28" height="{h}"/>')                   # 팔 끝 세리프
    a(f'<path d="M{T},-44 L38,-56 L88,{-h} L64,{-h} Z"/>')                  # 굵은 다리
    a(f'<rect x="58" y="{-h}" width="32" height="{h}"/>')
    # --- f (tx=124)
    g = ['<g transform="translate(124,0)">']
    g.append(f'<rect x="{-T/2}" y="-100" width="{T}" height="100"/>')
    g.append(f'<path d="M{-T/2},-92 C{-T/2},-116 4,-130 24,-130 C34,-130 41,-125 41,-117'
             f' C41,-110 36,-106 30,-106 C24,-106 20,-110 20,-116 C20,-120 22,-123 25,-124'
             f' C14,-122 {T/2},-112 {T/2},-92 Z"/>')
    g.append(f'<rect x="-26" y="-70" width="56" height="{h}"/>')
    g.append(f'<rect x="-20" y="{-h}" width="{T+19}" height="{h}"/>')
    g.append('</g>')
    a("".join(g))
    # --- o o (tx=200, 276)
    for tx in (200, 276):
        rx, ry = 34, 33
        irx, iry = rx - T, ry - h
        a(f'<path fill-rule="evenodd" transform="translate({tx},0)" d="'
          f'M{-rx},-33 A{rx},{ry} 0 1 0 {rx},-33 A{rx},{ry} 0 1 0 {-rx},-33 Z'
          f'M{-irx},-33 A{irx},{iry} 0 1 1 {irx},-33 A{irx},{iry} 0 1 1 {-irx},-33 Z"/>')
    # --- d (tx=344)
    rx, ry = 32, 33
    irx, iry = rx - T, ry - h
    g = ['<g transform="translate(344,0)">']
    g.append(f'<path fill-rule="evenodd" d="'
             f'M{-rx},-33 A{rx},{ry} 0 1 0 {rx},-33 A{rx},{ry} 0 1 0 {-rx},-33 Z'
             f'M{-irx},-33 A{irx},{iry} 0 1 1 {irx},-33 A{irx},{iry} 0 1 1 {-irx},-33 Z"/>')
    g.append(f'<rect x="{rx-T}" y="-106" width="{T}" height="106"/>')
    g.append(f'<rect x="{rx-T-14}" y="-106" width="{T+14}" height="{h}"/>')
    g.append('</g>')
    a("".join(g))
    return f'<g fill="{fill}">' + "".join(p) + "</g>", 383.0


def geometric(color, w=7, colors=None):
    """기하학 산세리프 'Kfood'. 베이스라인 y=0, 캡하이트 100.
    colors: K의 위/아래 사선을 다른 색으로 칠할 때 (upper, lower) 튜플."""
    up, low = colors if colors else (color, color)
    e = w - 7                                   # 굵어진 만큼 자간을 벌린다
    fx, ox1, ox2, dx = 84 + e*1.2, 152 + e*2.5, 224 + e*4.0, 296 + e*5.5
    hook_x, hook_y = 26 + e*0.42, -80 - e*0.28
    bar_l, bar_r = -14 - e*0.10, 26 + e*0.16
    s = f'stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="{w}"'
    p = [f'<g transform="translate({w/2},0)"><g {s}>']
    a = p.append
    # K
    a(f'<path stroke="{color}" d="M0,-100 L0,0"/>')
    a(f'<path stroke="{up}" d="M{w/2:.1f},-38 L52,-100"/>')
    a(f'<path stroke="{low}" d="M{w/2:.1f},-38 L56,0"/>')
    # f
    a(f'<g transform="translate({fx:.1f},0)">'
      f'<path stroke="{color}" d="M{hook_x:.1f},-102 C{hook_x*0.38:.1f},-102 0,-98'
      f' 0,{hook_y:.1f} L0,0"/>'
      f'<path stroke="{color}" d="M{bar_l:.1f},-62 L{bar_r:.1f},-62"/></g>')
    # o o
    for tx in (ox1, ox2):
        a(f'<circle stroke="{color}" cx="{tx:.1f}" cy="-33" r="33"/>')
    # d
    a(f'<circle stroke="{color}" cx="{dx:.1f}" cy="-33" r="33"/>')
    a(f'<path stroke="{color}" d="M{dx+33:.1f},-102 L{dx+33:.1f},0"/>')
    a('</g></g>')
    return "".join(p), dx + 33 + w


def place(wordmark, width, cx, baseline, cap):
    """워드마크(캡하이트 100 기준)를 cx 중앙, baseline 위치, 캡하이트 cap 으로 배치."""
    s = cap / 100.0
    return (f'<g transform="translate({cx - width*s/2:.1f},{baseline}) scale({s:.4f})">'
            f'{wordmark}</g>')


# ---------------------------------------------------------------- 공용 모티프
def quatrefoil(cx, cy, s, color, sw=4.5):
    """네잎 능화문 — 외곽 윤곽 + 안쪽 꽃잎 4장 + 중심점."""
    o = (f'<path d="M{cx-s},{cy-s} A{s},{s} 0 0 1 {cx+s},{cy-s}'
         f' A{s},{s} 0 0 1 {cx+s},{cy+s} A{s},{s} 0 0 1 {cx-s},{cy+s}'
         f' A{s},{s} 0 0 1 {cx-s},{cy-s} Z" fill="none" stroke="{color}" stroke-width="{sw}"/>')
    pet = []
    L = s * 1.15
    for ang in (0, 90, 180, 270):
        pet.append(f'<path transform="translate({cx},{cy}) rotate({ang})"'
                   f' d="M0,-{s*0.24:.1f} C-{s*0.34:.1f},-{s*0.5:.1f} -{s*0.36:.1f},-{L*0.72:.1f}'
                   f' 0,-{L:.1f} C{s*0.36:.1f},-{L*0.72:.1f} {s*0.34:.1f},-{s*0.5:.1f}'
                   f' 0,-{s*0.24:.1f} Z" fill="{color}"/>')
    dot = f'<circle cx="{cx}" cy="{cy}" r="{s*0.23:.1f}" fill="{color}"/>'
    return o + "".join(pet) + dot


def rosette(cx, cy, r, color, sw=4.5):
    """원 안에 작은 원 5개 — 보상화문."""
    p = [f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="{color}" stroke-width="{sw}"/>']
    rr = r * 0.30
    p.append(f'<circle cx="{cx}" cy="{cy}" r="{rr}" fill="none" stroke="{color}" stroke-width="{sw*0.8}"/>')
    for ang in (0, 90, 180, 270):
        x = cx + math.cos(math.radians(ang)) * r * 0.52
        y = cy + math.sin(math.radians(ang)) * r * 0.52
        p.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{rr:.1f}" fill="none"'
                 f' stroke="{color}" stroke-width="{sw*0.8}"/>')
    return "".join(p)


def dancheong_band(cx, cy, ink, red, green, gold, scale=1.0):
    """단청 문양 띠 — 좌우대칭, 폭 ≈ 360*scale."""
    p = [f'<g transform="translate({cx},{cy}) scale({scale})">']
    a = p.append
    # 양끝 프레임 브래킷
    for sx in (-1, 1):
        a(f'<path transform="scale({sx},1)" d="M-168,-30 L-140,-30 M-168,-30 L-168,-14'
          f' M-168,30 L-140,30 M-168,30 L-168,14" fill="none" stroke="{ink}"'
          f' stroke-width="4.5" stroke-linecap="round"/>')
    # 중앙 금색 능화문
    a(quatrefoil(0, 0, 15, gold, 4.5))
    # ±1 녹색 보상화문
    for x in (-66, 66):
        a(rosette(x, 0, 22, green, 4.5))
    # ±2 적색 능화문
    for x in (-132, 132):
        a(quatrefoil(x, 0, 15, red, 4.5))
    # 사이 구분 기둥(I자) + 점
    for x in (-99, -33, 33, 99):
        a(f'<path d="M{x},-26 L{x},26 M{x-9},-26 L{x+9},-26 M{x-9},26 L{x+9},26"'
          f' fill="none" stroke="{ink}" stroke-width="4" stroke-linecap="round"/>')
    for x, c in ((-99, green), (-33, gold), (33, gold), (99, green)):
        a(f'<circle cx="{x}" cy="0" r="5" fill="{c}"/>')
    a('</g>')
    return "".join(p)


def hanok_roof(cx, cy, ink, sw=5.5, scale=1.0, rafters=True):
    """한옥 처마 선화. cy = 처마 아랫선. 폭 ≈ 400*scale."""
    p = [f'<g transform="translate({cx},{cy}) scale({scale})" fill="none" stroke="{ink}"'
         f' stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round">']
    a = p.append
    # 용마루 위 장식
    a('<path d="M-14,-128 L14,-128 L14,-108 L-14,-108 Z"/>')
    a('<path d="M-24,-108 L24,-108"/>')
    # 바깥 지붕선 (좌우 대칭)
    a('<path d="M0,-108 C-46,-84 -114,-52 -160,-34 C-178,-27 -190,-30 -198,-42"/>')
    a('<path d="M0,-108 C46,-84 114,-52 160,-34 C178,-27 190,-30 198,-42"/>')
    # 안쪽 평행선 (기와 두께)
    a('<path d="M0,-92 C-42,-70 -108,-40 -152,-22 C-172,-14 -186,-16 -196,-28"/>')
    a('<path d="M0,-92 C42,-70 108,-40 152,-22 C172,-14 186,-16 196,-28"/>')
    # 처마 아랫선
    a('<path d="M-196,0 L196,0"/>')
    if rafters:
        for tx, sx, sy in ((36, -8, -74), (72, -14, -70), (108, -20, -64), (150, -26, -56)):
            for m in (-1, 1):
                a(f'<path d="M{m*sx*-1*0+m*abs(sx)*-1:.0f},{sy} '
                  f'C{m*(abs(sx)+14)*-1:.0f},{sy*0.7:.0f} {m*(tx*0.6+10)*-1:.0f},{sy*0.36:.0f}'
                  f' {m*tx*-1:.0f},-8" stroke-width="{sw*0.62}"/>')
        a(f'<path d="M0,-78 L0,-8" stroke-width="{sw*0.62}"/>')
    a('</g>')
    return "".join(p)


# ---------------------------------------------------------------- 시안 01
def logo01():
    ink, gold = "#222325", "#B49967"
    wm, w = didone(ink)
    p = ['<g>']
    a = p.append
    # 전각 도장
    a(f'<g transform="translate(240,92) scale(1.18)" fill="none" stroke="{gold}"'
      f' stroke-width="3.6" stroke-linecap="square">')
    a('<rect x="-30" y="-32" width="60" height="64"/>')
    a('<path d="M-18,-20 L-2,-20 L-2,-4 L-18,-4 Z M6,-20 L18,-20 M12,-20 L12,-2'
      ' M-18,6 L-18,20 M-10,6 L-10,20 M-2,6 L-2,20 M6,6 L18,6 L18,20 M6,6 L6,20"/>')
    a('</g>')
    a(hanok_roof(240, 254, ink, sw=5.5, scale=0.86))
    a(place(wm, w, 240, 408, 96))
    # 수저 + 젓가락
    a(f'<g transform="translate(240,468) scale(1.2)">')
    a(f'<ellipse cx="-66" cy="0" rx="16" ry="11.5" fill="{gold}"/>')
    a(f'<path d="M-51,-1.8 L-4,-2.6 L-4,2.6 L-51,1.8 Z" fill="{gold}"/>')
    a(f'<path d="M4,-14 L4,14" stroke="{gold}" stroke-width="2.5" stroke-linecap="round"/>')
    a(f'<path d="M16,-7 L76,-10 M16,7 L76,6" stroke="{gold}" stroke-width="3.2"'
      f' stroke-linecap="round" fill="none"/>')
    a('</g>')
    a('</g>')
    return 'viewBox="0 0 480 516"', "".join(p)


# ---------------------------------------------------------------- 시안 02
def logo02():
    br = "#9C8168"
    wm, w = didone(br, weight=0.62)
    sw = 3.2
    p = [f'<g fill="none" stroke="{br}" stroke-width="{sw}" stroke-linecap="round"'
         f' stroke-linejoin="round">']
    a = p.append
    # 걸이 끈
    a('<path d="M240,40 C222,40 214,58 214,76 C214,94 226,104 233,112 M240,40'
      ' C258,40 266,58 266,76 C266,94 254,104 247,112"/>')
    # 매듭 위 감김
    a('<path d="M231,112 L249,112 M230,118 L250,118 M231,124 L249,124"/>')
    # 도래매듭 — 네 모서리 고리 + 가운데 짜임
    a('<g transform="translate(240,180)">')
    for rot in (0, 90, 180, 270):
        a(f'<path transform="rotate({rot})" d="M-16,-40 C-30,-54 -52,-50 -52,-32'
          f' C-52,-18 -38,-14 -28,-22"/>')
        a(f'<path transform="rotate({rot})" d="M-40,-40 C-54,-40 -58,-24 -46,-16"/>')
    for d in (-24, -8, 8, 24):
        a(f'<path d="M{d},-34 L{d+34},0 L{d},34"/>')
        a(f'<path d="M{-d},-34 L{-d-34},0 L{-d},34"/>')
    a('</g>')
    # 매듭 아래 끈 + 작은 꽃
    a('<path d="M240,230 L240,254"/>')
    a('<g transform="translate(240,270)">')
    for rot in (0, 90, 180, 270):
        a(f'<path transform="rotate({rot})" d="M0,0 C-9,-6 -9,-18 0,-24'
          f' C9,-18 9,-6 0,0 Z"/>')
    a('</g>')
    a('<path d="M240,284 L240,296"/>')
    # 구슬 + 안쪽 연꽃
    a('<circle cx="240" cy="318" r="24"/>')
    a('<path d="M240,332 C230,332 224,324 224,316 C230,316 236,320 240,326'
      ' C244,320 250,316 256,316 C256,324 250,332 240,332 Z"/>')
    a('<path d="M240,326 C236,320 236,310 240,304 C244,310 244,320 240,326 Z"/>')
    # 술 머리
    a('<path d="M218,346 L262,346 L258,366 L222,366 Z"/>')
    for x in range(224, 259, 5):
        a(f'<path d="M{x},347 L{x-1},365" stroke-width="2"/>')
    # 술
    for i in range(-11, 12):
        x0 = 240 + i * 1.7
        x1 = 240 + i * 4.0
        a(f'<path d="M{x0:.1f},358 C{x0:.1f},452 {x1*0.55+240*0.45:.1f},506'
          f' {x1:.1f},544" stroke-width="1.9"/>')
    a('</g>')
    a(place(wm, w, 240, 662, 76))
    return 'viewBox="0 0 480 700"', "".join(p)


# ---------------------------------------------------------------- 시안 03
def logo03():
    br = "#916D4A"
    wm, w = geometric(br, w=6.4)
    sw = 5.2
    p = [f'<g transform="translate(240,180)" fill="none" stroke="{br}"'
         f' stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round">']
    a = p.append
    a('<rect x="-118" y="-118" width="236" height="236" rx="52"/>')
    a('<path d="M-118,-58 L118,-58 M-118,58 L118,58 M-58,-118 L-58,118 M58,-118 L58,118"/>')
    # 네 모서리: 안쪽으로 휜 호 + 대각선
    for sx in (-1, 1):
        for sy in (-1, 1):
            a(f'<g transform="scale({sx},{sy})">')
            a('<path d="M-118,-58 A60,60 0 0 0 -58,-118"/>')
            a('<path d="M-103,-103 L-58,-58"/>')
            a('</g>')
    # 가운데 꽃 — 가로 잎 2 + 세로 잎 2 (각각 이중선)
    a('<g>')
    for rot in (0, 180):                                   # 가로 잎 (넓은 타원)
        a(f'<path transform="rotate({rot})" d="M15,0 C34,-23 62,-23 80,0'
          f' C62,23 34,23 15,0 Z"/>')
        a(f'<path transform="rotate({rot})" d="M28,0 C40,-12 56,-12 67,0'
          f' C56,12 40,12 28,0 Z" stroke-width="{sw*0.78}"/>')
    for rot in (0, 180):                                   # 세로 잎 (길고 뾰족)
        a(f'<path transform="rotate({rot})" d="M0,-15 C-23,-40 -23,-72 0,-96'
          f' C23,-72 23,-40 0,-15 Z"/>')
        a(f'<path transform="rotate({rot})" d="M0,-30 C-12,-48 -12,-68 0,-83'
          f' C12,-68 12,-48 0,-30 Z" stroke-width="{sw*0.78}"/>')
    a('<circle cx="0" cy="0" r="15"/>')
    a('</g>')
    a('</g>')
    a(place(wm, w, 240, 420, 82))
    return 'viewBox="0 0 480 470"', "".join(p)


# ---------------------------------------------------------------- 시안 04
def logo04():
    GRN, BLU, RED, NVY, LGN, ORG = ("#096038", "#327EBA", "#F13C2E",
                                    "#022646", "#43A865", "#F5A623")
    WH = "#FCF9F8"
    wm, w = geometric(NVY, w=26, colors=(RED, GRN))
    p = ['<g transform="translate(240,222)">']
    a = p.append
    gap = f'stroke="{WH}" stroke-width="5" stroke-linejoin="round"'

    def ring(n, body, off=0.0):
        step = 360.0 / n
        return "".join(f'<g transform="rotate({i*step+off:.2f})">{body}</g>' for i in range(n))

    def cloud(color, R, W, H, sw=4):
        """바깥을 향한 구름문(3겹 뭉게구름)."""
        return (f'<path fill="{color}" stroke="{WH}" stroke-width="{sw}" stroke-linejoin="round"'
                f' d="M0,{-R} C{W*0.5},{-R} {W*0.86},{-R+14} {W*0.72},{-R+H*0.30}'
                f' C{W*1.15},{-R+H*0.24} {W*1.30},{-R+H*0.62} {W*0.92},{-R+H*0.80}'
                f' C{W*0.6},{-R+H} {-W*0.6},{-R+H} {-W*0.92},{-R+H*0.80}'
                f' C{-W*1.30},{-R+H*0.62} {-W*1.15},{-R+H*0.24} {-W*0.72},{-R+H*0.30}'
                f' C{-W*0.86},{-R+14} {-W*0.5},{-R} 0,{-R} Z"/>')

    # ① 바깥 스캘럽 원반 (청) — 전체 실루엣을 원형으로
    a(f'<circle fill="{BLU}" cx="0" cy="0" r="168"/>')
    a(ring(18, f'<circle fill="{BLU}" stroke="{WH}" stroke-width="4" cx="0" cy="-168" r="24"/>'))
    # ② 바깥 구름문 — 적/녹 교차 8+8
    a(ring(8, cloud(RED, 182, 38, 74), off=22.5))
    a(ring(8, cloud(GRN, 176, 40, 78)))
    # ③ 연녹 스캘럽 원반
    a(f'<circle fill="{LGN}" {gap} cx="0" cy="0" r="118"/>')
    a(ring(8, f'<circle fill="{LGN}" stroke="{WH}" stroke-width="4" cx="0" cy="-118" r="30"/>',
           off=22.5))
    # ④ 적색 구름 8
    a(ring(8, cloud(RED, 132, 30, 62)))
    # ⑤ 큰 꽃잎 — 진녹(대각) / 적(정방향)
    a(ring(4, f'<path {gap} fill="{GRN}" d="M0,-126 C-34,-96 -34,-50 0,-24'
             f' C34,-50 34,-96 0,-126 Z"/>', off=45))
    a(ring(4, f'<path {gap} fill="{RED}" d="M0,-122 C-32,-94 -32,-50 0,-26'
             f' C32,-50 32,-94 0,-122 Z"/>'))
    a(ring(4, f'<path fill="none" stroke="{ORG}" stroke-width="6" d="M0,-108'
             f' C-17,-88 -17,-56 0,-38 C17,-56 17,-88 0,-108 Z"/>'))
    # ⑥ 안쪽 청색 겹꽃 + 중심
    a(f'<circle {gap} fill="{BLU}" cx="0" cy="0" r="58"/>')
    a(ring(12, f'<circle fill="{BLU}" stroke="{WH}" stroke-width="4" cx="0" cy="-54" r="14"/>'))
    a(f'<circle fill="{NVY}" cx="0" cy="0" r="41"/>')
    a(ring(10, f'<circle fill="{NVY}" cx="0" cy="-39" r="10.5"/>'))
    a(f'<circle fill="{WH}" cx="0" cy="0" r="25"/>')
    a(f'<circle fill="{ORG}" cx="0" cy="0" r="20"/>')
    a(f'<circle fill="{RED}" cx="0" cy="0" r="12"/>')
    a('</g>')
    a(place(wm, w, 240, 516, 84))
    return 'viewBox="0 0 480 552"', "".join(p)


# ---------------------------------------------------------------- 시안 05 / 06
def logo05(with_roof=True):
    ink, red, green, gold = "#393430", "#A05B4E", "#667668", "#C1A26B"
    wm, w = didone(ink)
    p = ['<g>']
    a = p.append
    if with_roof:
        a(hanok_roof(240, 214, ink, sw=5.5, scale=0.95))
        a(dancheong_band(240, 254, ink, red, green, gold, scale=0.90))
        a(place(wm, w, 240, 424, 92))
        return 'viewBox="0 0 480 462"', "".join(p) + "</g>"
    a(dancheong_band(240, 78, ink, red, green, gold, scale=0.90))
    a(place(wm, w, 240, 248, 92))
    return 'viewBox="0 0 480 286"', "".join(p) + "</g>"


# ---------------------------------------------------------------- 출력
LOGOS = [
    ("01-hanok-seal-spoon", "기와지붕 + 전각도장 + 수저", logo01),
    ("02-norigae-tassel", "노리개 매듭", logo02),
    ("03-changsal-lattice", "창살문 아이콘", logo03),
    ("04-dancheong-medallion", "단청 메달리온", logo04),
    ("05-hanok-dancheong-band", "기와지붕 + 단청 띠", lambda: logo05(True)),
    ("06-dancheong-band-only", "단청 띠", lambda: logo05(False)),
]

def main():
    os.makedirs(OUT, exist_ok=True)
    for name, title, fn in LOGOS:
        vb, body = fn()
        svg = (f'<svg xmlns="http://www.w3.org/2000/svg" {vb} role="img" '
               f'aria-label="K Food">\n<title>K Food — {title}</title>\n{body}\n</svg>\n')
        with open(os.path.join(OUT, name + ".svg"), "w", encoding="utf-8") as f:
            f.write(svg)
        print("wrote", name + ".svg", len(svg), "bytes")

if __name__ == "__main__":
    main()
