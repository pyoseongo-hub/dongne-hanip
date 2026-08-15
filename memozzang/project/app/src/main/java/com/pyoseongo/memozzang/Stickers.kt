package com.pyoseongo.memozzang

import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path

/**
 * ⭐ **스티커** (2026-08-15) — 메모 왼쪽에 붙는 작은 그림.
 *
 * 🚨 **전부 우리가 직접 그린다.** 남의 이모티콘·아이콘을 가져오면 저작권 문제가 된다
 * (이 앱은 쿠팡·브랜드 로고·타사 사진을 안 쓰는 것과 같은 선을 지킨다).
 * 그림 파일도 안 쓴다 — [Path] 로 그리면 어떤 크기에서도 안 뭉개지고, 앱 용량도 안 는다.
 *
 * 사용자 지시(2026-08-15): *"꾸미고 싶은 욕구를 충족시킬 만한 꾸미기."*
 * 카카오톡 이모티콘이 10년간 7,000억 원어치 팔린 시장이 이 갈래다
 * (근거는 `docs-수익-계획.md`). 파는 단위는 낱개가 아니라 **한 벌**이므로,
 * 스티커도 낱개가 아니라 **묶음 하나**에 섞여 팔린다 ([Plus.bundle]).
 */
object Stickers {

    private val p = Paint(Paint.ANTI_ALIAS_FLAG)
    private val path = Path()

    /**
     * 스티커마다 정해 둔 색. 글자 색과 따로 논다 — 빨간 하트는 빨개야 하트다.
     *
     * 🎨 **2026-08-15 에 색을 한 번 눕혔다** (사용자: *"촌스러"*).
     * 원색에 가까울수록 클립아트로 보인다. 채도를 한 단계 낮추고 밝기를 올려
     * **파스텔 쪽**으로 옮겼다 — 요즘 스티커·아이콘이 그 자리에 있다.
     */
    fun colorOf(kind: Int): Int = when (kind) {
        Memo.STICKER_HEART -> Color.parseColor("#FF7A93")
        Memo.STICKER_STAR -> Color.parseColor("#FFD36E")
        Memo.STICKER_SPARKLE -> Color.parseColor("#FFE27A")
        Memo.STICKER_CHECK -> Color.parseColor("#6FE3B0")
        Memo.STICKER_FLOWER -> Color.parseColor("#FFB6CE")
        Memo.STICKER_RIBBON -> Color.parseColor("#FF9BB3")   // 🎀 주황 → 분홍 (리본은 분홍이다)
        Memo.STICKER_PAW -> Color.parseColor("#FFAFC5")      // 🐾 분홍 젤리
        Memo.STICKER_CLOVER -> Color.parseColor("#8BE0A0")   // 🍀
        Memo.STICKER_MOON -> Color.parseColor("#FFE29A")     // 🌙
        Memo.STICKER_CROWN -> Color.parseColor("#FFCE72")    // 👑
        Memo.STICKER_BUTTERFLY -> Color.parseColor("#C3AEFF") // 🦋
        else -> Color.TRANSPARENT
    }

    /**
     * ✨ **윤기 한 점** — 왼쪽 위에 얹는 작고 흰 빛.
     *
     * 2026-08-15 사용자: *"촌스러."* 찾아보니 요즘 스티커·아이콘은 **말랑하고 도톰한**
     * 쪽이고, 우리 것은 **납작한 단색 실루엣**이라 옛날 클립아트로 읽혔다.
     * 3D로 그릴 것도 없이 **빛 한 점**만 얹어도 덩어리에 두께가 생긴다 —
     * 값이 거의 안 들고 작은 크기에서도 안 지저분한, 가장 싼 한 수다.
     *
     * ⚠️ 체크·반짝처럼 **가느다란 것에는 안 얹는다.** 얹을 살이 없어 얼룩으로만 보인다.
     *
     * 🚨 **반드시 스티커 안으로 잘라 낸다**([Canvas.clipPath]). 미리보기로 그려 보고
     *    알았다 — 안 자르면 빛이 스티커 **밖까지 번져** 어두운 배경 위에 **허연 얼룩**이
     *    뜬다. 발자국의 발가락 옆, 초승달의 파인 쪽에서 특히 험하게 보였다.
     *    잘라 두면 자리를 조금 잘못 잡아도 최악이 '안 보임'이라 안전하다.
     */
    private fun glint(canvas: Canvas, kind: Int, cx: Float, cy: Float, r: Float) {
        if (kind == Memo.STICKER_CHECK || kind == Memo.STICKER_SPARKLE) return
        p.style = Paint.Style.FILL
        p.color = Color.argb(115, 255, 255, 255)
        canvas.save()
        canvas.clipPath(path)                     // ← 빛은 스티커 안에서만
        canvas.rotate(-28f, cx, cy)
        canvas.drawOval(
            cx - r * 0.44f, cy - r * 0.60f, cx - r * 0.12f, cy - r * 0.16f, p
        )
        canvas.restore()
    }

