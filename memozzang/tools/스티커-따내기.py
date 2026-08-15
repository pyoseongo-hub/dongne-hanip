#!/usr/bin/env python3
"""✂️ **초록 배경에서 스티커를 따내 앱에 넣을 그림으로 만든다** (2026-08-15).

사용자가 말랑한 3D 스티커 한 장(초록 배경, 3줄 × 4칸)을 주며 *"이거 사용해"*.
그전까지는 `Path` 로 직접 그렸는데, 아무리 굴리고 빛을 얹어도 **손으로 그린 도형**은
진짜 3D 렌더링을 못 따라간다. 사용자가 *"촌스러"* 라고 한 것이 맞았다.

## 하는 일

1. **초록을 걷어 낸다** — **배경색과의 거리**로 배경을 가른다.
   ⚠️ 초록기(G − max(R,B))로 하면 **체크와 클로버가 같이 지워진다** — 둘 다 초록이다.
2. **초록 물을 뺀다(despill)** — 가장자리에 배어든 초록끼를 눌러 준다.
   안 하면 분홍 하트에 **초록 테**가 남는다.
3. **얼룩을 버린다** — 원본에 압축 때문에 생긴 **검은 점**들이 배경에 흩어져 있다.
   칸마다 **가장 큰 덩어리 하나만** 남기고 나머지는 버린다.
4. **칸을 자동으로 찾는다** — 3×4 로 나눈 뒤, 칸 안에서 실제로 그림이 있는 곳만
   바싹 잘라 낸다. 손으로 좌표를 적으면 그림이 바뀔 때마다 다시 적어야 한다.
5. **정사각형에 가운데 맞춰** 저장한다 — 앱은 지름 하나로 그리므로,
   칸마다 비율이 다르면 어떤 것은 크고 어떤 것은 작아 보인다.

## 📄 출처 — **사용자가 디자인 AI로 만든 것** (2026-08-15 확인)

내가 먼저 물었다: 이 앱은 "쿠팡·브랜드 로고·타사 사진은 쓰지 않는다"를 지켜 왔고
스티커도 그래서 손으로 그렸었기 때문이다. 답은 *"다른 디자인 AI"* —
**남의 아이콘 세트를 가져온 것이 아니라 사용자가 직접 뽑은 그림**이다.
그러면 이 앱이 지켜 온 선(남의 것을 안 쓴다)에 걸리지 않는다.

기억해 둘 것 두 가지:
· 만든 도구의 이용약관이 **상업적 사용**을 허용하는지는 사용자가 챙긴다
  (대부분 허용하지만, 도구마다 다르고 이건 코드로 확인할 수 없는 일이다).
· AI 가 뽑은 그림은 **우리 것으로 독점하기 어렵다** — 남이 비슷한 걸 써도 막지 못한다.
  이 앱에는 문제가 안 된다. 우리가 파는 것은 스티커 그림이 아니라 **통과 메모**다.

원본은 `art/스티커-원본.png` 에 그대로 남겨 둔다 — 마음에 안 들면 **다시 뽑아
같은 자리에 덮고 이 도구만 돌리면** 된다. 그게 이 방식의 가장 큰 이점이다.

돌리는 법:  python3 memozzang/tools/스티커-따내기.py
나오는 것:  project/app/src/main/res/drawable-nodpi/st_*.webp  (+ 확인용 시안-그림/따낸-스티커.png)
"""
import os

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "..", "art", "스티커-원본.png")
RES = os.path.join(HERE, "..", "project", "app", "src", "main", "res", "drawable-nodpi")
SHEET = os.path.join(HERE, "..", "시안-그림", "따낸-스티커.png")

COLS, ROWS = 4, 3
OUT_PX = 256          # 앱에서 가장 크게 그려질 때가 약 216px (100sp · 배율 3)
PAD = 0.06            # 정사각형 안 여백 — 가장자리가 딱 붙으면 답답해 보인다

# 칸 차례 = 원본 그림의 차례. Memo.STICKER_* 이름과 맞춘다.
NAMES = [
    "heart", "star", "sparkle", "check",
    "flower", "ribbon", "paw", "clover",
    "moon", "crown", "butterfly", "heart_sparkle",
]


# 배경색 — 원본에서 잰 값 (평균 15.3, 247.1, 19.4 · 표준편차 2~7 로 아주 고르다)
BG = np.array([15, 247, 19])


def key_bg(rgb):
    """**배경색과의 거리**로 알파를 만든다. 0 = 배경, 1 = 스티커.

    🚨 **초록기(G − max(R,B))로 하면 안 된다** — 2026-08-15 에 처음 그렇게 했다가
       **체크와 클로버가 통째로 지워졌다.** 둘 다 초록이기 때문이다.
       초록 배경에서 초록 물건을 따내는 것이 바로 이 방식의 함정이다.

    다행히 배경은 **쨍한 초록**(15,247,19)이고 피사체의 초록은 **연한 파스텔**이라,
    RGB 거리로는 아주 멀다 — 체크 234, 클로버 211. 그래서 거리로 가르면 둘 다 산다.
    45 아래는 확실한 배경, 100 위는 확실한 스티커. 사이는 부드럽게 이어 준다
    (딱 잘라 내면 가장자리가 톱니처럼 된다).
    """
    d = np.sqrt(((rgb - BG) ** 2).sum(axis=-1))
    return np.clip((d - 45.0) / 55.0, 0.0, 1.0)


