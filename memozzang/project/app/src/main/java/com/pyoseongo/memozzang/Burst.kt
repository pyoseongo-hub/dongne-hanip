package com.pyoseongo.memozzang

import android.content.Context
import android.graphics.Canvas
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
 *    알람이 울릴 때 [MS] 동안만이다. 그 사이에도 창은 [WINDOW_ALPHA] 라 넓은 자리는
 *    그대로 눌린다 — 그 숫자를 올리는 순간 이 균형이 깨진다.
 *
 * ## 그리는 법
 * 조각 [N] 개가 가운데서 밖으로 날아가며 작아지고 옅어진다. 그림 파일이 없다 —
 * 전부 [Path] 로 그린다(별·동그라미). 어떤 크기에서도 안 깨지고 저작권 걱정이 없다.
 */
class BurstView(ctx: Context, private val color: Int) : View(ctx) {

    companion object {
        /**
         * 한 번 터지는 데 걸리는 시간.
         *
         * ⚠️ 이건 **한 번**이고, 전체 길이는 [MS] 다. 헷갈리지 말 것.
         */
        const val ONCE_MS = 1800L

        /**
         * 🔔 **전체 길이 — 30초.**
         *
         * 2026-08-17 사용자가 폰에서 써 보고: *"알람 터지는 기능도 한 번이라
         * 집중해서 봐야 알 수 있으니, 알림이니 삼십초 정도는 효과를 줘야 할 거 같은데."*
         *
         * 맞는 말이다. 한 번만 터지면 **그 순간 화면을 보고 있어야** 보인다 —
         * 알림은 정확히 **안 보고 있을 때** 알려 주는 것이 일이라 앞뒤가 안 맞았다.
         * 그래서 30초 동안 [ONCE_MS] 마다 **다시 터진다** (약 16번).
         *
         * ✅ **2026-08-18 사용자 폰에서 확인됐다** (*"터짐 확인"*).
         *    그전에 두 번 헛돌았다 — 알림음이 끝날 때 [OverlayService.stopAlarmRing] 이
         *    불려 터짐까지 같이 죽었고(소리가 2~3초라 두 번 터지고 말았다),
         *    거두는 시계에 이름이 없어 잇단 알람이 서로를 잘랐다.
         *    둘 다 고친 뒤라야 30초가 찼다. **추측이 아니라 사실이다.**
         */
        const val MS = 30_000L

        /** 조각 수. 늘릴수록 화려하지만 느린 폰에서 끊긴다 — 열넷이 눈에 차면서 가볍다. */
        private const val N = 14

        /**
         * 🚨 **창 자체의 불투명도 — 0.8 을 넘기지 않는다.**
         *
         * 안드로이드 12 는 겹친 오버레이의 불투명도가 0.8 을 넘으면 그 아래로
         * 터치를 안 보낸다. 1.8초일 때는 감수할 만했지만 **30초는 아니다** —
         * 화면 한복판이 30초 동안 안 눌리면 그건 고장이다.
         *
         * 그래서 창을 0.8 **아래**로 둔다. 그러면 조각이 날아다니는 넓은 자리는
         * **그대로 눌린다.** (메모 창과 겹치는 네모만 합산으로 넘는데, 그 자리는
         * 원래도 메모가 차지한 자리다.)
         *
         * ⚠️ 눈에는 거의 차이가 없다 — 이 창은 **조각 말고는 전부 투명**이라
         *    창 알파를 조금 낮춰도 조각이 조금 옅어질 뿐이다.
         *    **화려함을 위해 이 값을 0.8 위로 올리지 말 것.** 그 순간 통과가 죽는다.
         */
        const val WINDOW_ALPHA = 0.75f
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
        val lived = SystemClock.uptimeMillis() - start
        // 🔁 **한 번 터지고 처음으로 돌아간다.** 30초 동안 이 걸 되풀이한다 —
        //    나머지 연산 하나로 끝난다(타이머를 따로 두면 창과 어긋날 수 있다).
        val t = ((lived % ONCE_MS).toFloat() / ONCE_MS).coerceIn(0f, 1f)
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
