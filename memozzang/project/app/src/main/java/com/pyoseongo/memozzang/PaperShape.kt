package com.pyoseongo.memozzang

import android.content.res.Resources
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.ColorFilter
import android.graphics.Paint
import android.graphics.PixelFormat
import android.graphics.Rect
import android.graphics.drawable.Drawable

/**
 * 🗒️ **그림 메모지** — 메모 뒤에 깔리는 종이 중 **그림으로 된 것들**.
 *
 * # 2026-08-15: 손으로 그리던 것을 그림으로 갈아 끼웠다
 *
 * 스티커와 같은 길이다 (사용자: *"메모지 종류도 이 이미지 써"*).
 * 그림은 `res/drawable-nodpi/pp_*.webp`, 따내는 절차는 `tools/메모지-따내기.py`.
 *
 * ⚠️ **모든 메모지가 그림인 것은 아니다.** 하트·티켓·모서리만·밑줄·두 겹 테는
 *    받은 그림에 없어서 [MemoShape] 가 계속 [android.graphics.Path] 로 그린다.
 *    **한 모양은 한 곳에서만 그린다** — 어느 쪽이 그리는지는 [Paper.nameOf] 하나가 정한다.
 *
 * ## 왜 9조각인가 — **메모지는 늘어나야 한다**
 *
 * 스티커는 지름 하나로 그리면 끝이다. 그런데 메모지는 **글 길이에 따라 폭이 제각각**이다.
 * 통째로 늘이면 귀퉁이가 찌그러지고 물결·찢은 자국·말풍선 꼬리가 뭉개진다.
 *
 * → 가운데 띠만 늘이고 **귀퉁이는 원래 크기 그대로** 둔다.
 *   늘여도 되는 띠는 도구가 원본을 보고 **자동으로 재어** [PaperArt] 에 적는다 —
 *   줄끼리 가장 안 달라지는 구간을 고르므로 꼬리표의 뾰족한 끝, 배너의 제비꼬리를
 *   저절로 피한다. **손으로 적지 않는다.**
 *
 * ## 🎚️ 진하기 — 0이면 테두리만 (사용자 지시 2026-08-15)
 *
 * 메모지마다 그림이 **두 장**이다 — 속까지 다 든 것과 가장자리 띠만 남긴 것.
 * 속은 슬라이더만큼 흐리게 깔고 **테두리는 늘 또렷하다.**
 * 이 앱의 전부가 '통과'라 뒤가 보여야 한다 — 0은 그 끝까지 간 자리다.
 */
class PaperShape(
    private val res: Resources,
    private val kind: Int,
    /** 속을 얼마나 진하게 깔지 (0~100). **0이면 테두리만.** */
    private val fillPercent: Int
) : Drawable() {

    private val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        isFilterBitmap = true
        isDither = true
    }
    private val s = Rect()
    private val d = Rect()

    override fun draw(canvas: Canvas) {
        val name = Paper.nameOf(kind) ?: return
        if (bounds.width() <= 0 || bounds.height() <= 0) return

        if (fillPercent > 0) {                       // ① 속 — 0이면 아예 안 그린다
            Paper.bitmap(res, Paper.fillId(kind))?.let {
                paint.alpha = fillPercent.coerceIn(0, 100) * 255 / 100
                nine(canvas, it, name)
            }
        }
        Paper.bitmap(res, Paper.lineId(kind))?.let { // ② 테두리 — 늘 또렷하게
            paint.alpha = 255
            nine(canvas, it, name)
        }
    }

    /**
     * 9조각으로 나눠 그린다. 늘일 띠를 뺀 나머지는 **원본 픽셀 그대로** 옮긴다.
     *
     * ⚠️ 판이 원본의 안 늘일 부분보다 작으면 조각끼리 겹쳐 더 지저분해진다 —
     *    그럴 때는 그냥 통째로 줄여 그린다.
     */
    private fun nine(canvas: Canvas, bmp: Bitmap, name: String) {
        val b = bounds
        val band = PaperArt.band[name] ?: floatArrayOf(0.35f, 0.65f, 0.35f, 0.65f)
        val bw = bmp.width
        val bh = bmp.height
        val l = (bw * band[0]).toInt()
        val r = (bw * (1f - band[1])).toInt()
        val t = (bh * band[2]).toInt()
        val bo = (bh * (1f - band[3])).toInt()

        if (b.width() < l + r + 4 || b.height() < t + bo + 4) {
            s.set(0, 0, bw, bh); d.set(b)
            canvas.drawBitmap(bmp, s, d, paint)
            return
        }
        val sx = intArrayOf(0, l, bw - r, bw)
        val sy = intArrayOf(0, t, bh - bo, bh)
        val dx = intArrayOf(b.left, b.left + l, b.right - r, b.right)
        val dy = intArrayOf(b.top, b.top + t, b.bottom - bo, b.bottom)
        for (i in 0 until 3) for (j in 0 until 3) {
            if (sx[i + 1] <= sx[i] || sy[j + 1] <= sy[j]) continue
            s.set(sx[i], sy[j], sx[i + 1], sy[j + 1])
            d.set(dx[i], dy[j], dx[i + 1], dy[j + 1])
            canvas.drawBitmap(bmp, s, d, paint)
        }
    }

    override fun setAlpha(a: Int) { /* 진하기는 만들 때 정한다 */ }
    override fun setColorFilter(cf: ColorFilter?) { paint.colorFilter = cf }
    @Deprecated("Deprecated in Java")
    override fun getOpacity(): Int = PixelFormat.TRANSLUCENT
}

