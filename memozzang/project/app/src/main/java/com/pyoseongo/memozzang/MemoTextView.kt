package com.pyoseongo.memozzang

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Shader
import android.widget.TextView

/**
 * 메모 한 장을 그리는 글자 판.
 *
 * ✒️ **글자 효과(그림자·네온·그라데이션)를 넣으려고 만들었다** (2026-08-14).
 *
 * 🚨 **왜 그냥 TextView 로 안 되나** —
 * `setShadowLayer` 는 **한 겹뿐**이다. 그런데 이 앱은 그 한 겹을 이미
 * **테두리**에 쓰고 있다(치우침 0 인 그림자를 사방에 퍼뜨려 테처럼 보이게 한 것).
 * 효과에 그 한 겹을 내주면 **테두리가 사라진다.**
 *
 * 이 앱에서 테두리는 꾸밈이 아니라 **읽히느냐**의 문제다 — 배경이 투명해서
 * 메모가 **무슨 화면 위에 놓일지 알 수 없기 때문**이다. 흰 배경 앱 위의 노란 글씨는
 * 테가 없으면 그냥 안 보인다. 꾸미기 하나 넣자고 앱의 존재 이유를 깎을 수는 없다.
 *
 * 그래서 **테두리는 획(STROKE)으로 따로 한 번 더 그리고**, 그림자 층은 효과에 내준다.
 * 두 겹이 되니 둘 다 산다.
 *
 * ⚠️ 색을 바꾸려고 `setTextColor` 를 부르면 안 된다 — 그리는 도중에 `invalidate` 가
 *    걸려 **끝없이 다시 그린다.** 늘 떠 있는 오버레이라 그대로 배터리가 녹는다.
 *    그래서 TextView 를 거치지 않고 [android.text.Layout] 을 직접 그린다 —
 *    Layout 은 넘겨준 물감(paint)을 그대로 쓰므로 색이 되돌려지지 않는다.
 */
class MemoTextView(ctx: Context) : TextView(ctx) {

    /** 획으로 두를 테의 굵기(px). 0이면 획을 안 그린다(= 예전처럼 그림자 층이 테를 맡는다). */
    var strokePx = 0f

    /** 획 색. 밝은 글자엔 검정, 어두운 글자엔 하양 (읽히게 하는 것이 목적). */
    var strokeColor: Int = Color.BLACK

    /** 위→아래 그라데이션의 **끝 색**. null 이면 안 쓴다. */
    var gradTo: Int? = null

    /**
     * 🌈 **무지개** — 켜면 글자를 왼→오른쪽으로 일곱 빛깔이 가로지른다.
     *
     * 2026-08-15 에 **그림자를 뺀 자리**에 넣었다 (사용자: *"그림자도 배경 진하기와
     * 겹치니 빼고 다른 거 넣어"*). 그림자는 글자 뒤에 어두운 판을 까는 일이라
     * 배경 진하기 슬라이더와 하는 일이 같았다. 무지개는 **색**만 건드리므로
     * 어느 슬라이더와도 안 겹치고, 그림자 층도 안 쓰니 테두리가 그대로 산다.
     */
    var rainbow = false

    /** ⭐ 왼쪽에 붙는 스티커 ([Memo.STICKER_NONE] 이면 없음). */
    var sticker: Int = Memo.STICKER_NONE

    /** 스티커 지름(px). 글자 크기에 비례해 밖에서 정해 준다. */
    var stickerPx = 0f

    // 그라데이션은 글자 판 높이를 알아야 만들 수 있다. 높이·색이 그대로면 다시 안 만든다.
    private var gradH = 0
    private var gradFrom = 0
    // 무지개는 글자 판 **폭**을 알아야 만든다 (가로로 흐르니까)
    private var bowW = 0

    /** 효과를 모두 걷어 낸다. 메모를 다시 그릴 때마다 먼저 부른다. */
    fun clearFx() {
        strokePx = 0f
        gradTo = null
        gradH = 0
        rainbow = false
        bowW = 0
        paint.shader = null
        // ⚠️ 스티커는 여기서 안 지운다 — 스티커는 '글자 효과'가 아니라 '바탕' 쪽이고,
        //    지우는 자리가 둘이면 부르는 순서에 따라 사라지는 사고가 난다.
    }

    override fun onDraw(canvas: Canvas) {
        val to = gradTo
        if (rainbow && width > 0) {
            // 🌈 폭이 그대로면 다시 안 만든다 — onDraw 는 1초에도 여러 번 불린다
            if (bowW != width) {
                bowW = width
                paint.shader = LinearGradient(
                    0f, 0f, width.toFloat(), 0f, BOW, null, Shader.TileMode.CLAMP
                )
            }
        } else if (to != null && height > 0) {
            if (gradH != height || gradFrom != currentTextColor) {
                gradH = height
                gradFrom = currentTextColor
                paint.shader = LinearGradient(
                    0f, 0f, 0f, height.toFloat(),
                    currentTextColor, to, Shader.TileMode.CLAMP
                )
            }
        } else if (paint.shader != null) {
            paint.shader = null
        }

        val l = layout
        if (strokePx > 0f && l != null) {
            val p = paint
            // 물감은 TextView 것을 빌려 쓴다. 빌린 것은 그대로 돌려놔야 한다.
            val oShader = p.shader
            val oStyle = p.style
            val oWidth = p.strokeWidth
            val oJoin = p.strokeJoin
            val oColor = p.color
            p.shader = null                       // 테는 한 가지 색이다
            p.style = Paint.Style.STROKE
            p.strokeJoin = Paint.Join.ROUND       // 모서리가 뾰족하면 글자가 지저분해진다
            p.strokeWidth = strokePx
            p.color = strokeColor
            canvas.save()
            canvas.translate(totalPaddingLeft.toFloat(), totalPaddingTop.toFloat())
            l.draw(canvas)
            canvas.restore()
            p.shader = oShader
            p.style = oStyle
            p.strokeWidth = oWidth
            p.strokeJoin = oJoin
            p.color = oColor
        }
        super.onDraw(canvas)

        // ⭐ 스티커는 **글자 위에 그린다** — 왼쪽 여백을 그만큼 넓혀 뒀으므로
        //    글자를 덮지 않는다 (여백은 OverlayService.applyLook 이 한곳에서 정한다).
        if (sticker != Memo.STICKER_NONE && stickerPx > 0f) {
            Stickers.draw(
                canvas, resources, sticker,
                paddingLeft - stickerPx * 0.62f,
                height / 2f,
                stickerPx
            )
        }
    }

    companion object {
        /**
         * 🌈 무지개 일곱 빛깔.
         *
         * ⚠️ 교과서의 빨주노초파남보를 그대로 쓰면 **남색·보라 구간에서 글자가 안 읽힌다** —
         *    어두운 화면 위에 놓이는 앱이라 어두운 색이 섞이면 그 글자만 사라진다.
         *    그래서 전부 **밝은 쪽으로 올려 잡은** 일곱이다. 무지개로는 그대로 보이면서
         *    어느 구간에서도 글자가 죽지 않는다.
         */
        private val BOW = intArrayOf(
            Color.parseColor("#FF6B81"),   // 빨
            Color.parseColor("#FFA26B"),   // 주
            Color.parseColor("#FFE066"),   // 노
            Color.parseColor("#7BE38B"),   // 초
            Color.parseColor("#5BC8FF"),   // 파
            Color.parseColor("#8F9BFF"),   // 남 (밝게 올렸다)
            Color.parseColor("#D08BFF")    // 보 (밝게 올렸다)
        )
    }
}