    /**
     * 뾰족한 다각형을 **모서리가 둥근** 다각형으로 그린다.
     *
     * 🚨 여기가 "촌스러"의 가장 큰 몫이었다. 별·왕관을 `lineTo` 로만 이으면
     * 꼭짓점이 **면도날처럼** 서고, 그 각진 맛이 2000년대 클립아트의 인상 그 자체다.
     * 같은 꼭짓점이라도 살짝 굴리면 **말랑한 스티커**로 읽힌다 — 형태는 그대로 두고
     * 인상만 바꾸는 방법이라 값이 싸다.
     *
     * @param pts (x,y) 를 늘어놓은 배열. 닫힌 다각형으로 본다.
     * @param rad 굴릴 반지름(px). 변 길이의 절반을 넘지 않게 저절로 줄어든다.
     */
    private fun roundedPoly(pts: FloatArray, rad: Float) {
        val n = pts.size / 2
        if (n < 3) return
        fun x(i: Int) = pts[((i + n) % n) * 2]
        fun y(i: Int) = pts[((i + n) % n) * 2 + 1]
        for (i in 0 until n) {
            val px = x(i - 1); val py = y(i - 1)
            val cx = x(i);     val cy = y(i)
            val nx = x(i + 1); val ny = y(i + 1)
            // 앞뒤 변 길이의 절반을 넘지 않게 — 넘으면 모서리가 서로 먹는다
            val d1 = Math.hypot((cx - px).toDouble(), (cy - py).toDouble()).toFloat()
            val d2 = Math.hypot((nx - cx).toDouble(), (ny - cy).toDouble()).toFloat()
            val r = minOf(rad, d1 / 2f, d2 / 2f)
            val ax = cx + (px - cx) / d1 * r
            val ay = cy + (py - cy) / d1 * r
            val bx = cx + (nx - cx) / d2 * r
            val by = cy + (ny - cy) / d2 * r
            if (i == 0) path.moveTo(ax, ay) else path.lineTo(ax, ay)
            path.quadTo(cx, cy, bx, by)          // 꼭짓점을 스쳐 지나가며 굴린다
        }
        path.close()
    }

    /**
     * [cx],[cy] 를 가운데로, 지름 [size] 로 그린다.
     * 글자 크기에 비례해 커지므로 큰글씨에서도 균형이 안 깨진다.
     */
    fun draw(canvas: Canvas, kind: Int, cx: Float, cy: Float, size: Float) {
        if (kind == Memo.STICKER_NONE || size <= 0f) return
        val r = size / 2f
        p.color = colorOf(kind)
        p.style = Paint.Style.FILL
        path.reset()
        when (kind) {
            Memo.STICKER_HEART -> heart(cx, cy, r)
            Memo.STICKER_STAR -> star(cx, cy, r)
            Memo.STICKER_CHECK -> {
                // 체크만 선으로 그린다 — 채우면 뭉쳐 보인다
                p.style = Paint.Style.STROKE
                p.strokeWidth = r * 0.42f
                p.strokeCap = Paint.Cap.ROUND
                p.strokeJoin = Paint.Join.ROUND
                path.moveTo(cx - r * 0.72f, cy + r * 0.02f)
                path.lineTo(cx - r * 0.18f, cy + r * 0.6f)
                path.lineTo(cx + r * 0.74f, cy - r * 0.62f)
            }
            Memo.STICKER_SPARKLE -> sparkle(cx, cy, r)
            Memo.STICKER_FLOWER -> flower(cx, cy, r)
            Memo.STICKER_RIBBON -> ribbon(cx, cy, r)
            Memo.STICKER_PAW -> paw(cx, cy, r)
            Memo.STICKER_CLOVER -> clover(cx, cy, r)
            Memo.STICKER_MOON -> moon(cx, cy, r)
            Memo.STICKER_CROWN -> crown(cx, cy, r)
            Memo.STICKER_BUTTERFLY -> butterfly(cx, cy, r)
            else -> return
        }
        canvas.drawPath(path, p)
        // 꽃 가운데의 심 — 한 겹 더 있어야 꽃으로 읽힌다.
        // 노랑은 너무 셌다(데이지 클립아트) → 같은 분홍 계열로 눕혔다
        if (kind == Memo.STICKER_FLOWER) {
            p.style = Paint.Style.FILL
            p.color = Color.parseColor("#FFF0C2")
            canvas.drawCircle(cx, cy, r * 0.3f, p)
        }
        // 나비 몸통 — 날개만 있으면 꽃잎으로 보인다. 검보라는 세서 한 톤 눕혔다
        if (kind == Memo.STICKER_BUTTERFLY) {
            p.style = Paint.Style.FILL
            p.color = Color.parseColor("#8A6FD0")
            canvas.drawRoundRect(
                cx - r * 0.10f, cy - r * 0.68f, cx + r * 0.10f, cy + r * 0.62f,
                r * 0.10f, r * 0.10f, p
            )
        }
        // 리본 가운데 매듭 — 두 고리를 묶어 주는 것이 있어야 나비매듭으로 읽힌다
        if (kind == Memo.STICKER_RIBBON) {
            p.style = Paint.Style.FILL
            p.color = Color.parseColor("#FF7FA0")
            canvas.drawRoundRect(
                cx - r * 0.20f, cy - r * 0.22f, cx + r * 0.20f, cy + r * 0.22f,
                r * 0.13f, r * 0.13f, p
            )
        }
        glint(canvas, kind, cx, cy, r)
    }

