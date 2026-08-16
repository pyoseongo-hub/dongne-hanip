#!/usr/bin/env python3
"""🐾 **아기 동물 스티커를 앱 크기로 맞춘다** (2026-08-16).

사용자가 아기 동물 그림을 주며 *"스티커추가"*, 이어서 *"고양이 강아지얼굴포함 6개"*.
전신 넷(고양이·강아지·판다·수달) + 얼굴 둘(고양이·강아지) = **여섯**.

## 🚨 여기까지 오는 데 세 번 헛돌았다 — 다음 사람은 **먼저 알파부터 보라**

처음 받은 파일들은 **투명해 보이는데 안 투명했다** — 투명을 나타내는 회색 체크무늬가
픽셀로 박힌 RGB 였다. 그걸 되살리려고 세 가지 방법을 썼고 셋 다 졌다:

| 시도 | 진 이유 |
|---|---|
| 밝은 회색 = 배경 | **판다 흰 털(252)이 배경 밝은 칸(254)** 과 구별이 안 된다 |
| 체크 격자를 예측해 빼기 | 칸이 **37.58 같은 소수**라 조금씩 밀려 그물 무늬가 남는다 |
| 문턱 넉넉히 + 테두리에서 번지기 | 배경 **압축 잡음**이 커서 문턱을 올리면 다시 판다가 뚫린다 |

세 번째 시도 뒤 사용자가 **초록 배경판**을 보내 줬는데, 열어 보니 그 파일에는
**알파가 그대로 살아 있었다.** 초록은 눈으로 보기 좋으라고 깔린 것이고
투명은 처음부터 멀쩡했다. 즉 **따낼 일이 아예 없었다.**

⚠️ **교훈: 그림을 받으면 `Image.open(f).mode` 를 제일 먼저 찍어 보라.**
   RGBA 면 할 일이 없다. RGB 면 그때부터가 일이다. 이 순서를 뒤집어서
   몇 시간을 배경 지우는 데 썼다.

## 🩹 알파가 살아 있어도 **가장자리는 손봐야 한다**

알파만 믿고 그대로 줄였더니 검은 테가 남았다. 알파 값별로 색을 재 보고 알았다:

    알파 250~255 → 흰 테두리(223)   ← 그림의 진짜 색
    알파 128~160 → 95              ← 어두워진다
    알파  64~128 → 12              ← 거의 검정
    알파   1~ 32 → (14,152,17)     ← 초록 배경이 비친다

색이 **알파에 비례해 어두워진다** = 곱해진 알파(premultiplied)로 저장된 것을
그냥 알파로 읽는 것이다. 그래서 어떤 배경에 얹어도 **검은 띠**가 생긴다.

고치는 법 세 가지를 겹친다:
1. **띠를 잘라 낸다** — 알파 `CUT`(=170) 미만은 버린다. 어두운 구간이 통째로 날아간다.
2. **속살 색을 바깥으로 번지게 한다** — 색을 믿을 수 있는 곳(알파 248↑, 초록 아님)에서
   시작해 이웃으로 퍼뜨려, 남은 가장자리의 오염된 색을 덮는다.
3. **점을 턴다** — 이웃이 셋도 안 되는 외톨이 픽셀은 버린다(초록 티끌).

알파는 0/255 로 딱 자르는데, **1920 → 256 으로 7.5배 줄이면서 저절로 부드러워지므로**
계단이 보이지 않는다. 어설프게 반투명을 남기는 것보다 이 편이 깨끗하다.

## 하는 일
가장자리를 손본 뒤 빈 데를 잘라 **정사각형 가운데**에 앉히고 256px 로 줄인다.
정사각형으로 맞추는 이유: 앱은 스티커를 **지름 하나**로 그리므로, 비율이 제각각이면
어떤 것은 크고 어떤 것은 작아 보인다.

## 📄 출처
`art/스티커-*.png` 에 원본을 그대로 둔다 — 마음에 안 들면 덮고 이 도구만 다시 돌린다.
⚠️ 상업적 사용이 되는 그림인지는 **사용자가 챙긴다** (코드로 확인할 수 없는 일이다).

돌리는 법:  python3 memozzang/tools/동물스티커-넣기.py
나오는 것:  res/drawable-nodpi/st_*.webp  (+ 확인용 시안-그림/따낸-동물.png)
"""
import os

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ART = os.path.join(HERE, "..", "art")
OUT = os.path.join(HERE, "..", "project", "app", "src", "main", "res", "drawable-nodpi")
LOOK = os.path.join(HERE, "..", "시안-그림")

