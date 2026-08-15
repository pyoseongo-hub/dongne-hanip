package com.pyoseongo.memozzang

import android.graphics.Canvas
import android.graphics.Color
import android.graphics.ColorFilter
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PixelFormat
import android.graphics.RectF
import android.graphics.drawable.Drawable

/**
 * 🗒️ **메모지 모양** (2026-08-15).
 *
 * 지금까지 메모는 **네모난 반투명 판** 하나뿐이었다. 모양이 바뀌면 화면이 통째로
 * 달라 보인다 — 꾸미기 갈래 중에서 체감이 가장 크다.
 *
 * 사용자 지시(2026-08-15): *"메모이고 눈에 띄는 건 당연한 건데,
 * **꾸미고 싶은 욕구를 충족시킬 만한 꾸미기**를 만들어 줘."*
 * → 그래서 이 갈래는 '잘 보이게' 가 아니라 **'예쁘게'** 를 목표로 만든다.
 *
 * ## 종이 색을 사람이 안 고르는 이유
 * 종이 색까지 고르게 하면 **글자가 안 보이는 조합**(노란 종이 + 노란 글씨)을
 * 손쉽게 만들 수 있다. 그래서 종이 색은 **글자 색을 보고 자동으로 정한다** —
 * 밝은 글자엔 어두운 종이, 어두운 글자엔 밝은 종이. 여기에 글자 색을 아주 조금(12%)
 * 섞어 한 벌처럼 보이게 한다. 고를 것을 하나 줄이면서 읽히는 것도 지킨다.
 *
 * ## 진하기
 * [android.graphics.drawable.Drawable] 자체의 불투명도는 **터치 통과와 무관**하다.
 * 통과를 정하는 것은 창(window)의 alpha(0.78) 하나뿐이다 — 그래서 종이를 진하게
 * 칠해도 아래 앱은 그대로 눌린다. 그래도 가상 폰에서 매번 확인할 것. 목숨줄이다.
 */
