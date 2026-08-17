package com.pyoseongo.memozzang

import android.content.res.Resources
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.RectF

/**
 * ⭐ **스티커** — 메모 왼쪽에 붙는 작은 그림.
 *
 * # 2026-08-15: **직접 그리기를 그만두고 그림 파일로 바꿨다**
 *
 * 그전까지는 [android.graphics.Path] 로 하나하나 그렸다. 이유가 있었다 —
 * 저작권이 걸리지 않고, 어떤 크기에서도 안 뭉개지고, 앱 용량이 안 늘어난다.
 *
 * 그런데 사용자가 폰에서 보고 한마디로 잘랐다: ***"촌스러."***
 * 맞는 말이었다. 찾아보니 요즘 스티커는 **말랑하고 도톰한**(soft 3D) 쪽인데,
 * 손으로 미는 도형은 아무리 굴리고 빛을 얹어도 **납작한 단색 실루엣**을 못 벗어난다.
 * 꼭짓점을 굴리고 윤기를 한 점 얹어 한 번 고쳐 봤지만 거기까지였다.
 *
 * → 사용자가 3D 스티커 한 장을 주며 *"이거 사용해"*. 초록 배경에서 따내
 *   `res/drawable-nodpi/st_*.webp` 로 넣었다. **12개에 155KB** 다.
 *
 * ## 바뀐 것과 그 값
 * · 🙂 **훨씬 낫다.** 이건 다투지 않는다 — 진짜 3D 렌더링이다
 * · 📦 앱이 155KB 늘었다. 그만한 값은 한다
 * · 📄 **출처는 사용자가 디자인 AI 로 뽑은 것** (2026-08-15 확인).
 *      남의 아이콘 세트를 가져온 것이 아니므로 이 앱이 지켜 온 선에 걸리지 않는다.
 *      따내는 절차는 `tools/스티커-따내기.py`, 원본은 `art/스티커-원본.png` 에 있다 —
 *      **다시 뽑아 덮고 도구만 돌리면 통째로 갈린다.** 그게 이 방식의 이점이다
 *
 * ## ⚠️ 그림을 갈아 끼울 때
 * 파일 이름은 [drawableOf] 한 곳에만 적혀 있다. **크기·비율을 맞춰 둘 것** —
 * 앱은 지름 하나로 그리므로, 어떤 것은 여백이 넓고 어떤 것은 꽉 차면
 * 화면에서 **크기가 제각각으로 보인다.** 따내기 도구가 정사각형에 가운데를 맞춰 준다.
 */
object Stickers {

    private val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        isFilterBitmap = true          // 줄여 그릴 때 계단이 안 지게
        isDither = true
    }
    private val src = Rect()
    private val dst = RectF()

    /**
     * 한 번 읽은 그림은 갖고 있는다.
     *
     * 늘 떠 있는 오버레이라 [android.view.View.onDraw] 가 1초에도 여러 번 불린다 —
     * 그때마다 파일을 읽으면 화면이 끊기고 배터리가 녹는다.
     * 쓰는 것만 읽는다(**미리 다 읽지 않는다**) — 12개를 다 펼치면 3MB다.
     */
    private val cache = HashMap<Int, Bitmap?>()

    /**
     * 스티커 갈래 → 그림 파일. **여기가 파일 이름이 적힌 유일한 자리다.**
     *
     * ⚠️ `getIdentifier` 로 이름을 찾지 않는다 — 느리고, 오타가 나도
     *    **빌드가 안 깨지고 화면에서 조용히 사라진다.** 여기 적어 두면 컴파일러가 잡는다.
     */
    /**
     * 갈래 → 그림 자원 번호. 0 이면 그림이 없다.
     *
     * 🖼️ 2026-08-16 에 **밖에서도 부를 수 있게** 열었다 (사용자:
     * *"스티커에도 고르려면 글씨보다 이미지 띄워 주는 게 좋겠어"*).
     * 고르는 칸이 '하트·별·반짝' 같은 **글씨**였는데, 스티커는 이름이 아니라
     * 생김새로 고르는 것이다 — 편집창이 이 함수를 불러 칩에 그림을 얹는다.
     * ⚠️ 목록은 **여기 하나뿐**이다. 편집창이 자기 목록을 따로 가지면 언젠가 어긋난다.
     */
    fun drawableOf(kind: Int): Int = when (kind) {
        Memo.STICKER_HEART -> R.drawable.st_heart
        Memo.STICKER_STAR -> R.drawable.st_star
        Memo.STICKER_SPARKLE -> R.drawable.st_sparkle
        Memo.STICKER_CHECK -> R.drawable.st_check
        Memo.STICKER_FLOWER -> R.drawable.st_flower
        Memo.STICKER_RIBBON -> R.drawable.st_ribbon
        Memo.STICKER_PAW -> R.drawable.st_paw
        Memo.STICKER_CLOVER -> R.drawable.st_clover
        Memo.STICKER_MOON -> R.drawable.st_moon
        Memo.STICKER_CROWN -> R.drawable.st_crown
        Memo.STICKER_BUTTERFLY -> R.drawable.st_butterfly
        Memo.STICKER_HEART_SPARKLE -> R.drawable.st_heart_sparkle
        Memo.STICKER_CAT -> R.drawable.st_cat
        Memo.STICKER_DOG -> R.drawable.st_dog
        Memo.STICKER_PANDA -> R.drawable.st_panda
        Memo.STICKER_OTTER -> R.drawable.st_otter
        Memo.STICKER_CAT_FACE -> R.drawable.st_cat_face
        Memo.STICKER_DOG_FACE -> R.drawable.st_dog_face
        Memo.STICKER_OTTER_FACE -> R.drawable.st_otter_face
        Memo.STICKER_PANDA_FACE -> R.drawable.st_panda_face
        Memo.STICKER_CAT_SIAM -> R.drawable.st_cat_siam
        Memo.STICKER_CAT_BLACK -> R.drawable.st_cat_black
        Memo.STICKER_DOG_GOLDEN -> R.drawable.st_dog_golden
        Memo.STICKER_DOG_WHITE -> R.drawable.st_dog_white
        else -> 0
    }

    private fun bitmapOf(res: Resources, kind: Int): Bitmap? = cache.getOrPut(kind) {
        val id = drawableOf(kind)
        if (id == 0) null
        // 그림이 없다고 앱이 죽으면 안 된다 — 스티커는 꾸밈이고, 메모가 본체다
        else runCatching { BitmapFactory.decodeResource(res, id) }.getOrNull()
    }

    /**
     * [cx],[cy] 를 가운데로, 지름 [size] 로 그린다.
     * 글자 크기에 비례해 커지므로 큰글씨에서도 균형이 안 깨진다.
     */
    fun draw(canvas: Canvas, res: Resources, kind: Int, cx: Float, cy: Float, size: Float) {
        if (kind == Memo.STICKER_NONE || size <= 0f) return
        val bmp = bitmapOf(res, kind) ?: return
        src.set(0, 0, bmp.width, bmp.height)
        val r = size / 2f
        dst.set(cx - r, cy - r, cx + r, cy + r)
        canvas.drawBitmap(bmp, src, dst, paint)
    }
}