SIZE = 256          # 앱에 넣을 한 변 (기존 스티커와 같다)
PAD = 0.04          # 정사각형 안에서 사방에 남길 여백 비율
CUT = 170           # 이 알파 미만은 버린다 (어두워지는 구간을 통째로 자른다)
TRUST = 248         # 이 알파 이상만 '색을 믿을 수 있는 속살'
BLEED = 16          # 속살 색을 몇 겹까지 바깥으로 번지게 하나

JOBS = [
    ("st_cat", "스티커-고양이.png"),
    ("st_dog", "스티커-강아지.png"),
    ("st_panda", "스티커-판다.png"),
    ("st_otter", "스티커-수달.png"),
    ("st_cat_face", "스티커-고양이얼굴.png"),
    ("st_dog_face", "스티커-강아지얼굴.png"),
]

SHIFTS = ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1))


def neighbours(mask):
    """여덟 이웃 중 켜져 있는 개수."""
    n = np.zeros(mask.shape, np.int8)
    for dy, dx in SHIFTS:
        n += np.roll(np.roll(mask, dy, 0), dx, 1)
    return n


def bleed_colour(rgb, known):
    """믿을 수 있는 색을 이웃으로 퍼뜨려 오염된 가장자리를 덮는다."""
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
    im = Image.open(path)
    if im.mode != "RGBA":
        raise SystemExit(
            f"{os.path.basename(path)}: 알파가 없다({im.mode}). 투명이 살아 있는 파일로 다시 받을 것 —\n"
            f"  체크무늬가 픽셀로 박힌 파일은 되살릴 수 없다 (맨 위 설명 참고)."
        )
    a = np.array(im).astype(np.float32)
    al, rgb = a[..., 3], a[..., :3]

    # 배경 초록이 비친 픽셀은 색도 모양도 믿지 않는다.
    green = (rgb[..., 1] > rgb[..., 0] + 40) & (rgb[..., 1] > rgb[..., 2] + 40)

    shape = (al >= CUT) & ~green
    shape &= neighbours(shape) >= 3          # 외톨이 티끌을 턴다
    shape |= neighbours(shape) >= 7          # 털다가 뚫린 구멍을 메운다
    if not shape.any():
        raise SystemExit(f"{os.path.basename(path)}: 남는 게 없다 (CUT={CUT})")

    filled = bleed_colour(rgb, (al >= TRUST) & ~green)
    out = np.dstack([filled, np.where(shape, 255.0, 0.0)]).astype(np.uint8)

    ys, xs = np.nonzero(shape)
    box = Image.fromarray(out, "RGBA").crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    side = int(max(box.size) * (1 + PAD * 2))
    canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    canvas.paste(box, ((side - box.width) // 2, (side - box.height) // 2))
    return canvas.resize((SIZE, SIZE), Image.LANCZOS)


os.makedirs(OUT, exist_ok=True)
os.makedirs(LOOK, exist_ok=True)
made = []
for name, src in JOBS:
    img = cutout(os.path.join(ART, src))
    img.save(os.path.join(OUT, f"{name}.webp"), "WEBP", quality=92, method=6)
    made.append((name, img))
    print("  만듦: %s.webp  (그림이 차지하는 비율 %.2f)" % (name, (np.array(img)[..., 3] > 8).mean()))

# 👀 밝은 바탕·어두운 바탕·**초록 바탕** 셋 다에 얹어 본다 —
#    흰 바탕에 흰 테는 안 보이고, 초록 티끌은 초록 바탕에서만 안 보인다.
cell = SIZE + 16
look = Image.new("RGB", (cell * len(made), cell * 3), (245, 245, 245))
look.paste(Image.new("RGB", (cell * len(made), cell), (22, 26, 34)), (0, cell))
look.paste(Image.new("RGB", (cell * len(made), cell), (30, 220, 40)), (0, cell * 2))
for i, (name, img) in enumerate(made):
    for row in range(3):
        look.paste(img, (i * cell + 8, row * cell + 8), img)
look.save(os.path.join(LOOK, "따낸-동물.png"))
print("\n확인용: 시안-그림/따낸-동물.png (밝은 · 어두운 · 초록 바탕)")