class MemoShape(
    private val kind: Int,
    private val paper: Int,
    private val d: Float          // dp → px 배율
) : Drawable() {

    private val fill = Paint(Paint.ANTI_ALIAS_FLAG)
    private val edge = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE }
    private val path = Path()

    /** 말풍선 꼬리·찢은 자국이 글자를 안 먹게, 모양마다 더 필요한 아래 여백(dp). */
    fun extraBottomDp(): Int = when (kind) {
        Memo.SHAPE_BUBBLE -> 12
        Memo.SHAPE_TORN -> 8
        Memo.SHAPE_CLOUD -> 6
        else -> 0
    }

    /** 꼬리표의 왼쪽 홈이 글자를 안 먹게, 모양마다 더 필요한 왼쪽 여백(dp). */
    fun extraLeftDp(): Int = if (kind == Memo.SHAPE_TAG) 16 else 0

    override fun draw(canvas: Canvas) {
        val b = bounds
        val w = b.width().toFloat()
        val h = b.height().toFloat()
        if (w <= 0f || h <= 0f) return

        fill.color = paper
        // 테는 종이보다 조금 밝게/어둡게 — 어느 배경 위에서도 종이의 경계가 보인다
        edge.color = rimOf(paper)
        edge.strokeWidth = 1.2f * d

        path.reset()
        when (kind) {
            Memo.SHAPE_POSTIT -> postIt(w, h)
            Memo.SHAPE_BUBBLE -> bubble(w, h)
            Memo.SHAPE_TORN -> torn(w, h)
            Memo.SHAPE_CLOUD -> cloud(w, h)
            Memo.SHAPE_TAG -> tag(w, h)
            else -> path.addRoundRect(RectF(0f, 0f, w, h), 10 * d, 10 * d, Path.Direction.CW)
        }
        canvas.save()
        canvas.translate(b.left.toFloat(), b.top.toFloat())
        canvas.drawPath(path, fill)
        canvas.drawPath(path, edge)
        // 포스트잇은 접힌 귀를 한 겹 더 그린다 — 이게 있어야 '포스트잇'으로 읽힌다
        if (kind == Memo.SHAPE_POSTIT) {
            val f = FOLD * d
            val ear = Path().apply {
                moveTo(w - f, h); lineTo(w - f, h - f); lineTo(w, h - f); close()
            }
            canvas.drawPath(ear, Paint(Paint.ANTI_ALIAS_FLAG).apply { color = rimOf(paper) })
        }
        canvas.restore()
    }

    // ── 모양들 ──────────────────────────────────────────────
    // 좌표는 전부 (0,0)~(w,h). 그리기 직전에 canvas 를 옮겨 놓는다.

    private fun postIt(w: Float, h: Float) {
        val f = FOLD * d
        path.moveTo(0f, 0f)
        path.lineTo(w, 0f)
        path.lineTo(w, h - f)
        path.lineTo(w - f, h)      // 오른쪽 아래 귀가 접혀 있다
        path.lineTo(0f, h)
        path.close()
    }

    /*
     * 🚨 **덩어리를 여러 개 그리면 테가 안쪽까지 그려진다** (2026-08-15 사용자가 폰에서
     * 잡아 줌: *"말풍선 그림 닫혀 있고 말풍선 꼬리표"*).
     *
     * 몸통과 꼬리를 **따로** 얹으면 채우기는 멀쩡한데, 테(STROKE)가 **각 덩어리의
     * 테두리를 다 그린다** — 몸통 아랫변이 꼬리를 가로질러 **꼬리가 따로 닫힌 삼각형**
     * 으로 보인다. 구름이 '구슬 목걸이'로 보인 것도 같은 원인이다(동그라미마다 테).
     *
     * → [Path.op] 로 **하나로 합친 뒤** 그린다. 합치면 바깥 실루엣만 남는다.
     */
    private fun bubble(w: Float, h: Float) {
        val tail = 11 * d
        val r = 14 * d
        val body = Path().apply {
            addRoundRect(RectF(0f, 0f, w, h - tail), r, r, Path.Direction.CW)
        }
        // ⚠️ 꼬리는 **몸통 안에서 시작**해야 합칠 때 틈 없이 이어진다
        val x = r + 8 * d
        val tip = Path().apply {
            moveTo(x, h - tail - r)
            lineTo(x + 16 * d, h - tail - r)
            lineTo(x + 2 * d, h)
            close()
        }
        body.op(tip, Path.Op.UNION)
        path.set(body)
    }

    private fun torn(w: Float, h: Float) {
        val t = 7 * d                       // 톱니 깊이
        path.moveTo(0f, 0f)
        path.lineTo(w, 0f)
        path.lineTo(w, h - t)
        // 아래를 지그재그로 — 찢어 낸 자국
        val teeth = 9
        val step = w / teeth
        var x = w
        for (i in 0 until teeth) {
            x -= step
            path.lineTo(x + step / 2, h)
            path.lineTo(x, h - t)
        }
        path.close()
    }

    /** 위·아래를 동그란 혹으로 덮어 구름처럼. **합쳐서** 그려야 구슬 목걸이가 안 된다. */
    private fun cloud(w: Float, h: Float) {
        val r = 9 * d
        val out = Path().apply {
            addRoundRect(RectF(0f, r, w, h - r), r, r, Path.Direction.CW)
        }
        val bumps = maxOf(3, (w / (r * 2.2f)).toInt())
        val step = w / bumps
        val bump = Path()
        for (i in 0 until bumps) {
            val cx = step * i + step / 2
            bump.reset(); bump.addCircle(cx, r * 1.05f, r * 1.15f, Path.Direction.CW)
            out.op(bump, Path.Op.UNION)
            bump.reset(); bump.addCircle(cx, h - r * 1.05f, r * 1.15f, Path.Direction.CW)
            out.op(bump, Path.Op.UNION)
        }
        path.set(out)
    }

    private fun tag(w: Float, h: Float) {
        val n = 15 * d                      // 왼쪽 홈 깊이
        val r = 8 * d
        path.moveTo(n, 0f)
        path.lineTo(w - r, 0f)
        path.quadTo(w, 0f, w, r)
        path.lineTo(w, h - r)
        path.quadTo(w, h, w - r, h)
        path.lineTo(n, h)
        path.lineTo(0f, h / 2)              // 왼쪽 끝이 뾰족한 꼬리표
        path.close()
        // 끈을 꿰는 구멍 — 방향(CCW)에 기대지 않고 **빼서** 뚫는다.
        // 방향에 기대면 채우기 규칙이 바뀌는 순간 구멍이 메워진다.
        val hole = Path().apply { addCircle(n * 0.95f, h / 2, 3.2f * d, Path.Direction.CW) }
        path.op(hole, Path.Op.DIFFERENCE)
    }

    // ── Drawable 규약 ──────────────────────────────────────
    override fun setAlpha(alpha: Int) { fill.alpha = alpha }
    override fun setColorFilter(colorFilter: ColorFilter?) { fill.colorFilter = colorFilter }
    @Deprecated("Drawable 이 요구하는 옛 규약")
    override fun getOpacity(): Int = PixelFormat.TRANSLUCENT

    companion object {
        private const val FOLD = 16f        // 포스트잇 접힌 귀 크기(dp)

        /** 종이 테 색 — 종이가 어두우면 밝게, 밝으면 어둡게. 경계가 늘 보인다. */
        private fun rimOf(paper: Int): Int {
            val lum = 0.299 * Color.red(paper) + 0.587 * Color.green(paper) +
                    0.114 * Color.blue(paper)
            // ⚠️ **테는 채우기보다 훨씬 진하다.** 종이를 거의 투명하게 두기로 했으므로
            //    (뒤가 보여야 하니까) 모양을 알아보게 하는 일은 **테가 혼자 한다.**
            //    채우기 진하기를 따라가게 두면 옅은 종이에서 모양이 통째로 사라진다.
            val a = maxOf(Color.alpha(paper), 190)
            return if (lum > 140) Color.argb(a, 0, 0, 0) else Color.argb(a, 255, 255, 255)
        }

        /**
         * 글자 색을 보고 **종이 색을 정한다** — 읽히는 것이 먼저다.
         * 밝은 글자엔 어두운 종이, 어두운 글자엔 밝은 종이. 글자 색을 12%만 섞어
         * 한 벌처럼 보이게 한다.
         */
        fun paperFor(textColor: Int, alpha: Int): Int {
            val lum = 0.299 * Color.red(textColor) + 0.587 * Color.green(textColor) +
                    0.114 * Color.blue(textColor)
            val base = if (lum > 140) 0x18 else 0xF7
            fun mix(c: Int) = (base * 0.88 + c * 0.12).toInt().coerceIn(0, 255)
            return Color.argb(
                alpha.coerceIn(0, 255),
                mix(Color.red(textColor)), mix(Color.green(textColor)), mix(Color.blue(textColor))
            )
        }
    }
}
