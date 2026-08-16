package com.pyoseongo.memozzang

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.os.SystemClock
import android.view.View
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

/**
 * 🎆 **알람이 울리는 순간에만 한 번 터진다** (2026-08-16).
 *
 * 라인(LINE)을 조사하다 가져왔다 — 라인은 스티커를 **정지(늘 있는 것)** 와
 * **배경 애니메이션(순간)** 두 겹으로 갈라서 판다. 사용자: *"카카오 1·2 둘 다 좋은 기능이네."*
 *
 * ## 왜 '늘 움직이는 것'이 아니라 '한 번 터지는 것'인가
 *
 * 이미 있는 움직임 셋(살랑·숨쉬기·반짝)은 **상시 반복**이다. 두 가지가 따라온다:
 * · 배터리를 계속 먹는다 (화면이 켜져 있는 내내 다시 그린다)
 * · **며칠이면 눈에 안 띈다.** 늘 움직이는 것은 배경이 된다 — 움직임의 숙명이다.
 *
 * 알람 순간에만 2초 터지면 배터리는 거의 안 먹고, **그 2초는 확실히 본다.**
 * 알림을 못 보고 지나치는 것이 이 앱이 지는 유일한 방법이라, 여기가 값이 큰 자리다.
 *
 * ## 🚨 터치 통과와의 맞바꿈 — 알고 넣는다
 *
 * 이 창도 오버레이다. 안드로이드 12 는 **겹친 오버레이의 불투명도를 합산**하므로
 * (`docs-안드로이드12-터치통과.md`), 터지는 **2초 동안은 이 창이 덮은 자리에서
 * 아래 앱이 안 눌린다.** 없앨 수 없는 맞바꿈이라 대신 이렇게 줄였다:
 * · [MS] 만큼만 살아 있고 **스스로 사라진다** (손이 필요 없다)
 * · `FLAG_NOT_TOUCHABLE` 이라 창이 터치를 **가져가지도** 않는다
 * · 창을 화면 전체가 아니라 **터지는 자리만큼**만 만든다
 * · 알람이 울리는 순간은 어차피 사람을 멈춰 세우는 순간이다
 *
 * ⚠️ **상시로 바꾸지 말 것.** 늘 떠 있는 이펙트 창은 이 앱의 통과를 통째로 죽인다.
 *
 * ## 그리는 법
 * 조각 [N] 개가 가운데서 밖으로 날아가며 작아지고 옅어진다. 그림 파일이 없다 —
 * 전부 [Path] 로 그린다(별·동그라미). 어떤 크기에서도 안 깨지고 저작권 걱정이 없다.
 */
class BurstView(ctx: Context, private val color: Int) : View(ctx) {

    companion object {
        /** 터지는 시간. 2초를 넘기면 통과가 막히는 시간이 눈에 띄기 시작한다. */
        const val MS = 1800L

        /** 조각 수. 늘릴수록 화려하지만 느린 폰에서 끊긴다 — 열넷이 눈에 차면서 가볍다. */
        private const val N = 14
    }

    private val start = SystemClock.uptimeMillis()
    private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val star = Path()

    /** 조각마다 다른 각도·거리·크기. **난수를 안 쓴다** — 매번 같아야 검사가 잰다. */
    private val angle = FloatArray(N) { (it * 360f / N + (it % 3) * 7f) }
    private val reach = FloatArray(N) { 0.62f + (it % 5) * 0.09f }
    private val size = FloatArray(N) { 0.7f + (it % 4) * 0.16f }

    /** 다 끝났나. 서비스가 이걸 보고 창을 거둔다. */
    val done: Boolean get() = SystemClock.uptimeMillis() - start >= MS

    override fun onDraw(canvas: Canvas) {
        val t = ((SystemClock.uptimeMillis() - start).toFloat() / MS).coerceIn(0f, 1f)
        val cx = width / 2f
        val cy = height / 2f
        val far = minOf(width, height) / 2f
        // 처음엔 빠르게 튀어나가고 끝에서 느려진다 — 폭죽이 그렇게 보인다
        val ease = 1f - (1f - t) * (1f - t) * (1f - t)
        // 반쯤 지나야 옅어지기 시작한다. 처음부터 옅어지면 터진 티가 안 난다
        val fade = if (t < 0.5f) 1f else 1f - (t - 0.5f) * 2f

        for (i in 0 until N) {
            val rad = angle[i] * PI.toFloat() / 180f
            val d = far * reach[i] * ease
            val x = cx + cos(rad) * d
            val y = cy + sin(rad) * d
            val r = far * 0.075f * size[i] * (1f - t * 0.55f)
            paint.color = (color and 0x00FFFFFF) or ((255 * fade).toInt().coerceIn(0, 255) shl 24)
            // 홀수는 별, 짝수는 동그라미 — 섞여야 폭죽처럼 보인다
            if (i % 2 == 0) canvas.drawCircle(x, y, r, paint)
            else {
                fourPoint(x, y, r * 1.5f)
                canvas.drawPath(star, paint)
            }
        }
        if (!done) postInvalidateOnAnimation()
    }

    /** ✨ 네 갈래 별 — 요즘 '반짝'의 얼굴이다. 오목한 허리가 있어야 반짝으로 읽힌다. */
    private fun fourPoint(cx: Float, cy: Float, r: Float) {
        val w = r * 0.26f
        star.reset()
        star.moveTo(cx, cy - r)
        star.quadTo(cx + w, cy - w, cx + r, cy)
        star.quadTo(cx + w, cy + w, cx, cy + r)
        star.quadTo(cx - w, cy + w, cx - r, cy)
        star.quadTo(cx - w, cy - w, cx, cy - r)
        star.close()
    }
}