def despill(rgb, a):
    """가장자리에 배어든 초록끼를 눌러 준다. 안 하면 분홍 하트에 **초록 테**가 남는다.

    ⚠️ **가장자리(반투명한 띠)에서만 한다.** 안쪽까지 건드리면 클로버·체크의
       진짜 초록이 잿빛으로 죽는다 — 초록을 지우는 것이 목적이 아니라
       **배경이 배어든 자리만** 되돌리는 것이다.
    """
    out = rgb.astype(float).copy()
    edge = (a > 0.02) & (a < 0.98)              # 반투명 띠 = 배경과 섞인 자리
    g = out[..., 1]
    cap = np.maximum(out[..., 0], out[..., 2])
    over = edge & (g > cap)
    out[..., 1] = np.where(over, cap + (g - cap) * 0.25, g)
    return np.clip(out, 0, 255)


def largest_blob(mask):
    """가장 큰 덩어리 하나만 남긴다 — 배경에 흩어진 검은 점들을 버리는 방법.

    라이브러리 없이 너비 우선 탐색으로 센다 (scipy 를 안 깔려고).
    """
    h, w = mask.shape
    seen = np.zeros((h, w), dtype=bool)
    best, best_n = None, 0
    ys, xs = np.nonzero(mask)
    for sy, sx in zip(ys[::7], xs[::7]):          # 씨앗은 듬성듬성 골라도 충분하다
        if seen[sy, sx]:
            continue
        stack = [(sy, sx)]
        seen[sy, sx] = True
        cur = []
        while stack:
            y, x = stack.pop()
            cur.append((y, x))
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                ny, nx = y + dy, x + dx
                if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not seen[ny, nx]:
                    seen[ny, nx] = True
                    stack.append((ny, nx))
        if len(cur) > best_n:
            best_n, best = len(cur), cur
    keep = np.zeros((h, w), dtype=bool)
    if best:
        idx = np.array(best)
        keep[idx[:, 0], idx[:, 1]] = True
    return keep


def main():
    im = Image.open(SRC).convert("RGB")
    rgb = np.asarray(im).astype(int)
    alpha = key_bg(rgb)
    rgb = despill(rgb, alpha)

    H, W = alpha.shape
    ch, cw = H // ROWS, W // COLS
    os.makedirs(RES, exist_ok=True)
    os.makedirs(os.path.dirname(SHEET), exist_ok=True)
    made = []

    for i, name in enumerate(NAMES):
        r, c = i // COLS, i % COLS
        y0, x0 = r * ch, c * cw
        a = alpha[y0:y0 + ch, x0:x0 + cw]
        px = rgb[y0:y0 + ch, x0:x0 + cw]

        # 얼룩 버리기 — 압축 때문에 생긴 검은 점이 배경에 흩어져 있다
        keep = largest_blob(a > 0.5)
        # 덩어리 둘레도 살린다 (반투명 가장자리는 위 문턱에 안 걸린다)
        grow = keep.copy()
        for _ in range(3):
            g = grow.copy()
            g[1:, :] |= grow[:-1, :]; g[:-1, :] |= grow[1:, :]
            g[:, 1:] |= grow[:, :-1]; g[:, :-1] |= grow[:, 1:]
            grow = g
        a = np.where(grow, a, 0.0)

        # 실제로 그림이 있는 곳만 바싹 잘라 낸다
        ys, xs = np.nonzero(a > 0.15)
        if len(ys) == 0:
            print(f"⚠️ {name}: 이 칸에서 아무것도 못 찾았다 — 건너뛴다")
            continue
        t, bm, l, rt = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        cut_a = a[t:bm, l:rt]
        cut_p = px[t:bm, l:rt]

        img = Image.fromarray(
            np.dstack([cut_p, cut_a * 255]).astype(np.uint8), "RGBA")

        # 정사각형 한가운데로 — 앱은 지름 하나로 그리므로 비율이 제각각이면 안 된다
        side = max(img.width, img.height)
        box = int(side * (1 + PAD * 2))
        sq = Image.new("RGBA", (box, box), (0, 0, 0, 0))
        sq.paste(img, ((box - img.width) // 2, (box - img.height) // 2))
        sq = sq.resize((OUT_PX, OUT_PX), Image.LANCZOS)

        # webp = png 의 1/4 남짓. 알파를 그대로 담고, 안드로이드 8.0 이상은 전부 읽는다
        out = os.path.join(RES, f"st_{name}.webp")
        sq.save(out, "WEBP", quality=92, method=6)
        made.append((name, sq, os.path.getsize(out)))
        print(f"  따냄: st_{name}.webp  ({img.width}×{img.height} → "
              f"{OUT_PX}px · {os.path.getsize(out) // 1024}KB)")

    # 확인용 한 장 — 어두운 바탕과 밝은 바탕 둘 다에 놓아 본다.
    # 🚨 **밝은 바탕을 꼭 같이 볼 것.** 초록 테나 검은 얼룩은 어두운 데서는 안 보인다.
    cell, small = 150, 60
    sheet = Image.new("RGBA", (cell * len(made), cell + small + 40), (24, 30, 42, 255))
    light = Image.new("RGBA", (cell * len(made), small + 20), (238, 240, 246, 255))
    sheet.paste(light, (0, cell + 20))
    for i, (name, img, _) in enumerate(made):
        sheet.alpha_composite(img.resize((cell - 20, cell - 20), Image.LANCZOS),
                              (i * cell + 10, 10))
        sheet.alpha_composite(img.resize((small, small), Image.LANCZOS),
                              (i * cell + (cell - small) // 2, cell + 30))
    sheet.save(SHEET)
    total = sum(s for _, _, s in made)
    print(f"\n확인용 그림: {SHEET}")
    print(f"모두 {len(made)}개 · 앱에 더해지는 용량 {total // 1024}KB")
    print("📄 출처: 사용자가 디자인 AI 로 뽑은 그림 (2026-08-15 확인).")
    print("   그림을 갈고 싶으면 art/스티커-원본.png 를 덮고 이것만 다시 돌리면 된다.")


if __name__ == "__main__":
    main()
