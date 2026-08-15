#!/usr/bin/env python3
"""✂️ **체커보드 배경에서 메모지를 따내 9조각 늘이기용 그림으로 만든다** (2026-08-15).

사용자: *"메모지 종류도 이 이미지 써."* 스티커에 이어 메모지도 손으로 그리던 것을
그림으로 갈아 끼운다. 원본 세 장(2176×1632) × 2줄 2칸 = **메모지 12개**.

## 스티커 때와 다른 어려움 두 가지

### ① 배경이 투명이 아니라 **체커보드가 그려져 있다**
`RGB` 모드로 저장돼 있어 투명 정보가 없다. 눈에는 투명해 보이지만 실제로는
**밝은 회색 두 가지가 27px 칸으로 번갈아** 칠해져 있다.

🚨 색으로는 못 가른다 — 메모지 중에 **흰 카드·크림 종이**가 있어서 배경 회색과
   거의 같다. 대신 **결**이 다르다:

| | 국부 표준편차 |
|---|---|
| 체커보드 배경 | **6.2** |
| 흰 점선 카드 안쪽 | 1.0 |
| 크림 꼬리표 안쪽 | 1.9 |

→ **얼룩덜룩한 정도**로 가른다. 창은 체커 칸 두 개를 덮을 만큼 넓어야 한다
  (한 칸 안에만 들어가면 배경도 표준편차 0이 되어 이 방법이 통째로 헛돈다).

### ② 메모지는 **늘어나야 한다**
스티커는 지름 하나로 그리면 끝이지만, 메모지는 글 길이에 따라 폭이 제각각이다.
그림을 통째로 늘이면 모서리·물결·찢은 자국이 다 뭉개진다.

→ **9조각(nine-patch)** 으로 그린다: 네 귀퉁이는 그대로, 변은 한 방향으로만,
  가운데만 양방향으로 늘인다. 늘여도 되는 띠를 **자동으로 찾는다** —
  세로줄끼리 얼마나 다른지를 재서 **가장 밋밋한 구간**을 고른다
  (꼬리표의 뾰족한 왼쪽, 배너의 제비꼬리를 저절로 피한다).

## 🎚️ 테두리만 그리는 그림도 같이 만든다

사용자: *"투명도 조절하게 해서 0은 테두리만 나오게."*
그래서 메모지마다 **두 장**을 만든다 — 속까지 다 든 `pp_*.webp` 와
가장자리 띠만 남긴 `pp_*_line.webp`. 앱은 속을 슬라이더 값만큼 흐리게 깔고
**테두리는 늘 또렷하게** 얹는다. 슬라이더가 0이면 테두리만 남는다.

## 📄 출처
사용자가 디자인 AI 로 뽑은 그림 (스티커와 같다). 원본은 `art/메모지-원본-*.png`.
**다시 뽑아 덮고 이것만 돌리면** 12개가 통째로 갈린다.

돌리는 법:  python3 memozzang/tools/메모지-따내기.py
"""
import os

import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ART = os.path.join(HERE, "..", "art")
RES = os.path.join(HERE, "..", "project", "app", "src", "main", "res", "drawable-nodpi")
GEN = os.path.join(HERE, "..", "project", "app", "src", "main", "java",
                   "com", "pyoseongo", "memozzang", "PaperArt.kt")
SHEET = os.path.join(HERE, "..", "시안-그림", "따낸-메모지.png")

OUT_W = 420           # 늘여 쓸 것이라 원본만큼 클 필요가 없다. 가로로 넉넉히
CHECK = 27            # 체커 한 칸(px) — 원본에서 잰 값
STD_CUT = 3.5         # 이 위면 체커보드(6.2), 아래면 종이(1~2)

# (원본 파일, [왼위, 오른위, 왼아래, 오른아래]) — 화면에 보이는 차례 그대로
SHEETS = [
    ("메모지-원본-1.png", ["memo", "talk", "torn", "pill"]),
    ("메모지-원본-2.png", ["tag", "dash", "fold", "bubble"]),
    ("메모지-원본-3.png", ["wave", "thought", "gold", "banner"]),
]