    private fun heart(cx: Float, cy: Float, r: Float) {
        // 위쪽 두 봉우리를 곡선으로, 아래는 한 점으로 모은다
        path.moveTo(cx, cy + r * 0.85f)
        path.cubicTo(cx - r * 1.7f, cy - r * 0.25f, cx - r * 0.55f, cy - r * 1.2f, cx, cy - r * 0.35f)
        path.cubicTo(cx + r * 0.55f, cy - r * 1.2f, cx + r * 1.7f, cy - r * 0.25f, cx, cy + r * 0.85f)
        path.close()
    }

    /**
     * ⭐ 별 — 꼭짓점 5개. 안쪽 반지름은 바깥의 0.48.
     *
     * 🚨 **모서리를 굴린다** (2026-08-15 "촌스러"). 예전엔 `lineTo` 로만 이어서
     * 꼭짓점이 면도날처럼 섰다 — 그 각진 맛이 옛날 클립아트의 인상이다.
     * 안쪽 반지름도 0.42 → 0.48 로 올렸다. 너무 깊게 파면 별이 **거미**처럼 마른다.
     */
    private fun star(cx: Float, cy: Float, r: Float) {
        val pts = FloatArray(20)
        for (i in 0 until 10) {
            val rad = if (i % 2 == 0) r else r * 0.48f
            val a = Math.toRadians(-90.0 + i * 36.0)
            pts[i * 2] = cx + (Math.cos(a) * rad).toFloat()
            pts[i * 2 + 1] = cy + (Math.sin(a) * rad).toFloat()
        }
        roundedPoly(pts, r * 0.16f)
    }

    /**
     * ✨ **반짝** — 네 갈래 별. 요즘 스티커·아이콘에서 가장 많이 보이는 모양이다.
     *
     * 오목한 곡선으로 허리를 잘록하게 만드는 것이 전부다 — 직선으로 이으면
     * 그냥 마름모가 되고, 굴리면 별이 아니라 꽃이 된다. 그 사이가 '반짝'이다.
     */
    private fun sparkle(cx: Float, cy: Float, r: Float) {
        val k = r * 0.16f          // 허리가 잘록해지는 정도 (작을수록 날카롭다)
        path.moveTo(cx, cy - r)
        path.quadTo(cx + k, cy - k, cx + r, cy)
        path.quadTo(cx + k, cy + k, cx, cy + r)
        path.quadTo(cx - k, cy + k, cx - r, cy)
        path.quadTo(cx - k, cy - k, cx, cy - r)
        path.close()
        // 작은 짝 하나를 옆에 둔다 — 하나만 있으면 '별', 둘이면 '반짝'으로 읽힌다
        val sx = cx + r * 0.72f; val sy = cy + r * 0.70f; val sr = r * 0.34f
        val k2 = sr * 0.16f
        path.moveTo(sx, sy - sr)
        path.quadTo(sx + k2, sy - k2, sx + sr, sy)
        path.quadTo(sx + k2, sy + k2, sx, sy + sr)
        path.quadTo(sx - k2, sy + k2, sx - sr, sy)
        path.quadTo(sx - k2, sy - k2, sx, sy - sr)
        path.close()
    }