/**
 * 어떤 메모지가 **그림**이고, 그림 파일이 무엇인가. **여기가 유일한 자리다.**
 *
 * ⚠️ `getIdentifier` 로 이름을 찾지 않는다 — 오타가 나도 **빌드가 안 깨지고
 *    화면에서만 조용히 사라진다.** 여기 적어 두면 컴파일러가 잡는다.
 *    (글꼴 이름을 한 글자 틀려 여섯 개가 조용히 안 오던 것과 같은 부류다.)
 */
object Paper {

    /** 그림으로 그리는 메모지인가 — 아니면 [MemoShape] 가 Path 로 그린다. */
    fun nameOf(kind: Int): String? = when (kind) {
        Memo.SHAPE_POSTIT -> "fold"      // 귀 접힌 흰 종이
        Memo.SHAPE_BUBBLE -> "bubble"    // 말풍선 (검은 테)
        Memo.SHAPE_TORN -> "torn"        // 찢은 노란 종이
        Memo.SHAPE_CLOUD -> "thought"    // 생각풍선 (방울 셋)
        Memo.SHAPE_TAG -> "tag"          // 구멍 뚫린 꼬리표
        Memo.SHAPE_PILL -> "pill"        // 보라 알약
        Memo.SHAPE_FRAME -> "gold"       // 금테 라벨
        Memo.SHAPE_DASH -> "dash"        // 점선 카드
        Memo.SHAPE_WAVE -> "wave"        // 초록 물결 액자
        Memo.SHAPE_BANNER -> "banner"    // 빨간 리본 배너
        Memo.SHAPE_THOUGHT -> "talk"     // 분홍 말풍선
        Memo.SHAPE_MEMO -> "memo"        // 크림 접힌 메모
        else -> null
    }

    fun fillId(kind: Int): Int = when (kind) {
        Memo.SHAPE_POSTIT -> R.drawable.pp_fold
        Memo.SHAPE_BUBBLE -> R.drawable.pp_bubble
        Memo.SHAPE_TORN -> R.drawable.pp_torn
        Memo.SHAPE_CLOUD -> R.drawable.pp_thought
        Memo.SHAPE_TAG -> R.drawable.pp_tag
        Memo.SHAPE_PILL -> R.drawable.pp_pill
        Memo.SHAPE_FRAME -> R.drawable.pp_gold
        Memo.SHAPE_DASH -> R.drawable.pp_dash
        Memo.SHAPE_WAVE -> R.drawable.pp_wave
        Memo.SHAPE_BANNER -> R.drawable.pp_banner
        Memo.SHAPE_THOUGHT -> R.drawable.pp_talk
        Memo.SHAPE_MEMO -> R.drawable.pp_memo
        else -> 0
    }

    fun lineId(kind: Int): Int = when (kind) {
        Memo.SHAPE_POSTIT -> R.drawable.pp_fold_line
        Memo.SHAPE_BUBBLE -> R.drawable.pp_bubble_line
        Memo.SHAPE_TORN -> R.drawable.pp_torn_line
        Memo.SHAPE_CLOUD -> R.drawable.pp_thought_line
        Memo.SHAPE_TAG -> R.drawable.pp_tag_line
        Memo.SHAPE_PILL -> R.drawable.pp_pill_line
        Memo.SHAPE_FRAME -> R.drawable.pp_gold_line
        Memo.SHAPE_DASH -> R.drawable.pp_dash_line
        Memo.SHAPE_WAVE -> R.drawable.pp_wave_line
        Memo.SHAPE_BANNER -> R.drawable.pp_banner_line
        Memo.SHAPE_THOUGHT -> R.drawable.pp_talk_line
        Memo.SHAPE_MEMO -> R.drawable.pp_memo_line
        else -> 0
    }

    /**
     * 그림 안에 **글자가 앉으면 안 되는 자리**가 있는 것들 (dp).
     * 꼬리표의 뾰족한 끝, 말풍선 꼬리, 생각풍선 방울 — 글이 그 위로 가면 안 읽힌다.
     */
    fun padLeftDp(kind: Int): Int = when (kind) {
        Memo.SHAPE_TAG -> 22            // 왼쪽이 뾰족하고 구멍이 있다
        Memo.SHAPE_PILL -> 12           // 양옆이 완전히 둥글다
        Memo.SHAPE_BANNER -> 16         // 제비꼬리
        else -> 8
    }

    fun padRightDp(kind: Int): Int = when (kind) {
        Memo.SHAPE_PILL -> 12
        Memo.SHAPE_BANNER -> 16
        Memo.SHAPE_POSTIT, Memo.SHAPE_MEMO -> 14   // 접힌 귀
        else -> 8
    }

    fun padBottomDp(kind: Int): Int = when (kind) {
        Memo.SHAPE_BUBBLE, Memo.SHAPE_THOUGHT -> 16   // 말풍선 꼬리
        Memo.SHAPE_CLOUD -> 18                        // 생각풍선 방울 셋
        Memo.SHAPE_TORN -> 6
        else -> 4
    }

    fun padTopDp(kind: Int): Int = if (kind == Memo.SHAPE_CLOUD) 8 else 4

    /**
     * 그림을 한 번만 읽고 갖고 있는다.
     *
     * 늘 떠 있는 오버레이라 다시 그리기가 잦다 — 그때마다 파일을 읽으면 화면이 끊긴다.
     * **쓰는 것만** 읽는다 (12종 × 2장을 다 펼치면 크다).
     */
    private val cache = HashMap<Int, Bitmap?>()

    fun bitmap(res: Resources, id: Int): Bitmap? {
        if (id == 0) return null
        return cache.getOrPut(id) {
            // 그림이 없다고 앱이 죽으면 안 된다 — 메모지는 꾸밈이고 메모가 본체다
            runCatching { BitmapFactory.decodeResource(res, id) }.getOrNull()
        }
    }
}