# 🚨 **이름이 어긋난 적이 있다** (2026-08-15). 받은 파일 이름의 번호가 올린 차례라고
#    믿고 1·3 을 뒤바꿔 적었더니, 앱에서 **"알약"을 골랐는데 빨간 배너가 떴다.**
#    코드도 파일도 다 멀쩡해 보여서 폰 화면을 보고서야 알았다.
#    → 이제 **색으로 확인한다.** 메모지마다 대표색이 뚜렷이 다르므로,
#      따낸 그림의 평균색이 아래와 멀면 그 자리에서 멈춘다.
#      (사람이 눈으로 보기 전에 기계가 잡는다 — 이 프로젝트의 검수 고리 규칙이다.)
EXPECT = {
    "memo": (245, 236, 221), "talk": (252, 225, 212), "torn": (253, 230, 173),
    "pill": (221, 197, 229), "tag": (248, 240, 227), "dash": (247, 247, 247),
    "fold": (231, 225, 209), "bubble": (246, 246, 246), "wave": (205, 207, 170),
    "thought": (251, 231, 208), "gold": (247, 234, 211), "banner": (157, 22, 29),
}
COLOR_TOL = 42          # 따내며 가장자리가 섞여 조금 달라진다. 이 정도면 갈래는 안 헷갈린다


def local_std(gray, win):
    """창 안의 표준편차. 적분영상으로 한 번에 — 픽셀마다 도는 것보다 훨씬 빠르다."""
    g = gray.astype(np.float64)
    s1 = np.pad(g, ((1, 0), (1, 0))).cumsum(0).cumsum(1)
    s2 = np.pad(g * g, ((1, 0), (1, 0))).cumsum(0).cumsum(1)
    h, w = g.shape
    r = win // 2
    ys = np.clip(np.arange(h) - r, 0, h); ye = np.clip(np.arange(h) + r + 1, 0, h)
    xs = np.clip(np.arange(w) - r, 0, w); xe = np.clip(np.arange(w) + r + 1, 0, w)
    def box(s):
        return (s[ye][:, xe] - s[ys][:, xe] - s[ye][:, xs] + s[ys][:, xs])
    n = (ye - ys)[:, None] * (xe - xs)[None, :]
    m = box(s1) / n
    return np.sqrt(np.maximum(box(s2) / n - m * m, 0))


def flood_from_border(passable):
    """가장자리에서 물을 부어 닿는 곳만 배경으로 본다.

    🚨 표준편차만으로는 모자란다 — 종이 **안쪽**에도 결이 거친 데가 있을 수 있다.
       배경은 반드시 판 가장자리와 이어져 있으므로, 거기서 출발해 닿는 곳만 지운다.
    """
    h, w = passable.shape
    out = np.zeros((h, w), bool)
    stack = []
    for x in range(w):
        for y in (0, h - 1):
            if passable[y, x]: stack.append((y, x)); out[y, x] = True
    for y in range(h):
        for x in (0, w - 1):
            if passable[y, x]: stack.append((y, x)); out[y, x] = True
    while stack:
        y, x = stack.pop()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and passable[ny, nx] and not out[ny, nx]:
                out[ny, nx] = True
                stack.append((ny, nx))
    return out


