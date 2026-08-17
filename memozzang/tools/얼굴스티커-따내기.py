#!/usr/bin/env python3
"""🐾 **체크무늬 배경에서 동물 얼굴 여섯을 따낸다** (2026-08-17).

사용자: *"추가 스티커"* — 수달·판다·샴고양이·검은고양이·골든리트리버·흰포메 얼굴.

## 🚨 이건 예전에 **세 번 진** 문제다. 이번에 이긴 이유를 적어 둔다

받은 파일은 또 **RGB**였다 — 투명을 나타내는 회색 체크무늬가 픽셀로 박혀 있다.
2026-08-16 에 같은 것을 만나 세 가지로 덤볐다가 셋 다 졌다:

| 그때 시도 | 진 이유 |
|---|---|
| 밝은 회색 = 배경 | **판다 흰 털(252)과 배경 밝은 칸(254)** 이 구별이 안 된다 |
| 체크 격자를 예측해 빼기 | 칸이 37.58 같은 소수라 조금씩 밀린다 |
| 문턱 넉넉히 + 번지기 | JPEG **압축 잡음**이 커서 문턱을 올리면 판다가 다시 뚫린다 |

**이번에는 두 가지가 달랐다.**

### ① 밝기가 아니라 **'색기'로 가른다** — 이게 핵심이다
재 봤더니 배경은 **순수한 회색**이다: 채널 차이(max−min) 평균 **0.3**, 최대 2.
그런데 가장 흰 털조차 **따뜻하다**: 흰 포메 평균 15.6, 판다 흰 털 27.1.

즉 **흰 털과 흰 배경은 밝기로는 못 가르지만 색기로는 훤히 갈린다.**
예전에 진 싸움을 계속 밝기로 하고 있었던 것이다.

### ② 파일이 PNG 라 **잡음이 없다**
지난번 JPEG 는 압축 잡음 때문에 문턱을 못 좁혔다. PNG 는 배경이 딱 두 값이다.

## 어떻게 채우나 — **테두리에서 안으로만** 본다

색기만으로 고르면 **털 속의 회색 점**까지 배경으로 잡힌다.
그래서 배경은 **화면 가장자리에서 이어진 것만**으로 한정한다 —
얼굴 안쪽에 갇힌 회색은 아무리 회색이어도 배경이 아니다.
(예전에 판다가 뚫린 것이 정확히 이 장치가 없어서였다.)

가장자리에서 네 방향(←→↑↓)으로 훑어 **막힐 때까지**를 배경으로 본다.
귀 사이처럼 파인 곳은 위쪽으로 열려 있어 ↓ 훑기가 닿는다.
사방이 막힌 곳(=진짜 구멍)만 남으므로 그게 곧 '채우기'가 된다.

## 마무리
가장자리 두 겹을 깎아 **털과 체크가 섞인 띠**를 버리고, 속살 색을 바깥으로 번지게 해
남은 오염을 덮는다. 알파는 0/255 로 자르되 **1920 → 256 으로 7.5배 줄면서
저절로 부드러워지므로** 계단이 안 보인다.

## 📄 출처
사용자가 디자인 AI 로 뽑은 그림. 원본은 `art/얼굴-*.png` 에 그대로 둔다 —
마음에 안 들면 덮고 이 도구만 다시 돌리면 된다.
⚠️ 상업적 사용이 되는지는 사용자가 챙긴다 (코드로 확인할 수 없는 일이다).

돌리는 법:  python3 memozzang/tools/얼굴스티커-따내기.py
나오는 것:  res/drawable-nodpi/st_*.webp  (+ 확인용 시안-그림/따낸-얼굴.png)
"""
import os

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ART = os.path.join(HERE, "..", "art")
OUT = os.path.join(HERE, "..", "project", "app", "src", "main", "res", "drawable-nodpi")
LOOK = os.path.join(HERE, "..", "시안-그림")

SIZE = 256          # 앞서 넣은 스티커와 같은 크기
PAD = 0.04          # 정사각형 안에서 사방에 남길 여백
GRAYNESS = 8        # 채널 차이가 이 이하면 '색이 없다'(=배경 후보)
BRIGHT = 215        # 그리고 이만큼 밝아야 한다 (체크무늬는 238~255)
SHRINK = 2          # 가장자리 몇 겹을 깎을까 (털+체크가 섞인 띠)
BLEED = 14          # 속살 색을 몇 겹까지 바깥으로 번지게 하나