    private fun flower(cx: Float, cy: Float, r: Float) {
        // 꽃잎 다섯 장을 동그라미로
        for (i in 0 until 5) {
            val a = Math.toRadians(-90.0 + i * 72.0)
            val x = cx + (Math.cos(a) * r * 0.55f).toFloat()
            val y = cy + (Math.sin(a) * r * 0.55f).toFloat()
            path.addCircle(x, y, r * 0.45f, Path.Direction.CW)
        }
    }

    /*
     * ── 2026-08-15 에 늘린 다섯 ──────────────────────────────
     * 사용자 지시: *"하트나 고양이 발자국, 별 이런 거. 여자들이 좋아할 만한."*
     * 앞의 다섯(하트·별·체크·꽃·리본)에서 **체크만 성격이 다르다**(할 일 표시).
     * 그래서 늘리는 쪽은 전부 '귀엽다'로 몰았다 — 발자국·클로버·달·왕관·나비.
     *
     * ⚠️ 작게 그려진다는 것을 잊지 말 것. 스티커는 글자 높이의 72% 다 —
     *    선이 가늘거나 조각이 많으면 폰에서 **뭉쳐서 얼룩으로 보인다.**
     *    덩어리는 굵게, 개수는 적게.
     */

    /**
     * 🐾 고양이 발자국 — 사용자가 콕 집어 말한 것. 발가락 넷 + 발바닥 젤리.
     *
     * 👀 **그려 놓고 눈으로 보고 고쳤다** (그림 셈을 파이썬으로 옮겨 먼저 봤다).
     * 처음 값은 발가락이 서로 붙어 **하나의 울퉁불퉁한 띠**가 되고, 발바닥은
     * 너무 아래에 떨어져 **딴 덩어리**로 보였다. 둘을 고쳤다 —
     * 발가락을 양옆으로 벌리고(±0.74), 발바닥을 키워 위로 당겼다.
     */
    private fun paw(cx: Float, cy: Float, r: Float) {
        // 발바닥 — 살짝 눌린 타원이라야 젤리로 보인다. 발가락에 닿을 만큼 위로
        path.addOval(
            cx - r * 0.66f, cy - r * 0.10f, cx + r * 0.66f, cy + r * 0.86f,
            Path.Direction.CW
        )
        // 발가락 넷 — 바깥 둘은 조금 작고 아래로 처져 있다 (진짜 발자국이 그렇다)
        val toes = arrayOf(
            floatArrayOf(-0.74f, -0.30f, 0.24f),
            floatArrayOf(-0.26f, -0.66f, 0.27f),
            floatArrayOf(0.26f, -0.66f, 0.27f),
            floatArrayOf(0.74f, -0.30f, 0.24f)
        )
        for (t in toes) path.addCircle(cx + r * t[0], cy + r * t[1], r * t[2], Path.Direction.CW)
    }

    /**
     * 🍀 네잎클로버 — 잎 넉 장 + 줄기.
     *
     * 👀 **잎 사이의 홈이 보여야 넉 장으로 읽힌다.** 처음엔 잎이 서로 깊이 겹쳐
     * **동그란 덩어리 하나**가 됐다. 밀려난 거리를 키우고(0.42→0.54) 잎을 줄여(0.46→0.40)
     * 홈을 살렸다. 겹침이 0 이 되면 반대로 가운데가 뚫리므로 이 근처가 딱 좋다.
     */
    private fun clover(cx: Float, cy: Float, r: Float) {
        val d = r * 0.54f      // 잎 하나가 중심에서 밀려난 거리
        val lr = r * 0.40f     // 잎 반지름
        for (i in 0 until 4) {
            val a = Math.toRadians(45.0 + i * 90.0)
            val x = cx + (Math.cos(a) * d).toFloat()
            val y = cy + (Math.sin(a) * d).toFloat()
            path.addCircle(x, y, lr, Path.Direction.CW)
        }
        // 줄기 — 짧게 아래로. 없으면 꽃과 구분이 안 된다
        path.moveTo(cx - r * 0.07f, cy + r * 0.34f)
        path.lineTo(cx + r * 0.07f, cy + r * 0.34f)
        path.lineTo(cx + r * 0.03f, cy + r * 0.98f)
        path.lineTo(cx - r * 0.11f, cy + r * 0.98f)
        path.close()
    }

    /** 🌙 초승달 — 동그라미에서 **살짝 비낀 동그라미를 뺀다**. */
    private fun moon(cx: Float, cy: Float, r: Float) {
        val full = Path().apply { addCircle(cx, cy, r * 0.92f, Path.Direction.CW) }
        val bite = Path().apply {
            addCircle(cx + r * 0.42f, cy - r * 0.20f, r * 0.86f, Path.Direction.CW)
        }
        full.op(bite, Path.Op.DIFFERENCE)
        path.set(full)
    }

