package com.pyoseongo.memozzang

import android.graphics.Canvas
import android.graphics.Color
import android.graphics.ColorFilter
import android.graphics.DashPathEffect
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PixelFormat
import android.graphics.Rect
import android.graphics.RectF
import android.graphics.Shader
import android.graphics.drawable.Drawable

/**
 * 🗒️ **메모지 모양** — 열여섯 가지를 전부 여기서 **선으로 그린다.**
 *
 * # 2026-08-16: *"촌스러"* 를 듣고 통째로 다시 그렸다
 *
 * 사용자가 폰 화면 여섯 장을 보내며 짚었다 —
 * *"하트가 너무 텍스트 맞추려니 찌그러지네. 너무 칸에 맞추지 말고."*
 * *"테두리를 깔끔히 따든 새로 그리든 해야지. 내가 준 거 너무 그대로 쓰려고 하면 어떻게."*
 * 그리고 세 개만 고쳐 왔더니 — ***"세 가지가 아니라 전부 다."***
 *
 * ## 왜 촌스러웠나 — 원인은 네 가지였다
 *
 * | 원인 | 무엇이 잘못이었나 | 어떻게 고쳤나 |
 * |---|---|---|
 * | ① **평평한 한 색** | 속을 한 가지 색으로 통째로 칠했다. 색종이를 오려 붙인 것처럼 보인다 | 위가 밝고 아래가 진한 **그러데이션** + 위쪽 **윤기** 한 겹 |
 * | ② **거무튀튀한 테** | 거의 모든 모양이 `#3A3A3A` 한 가지 선이었다. 파스텔에 검은 테 = 90년대 클립아트 | 종이와 **같은 계열의 진한 색** ([Paper.rimOf]) |
 * | ③ **각진 모서리** | 뾰족한 꼭짓점이 그대로 남아 있었다 | [Paint.Join.ROUND] · 꼭짓점마다 곡선 |
 * | ④ **칸에 억지로 맞추기** | 하트를 글자 칸에 꽉 채워 납작해졌다 | 두 번 고쳐 봐도 안 돼서 **하트 메모지는 접었다** — 대신 [corners] 의 장식으로 갔다 |
 *
 * ## 🩹 겸사겸사 고친 성능 문제
 *
 * 예전에는 [Path] 를 **[draw] 안에서 매번 새로 만들었다.** 구름·물결은 한 번 그릴 때
 * [Path.op] 를 최대 24번 부른다. '반짝임' 움직임이 켜져 있으면 **1초에 60번**
 * 그 셈을 다시 한다 — 늘 떠 있는 오버레이에서 이건 배터리를 갉아먹는다.
 * → 이제 모양은 [onBoundsChange] 에서 **크기가 바뀔 때만** 만든다.
 *   그리기는 이미 만들어 둔 것을 얹기만 한다.
 *
 * ## 진하기와 터치 통과
 * [Drawable] 자체의 불투명도는 **터치 통과와 무관하다.** 통과를 정하는 것은
 * 창(window)의 alpha(0.78) 하나뿐이다 — 종이를 진하게 칠해도 아래 앱은 그대로 눌린다.
 * 그래도 가상 폰에서 매번 확인할 것. 목숨줄이다.
 */
