package com.pyoseongo.memozzang

import kotlin.math.abs

/**
 * 📏 **자.** 메모가 화면 어디에 그려졌는지 **알림줄에 숫자로 적는다.**
 *
 * ---
 * # 왜 만들었나 (2026-08-21)
 *
 * 사용자: *"더 심해. 심각한데 **원점으로 돌아가서 한 개씩 해봐.**"*
 *
 * 오늘 메모 자리를 두 번 고쳤고 **두 번 다 나빠졌다.** 까닭은 하나다 —
 * 둘 다 **화면 사진을 보고 짐작**한 것이지 잰 것이 아니었다.
 * 이 저장소 §4 가 이미 말하고 있다: *"짐작으로 두 번 고쳤고 두 번 다 틀렸다."*
 *
 * 잴 길이 없었다 — 개발 세션에 **폰이 없고**, 가상 폰은 한 장에 21초라 못 쓰고,
 * `adb logcat` 은 사용자가 못 본다. **알림줄이 유일한 창**이다.
 *
 * ---
 * # 🚨 첫 판이 안 보였다 (같은 날 고침)
 *
 * 사용자가 **「알림에 고정」을 켜 두면** 알림을 [MemoPin] 이 그린다. 그 갈래에는
 * 자를 안 붙여 놔서 **숫자가 아예 안 떴다.** 자를 만들어 놓고 자가 안 보였다.
 * → 이제 **어느 갈래든** 붙는다([subText]).
 *
 * ## 그리고 한 장으로 끝나게 했다
 *
 * 처음엔 편집·통과를 **따로** 찍어 견주게 했는데, 사용자가 화면을 두 번 찍어야 했다.
 * 이제 **두 모드를 다 기억했다가 차이(Δ)까지 앱이 직접 셈해서** 한 줄로 보여 준다.
 * 사진 한 장이면 끝난다 — 그리고 **Δ가 곧 답**이다.
 *
 * ## 🚨 출시 전에 반드시 끈다
 *
 * [ENABLED] 를 `false` 로 두면 알림이 원래대로 돌아간다.
 * 일관성 검사가 켜진 채 남아 있으면 알려 준다.
 */
object Diag {

    /**
     * 🚧 진단용. **출시 전에 반드시 `false`.** 일관성 검사가 켜져 있으면 알려 준다.
     *
     * 🔁 **2026-08-21에 껐다가 다시 켰다.** 사용자가 *"해결된 게 아니다. 끝에서만
     *    안 움직인 것. 가운데서는 차이나게 움직임"* 이라고 짚었고, 그 화면의 숫자가
     *    답을 줬다. Δ가 0이 되는 것을 **한 번 더 눈으로 본 뒤** 끈다.
     *    ⚠️ 손님에게는 뜻 모를 숫자다. **AAB 를 뽑기 전에 반드시 다시 false.**
     *
     * 다시 켤 일이 생기면 이 값만 `true` 로 바꾸면 된다 — 재는 자리(편집·통과 세 곳)와
     * 적는 자리(알림)는 그대로 살아 있다.
     */
    const val ENABLED = true

    private var eX = Int.MIN_VALUE; private var eY = 0
    private var pX = Int.MIN_VALUE; private var pY = 0
    private var info = ""

    /**
     * 잰 값을 기억한다. **두 모드를 다 기억**했다가 차이까지 셈해 준다.
     *
     * @param mode `E`(편집) 또는 `P`(통과)
     * @param sx   메모가 **화면에서 실제로 그려진** x — 셈이 아니라 안드로이드가 답한 값
     * @param sy   같은 y
     */
    fun set(
        mode: String, sx: Int, sy: Int, mx: Int, my: Int,
        offX: Int, offY: Int, w: Int, h: Int, sb: Int
    ) {
        if (!ENABLED) return
        if (mode.startsWith("E")) { eX = sx; eY = sy } else { pX = sx; pY = sy }
        info = "저장(${mx},${my}) 레이어(${offX},${offY}) 상태바$sb ${w}x$h"
    }

    /**
     * 알림에 적을 한 줄. **Δ가 곧 답이다** —
     * 0이면 두 모드가 같은 자리, 아니면 그 숫자만큼 어긋난 것이다.
     */
    fun line(): String {
        if (!ENABLED) return ""
        val e = if (eX == Int.MIN_VALUE) "편집?" else "편집($eX,$eY)"
        val p = if (pX == Int.MIN_VALUE) "통과?" else "통과($pX,$pY)"
        val d = if (eX == Int.MIN_VALUE || pX == Int.MIN_VALUE) ""
                else " Δ(${abs(eX - pX)},${abs(eY - pY)})"
        return "$e $p$d $info"
    }

    /** 안내 띠를 얼마나 오래 띄울까 — 진단 중에는 길게(찍을 시간을 준다). */
    fun toastLen(): Int = if (ENABLED) android.widget.Toast.LENGTH_LONG else android.widget.Toast.LENGTH_SHORT

    /** 알림·안내 띠 뒤에 붙일 것. 꺼져 있거나 아직 못 쟀으면 빈 문자열. */
    fun suffix(): String = if (ENABLED && (eX != Int.MIN_VALUE || pX != Int.MIN_VALUE)) "\n${line()}" else ""
}
