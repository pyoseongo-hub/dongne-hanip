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
 * 스티커는 [Themes] 의 한 벌 안에 섞여 팔린다.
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
            else -> return
        }
        canvas.drawPath(path, p)
        // 꽃 가운데의 노란 심 — 한 겹 더 있어야 꽃으로 읽힌다
        if (kind == Memo.STICKER_FLOWER) {
            p.style = Paint.Style.FILL
            p.color = Color.parseColor("#FFD54F")
            canvas.drawCircle(cx, cy, r * 0.3f, p)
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