def drop_specks(a, min_frac):
    """작은 부스러기를 버린다 — 옆 칸에서 넘어온 조각·그림자 파편.

    🚨 **가장 큰 덩어리 하나만 남기면 안 된다** (스티커 때는 그렇게 했다).
       생각풍선은 **방울 셋이 따로 떨어져** 있는 것이 모양의 핵심이라,
       하나만 남기면 방울이 통째로 사라진다.
       → 크기로 거른다: 칸 넓이의 [min_frac] 보다 작은 덩어리만 버린다.
    """
    h, w = a.shape
    mask = a > 0.5
    seen = np.zeros((h, w), bool)
    keep = np.zeros((h, w), bool)
    need = h * w * min_frac
    ys, xs = np.nonzero(mask)
    for sy, sx in zip(ys[::5], xs[::5]):
        if seen[sy, sx]:
            continue
        stack, cur = [(sy, sx)], []
        seen[sy, sx] = True
        while stack:
            y, x = stack.pop()
            cur.append((y, x))
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                ny, nx = y + dy, x + dx
                if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not seen[ny, nx]:
                    seen[ny, nx] = True
                    stack.append((ny, nx))
        if len(cur) < need:
            continue
        idx = np.array(cur)
        # 🚨 **얇고 긴 조각은 그림이 아니다** (2026-08-15 사용자가 폰에서 잡아 줌 —
        #    생각풍선 옆에 **세로 자국 하나**가 떠 있었다). 따내며 생긴 흠집이다.
        #    진짜 모양(방울까지)은 어느 쪽으로도 이렇게까지 납작하지 않다.
        hh = int(idx[:, 0].max() - idx[:, 0].min()) + 1
        ww = int(idx[:, 1].max() - idx[:, 1].min()) + 1
        if max(hh, ww) / max(1, min(hh, ww)) > 7:
            continue
        keep[idx[:, 0], idx[:, 1]] = True
    return np.where(keep, a, 0.0)


def make_outline(img):
    """🖊️ **테두리를 새로 긋는다** — 원본 가장자리를 그대로 따지 않는다.

    🚨 2026-08-15 사용자가 폰에서: *"테두리를 깔끔히 따던 새로 그리던 해야지.
       내가 준 거 너무 그대로 쓰려고 하면 어떻게."* 맞는 말이었다.

    처음에는 알파에서 **안쪽을 깎아 낸 띠**를 그대로 테두리로 썼다. 그러면
    따내며 생긴 **오돌토돌한 자국이 고스란히 선이 된다** — 말풍선 테가 톱니처럼
    보이고, 점선 카드 아랫변이 너덜너덜해졌다. 원본 그림 탓이 아니라
    **따내는 방식 탓**이다.

    → 이제 두 걸음으로 간다:
      ① 실루엣을 **매끈하게 다듬는다** (중간값 → 흐림 → 다시 자르기).
         픽셀 하나짜리 삐죽함이 여기서 다 없어진다.
      ② 그 매끈한 실루엣의 둘레를 **고른 굵기로** 긋는다.
         색은 원본 가장자리에서 뽑은 **대표색 하나** — 금테는 금색, 배너는 빨강으로
         남으면서 선은 고르다.
    """
    a = np.asarray(img)[..., 3]
    rgb = np.asarray(img)[..., :3].astype(int)

    # ① 매끈하게 — 중간값이 삐죽함을 먹고, 흐림이 계단을 없앤다
    m = Image.fromarray((a > 110).astype(np.uint8) * 255, "L")
    m = m.filter(ImageFilter.MedianFilter(7))
    m = m.filter(ImageFilter.GaussianBlur(1.6))
    sm = (np.asarray(m) > 128)

    # ② 그 둘레를 고른 굵기로 — 밖으로 1, 안으로 2 (선이 안쪽에 얹히게)
    mi = Image.fromarray(sm.astype(np.uint8) * 255, "L")
    outer = np.asarray(mi.filter(ImageFilter.MaxFilter(3))) > 128
    inner = np.asarray(mi.filter(ImageFilter.MinFilter(5))) > 128
    ring = outer & ~inner

    # 색 — 원본 가장자리 띠에서 **가장 진한 쪽**을 골라 하나로 쓴다.
    #     평균을 쓰면 배경과 섞여 뿌예진다. 테는 원래 진한 것이 맞다.
    edge = sm & ~inner
    if edge.sum() > 50:
        px = rgb[edge]
        lum = px.sum(1)
        col = px[lum <= np.percentile(lum, 35)].mean(0).round().astype(int)
    else:
        col = np.array([120, 120, 120])

    out = np.zeros((*a.shape, 4), np.uint8)
    out[..., 0], out[..., 1], out[..., 2] = col[0], col[1], col[2]
    # 가장자리를 살짝 부드럽게 — 딱 자르면 톱니가 보인다
    ra = Image.fromarray((ring * 255).astype(np.uint8), "L")
    out[..., 3] = np.asarray(ra.filter(ImageFilter.GaussianBlur(0.6)))
    return out


