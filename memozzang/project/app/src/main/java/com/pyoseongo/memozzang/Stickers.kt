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

    /** 스티커마다 정해 둔 색. 글자 색과 따로 논다 — 빨간 하트는 빨개야 하트다. */
    fun colorOf(kind: Int): Int = when (kind) {
        Memo.STICKER_HEART -> Color.parseColor("#FF5C7A")
        Memo.STICKER_STAR -> Color.parseColor("#FFD54F")
        Memo.STICKER_CHECK -> Color.parseColor("#69F0AE")
        Memo.STICKER_FLOWER -> Color.parseColor("#FFB3C7")
        Memo.STICKER_RIBBON -> Color.parseColor("#FF8A65")
        Memo.STICKER_PAW -> Color.parseColor("#FFAFC5")     // 🐾 분홍 젤리
        Memo.STICKER_CLOVER -> Color.parseColor("#7BE38B")  // 🍀
        Memo.STICKER_MOON -> Color.parseColor("#FFE082")    // 🌙
        Memo.STICKER_CROWN -> Color.parseColor("#FFC94D")   // 👑
        Memo.STICKER_BUTTERFLY -> Color.parseColor("#C9A7FF") // 🦋
        else -> Color.TRANSPARENT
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
        // 꽃 가운데의 노란 심 — 한 겹 더 있어야 꽃으로 읽힌다
        if (kind == Memo.STICKER_FLOWER) {
            p.style = Paint.Style.FILL
            p.color = Color.parseColor("#FFD54F")
            canvas.drawCircle(cx, cy, r * 0.3f, p)
        }
        // 나비 몸통 — 날개만 있으면 꽃잎으로 보인다
        if (kind == Memo.STICKER_BUTTERFLY) {
            p.style = Paint.Style.FILL
            p.color = Color.parseColor("#6F4FA8")
            canvas.drawRoundRect(
                cx - r * 0.10f, cy - r * 0.68f, cx + r * 0.10f, cy + r * 0.62f,
                r * 0.10f, r * 0.10f, p
            )
        }
    }

    private fun heart(cx: Float, cy: Float, r: Float) {
        // 위쪽 두 봉우리를 곡선으로, 아래는 한 점으로 모은다
        path.moveTo(cx, cy + r * 0.85f)
        path.cubicTo(cx - r * 1.7f, cy - r * 0.25f, cx - r * 0.55f, cy - r * 1.2f, cx, cy - r * 0.35f)
        path.cubicTo(cx + r * 0.55f, cy - r * 1.2f, cx + r * 1.7f, cy - r * 0.25f, cx, cy + r * 0.85f)
        path.close()
    }

    private fun star(cx: Float, cy: Float, r: Float) {
        // 꼭짓점 5개. 안쪽 반지름은 바깥의 0.42 — 이 비율이 별처럼 보인다
        for (i in 0 until 10) {
            val rad = if (i % 2 == 0) r else r * 0.42f
            val a = Math.toRadians(-90.0 + i * 36.0)
            val x = cx + (Math.cos(a) * rad).toFloat()
            val y = cy + (Math.sin(a) * rad).toFloat()
            if (i == 0) path.moveTo(x, y) else path.lineTo(x, y)
        }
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

    /** 👑 왕관 — 뿔 셋에 아래는 반듯한 띠. */
    private fun crown(cx: Float, cy: Float, r: Float) {
        val top = cy - r * 0.72f
        val mid = cy + r * 0.08f
        val bot = cy + r * 0.66f
        path.moveTo(cx - r * 0.92f, mid)
        path.lineTo(cx - r * 0.92f, top)          // 왼쪽 뿔
        path.lineTo(cx - r * 0.42f, mid + r * 0.06f)
        path.lineTo(cx, top - r * 0.18f)          // 가운데 뿔이 가장 높다
        path.lineTo(cx + r * 0.42f, mid + r * 0.06f)
        path.lineTo(cx + r * 0.92f, top)          // 오른쪽 뿔
        path.lineTo(cx + r * 0.92f, mid)
        path.lineTo(cx + r * 0.80f, bot)          // 아래 띠는 살짝 좁아진다
        path.lineTo(cx - r * 0.80f, bot)
        path.close()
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

    private fun ribbon(cx: Float, cy: Float, r: Float) {
        // 나비 매듭 — 양쪽 날개 + 가운데 마디
        path.moveTo(cx, cy)
        path.lineTo(cx - r, cy - r * 0.7f)
        path.lineTo(cx - r, cy + r * 0.7f)
        path.close()
        path.moveTo(cx, cy)
        path.lineTo(cx + r, cy - r * 0.7f)
        path.lineTo(cx + r, cy + r * 0.7f)
        path.close()
        path.addCircle(cx, cy, r * 0.3f, Path.Direction.CW)
    }
}
