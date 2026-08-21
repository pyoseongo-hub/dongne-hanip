package com.pyoseongo.memozzang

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
 * 이 저장소의 §4 가 이미 말하고 있다: *"짐작으로 두 번 고쳤고 두 번 다 틀렸다."*
 *
 * ## 잴 수가 없었다
 *
 * · 개발 세션에는 **폰이 없다.**
 * · 가상 폰은 러너에 그래픽 카드가 없어 **한 장 그리는 데 21초**라 못 쓴다.
 * · `adb logcat` 은 사용자가 볼 수 없다.
 *
 * → 그래서 **사용자가 볼 수 있는 곳**에 숫자를 적는다. **알림줄**이다.
 *   알림창을 내리고 화면만 찍어 주면, 짐작 없이 두 모드의 좌표를 견줄 수 있다.
 *
 * ## 쓰는 법
 *
 * 1. 편집(빨강)에서 알림창을 내려 찍는다
 * 2. 통과(초록)로 바꾸고 또 찍는다
 * 3. 두 줄의 숫자를 견주면 **어디서 갈리는지가 그 자리에서 나온다**
 *
 * ## 🚨 출시 전에 반드시 끈다
 *
 * [ENABLED] 를 `false` 로 두면 알림줄이 원래 문구로 돌아간다.
 * ⚠️ **켜진 채로 스토어에 올리면 안 된다** — 손님에게는 뜻 모를 숫자일 뿐이다.
 *    일관성 검사가 **켜진 채 남아 있으면 빨간불**을 낸다.
 */
object Diag {

    /** 🚧 진단용. 출시 전에 반드시 `false`. 일관성 검사가 지킨다. */
    const val ENABLED = true

    /** 지금 화면에 적을 한 줄. 서비스가 채우고 알림이 읽어 간다. */
    @Volatile
    var line: String = ""

    /**
     * 잰 값을 한 줄로 적는다.
     *
     * @param mode  `E`(편집) 또는 `P`(통과)
     * @param sx    메모가 **화면에서 실제로 그려진** x (getLocationOnScreen / 창 x)
     * @param sy    같은 y
     * @param mx    저장돼 있는 [Memo.x]
     * @param my    저장돼 있는 [Memo.y]
     * @param offX  [OverlayService] 가 원점으로 쓰는 x
     * @param offY  같은 y
     * @param w     화면 폭 · @param h 화면 높이 · @param sb 상태바 높이
     */
    fun set(
        mode: String, sx: Int, sy: Int, mx: Int, my: Int,
        offX: Int, offY: Int, w: Int, h: Int, sb: Int
    ) {
        if (!ENABLED) return
        // 짧게. 알림줄은 한 줄만 보인다 — 펼치면 다 보이지만 첫 줄이 제일 중요하다.
        line = "$mode 화면=($sx,$sy) 저장=($mx,$my) 원점=($offX,$offY) 폰=${w}x$h 상태바=$sb"
    }

    /** 알림 문구 뒤에 붙일 것. 꺼져 있거나 아직 못 쟀으면 빈 문자열. */
    fun suffix(): String = if (ENABLED && line.isNotEmpty()) "\n$line" else ""
}