class MemoShape(
    private val kind: Int,
    /** 진하기 0~200. **0이면 속을 안 칠하고 테두리만** (사용자 지시 2026-08-15). */
    private val alpha: Int,
    private val d: Float          // dp → px 배율
) : Drawable() {

    /** 이 모양의 종이 색에 진하기를 입힌 것. 0이면 속이 없다. */
    private val paper: Int = Paper.colorOf(kind).let { base ->
        if (base == 0 || alpha <= 0 || Memo.shapeIsOutlineOnly(kind)) Color.TRANSPARENT
        else (base and 0x00FFFFFF) or ((alpha * 255 / ALPHA_SPAN).coerceIn(0, 255) shl 24)
    }

    /** 칠할 속이 있는가. 진하기 0 이거나 선 장식이면 없다. */
    private val hasFill: Boolean = Color.alpha(paper) > 0

    /**
     * 테 굵기.
     *
     * ⚠️ **속이 없을 때는 굵어져야 한다.** 진하기를 0까지 내리면 모양을 알아보게 하는
     * 일을 **테가 혼자** 한다 — 그때 실선처럼 가늘면 모양이 통째로 사라진다.
     */
    private val rimW: Float = when {
        !hasFill -> 2.4f * d
        kind == Memo.SHAPE_FRAME -> 2.6f * d
        kind == Memo.SHAPE_DASH -> 2.2f * d      // 점선은 굵어야 '점'이 보인다
        else -> 1.6f * d
    }

    /**
     * ✂️ **다이컷 흰 테** — 요즘 스티커의 그 흰 여백이다.
     *
     * 스티커가 스티커로 보이는 이유의 절반이 이것이다. 배경이 무엇이든 모양을
     * **배경에서 떼어 놓는다.** 종이 계열(메모지·포스트잇·찢은 종이)에는 안 붙인다 —
     * 종이는 오려 낸 것이 아니라 그냥 종이여야 한다.
     */
    private val dieCut: Boolean = hasFill && when (kind) {
        Memo.SHAPE_CLOUD, Memo.SHAPE_THOUGHT, Memo.SHAPE_BANNER,
        Memo.SHAPE_PILL, Memo.SHAPE_WAVE, Memo.SHAPE_TICKET, Memo.SHAPE_BUBBLE -> true
        else -> false
    }

    private val fill = Paint(Paint.ANTI_ALIAS_FLAG)
    private val gloss = Paint(Paint.ANTI_ALIAS_FLAG)
    private val edge = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        // ③ 뾰족한 꼭짓점을 없앤다 — 각진 이음매가 '오려 붙인 색종이' 느낌의 큰 몫이었다
        strokeJoin = Paint.Join.ROUND
        strokeCap = Paint.Cap.ROUND
    }
    private val cut = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeJoin = Paint.Join.ROUND
        strokeCap = Paint.Cap.ROUND
    }

    /** 실루엣. 이것 하나가 채워지고 테가 둘린다. */
    private val path = Path()

    /** 실루엣 **뒤**에 깔리는 조각 — 메모지 묶음의 뒷장, 리본의 접힌 자락. */
    private val back = Path()

    /** 실루엣 **안**에 그늘로 얹는 조각 — 접힌 귀의 뒷면. */
    private val shade = Path()

    /** 실루엣 **위**에 가는 선으로 얹는 조각 — 접힌 자국, 금테의 안쪽 줄. */
    private val deco = Path()

    /**
     * 테 색으로 **속까지 꽉 채워** 그리는 조각 — 지금은 모서리 하트뿐이다.
     *
     * 진하기와 무관하게 늘 그린다. 이 조각은 '종이'가 아니라 **장식**이라,
     * 종이를 0까지 지운 사람도 이건 보여야 모양을 고른 뜻이 산다.
     */
    private val solid = Path()

    /**
     * 이 모양이 성립하려면 있어야 하는 최소 가로·세로(dp).
     *
     * 재는 잣대는 하나다 — **모양이 파먹는 깊이 + 남는 살**. 꼬리표는 왼쪽으로 17dp 를
     * 파고 오른쪽 모서리를 10dp 둥글리니 가로가 34dp 는 돼야 하지만, 세로는 구멍 하나
     * 들어갈 22dp 면 된다. 말풍선은 거꾸로 세로(꼬리 13dp)가 문제다.
     */
    private val minW: Float = when (kind) {
        Memo.SHAPE_TAG -> 40f
        Memo.SHAPE_BANNER -> 40f
        Memo.SHAPE_BUBBLE, Memo.SHAPE_THOUGHT -> 32f
        Memo.SHAPE_POSTIT, Memo.SHAPE_MEMO -> 26f
        else -> 20f
    }
    private val minH: Float = when (kind) {
        Memo.SHAPE_BUBBLE -> 28f          // 꼬리 13 + 몸통
        Memo.SHAPE_THOUGHT -> 30f         // 방울 15 + 몸통
        Memo.SHAPE_POSTIT, Memo.SHAPE_MEMO -> 24f
        Memo.SHAPE_TORN, Memo.SHAPE_CLOUD -> 22f
        else -> 14f
    }

    private var fillShader: LinearGradient? = null
    private var glossShader: LinearGradient? = null
    private var builtW = -1f
    private var builtH = -1f

    // ── 글자가 앉으면 안 되는 자리 ─────────────────────────────
    // 꼬리·홈·물결처럼 모양이 안으로 파인 만큼을 여백으로 물려 준다.
    // ⚠️ 다이컷 흰 테는 밖으로 자라지 않는다(모양 안쪽 절반은 속에 덮인다) — 안 물려도 된다.

    fun extraLeftDp(): Int = when (kind) {
        Memo.SHAPE_TAG -> 20        // 뾰족한 끝 + 끈 구멍
        Memo.SHAPE_PILL -> 12       // 양옆이 완전히 둥글다
        Memo.SHAPE_BANNER -> 16     // 제비꼬리 + 접힌 자리
        Memo.SHAPE_TICKET -> 12     // 반달로 파인 자리
        Memo.SHAPE_THOUGHT -> 18    // 타원이라 좌우 끝이 안으로 파인다 (아래 설명)
        Memo.SHAPE_WAVE -> 9        // 물결이 안으로 들어온 만큼
        Memo.SHAPE_CLOUD -> 8
        Memo.SHAPE_FRAME -> 8       // 금테 안쪽 줄
        Memo.SHAPE_DOUBLE -> 10     // 겹테 안쪽 줄
        else -> 0
    }

    /**
     * 오른쪽 여백(dp).
     *
     * 여태 왼쪽만 있었다 — 꼬리표·구름은 왼쪽만 파였기 때문이다. 그런데 하트·티켓·배너는
     * **좌우가 대칭으로 파인다.** 왼쪽만 물리면 글이 오른쪽으로 밀려 한쪽이 잘린다.
     */
    fun extraRightDp(): Int = when (kind) {
        Memo.SHAPE_BANNER -> 16
        Memo.SHAPE_TICKET -> 12
        Memo.SHAPE_PILL -> 12
        Memo.SHAPE_THOUGHT -> 18
        Memo.SHAPE_WAVE -> 9
        Memo.SHAPE_FRAME -> 8
        Memo.SHAPE_DOUBLE -> 10
        Memo.SHAPE_POSTIT -> 12     // 접힌 귀
        Memo.SHAPE_MEMO -> 10       // 뒷장이 비어져 나온 만큼
        else -> 0
    }

    fun extraTopDp(): Int = when (kind) {
        Memo.SHAPE_CLOUD -> 12      // 혹이 위로 부푼다
        Memo.SHAPE_THOUGHT -> 16
        Memo.SHAPE_WAVE -> 9
        Memo.SHAPE_FRAME -> 7
        Memo.SHAPE_DOUBLE -> 9
        else -> 0
    }

    fun extraBottomDp(): Int = when (kind) {
        Memo.SHAPE_BUBBLE -> 15     // 말풍선 꼬리
        Memo.SHAPE_THOUGHT -> 22    // 방울 셋 + 아래로도 파인다
        Memo.SHAPE_TORN -> 9        // 찢은 자국
        Memo.SHAPE_CLOUD -> 4
        Memo.SHAPE_WAVE -> 9
        Memo.SHAPE_UNDER -> 9       // 밑줄이 앉을 자리
        Memo.SHAPE_FRAME -> 7
        Memo.SHAPE_DOUBLE -> 9
        Memo.SHAPE_POSTIT -> 6
        Memo.SHAPE_MEMO -> 10
        else -> 0
    }

    // ── 그리기 ──────────────────────────────────────────────

    override fun onBoundsChange(bounds: Rect) {
        build(bounds.width().toFloat(), bounds.height().toFloat())
    }

    override fun draw(canvas: Canvas) {
        val b = bounds
        val w = b.width().toFloat()
        val h = b.height().toFloat()
        if (w <= 0f || h <= 0f) return
        // 안전그물 — [onBoundsChange] 가 안 불린 경로가 있어도 모양은 반드시 맞는다
        if (w != builtW || h != builtH) build(w, h)

        canvas.save()
        canvas.translate(b.left.toFloat(), b.top.toFloat())

        edge.color = Paper.rimOf(kind)
        edge.strokeWidth = rimW
        // ┈ 점선은 물감에 무늬를 얹어서 만든다. 다른 모양에는 반드시 null 로 되돌린다 —
        //   물감을 돌려 쓰므로 안 지우면 다음 모양까지 점선이 된다
        edge.pathEffect = if (kind == Memo.SHAPE_DASH)
            DashPathEffect(floatArrayOf(6.5f * d, 5.5f * d), 0f) else null

        // ① 뒤에 깔리는 조각 — 메모지 뒷장 · 리본 자락
        if (!back.isEmpty) {
            if (hasFill) {
                fill.shader = null
                fill.color = tint(paper, -0.13f)
                canvas.drawPath(back, fill)
            }
            canvas.drawPath(back, edge)
        }

        // ② 다이컷 흰 테 — 속보다 **먼저** 깔아야 안쪽 절반이 속에 덮인다
        if (dieCut) {
            cut.color = Color.argb(Color.alpha(paper), 255, 255, 255)
            cut.strokeWidth = rimW + CUT * d
            canvas.drawPath(path, cut)
        }

        // ③ 속 — 위가 밝고 아래가 진하다. 한 색으로 칠하면 색종이처럼 보인다
        if (hasFill) {
            fill.shader = fillShader
            canvas.drawPath(path, fill)
            fill.shader = null

            // ④ 윤기 — **모양 안으로 잘라 넣는다.** 안 자르면 밖으로 번져 얼룩이 된다
            //    (스티커에서 똑같은 사고를 냈다: 빛이 모양 밖으로 새어 회색 자국이 됐다)
            canvas.save()
            canvas.clipPath(path)
            gloss.shader = glossShader
            canvas.drawRect(0f, 0f, w, h * 0.62f, gloss)
            gloss.shader = null
            canvas.restore()

            // ⑤ 접힌 귀의 뒷면 그늘
            if (!shade.isEmpty) {
                fill.color = tint(paper, -0.17f)
                canvas.drawPath(shade, fill)
            }
        }

        // ⑥ 테
        canvas.drawPath(path, edge)

        // ⑦ 속까지 채우는 장식 (모서리 하트) — 진하기와 무관하게 늘 그린다
        if (!solid.isEmpty) {
            fill.shader = null
            fill.color = Paper.rimOf(kind)
            canvas.drawPath(solid, fill)
        }

        // ⑧ 가는 덧줄 — 접힌 자국 · 금테 안쪽 줄
        if (!deco.isEmpty) {
            edge.pathEffect = null
            edge.strokeWidth = (rimW * 0.62f).coerceAtLeast(1f * d)
            canvas.drawPath(deco, edge)
        }
        canvas.restore()
    }

    /**
     * 모양을 만든다. **크기가 바뀔 때만** 부른다 — 그리기 안에서 부르면 안 된다.
     *
     * 좌표는 전부 (0,0)~(w,h). 그리기 직전에 canvas 를 옮겨 놓는다.
     * `s` 는 선 굵기의 절반 — 이만큼 안으로 들이지 않으면 테가 판 밖으로 잘려 나간다.
     */
    private fun build(w: Float, h: Float) {
        builtW = w
        builtH = h
        path.reset(); back.reset(); shade.reset(); deco.reset(); solid.reset()
        if (w <= 0f || h <= 0f) return
        val s = rimW / 2f + (if (dieCut) CUT * d / 2f else 0f)

        /*
         * 🛟 **너무 작으면 모양을 포기하고 둥근 네모로 물러선다.**
         *
         * 모양마다 "여기서 n dp 를 판다"는 셈이 들어 있다. 메모가 그 n 보다 작으면
         * 셈이 뒤집혀 **선이 저 혼자 꼬인 매듭**이 된다. 화면 회전 도중의 찰나에
         * 실제로 그런 크기가 들어온다.
         *
         * 🚨 **하나의 숫자로 가로·세로를 같이 재면 안 된다.** 처음에 44dp 하나로 재게
         *    짰다가 알아챘다 — 한 줄짜리 메모의 높이는 40dp 안팎이라 **모든 한 줄 메모가
         *    통째로 둥근 네모가 될 뻔했다.** 모양이 조용히 다 사라지는데 빌드도 검사도
         *    통과한다. 꼬리표는 **가로만** 넓으면 되고 말풍선은 **세로만** 있으면 된다.
         */
        if (w - 2 * s < minW * d || h - 2 * s < minH * d) {
            path.addRoundRect(
                RectF(s, s, maxOf(s + 1f, w - s), maxOf(s + 1f, h - s)),
                8 * d, 8 * d, Path.Direction.CW)
            makeShaders(h)
            return
        }

        when (kind) {
            Memo.SHAPE_MEMO -> memo(w, h, s)
            Memo.SHAPE_POSTIT -> postIt(w, h, s)
            Memo.SHAPE_BUBBLE -> bubble(w, h, s)
            Memo.SHAPE_TORN -> torn(w, h, s)
            Memo.SHAPE_CLOUD -> cloud(w, h, s)
            Memo.SHAPE_TAG -> tag(w, h, s)
            Memo.SHAPE_PILL -> path.addRoundRect(
                RectF(s, s, w - s, h - s), (h - 2 * s) / 2f, (h - 2 * s) / 2f, Path.Direction.CW)
            Memo.SHAPE_WAVE -> scallop(w, h, s)
            Memo.SHAPE_UNDER -> underline(w, h)
            Memo.SHAPE_TICKET -> ticket(w, h, s)
            Memo.SHAPE_BANNER -> banner(w, h, s)
            Memo.SHAPE_THOUGHT -> thought(w, h, s)
            Memo.SHAPE_CORNER -> corners(w, h, s)
            Memo.SHAPE_FRAME -> frame(w, h, s)
            Memo.SHAPE_DOUBLE -> {                 // 두 겹 테 — 문구점 편지지 느낌
                val g = 5.5f * d
                path.addRoundRect(RectF(s, s, w - s, h - s), 13 * d, 13 * d, Path.Direction.CW)
                path.addRoundRect(
                    RectF(s + g, s + g, w - s - g, h - s - g), 9 * d, 9 * d, Path.Direction.CW)
            }
            // 점선 카드 · 그 밖의 것은 둥근 네모
            else -> path.addRoundRect(RectF(s, s, w - s, h - s), 13 * d, 13 * d, Path.Direction.CW)
        }

        makeShaders(h)
    }

    /** 속을 칠할 물감 두 벌 — 그러데이션과 윤기. 크기가 바뀔 때만 새로 만든다. */
    private fun makeShaders(h: Float) {
        // ① 평평한 한 색을 없앤다 — 위 9% 밝게, 아래 8% 어둡게
        fillShader = if (hasFill)
            LinearGradient(0f, 0f, 0f, h, tint(paper, 0.09f), tint(paper, -0.08f),
                Shader.TileMode.CLAMP) else null
        // 윤기는 종이가 진할수록 세게 — 옅은 종이에 흰 빛을 얹으면 뿌옇기만 하다
        glossShader = LinearGradient(0f, 0f, 0f, h * 0.62f,
            Color.argb(GLOSS * Color.alpha(paper) / 255, 255, 255, 255), Color.TRANSPARENT,
            Shader.TileMode.CLAMP)
    }

    // ── 모양들 ──────────────────────────────────────────────

    /**
     * 📝 **크림 메모지** — 한 장이 아니라 **묶음**이다.
     *
     * 포스트잇과 갈라 놓아야 했다. 둘 다 '귀가 접힌 네모'면 목록에서 같은 것이 두 개다.
     * → 메모지는 **뒷장이 살짝 비어져 나오게** 했다. 겹친 종이는 저절로 입체로 보이고,
     *   진하기를 0으로 내려도 **테 두 겹**이 남아 여전히 묶음으로 읽힌다.
     */
    private fun memo(w: Float, h: Float, s: Float) {
        val off = STACK * d
        val r = 10 * d
        back.addRoundRect(RectF(off + s, off + s, w - s, h - s), r, r, Path.Direction.CW)
        path.addRoundRect(RectF(s, s, w - off - s, h - off - s), r, r, Path.Direction.CW)
    }

    /**
     * 🟨 **포스트잇** — 모서리가 각지고 오른쪽 아래 귀가 말려 올라간다.
     *
     * 🚨 예전에는 말린 귀를 **테두리 색으로 칠했다.** 테두리 색은 거의 검정이라
     * 노란 쪽지에 **검은 삼각형**이 붙어 있는 꼴이었다 — 폰 화면에서 제일 먼저 눈에 띈
     * 촌스러움이었다. 이제 **종이 색을 어둡게 한 그늘**로 칠하고, 말린 자국은
     * 안으로 휜 곡선으로 긋는다. 그래야 '접혔다'로 읽힌다.
     */
    private fun postIt(w: Float, h: Float, s: Float) {
        val f = FOLD * d
        val r = 2.5f * d                       // 쪽지는 거의 각지다 — 아주 조금만 둥글린다
        path.moveTo(s + r, s)
        path.lineTo(w - s - r, s)
        path.quadTo(w - s, s, w - s, s + r)
        path.lineTo(w - s, h - s - f)
        path.lineTo(w - s - f, h - s)          // 말려 올라간 귀
        path.lineTo(s + r, h - s)
        path.quadTo(s, h - s, s, h - s - r)
        path.lineTo(s, s + r)
        path.quadTo(s, s, s + r, s)
        path.close()
        // 말린 귀의 뒷면 — 빗변에서 **안으로 휘어** 들어온다
        val cx = w - s - f * 0.40f
        val cy = h - s - f * 0.40f
        shade.moveTo(w - s, h - s - f)
        shade.quadTo(cx, cy, w - s - f, h - s)
        shade.close()
        deco.moveTo(w - s, h - s - f)
        deco.quadTo(cx, cy, w - s - f, h - s)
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
    /**
     * 💬 **말풍선** — 꼬리를 곡선으로 다시 그렸다.
     *
     * 예전 꼬리는 **직선 삼각형**이었다. 만화의 말풍선 꼬리는 삼각형이 아니라
     * **한쪽으로 휘어 가늘어지는** 모양이다 — 직선이면 '깃발'처럼 보인다.
     */
    private fun bubble(w: Float, h: Float, s: Float) {
        val tail = TAIL * d
        val r = minOf(16 * d, (h - 2 * s - tail) * 0.45f).coerceAtLeast(4 * d)
        val body = Path().apply {
            addRoundRect(RectF(s, s, w - s, h - s - tail), r, r, Path.Direction.CW)
        }
        val by = h - s - tail                                  // 몸통 아랫변
        val tw = minOf(19 * d, (w - 2 * s) * 0.34f)            // 꼬리 폭
        val bx = minOf(s + r + 9 * d, w - s - tw - 3 * d).coerceAtLeast(s + 1 * d)
        val top = maxOf(s + 1 * d, by - r * 0.55f)             // 몸통 **안**에서 시작해야 틈이 없다
        val tip = Path().apply {
            moveTo(bx, top)
            // 바깥으로 휘어 내려가는 왼쪽 선 → 끝점 → 안으로 돌아 올라오는 오른쪽 선
            cubicTo(bx + tw * 0.10f, by + tail * 0.50f, bx + tw * 0.17f, by + tail * 0.82f,
                bx + tw * 0.06f, h - s)
            cubicTo(bx + tw * 0.52f, by + tail * 0.60f, bx + tw * 0.80f, by + tail * 0.20f,
                bx + tw, top)
            close()
        }
        body.op(tip, Path.Op.UNION)
        path.set(body)
    }

    /**
     * 📄 **찢은 종이** — 톱니가 아니라 **찢어진 자국**이어야 한다.
     *
     * 예전에는 같은 크기의 삼각형 아홉 개를 나란히 뒀다. 그건 찢은 자국이 아니라
     * **톱니바퀴**다. 종이를 손으로 찢으면 깊이가 제각각이고 선이 휜다.
     * → 깊이를 들쭉날쭉한 표에서 가져오고, 사이를 **곡선**으로 늘어뜨린다.
     *   표를 쓰므로 같은 메모는 늘 같은 모양이다 — 매번 달라지면 그리기마다 흔들린다.
     */
    private fun torn(w: Float, h: Float, s: Float) {
        val t = 9 * d
        val jag = floatArrayOf(
            0.22f, 0.86f, 0.41f, 1.00f, 0.31f, 0.72f, 0.16f, 0.93f, 0.48f, 0.66f, 0.27f)
        val n = jag.size
        val step = (w - 2 * s) / (n - 1)
        val r = 3 * d
        path.moveTo(s + r, s)
        path.lineTo(w - s - r, s)
        path.quadTo(w - s, s, w - s, s + r)
        path.lineTo(w - s, h - s - t * jag[n - 1])
        for (i in n - 2 downTo 0) {
            val x = s + step * i
            val y = h - s - t * jag[i]
            path.quadTo(x + step * 0.5f, h - s, x, y)   // 사이를 아래로 늘어뜨린다
        }
        path.lineTo(s, s + r)
        path.quadTo(s, s, s + r, s)
        path.close()
    }

    /**
     * ☁️ **뭉게구름**.
     *
     * 사용자가 폰에서 짚었다: *"메모지 모양 구름 어정쩡해. 진짜 구름 느낌 만들든가 빼."*
     * 처음 것은 **위아래 똑같은 크기의 혹**을 같은 간격으로 둘렀다 — 그건 구름이 아니라
     * **레이스 무늬**다. 구름으로 안 읽힌 이유가 셋이었다:
     *
     * ① **밑이 평평해야 구름이다.** 아래까지 동글동글하면 '울퉁불퉁한 알약'이 된다.
     * ② **혹의 크기가 달라야 한다.** 다 같으면 사람 눈이 '무늬'로 읽는다.
     * ③ **혹이 서로 깊이 겹쳐야 한다.** 살짝만 닿으면 사이에 목이 생겨 구슬로 보인다.
     *
     * ## 🚨 ④ **혹 크기는 높이만 보고 정하면 안 된다** (가상 폰이 잡아 줬다)
     * 처음엔 반지름을 `높이 × 비율` 로만 잡았다. **짧은 메모("구름" 두 글자)에서
     * 통째로 깨졌다** — `w=198 h=183 → 반지름 97 → 지름이 메모 폭 전체`. 혹 셋이
     * 한자리에 겹쳐 **메모보다 큰 원 하나**가 되고 좌우가 잘렸다. 그래서 **폭도 함께** 문다.
     *
     * ⚠️ 이 잘못은 미리보기에서 못 봤다 — 미리보기의 메모 높이에 **구름의 덤 여백을
     *    안 더했기** 때문이다. 크기를 틀리면 미리보기가 거짓말을 한다.
     *
     * ## ⑤ 2026-08-16: **색이 주황이었다**
     * 모양을 아무리 고쳐도 **주황 구름**은 클립아트다. [Paper.colorOf] 에서 하늘빛으로 옮겼다.
     */
    private fun cloud(w: Float, h: Float, s: Float) {
        val base = s + (h - 2 * s) * 0.58f                 // ① 이 아래는 평평한 바닥
        val out = Path().apply {
            addRoundRect(RectF(s, base, w - s, h - s), (h - s - base) * 0.5f,
                (h - s - base) * 0.5f, Path.Direction.CW)
        }
        // ④ 높이로도 폭으로도 넘치지 않는 크기. 3.4 는 "좁은 메모에도 혹이 셋은 보인다"
        val rMax = minOf(base - s, (w - 2 * s) / 3.4f)
        if (rMax <= 1f) { path.set(out); return }
        /*
         * ③ 간격을 가장 큰 혹보다 좁게 잡아 이웃끼리 반드시 겹치게.
         *
         * ⚠️ **위 끝을 못 박아 둔다.** 개수가 `폭 ÷ 혹 크기` 로 정해지는데 둘 다
         *    **바깥에서 오는 값**이다. 아주 넓고 납작한 메모가 들어오면 혹이 수백 개가
         *    되고, 혹마다 [Path.op] 를 부르므로 그리기가 통째로 멈춘다.
         */
        val lobes = Math.round((w - 2 * s) / (rMax * 1.15f)).coerceIn(3, 20)
        val step = (w - 2 * s) / lobes
        // ② 큰 혹·작은 혹을 섞는다(가장 큰 것을 1 로 본 비율). 다 같으면 레이스가 된다.
        //    ⚠️ 가장 작은 둘(0.64+0.72)의 합이 1.15 보다 커야 이웃끼리 안 벌어진다
        val mul = floatArrayOf(0.75f, 1.00f, 0.64f, 0.89f, 0.72f)
        val bump = Path()
        for (i in 0 until lobes) {
            bump.reset()
            bump.addCircle(s + step * i + step / 2f, base, rMax * mul[i % mul.size],
                Path.Direction.CW)
            out.op(bump, Path.Op.UNION)
        }
        path.set(out)
    }

    /**
     * 🌊 **물결(스캘럽)** — 사인 곡선에서 **반원 물결**로 바꿨다.
     *
     * 예전 것은 위아래만 사인 곡선으로 오르내렸다. 옆은 반듯한 직선이라
     * '물결친 종이'라기보다 **구겨진 띠**로 보였다. 요즘 다이어리 꾸미기에 쓰는
     * 물결은 **네 변을 두르는 반원**이다 — 레이스·도일리에서 온 모양이다.
     *
     * ⚠️ 물결은 **안으로 들여서** 만든다(반지름만큼). 밖으로 부풀리면 판 밖으로 잘린다.
     */
    private fun scallop(w: Float, h: Float, s: Float) {
        val r = (minOf(w, h) * 0.11f).coerceIn(5.5f * d, 12f * d)
        val l = s + r; val t = s + r; val rr = w - s - r; val bb = h - s - r
        if (rr <= l || bb <= t) {                       // 너무 작은 메모 — 그냥 둥근 네모
            path.addRoundRect(RectF(s, s, w - s, h - s), r, r, Path.Direction.CW)
            return
        }
        val out = Path().apply { addRect(RectF(l, t, rr, bb), Path.Direction.CW) }
        val nx = Math.round((rr - l) / (r * 2f)).coerceIn(1, 18)
        val ny = Math.round((bb - t) / (r * 2f)).coerceIn(1, 14)
        val bump = Path()
        for (i in 0..nx) {
            val x = l + (rr - l) * i / nx
            bump.reset(); bump.addCircle(x, t, r, Path.Direction.CW); out.op(bump, Path.Op.UNION)
            bump.reset(); bump.addCircle(x, bb, r, Path.Direction.CW); out.op(bump, Path.Op.UNION)
        }
        for (j in 1 until ny) {
            val y = t + (bb - t) * j / ny
            bump.reset(); bump.addCircle(l, y, r, Path.Direction.CW); out.op(bump, Path.Op.UNION)
            bump.reset(); bump.addCircle(rr, y, r, Path.Direction.CW); out.op(bump, Path.Op.UNION)
        }
        path.set(out)
    }

    /*
     * 💔 **하트 메모지는 뺐다** (2026-08-16, 사용자가 폰에서 써 보고:
     *    *"하트는 실패. 패스 맞추기 어렵고 의미없다."*).
     *
     * 맞는 판단이다. 하트는 **글자가 앉을 자리와 상극**이다 —
     * 위 가운데가 파이고 아래는 한 점으로 모이는데, 메모 칸은 글을 따라 가로로
     * 길쭉해진다. 비율을 지키게 하면 글자가 하트 밖으로 삐져나오고, 칸에 맞추면
     * 납작해져 하트로 안 보인다. **어느 쪽으로 가도 진다.** 두 번 고쳐 보고 접었다.
     *
     * → 대신 사용자가 길을 알려 줬다: *"모서리만 변경으로 모서리에 작은 하트로 대신해."*
     *   하트를 **글자를 담는 그릇이 아니라 장식**으로 쓰면 그 상극이 아예 없어진다.
     *   [corners] 로 갔다 — 같은 곡선을 작게 네 귀퉁이에 찍는다.
     *
     * ⚠️ [Memo.SHAPE_HEART] 숫자(11)는 **지우지 않는다.** 저장된 값이라 지우고 뒤를
     *    당기면 남의 모양이 하트 자리로 밀려온다. 목록에서만 빼고, 이미 하트로 저장된
     *    메모는 [MemoStore] 가 읽으면서 '없음'으로 바꾼다.
     */

    /** 주어진 네모 **안에** 비율을 지킨 하트를 그린다. 이제 모서리 장식이 쓴다. */
    private fun heartIn(out: Path, ox: Float, oy: Float, w: Float, h: Float) {
        /*
         * 👀 **한 번 틀렸다가 그림으로 보고 고쳤다** (2026-08-15).
         *
         * 처음엔 곡선 **두 개**로 그렸다 — 아래 끝에서 봉우리를 돌아 가운데로, 좌우 하나씩.
         * 그러면 조종점 하나가 '옆으로 벌리기'와 '봉우리 세우기'를 **겸해야** 해서
         * 둘 다 어중간해진다. 그려 보니 **열기구**처럼 나왔다.
         *
         * → 반쪽마다 곡선을 **둘로 나눈다**: ① 아래 끝 → 옆구리(밖으로 한껏 부풀린다)
         *   ② 옆구리 → 가운데 파인 곳(여기서 봉우리를 세운다). 하나가 한 가지 일만 하니
         *   양쪽 다 제대로 나온다.
         */
        fun x(f: Float) = ox + w * f
        fun y(f: Float) = oy + h * f
        out.moveTo(x(0.50f), y(1.00f))                                    // 아래 뾰족한 끝
        out.cubicTo(x(0.05f), y(0.62f), x(0.00f), y(0.26f), x(0.25f), y(0.13f))
        out.cubicTo(x(0.40f), y(0.05f), x(0.48f), y(0.15f), x(0.50f), y(0.24f))
        out.cubicTo(x(0.52f), y(0.15f), x(0.60f), y(0.05f), x(0.75f), y(0.13f))
        out.cubicTo(x(1.00f), y(0.26f), x(0.95f), y(0.62f), x(0.50f), y(1.00f))
        out.close()
    }

    /** 🎟 **티켓** — 양옆이 반달로 파인 표. 파인 곳이 '뜯는 자리'로 읽힌다. */
    private fun ticket(w: Float, h: Float, s: Float) {
        val out = Path().apply {
            addRoundRect(RectF(s, s, w - s, h - s), 9 * d, 9 * d, Path.Direction.CW)
        }
        val r = minOf((h - 2 * s) * 0.24f, (w - 2 * s) * 0.16f)
        if (r > 1f) {
            val bite = Path()
            bite.addCircle(s, h / 2f, r, Path.Direction.CW)          // 왼쪽에서 파낸다
            out.op(bite, Path.Op.DIFFERENCE)
            bite.reset(); bite.addCircle(w - s, h / 2f, r, Path.Direction.CW)
            out.op(bite, Path.Op.DIFFERENCE)
        }
        path.set(out)
    }

    /**
     * 🎀 **리본 배너** — 가운데 판 하나에 양쪽으로 **꼬리 두 짝**이 뻗은 모양.
     *
     * 🚨 **한 번 나비넥타이가 됐다** (미리보기가 잡아 줬다). 처음에는 띠의 **안쪽**을
     *    제비꼬리로 파고, 그 바깥에 접힌 자락을 따로 붙였다. 그러면 파인 곳이
     *    한가운데로 몰려 **나비넥타이**로 보인다 — 리본이 아니다.
     *
     * → 제비꼬리는 **맨 바깥 끝**에만 판다. 그리고 접힌 자리는 조각을 덧붙이는 대신
     *   **꼬리 쪽을 한 톤 어둡게** 칠하고 접힌 자국을 그어 나타낸다. 가운데가 밝고
     *   양쪽 꼬리가 어두우면 눈이 저절로 '가운데 판 + 뒤로 넘어간 꼬리'로 읽는다.
     *   조각을 안 늘리니 글자 자리도 안 먹는다.
     */
    private fun banner(w: Float, h: Float, s: Float) {
        val n = minOf((w - 2 * s) * 0.09f, (h - 2 * s) * 0.34f)   // 제비꼬리 깊이
        val fx = minOf((w - 2 * s) * 0.16f, 16f * d)              // 접힌 자리까지의 거리
        // 띠 — 맨 바깥 끝에만 제비꼬리를 판다
        path.moveTo(s, s)
        path.lineTo(w - s, s)
        path.lineTo(w - s - n, h / 2f)                 // 오른쪽 제비꼬리
        path.lineTo(w - s, h - s)
        path.lineTo(s, h - s)
        path.lineTo(s + n, h / 2f)                     // 왼쪽 제비꼬리
        path.close()
        val l = s + fx; val r = w - s - fx
        if (r <= l) return                             // 너무 좁으면 꼬리 구분 없이 띠 하나
        // 꼬리 쪽 그늘 — [shade] 는 실루엣 위에 얹히므로 제비꼬리 밖으로 안 삐져나간다
        shade.addRect(RectF(s, s, l, h - s), Path.Direction.CW)
        shade.addRect(RectF(r, s, w - s, h - s), Path.Direction.CW)
        deco.moveTo(l, s); deco.lineTo(l, h - s)       // 접힌 자국
        deco.moveTo(r, s); deco.lineTo(r, h - s)
    }

    /**
     * 💭 **생각풍선** — 말풍선과 갈래가 다르다. 꼬리 대신 **방울 셋**이 따라간다.
     *
     * 🔧 2026-08-16: 예전에는 **둥근 네모 위에 혹을 얹었다.** 위만 몽글몽글하고
     * 아래·옆은 반듯해서 '구름 모자를 쓴 알약'이었다. 이제 **타원 둘레를 빙 둘러**
     * 혹을 얹는다 — 어느 쪽에서 봐도 몽글몽글하다.
     *
     * 🚨 **혹을 얹었는데 안 보였다** (미리보기가 잡아 줬다). 혹이 판 밖으로 안 나가게
     *    중심을 반지름만큼 안으로 들였는데, **몸통 타원은 판 끝까지 그려 놨다.**
     *    그러면 혹이 전부 타원 **안쪽에 딱 닿아** 파묻힌다 — 화면에는 매끈한 타원 하나만
     *    남는다. 합치기는 멀쩡히 돌아가고 코드도 안 틀렸는데 **아무것도 안 보이는** 부류다.
     *    → **몸통 타원도 반지름만큼 안으로 들인다.** 그래야 혹이 밖으로 삐져나온다.
     *
     * ## 🔎 2026-08-16: *"분홍 말풍선 좀 작고"* (사용자가 폰에서)
     * 맞는 말인데 **원인이 크기가 아니라 모양**이었다. 몸통이 **타원**이라
     * 네모난 글자 칸의 **네 귀퉁이가 타원 밖으로 나간다** — 한 줄짜리 긴 글일수록
     * 심하다. 글 끝이 풍선 밖에 떠 있으니 풍선이 작아 보인 것이다.
     * → 좌우 여백을 **18dp** 씩(위 16 · 아래 22) 물려 **타원이 글자를 넉넉히 품게**
     *   했다. 여백을 물리면 메모 칸이 커지고, 모양은 칸을 따라 커진다.
     * ⚠️ 타원을 네모에 가깝게 만드는 길도 있었지만 그러면 **알약과 구별이 안 된다.**
     *    타원은 그대로 두고 자리를 내주는 쪽이 맞다.
     */
    private fun thought(w: Float, h: Float, s: Float) {
        val tail = 15 * d                              // 방울이 앉을 아래 자리
        val bh = h - s - tail                          // 몸통 아랫변
        val out = Path()
        val r = minOf((bh - s) * 0.24f, (w - 2 * s) * 0.12f)
        val ax = (w - 2 * s) / 2f - r
        val ay = (bh - s) / 2f - r
        if (r <= 1f || ax <= r * 0.3f || ay <= r * 0.3f) {   // 너무 작으면 그냥 둥글게
            out.addRoundRect(RectF(s, s, w - s, bh), (bh - s) / 2f, (bh - s) / 2f,
                Path.Direction.CW)
        } else {
            // ⚠️ 판 끝이 아니라 **혹 반지름만큼 들인** 타원이다 (위 🚨 참고)
            out.addOval(RectF(s + r, s + r, w - s - r, bh - r), Path.Direction.CW)
            val cx = w / 2f; val cy = (s + bh) / 2f
            // 둘레를 따라 혹을 얹는다. 개수는 둘레에 맞추되 **위 끝을 못 박는다**
            val n = Math.round((ax + ay) * 3.1f / (r * 1.7f)).coerceIn(6, 18)
            val mul = floatArrayOf(1.00f, 0.76f, 0.92f, 0.68f)
            val bump = Path()
            for (i in 0 until n) {
                val a = (Math.PI * 2.0 * i / n)
                bump.reset()
                bump.addCircle(cx + ax * Math.cos(a).toFloat(), cy + ay * Math.sin(a).toFloat(),
                    r * mul[i % mul.size], Path.Direction.CW)
                out.op(bump, Path.Op.UNION)
            }
        }
        // 방울 셋 — 왼쪽 아래로 작아지며 흩어진다
        val dots = arrayOf(
            floatArrayOf(0.22f, 0.42f), floatArrayOf(0.13f, 0.26f), floatArrayOf(0.07f, 0.16f))
        val bump = Path()
        for (i in dots.indices) {
            bump.reset()
            bump.addCircle(w * dots[i][0], bh + tail * (0.30f + i * 0.30f),
                tail * dots[i][1], Path.Direction.CW)
            out.op(bump, Path.Op.UNION)
        }
        path.set(out)
    }

    /**
     * 🏅 **금테 라벨** — 겹으로 두른 금선.
     *
     * 금테는 **한 줄로는 금테로 안 보인다.** 상장·라벨의 금테는 늘 굵은 줄 안에
     * 가는 줄이 한 겹 더 있다. 그래서 [deco] 에 안쪽 줄을 따로 둔다.
     *
     * 🔧 2026-08-16 부터 **속도 칠한다.** 전에는 '테만'으로 못 박혀 있어서
     *    진하기 슬라이더가 이 모양에서만 먹통이었다.
     */
    private fun frame(w: Float, h: Float, s: Float) {
        val r = 12 * d
        path.addRoundRect(RectF(s, s, w - s, h - s), r, r, Path.Direction.CW)
        val g = 4.5f * d
        if (w - 2 * (s + g) > 2 * d && h - 2 * (s + g) > 2 * d) {
            deco.addRoundRect(RectF(s + g, s + g, w - s - g, h - s - g),
                (r - g * 0.5f).coerceAtLeast(2 * d), (r - g * 0.5f).coerceAtLeast(2 * d),
                Path.Direction.CW)
        }
    }

    /** 🏷 **꼬리표** — 왼쪽이 뾰족하고 끈 구멍이 뚫려 있다. */
    private fun tag(w: Float, h: Float, s: Float) {
        val n = 17 * d                      // 뾰족한 끝까지의 깊이
        val r = 10 * d
        path.moveTo(n, s)
        path.lineTo(w - s - r, s)
        path.quadTo(w - s, s, w - s, s + r)
        path.lineTo(w - s, h - s - r)
        path.quadTo(w - s, h - s, w - s - r, h - s)
        path.lineTo(n, h - s)
        // 뾰족한 끝을 **살짝 둥글린다** — 바늘처럼 뾰족하면 값싸 보인다
        path.quadTo(s + 2 * d, h / 2f + 3.5f * d, s, h / 2f)
        path.quadTo(s + 2 * d, h / 2f - 3.5f * d, n, s)
        path.close()
        // 끈을 꿰는 구멍 — 방향(CCW)에 기대지 않고 **빼서** 뚫는다.
        // 방향에 기대면 채우기 규칙이 바뀌는 순간 구멍이 메워진다.
        val hole = Path().apply { addCircle(n * 0.62f + s, h / 2f, 3.4f * d, Path.Direction.CW) }
        path.op(hole, Path.Op.DIFFERENCE)
    }

    /**
     * 💕 **모서리 하트** — 네 귀퉁이에 작은 하트만 찍는다.
     *
     * 2026-08-16 사용자가 폰에서 써 보고 길을 정해 줬다:
     * *"하트는 실패. 패스 맞추기 어렵고 의미없다. 아니면 모서리만 변경으로
     * 모서리에 작은 하트로 대신해."*
     *
     * ## 왜 이쪽이 맞나
     * 하트를 **글자 담는 그릇**으로 쓰면 진다 — 위가 파이고 아래가 모이는데
     * 메모 칸은 글을 따라 가로로 길어지니 늘 어딘가 부딪힌다. 그런데 **장식**으로
     * 쓰면 그 문제가 통째로 사라진다. 크기도 자리도 우리가 정하면 그만이다.
     * 게다가 이 모양은 원래 *"가장 조용한 모양"* 이라 글을 안 가둔다 —
     * 하트 넷이 붙어도 여전히 조용하고, 뒤는 그대로 다 보인다.
     *
     * 하트는 **속을 채운다**([solid]). 이만큼 작으면 윤곽선만으로는 뭉개져 보인다.
     */
    private fun corners(w: Float, h: Float, s: Float) {
        // 메모가 커도 하트는 커지지 않는다 — 장식이지 그릇이 아니다
        val hw = (minOf(w, h) * 0.22f).coerceIn(9f * d, 17f * d)
        val hh = hw * 0.92f
        val g = 2f * d                        // 귀퉁이에서 살짝 띄운다
        val l = s + g; val t = s + g; val r = w - s - g - hw; val b = h - s - g - hh
        if (r <= l || b <= t) {               // 너무 작으면 가운데 하나만
            heartIn(solid, (w - hw) / 2f, (h - hh) / 2f, hw, hh)
            return
        }
        heartIn(solid, l, t, hw, hh)
        heartIn(solid, r, t, hw, hh)
        heartIn(solid, l, b, hw, hh)
        heartIn(solid, r, b, hw, hh)
    }

    /** ✏️ 밑줄 하나. 종이가 아예 없다 — 뒤가 100% 다 보인다. */
    private fun underline(w: Float, h: Float) {
        val y = h - rimW
        path.moveTo(rimW, y)
        path.lineTo(w - rimW, y)
    }

    /** 색을 밝히거나(f>0) 어둡게(f<0) 한다. **진하기는 그대로 둔다.** */
    private fun tint(c: Int, f: Float): Int {
        fun ch(v: Int): Int =
            (if (f >= 0f) v + (255 - v) * f else v * (1f + f)).toInt().coerceIn(0, 255)
        return Color.argb(Color.alpha(c), ch(Color.red(c)), ch(Color.green(c)), ch(Color.blue(c)))
    }

    // ── Drawable 규약 ──────────────────────────────────────
    override fun setAlpha(alpha: Int) { fill.alpha = alpha }
    override fun setColorFilter(colorFilter: ColorFilter?) { fill.colorFilter = colorFilter }
    @Deprecated("Drawable 이 요구하는 옛 규약")
    override fun getOpacity(): Int = PixelFormat.TRANSLUCENT

    companion object {
        private const val FOLD = 15f        // 포스트잇 말린 귀 크기(dp)
        private const val STACK = 5f        // 메모지 뒷장이 비어져 나온 만큼(dp)
        private const val TAIL = 13f        // 말풍선 꼬리 길이(dp)
        private const val CUT = 3.4f        // 다이컷 흰 테 굵기(dp)
        private const val GLOSS = 74        // 윤기의 세기(0~255). 종이가 진할수록 세진다
        /** 진하기 슬라이더의 최대값 — [OverlayService] 의 `ALPHA_MAX` 와 같아야 한다. */
        private const val ALPHA_SPAN = 200
    }
}