    /**
     * 👑 왕관 — 뿔 셋에 아래는 반듯한 띠. **모서리를 굴린다** (2026-08-15 "촌스러").
     * 지그재그를 직선으로만 그으면 톱니처럼 서서 클립아트로 읽힌다.
     */
    private fun crown(cx: Float, cy: Float, r: Float) {
        val top = cy - r * 0.72f
        val mid = cy + r * 0.08f
        val bot = cy + r * 0.66f
        roundedPoly(
            floatArrayOf(
                cx - r * 0.92f, mid,
                cx - r * 0.92f, top,               // 왼쪽 뿔
                cx - r * 0.42f, mid + r * 0.06f,
                cx, top - r * 0.18f,               // 가운데 뿔이 가장 높다
                cx + r * 0.42f, mid + r * 0.06f,
                cx + r * 0.92f, top,               // 오른쪽 뿔
                cx + r * 0.92f, mid,
                cx + r * 0.80f, bot,               // 아래 띠는 살짝 좁아진다
                cx - r * 0.80f, bot
            ),
            r * 0.14f
        )
    }

    /**
     * 🦋 나비 — 날개 넉 장. 몸통은 [draw] 가 한 겹 더 얹는다.
     *
     * 👀 **위 날개와 아래 날개의 크기 차이가 나비를 만든다.** 처음엔 넉 장이
     * 거의 같은 크기라 **동그라미 네 개**로 보였다. 위를 키우고 아래를 줄이니
     * 실루엣이 나비가 됐다.
     */
    private fun butterfly(cx: Float, cy: Float, r: Float) {
        // 위 날개 둘 — 크고 바깥으로 넓다
        path.addOval(cx - r * 1.05f, cy - r * 0.95f, cx - r * 0.08f, cy + r * 0.02f,
            Path.Direction.CW)
        path.addOval(cx + r * 0.08f, cy - r * 0.95f, cx + r * 1.05f, cy + r * 0.02f,
            Path.Direction.CW)
        // 아래 날개 둘 — 눈에 띄게 작다. 이 차이가 없으면 나비로 안 읽힌다
        path.addOval(cx - r * 0.68f, cy + r * 0.04f, cx - r * 0.08f, cy + r * 0.74f,
            Path.Direction.CW)
        path.addOval(cx + r * 0.08f, cy + r * 0.04f, cx + r * 0.68f, cy + r * 0.74f,
            Path.Direction.CW)
    }

    /**
     * 🎀 **리본(나비매듭)** — 2026-08-15 에 다시 그렸다.
     *
     * 예전 것은 **삼각형 두 개**였다. 그건 리본이 아니라 **나비넥타이**로 보이고,
     * 색까지 주황이라 더 그랬다. 진짜 나비매듭은 셋으로 되어 있다 —
     * **둥근 고리 두 개 · 가운데 매듭 · 아래로 늘어진 꼬리 두 가닥.**
     * 꼬리가 없으면 아무리 굴려도 나비넥타이에서 못 벗어난다.
     * (매듭은 [draw] 가 한 겹 더 얹는다.)
     */
    private fun ribbon(cx: Float, cy: Float, r: Float) {
        // 고리 둘 — 바깥으로 부풀고 안쪽은 매듭으로 모인다
        for (s in intArrayOf(-1, 1)) {
            path.moveTo(cx + r * 0.10f * s, cy)
            path.cubicTo(
                cx + r * 0.62f * s, cy - r * 0.86f,
                cx + r * 1.16f * s, cy - r * 0.40f,
                cx + r * 0.96f * s, cy + r * 0.06f
            )
            path.cubicTo(
                cx + r * 0.82f * s, cy + r * 0.42f,
                cx + r * 0.40f * s, cy + r * 0.30f,
                cx + r * 0.10f * s, cy
            )
            path.close()
        }
        // 꼬리 둘 — 아래로 늘어진다. 이게 리본과 나비넥타이를 가른다
        for (s in intArrayOf(-1, 1)) {
            path.moveTo(cx + r * 0.06f * s, cy + r * 0.12f)
            path.cubicTo(
                cx + r * 0.24f * s, cy + r * 0.52f,
                cx + r * 0.30f * s, cy + r * 0.72f,
                cx + r * 0.52f * s, cy + r * 0.98f
            )
            path.cubicTo(
                cx + r * 0.28f * s, cy + r * 0.94f,
                cx + r * 0.14f * s, cy + r * 0.66f,
                cx - r * 0.04f * s, cy + r * 0.30f
            )
            path.close()
        }
    }
}