def stretch_band(arr, frac=0.22):
    """늘여도 되는 띠를 찾는다 — **가장 밋밋한 구간**.

    이웃한 줄끼리 얼마나 다른지를 더해, 그 합이 가장 작은 구간을 고른다.
    꼬리표의 뾰족한 왼쪽 끝이나 배너의 제비꼬리처럼 **모양이 사는 자리**는
    줄마다 값이 확 달라서 저절로 피해진다.

    @return (시작, 끝) 비율 0~1
    """
    n = arr.shape[0]
    diff = np.abs(np.diff(arr.astype(float), axis=0)).sum(axis=tuple(range(1, arr.ndim)))
    win = max(4, int(n * frac))
    csum = np.concatenate([[0], np.cumsum(diff)])
    best, best_v = 0, None
    # 양 끝 12% 는 후보에서 뺀다 — 귀퉁이는 늘이면 안 된다
    lo, hi = int(n * 0.12), n - int(n * 0.12) - win
    for s in range(max(lo, 0), max(hi, lo + 1)):
        v = csum[min(s + win, len(csum) - 1)] - csum[s]
        if best_v is None or v < best_v:
            best_v, best = v, s
    return best / n, min(best + win, n) / n


def main():
    os.makedirs(RES, exist_ok=True)
    os.makedirs(os.path.dirname(SHEET), exist_ok=True)
    made, table = [], []

    for fname, names in SHEETS:
        im = Image.open(os.path.join(ART, fname)).convert("RGB")
        rgb = np.asarray(im).astype(int)
        gray = np.asarray(im.convert("L")).astype(float)

        # ① 체커보드 가려내기 — 밝고·무채색이며·얼룩덜룩한 곳
        light = (gray > 232) & ((rgb.max(-1) - rgb.min(-1)) < 10)
        rough = local_std(gray, CHECK * 2 + 1) > STD_CUT
        bg = flood_from_border(light & rough)

        H, W = gray.shape
        ch, cw = H // 2, W // 2
        for i, name in enumerate(names):
            r, c = i // 2, i % 2
            y0, x0 = r * ch, c * cw
            sub_bg = bg[y0:y0 + ch, x0:x0 + cw]
            sub_px = rgb[y0:y0 + ch, x0:x0 + cw]

            a = (~sub_bg).astype(np.float32)
            a = drop_specks(a, min_frac=0.004)
            # 그림자를 걷어 낸다 — 종이 둘레의 옅은 회색 띠다. 어두운 배경 위에
            # 놓이는 앱이라 남겨 두면 **허연 후광**이 된다. 안으로 조금 깎는다.
            am = Image.fromarray((a * 255).astype(np.uint8), "L")
            am = am.filter(ImageFilter.MinFilter(9))      # 안으로 4px
            am = am.filter(ImageFilter.GaussianBlur(1.2))  # 톱니 없애기
            a = np.asarray(am).astype(np.float32) / 255.0

            ys, xs = np.nonzero(a > 0.3)
            if len(ys) == 0:
                print(f"⚠️ {name}: 아무것도 못 찾았다"); continue
            t, b, l, rr = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
            cut_a, cut_p = a[t:b, l:rr], sub_px[t:b, l:rr]

            img = Image.fromarray(
                np.dstack([cut_p, cut_a * 255]).astype(np.uint8), "RGBA")
            out_h = max(24, int(OUT_W * img.height / img.width))
            img = img.resize((OUT_W, out_h), Image.LANCZOS)

            # ② 늘여도 되는 띠 찾기 (줄인 그림 기준 — 앱이 쓰는 것이 이것이다)
            arr = np.asarray(img).astype(int)
            ry0, ry1 = stretch_band(arr)                     # 세로
            rx0, rx1 = stretch_band(arr.transpose(1, 0, 2))  # 가로

            f = os.path.join(RES, f"pp_{name}.webp")
            img.save(f, "WEBP", quality=90, method=6)

            # ③ 테두리만 남긴 그림 — 슬라이더 0 일 때 쓴다
            line = make_outline(img)
            fl = os.path.join(RES, f"pp_{name}_line.webp")
            Image.fromarray(line, "RGBA").save(fl, "WEBP", quality=90, method=6)

            # 🎨 색 확인 — 이름이 엉뚱한 그림에 붙지 않았는지 그 자리에서 본다
            arr2 = np.asarray(img).astype(int)
            solid = arr2[..., 3] > 200
            got = tuple(arr2[..., :3][solid].mean(0).round().astype(int)) if solid.any() else (0, 0, 0)
            want = EXPECT.get(name)
            if want:
                dist = sum((a - b) ** 2 for a, b in zip(got, want)) ** 0.5
                if dist > COLOR_TOL:
                    raise SystemExit(
                        f"\n🚨 {name}: 색이 다르다 — 이름이 엉뚱한 그림에 붙었을 수 있다.\n"
                        f"   바란 색 {want} · 실제 {got} (거리 {dist:.0f} > {COLOR_TOL})\n"
                        f"   원본 파일의 차례(SHEETS)를 확인할 것. 2026-08-15 에 1·3 이 뒤바뀌어 있었다.")

            size = os.path.getsize(f) + os.path.getsize(fl)
            made.append((name, img, Image.fromarray(line, "RGBA")))
            table.append((name, rx0, rx1, ry0, ry1))
            print(f"  따냄: pp_{name}  {OUT_W}×{out_h} · 늘일 띠 "
                  f"가로 {rx0:.2f}~{rx1:.2f} 세로 {ry0:.2f}~{ry1:.2f} · {size // 1024}KB")

    # ④ 늘일 띠를 코틀린 표로 뽑아 둔다 — 손으로 옮겨 적으면 언젠가 어긋난다
    with open(GEN, "w", encoding="utf-8") as fp:
        fp.write("package com.pyoseongo.memozzang\n\n")
        fp.write("/**\n * 🖨️ **이 파일은 도구가 만든다 — 손으로 고치지 말 것.**\n *\n")
        fp.write(" * `tools/메모지-따내기.py` 가 원본 그림을 보고 **늘여도 되는 띠**를\n")
        fp.write(" * 자동으로 재어 적는다. 그림을 갈면 도구를 다시 돌릴 것.\n *\n")
        fp.write(" * 값은 0~1 비율이다 (가로 시작·끝, 세로 시작·끝).\n")
        fp.write(" * 이 띠 **밖은 안 늘어난다** — 귀퉁이·물결·찢은 자국이 그대로 산다.\n */\n")
        fp.write("object PaperArt {\n")
        fp.write("    /** 이름 → (가로시작, 가로끝, 세로시작, 세로끝) */\n")
        fp.write("    val band: Map<String, FloatArray> = mapOf(\n")
        for name, a1, a2, b1, b2 in table:
            fp.write(f'        "{name}" to floatArrayOf({a1:.3f}f, {a2:.3f}f, '
                     f'{b1:.3f}f, {b2:.3f}f),\n')
        fp.write("    )\n}\n")

    # ⑤ 확인용 — 어두운 바탕·밝은 바탕 둘 다. 그림자 자국은 밝은 데서만 보인다
    cw2, rh = 460, 210
    sheet = Image.new("RGBA", (cw2 * 2 + 30, rh * len(made) // 2 + 30), (24, 30, 42, 255))
    half = Image.new("RGBA", (cw2, sheet.height), (238, 240, 246, 255))
    sheet.paste(half, (cw2 + 30, 0))
    for i, (name, full, line) in enumerate(made):
        y = 15 + (i // 2) * rh + (i % 2) * 0
        y = 15 + i * (rh // 2)
        th = min(90, full.height)
        tw = int(full.width * th / full.height)
        sheet.alpha_composite(full.resize((tw, th), Image.LANCZOS), (15, y))
        sheet.alpha_composite(line.resize((tw, th), Image.LANCZOS), (cw2 + 45, y))
    sheet.save(SHEET)
    print(f"\n확인용 그림: {SHEET}  (왼쪽=속까지 · 오른쪽=테두리만)")
    print(f"만든 코틀린 표: {GEN}")
    print("📄 출처: 사용자가 디자인 AI 로 뽑은 그림 (2026-08-15).")


if __name__ == "__main__":
    main()
