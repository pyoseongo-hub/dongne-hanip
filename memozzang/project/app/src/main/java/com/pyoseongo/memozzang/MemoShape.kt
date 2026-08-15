package com.pyoseongo.memozzang

import android.graphics.Canvas
import android.graphics.Color
import android.graphics.ColorFilter
import android.graphics.DashPathEffect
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
        Memo.SHAPE_CLOUD -> 10
        Memo.SHAPE_WAVE -> 6
        Memo.SHAPE_UNDER -> 8      // 밑줄이 앉을 자리
        // 💗 하트는 아래가 **한 점으로 모인다** — 글자를 그 위에 띄워야 안 걸린다
        Memo.SHAPE_HEART -> 26
        Memo.SHAPE_THOUGHT -> 15   // 방울 셋이 앉을 자리
        else -> 0
    }

    /**
     * 구름 혹이 글자 위로 올라앉을 자리(dp).
     *
     * ☁️ 구름은 **위로 부풀어 오르는** 모양이라 글자와 같은 높이만 주면 혹이 잘린다.
     * 위아래로 자리를 내주고 나서야 덩어리로 보인다.
     */
    fun extraTopDp(): Int = when (kind) {
        Memo.SHAPE_CLOUD -> 10
        // 💗 하트는 위 가운데가 **파인다** — 그 아래로 글자를 내려야 안 걸린다
        Memo.SHAPE_HEART -> 22
        Memo.SHAPE_THOUGHT -> 8
        else -> 0
    }

    /** 꼬리표의 왼쪽 홈·구름 혹이 글자를 안 먹게, 모양마다 더 필요한 왼쪽 여백(dp). */
    fun extraLeftDp(): Int = when (kind) {
        Memo.SHAPE_TAG -> 16
        Memo.SHAPE_CLOUD -> 8
        Memo.SHAPE_PILL -> 10      // 알약은 양옆이 완전히 둥글다
        // 하트·티켓·배너는 **양옆이 안으로 파인다** — 좌우를 같이 물려야 글자가 안 잘린다
        Memo.SHAPE_HEART -> 24
        Memo.SHAPE_TICKET -> 12
        Memo.SHAPE_BANNER -> 14
        else -> 0
    }

    /**
     * 오른쪽 여백(dp).
     *
     * 여태 왼쪽만 있었다 — 꼬리표·구름은 왼쪽만 파였기 때문이다. 그런데 하트·티켓·배너는
     * **좌우가 대칭으로 파인다.** 왼쪽만 물리면 글이 오른쪽으로 밀려 한쪽이 잘린다.
     */
    fun extraRightDp(): Int = when (kind) {
        Memo.SHAPE_HEART -> 24
        Memo.SHAPE_TICKET -> 12
        Memo.SHAPE_BANNER -> 14
        Memo.SHAPE_PILL -> 10
        else -> 0
    }

    override fun draw(canvas: Canvas) {
        /*
         * 🖼️ **그림이 맡은 모양은 여기서 안 그린다** (2026-08-15).
         *    포스트잇·말풍선·구름·꼬리표·알약·물결·점선·배너 …는 [PaperShape] 가
         *    그림으로 그린다. 여기 남은 것은 **받은 그림에 없는 다섯** 뿐이다 —
         *    하트·티켓·두 겹 테·모서리만·밑줄.
         *    ⚠️ 둘 다 그리면 겹쳐서 지저분해지고, 어느 쪽이 보이는지도 알 수 없게 된다.
         */
        if (Paper.nameOf(kind) != null) return
        val b = bounds
        val w = b.width().toFloat()
        val h = b.height().toFloat()
        if (w <= 0f || h <= 0f) return

        fill.color = paper
        // 테는 종이보다 조금 밝게/어둡게 — 어느 배경 위에서도 종이의 경계가 보인다
        edge.color = rimOf(paper)
        edge.strokeWidth = 1.2f * d
        // 🖼️ **테만 두르는 모양은 선을 더 굵게.** 채우기가 없으니 선 하나가 모양의 전부다
        if (Memo.shapeIsOutlineOnly(kind)) edge.strokeWidth = 2.4f * d
        // ┈ 점선은 물감에 무늬를 얹어서 만든다. 다른 모양에는 반드시 null 로 되돌린다 —
        //   물감을 돌려 쓰므로 안 지우면 다음 모양까지 점선이 된다
        edge.pathEffect = if (kind == Memo.SHAPE_DASH)
            DashPathEffect(floatArrayOf(7 * d, 5 * d), 0f) else null
        // 밑줄은 끝이 둥글어야 '줄'로 보인다. 네모 끝은 잘린 막대처럼 보인다
        edge.strokeCap = if (kind == Memo.SHAPE_UNDER) Paint.Cap.ROUND else Paint.Cap.BUTT

        path.reset()
        when (kind) {
            Memo.SHAPE_POSTIT -> postIt(w, h)
            Memo.SHAPE_BUBBLE -> bubble(w, h)
            Memo.SHAPE_TORN -> torn(w, h)
            Memo.SHAPE_CLOUD -> cloud(w, h)
            Memo.SHAPE_TAG -> tag(w, h)
            Memo.SHAPE_PILL -> path.addRoundRect(RectF(0f, 0f, w, h), h / 2f, h / 2f,
                Path.Direction.CW)
            Memo.SHAPE_WAVE -> wave(w, h)
            Memo.SHAPE_UNDER -> underline(w, h)
            Memo.SHAPE_HEART -> heart(w, h)
            Memo.SHAPE_TICKET -> ticket(w, h)
            Memo.SHAPE_BANNER -> banner(w, h)
            Memo.SHAPE_THOUGHT -> thought(w, h)
            Memo.SHAPE_CORNER -> corners(w, h)
            Memo.SHAPE_DOUBLE -> {                 // 테 두 겹 — 문구점 편지지 느낌
                path.addRoundRect(inset(w, h), 12 * d, 12 * d, Path.Direction.CW)
                val g = 5 * d                      // 두 겹 사이
                path.addRoundRect(
                    RectF(inset(w, h).left + g, inset(w, h).top + g,
                        inset(w, h).right - g, inset(w, h).bottom - g),
                    8 * d, 8 * d, Path.Direction.CW
                )
            }
            // 테만 · 점선 테는 둘 다 그냥 네모다 — 다른 것은 **칠하느냐**뿐이다
            Memo.SHAPE_FRAME, Memo.SHAPE_DASH ->
                path.addRoundRect(inset(w, h), 12 * d, 12 * d, Path.Direction.CW)
            else -> path.addRoundRect(RectF(0f, 0f, w, h), 10 * d, 10 * d, Path.Direction.CW)
        }
        canvas.save()
        canvas.translate(b.left.toFloat(), b.top.toFloat())
        // 🖼️ 테만 두르는 모양은 **속을 안 칠한다** — 뒤가 그대로 다 보인다
        if (!Memo.shapeIsOutlineOnly(kind)) canvas.drawPath(path, fill)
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

    /** 선 굵기의 절반만큼 안으로 들인 네모. 안 들이면 선이 판 밖으로 잘려 나간다. */
    private fun inset(w: Float, h: Float): RectF {
        val s = edge.strokeWidth / 2f
        return RectF(s, s, w - s, h - s)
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

    /**
     * ☁️ **뭉게구름** — 2026-08-15 다시 그렸다.
     *
     * 사용자가 폰에서 짚었다: *"메모지 모양 구름 어정쩡해. 진짜 구름 느낌 만들든가 빼."*
     * 맞는 말이었다. 처음 것은 **위아래 똑같은 크기의 혹**을 같은 간격으로 둘렀는데,
     * 그건 구름이 아니라 **레이스 무늬**다. 구름으로 안 읽힌 이유가 셋이었다:
     *
     * ① **밑이 평평해야 구름이다.** 진짜 구름은 아래가 눌린 듯 반듯하다 —
     *    아래까지 동글동글하면 그냥 '울퉁불퉁한 알약'이 된다.
     * ② **혹의 크기가 달라야 한다.** 다 같으면 사람 눈이 '무늬'로 읽는다.
     *    큰 혹·작은 혹을 섞어야 덩어리로 보인다.
     * ③ **혹이 서로 깊이 겹쳐야 한다.** 살짝만 닿으면 사이에 목이 생겨 구슬로 보인다.
     *    이웃한 두 혹의 반지름 합이 간격보다 넉넉히 크게 잡는다.
     *
     * ## 🚨 ④ **혹 크기는 높이만 보고 정하면 안 된다** (가상 폰이 잡아 줬다)
     *
     * 처음엔 반지름을 `높이 × 비율` 로만 잡았다. 넓은 메모에서는 멀쩡했는데
     * **짧은 메모("구름" 두 글자)에서 통째로 깨졌다** — 화면에 위·아래 호 두 줄만
     * 남고 구름이 없었다. 셈해 보니 이랬다:
     *
     * ```
     * 메모 w=198 h=183  →  가장 큰 혹 반지름 97  →  지름 194 ≒ 메모 폭 전체
     * 혹 셋이 거의 한자리에 겹쳐 **메모보다 큰 원 하나**가 되고, 좌우가 잘린다
     * ```
     *
     * 구름은 **가로로 길어야** 구름이다. 그래서 혹 크기에 **폭도 함께** 물린다.
     * ⚠️ 이 잘못은 미리보기에서 못 봤다 — 미리보기의 메모 높이에 **구름의 덤 여백
     *    20dp 를 안 더했기** 때문이다. 크기를 틀리면 미리보기가 거짓말을 한다.
     */
    private fun cloud(w: Float, h: Float) {
        val base = h * 0.56f                       // ① 이 아래는 평평한 바닥
        val out = Path().apply {
            addRoundRect(RectF(0f, base, w, h), (h - base) * 0.5f, (h - base) * 0.5f,
                Path.Direction.CW)
        }
        // ④ 높이로도 폭으로도 넘치지 않는 크기. 3.4 는 "좁은 메모에도 혹이 셋은 보인다"
        val rMax = minOf(h * 0.53f, w / 3.4f)
        /*
         * ③ 간격을 가장 큰 혹보다 좁게 잡아 이웃끼리 반드시 겹치게.
         *
         * ⚠️ **위 끝을 못 박아 둔다.** 개수가 `폭 ÷ 혹 크기` 로 정해지는데 둘 다
         *    **바깥에서 오는 값**이다. 아주 넓고 납작한 메모가 들어오면 혹이 수백 개가
         *    되고, 혹마다 [Path.op] 를 부르므로 그리기가 통째로 멈춘다.
         *    늘 떠 있는 오버레이라 한 번 멈추면 폰이 먹통이 된다.
         */
        val lobes = Math.round(w / (rMax * 1.15f)).coerceIn(3, 24)
        val step = w / lobes
        // ② 큰 혹·작은 혹을 섞는다(가장 큰 것을 1 로 본 비율). 다 같으면 레이스가 된다.
        //    ⚠️ 가장 작은 둘(0.64+0.72)의 합이 1.15 보다 커야 이웃끼리 안 벌어진다
        val mul = floatArrayOf(0.75f, 1.00f, 0.64f, 0.89f, 0.72f)
        val bump = Path()
        for (i in 0 until lobes) {
            val r = rMax * mul[i % mul.size]
            bump.reset()
            bump.addCircle(step * i + step / 2f, base, r, Path.Direction.CW)
            out.op(bump, Path.Op.UNION)
        }
        path.set(out)
    }

    /** 🌊 가장자리가 물결치는 종이. 위아래를 같은 파장으로 오르내린다. */
    private fun wave(w: Float, h: Float) {
        val a = 4.5f * d                                     // 물결 높이
        // 구름과 같은 이유로 위 끝을 둔다 — 개수가 바깥에서 오는 폭을 따라간다
        val n = Math.round(w / (26 * d)).coerceIn(2, 40)     // 물결 개수
        val s = w / n
        path.moveTo(0f, a)
        for (i in 0 until n) {                      // 위쪽 — 왼쪽에서 오른쪽으로
            val x = s * i
            path.quadTo(x + s * 0.25f, a - a * 1.7f, x + s * 0.5f, a)
            path.quadTo(x + s * 0.75f, a + a * 1.7f, x + s, a)
        }
        path.lineTo(w, h - a)
        for (i in n downTo 1) {                     // 아래쪽 — 되돌아오며
            val x = s * i
            path.quadTo(x - s * 0.25f, h - a + a * 1.7f, x - s * 0.5f, h - a)
            path.quadTo(x - s * 0.75f, h - a - a * 1.7f, x - s, h - a)
        }
        path.close()
    }

    /**
     * 💗 **하트 메모지** — 사용자가 콕 집어 요청한 것 (2026-08-15:
     * *"이 메모장을 하트 하나 만들어 봐"*).
     *
     * ## 어려운 점: 하트는 **글자가 앉을 자리가 좁다**
     * 위는 가운데가 파이고 아래는 한 점으로 모인다. 네모라면 다 쓸 수 있는 자리를
     * 하트는 위아래로 잘라 먹는다. 글자를 그대로 두면 파인 곳에 걸린다.
     *
     * → **위아래로 자리를 넉넉히 내주고**([extraTopDp]·[extraBottomDp]) 글자는
     *   가운데 띠에만 앉게 한다. 하트에서 가장 넓은 곳이 거기다.
     * → 가로로 길쭉한 메모에서는 저절로 **넓은 하트**가 된다. 그게 오히려 읽기 좋다.
     */
    private fun heart(w: Float, h: Float) {
        /*
         * 👀 **한 번 틀렸다가 그림으로 보고 고쳤다** (2026-08-15).
         *
         * 처음엔 곡선 **두 개**로 그렸다 — 아래 끝에서 봉우리를 돌아 가운데로, 좌우 하나씩.
         * 그러면 조종점 하나가 '옆으로 벌리기'와 '봉우리 세우기'를 **겸해야** 해서
         * 둘 다 어중간해진다. 그려 보니 **열기구**처럼 나왔다 — 봉우리는 가운데로 몰리고
         * 허리는 잘록하고.
         *
         * → 반쪽마다 곡선을 **둘로 나눈다**: ① 아래 끝 → 옆구리(밖으로 한껏 부풀린다)
         *   ② 옆구리 → 가운데 파인 곳(여기서 봉우리를 세운다). 하나가 한 가지 일만 하니
         *   양쪽 다 제대로 나온다.
         *
         * 숫자는 **가로세로 1인 칸**을 기준으로 잡고 폭·높이에 곱한다 — 그래야
         * 가로로 긴 메모에서는 저절로 **넓은 하트**가 된다.
         */
        fun x(f: Float) = w * f
        fun y(f: Float) = h * f
        path.moveTo(x(0.50f), y(1.00f))                                   // 아래 뾰족한 끝
        path.cubicTo(x(0.05f), y(0.62f), x(0.00f), y(0.26f), x(0.25f), y(0.13f))
        path.cubicTo(x(0.40f), y(0.05f), x(0.48f), y(0.15f), x(0.50f), y(0.24f))
        path.cubicTo(x(0.52f), y(0.15f), x(0.60f), y(0.05f), x(0.75f), y(0.13f))
        path.cubicTo(x(1.00f), y(0.26f), x(0.95f), y(0.62f), x(0.50f), y(1.00f))
        path.close()
    }

    /** 🎟 **티켓** — 양옆이 반달로 파인 표. 파인 곳이 '뜯는 자리'로 읽힌다. */
    private fun ticket(w: Float, h: Float) {
        val out = Path().apply {
            addRoundRect(RectF(0f, 0f, w, h), 8 * d, 8 * d, Path.Direction.CW)
        }
        val r = h * 0.22f
        val bite = Path()
        // 왼쪽·오른쪽에서 반달만큼 **파낸다**
        bite.addCircle(0f, h / 2f, r, Path.Direction.CW)
        out.op(bite, Path.Op.DIFFERENCE)
        bite.reset(); bite.addCircle(w, h / 2f, r, Path.Direction.CW)
        out.op(bite, Path.Op.DIFFERENCE)
        path.set(out)
    }

    /** 🎀 **리본 배너** — 양끝이 제비꼬리로 파인 띠. 상장·머리띠에서 보던 그것. */
    private fun banner(w: Float, h: Float) {
        val n = minOf(w * 0.10f, h * 0.42f)   // 제비꼬리 깊이 (좁은 메모에서 안 넘치게)
        path.moveTo(0f, 0f)
        path.lineTo(w, 0f)
        path.lineTo(w - n, h / 2f)            // 오른쪽 제비꼬리
        path.lineTo(w, h)
        path.lineTo(0f, h)
        path.lineTo(n, h / 2f)                // 왼쪽 제비꼬리
        path.close()
    }

    /**
     * 💭 **생각풍선** — 말풍선과 갈래가 다르다. 꼬리 대신 **방울 셋**이 따라간다.
     * 가장자리도 몽글몽글해야 '생각'으로 읽힌다.
     */
    private fun thought(w: Float, h: Float) {
        val tail = 13 * d                     // 방울이 앉을 아래 자리
        val body = h - tail
        val out = Path().apply {
            addRoundRect(RectF(0f, 0f, w, body), body * 0.46f, body * 0.46f,
                Path.Direction.CW)
        }
        // 가장자리에 몽글몽글한 혹 — 구름처럼 위쪽에만 얹는다
        val bump = Path()
        val lobes = Math.round(w / (body * 0.62f)).coerceIn(3, 14)
        val step = w / lobes
        val mul = floatArrayOf(0.30f, 0.22f, 0.27f)
        for (i in 0 until lobes) {
            bump.reset()
            bump.addCircle(step * i + step / 2f, body * 0.30f, body * mul[i % mul.size],
                Path.Direction.CW)
            out.op(bump, Path.Op.UNION)
        }
        // 방울 셋 — 왼쪽 아래로 작아지며 흩어진다
        val dots = arrayOf(
            floatArrayOf(0.22f, 0.42f), floatArrayOf(0.13f, 0.26f),
            floatArrayOf(0.07f, 0.16f)
        )
        for ((i, dd) in dots.withIndex()) {
            bump.reset()
            bump.addCircle(w * dd[0], body + tail * (0.30f + i * 0.30f), tail * dd[1],
                Path.Direction.CW)
            out.op(bump, Path.Op.UNION)
        }
        path.set(out)
    }

    /**
     * ⌜⌝ **모서리만** — 네 귀퉁이에 ㄱ자만 긋는다.
     *
     * 글을 가두지 않으면서 '여기가 메모다'만 말해 주는 가장 조용한 모양이다.
     * 뒤가 거의 다 보이므로 이 앱의 통과와 가장 잘 맞는다.
     */
    private fun corners(w: Float, h: Float) {
        val s = edge.strokeWidth / 2f
        val a = minOf(w, h) * 0.24f           // ㄱ자 한 변의 길이
        val l = s; val t = s; val r = w - s; val b = h - s
        path.moveTo(l, t + a); path.lineTo(l, t); path.lineTo(l + a, t)   // ⌜
        path.moveTo(r - a, t); path.lineTo(r, t); path.lineTo(r, t + a)   // ⌝
        path.moveTo(l, b - a); path.lineTo(l, b); path.lineTo(l + a, b)   // ⌞
        path.moveTo(r - a, b); path.lineTo(r, b); path.lineTo(r, b - a)   // ⌟
    }

    /** ✏️ 밑줄 하나. 종이가 아예 없다 — 뒤가 100% 다 보인다. */
    private fun underline(w: Float, h: Float) {
        val y = h - edge.strokeWidth
        path.moveTo(edge.strokeWidth, y)
        path.lineTo(w - edge.strokeWidth, y)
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