JOBS = [
    ("st_otter_face", "얼굴-수달.png"),
    ("st_panda_face", "얼굴-판다.png"),
    ("st_cat_siam", "얼굴-샴고양이.png"),
    ("st_cat_black", "얼굴-검은고양이.png"),
    ("st_dog_golden", "얼굴-골든리트리버.png"),
    ("st_dog_white", "얼굴-흰강아지.png"),
]

SHIFTS = ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1))


def neighbours(mask):
    n = np.zeros(mask.shape, np.int8)
    for dy, dx in SHIFTS:
        n += np.roll(np.roll(mask, dy, 0), dx, 1)
    return n


def outside(bgcand):
    """가장자리에서 네 방향으로 훑어 **막힐 때까지**를 바깥(배경)으로 본다.

    ⚠️ 이것이 '테두리에서 이어진 것만 배경'이라는 규칙의 알맹이다.
       얼굴 안쪽에 갇힌 회색은 어느 방향에서도 안 닿으므로 그대로 남는다.
    """
    l = np.logical_and.accumulate(bgcand, axis=1)
    r = np.logical_and.accumulate(bgcand[:, ::-1], axis=1)[:, ::-1]
    t = np.logical_and.accumulate(bgcand, axis=0)
    b = np.logical_and.accumulate(bgcand[::-1], axis=0)[::-1]
    return l | r | t | b


def bleed_colour(rgb, known):
    out = rgb.astype(np.float32).copy()
    k = known.copy()
    for _ in range(BLEED):
        acc = np.zeros_like(out)
        cnt = np.zeros(k.shape, np.float32)
        for dy, dx in SHIFTS:
            acc += np.roll(np.roll(out, dy, 0), dx, 1) * np.roll(np.roll(k, dy, 0), dx, 1)[..., None]
            cnt += np.roll(np.roll(k, dy, 0), dx, 1)
        new = (~k) & (cnt > 0)
        if not new.any():
            break
        out[new] = acc[new] / cnt[new][:, None]
        k |= new
    return np.clip(out, 0, 255)


def cutout(path):
    a = np.array(Image.open(path).convert("RGB")).astype(np.int16)
    spread = a.max(2) - a.min(2)          # 색기 — 배경은 0~2, 털은 15 이상
    bright = a.max(2)
    bgcand = (spread <= GRAYNESS) & (bright >= BRIGHT)

    shape = ~outside(bgcand)
    shape &= neighbours(shape) >= 3        # 외톨이 티끌을 턴다
    for _ in range(SHRINK):                # 털과 체크가 섞인 띠를 깎는다
        shape &= neighbours(shape) >= 8
    if not shape.any():
        raise SystemExit(f"{os.path.basename(path)}: 남는 게 없다")

    # 색을 믿을 수 있는 곳(깎고도 한참 안쪽)에서 바깥으로 번지게 한다
    core = shape.copy()
    for _ in range(2):
        core &= neighbours(core) >= 8
    filled = bleed_colour(a.astype(np.float32), core if core.any() else shape)

    out = np.dstack([filled, np.where(shape, 255.0, 0.0)]).astype(np.uint8)
    ys, xs = np.nonzero(shape)
    box = Image.fromarray(out, "RGBA").crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    side = int(max(box.size) * (1 + PAD * 2))
    canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    canvas.paste(box, ((side - box.width) // 2, (side - box.height) // 2))
    return canvas.resize((SIZE, SIZE), Image.LANCZOS), shape.mean()


os.makedirs(OUT, exist_ok=True)
os.makedirs(LOOK, exist_ok=True)
made = []
for name, src in JOBS:
    img, share = cutout(os.path.join(ART, src))
    img.save(os.path.join(OUT, f"{name}.webp"), "WEBP", quality=92, method=6)
    made.append((name, img))
    print(f"  만듦: {name}.webp  (원본에서 그림이 차지한 비율 {share:.2f})")

# 👀 밝은·어두운·**회색** 바탕에 얹어 본다 — 회색 바탕에서 남은 체크가 제일 잘 보인다
cell = SIZE + 16
look = Image.new("RGB", (cell * len(made), cell * 3), (250, 250, 250))
look.paste(Image.new("RGB", (cell * len(made), cell), (20, 24, 32)), (0, cell))
look.paste(Image.new("RGB", (cell * len(made), cell), (150, 150, 150)), (0, cell * 2))
for i, (name, img) in enumerate(made):
    for row in range(3):
        look.paste(img, (i * cell + 8, row * cell + 8), img)
look.save(os.path.join(LOOK, "따낸-얼굴.png"))
print("\n확인용: 시안-그림/따낸-얼굴.png (밝은 · 어두운 · 회색 바탕)")
