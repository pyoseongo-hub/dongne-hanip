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
     * ✅ **2026-08-22에 껐다.** 켜 둔 사흘 동안 세 가지를 밝혔다 —
     *    ① Δ(0,110) 로 편집이 화면 좌표를 레이어 안 여백으로 쓰던 것
     *    ② 숫자가 안 바뀌는 것으로 **자 자신이** 첫 메모만 재던 것
     *    ③ 화면 두 장을 픽셀로 재서 38px = movePadPx(1080) → 통과 창의 NO_LIMITS 누락
     *
     * 🔁 **2026-08-23 넷째 판.** 구멍 표시를 넣은 뒤 시계 줄까지는 올라갔는데
     *    끝까지 밀면 화면 밖으로 나갔다. 재면서 두 자리를 더 찾았다 —
     *    ④ 저장은 3px 움직였는데 화면은 70px 움직였다 → 끌기 중 조임이 아예 없었다
     *    그래도 남아서, 사용자가 정했다: *"그냥 처음부터 위에 시계바는 없는 걸로."*
     *    위 바닥을 상태바 아래로 두니 **나갈 길 자체가 없어졌다.** → 껐다.
     *
     * 🔁 **다시 켤 일이 생기면 이 값만 `true` 로.** 재는 자리(편집 하나·통과 둘)와
     *    적는 자리(알림·안내 띠)는 그대로 살려 뒀다 — 다음에 자리가 틀어지면
     *    **짐작하지 말고 이것부터 켠다.** 네 번 다 이것이 답을 줬다.
     */
    const val ENABLED = false

    /**
     * 🚨 **자가 고장나 있었다** (2026-08-21 저녁, 사용자 화면으로 드러났다).
     *
     * 처음엔 **첫 메모 하나만** 쟀다(`memos.firstOrNull() === m`). 그래서 사용자가
     * 새로 만든 메모(목록 뒤쪽)를 옮기고 모드를 바꿔도 **아무것도 다시 재지 않았고**,
     * 알림에는 **어제 숫자가 그대로 남아 있었다.** 화면은 고쳐졌는데 자는 옛 말을 했다.
     *
     * → 이제 **메모마다 따로** 기억하고, 그중 **가장 많이 어긋난 것**을 적는다.
     *   견줄 짝이 하나도 없으면 그렇다고 적는다 — **모르는 것을 아는 척하지 않는다.**
     */
    private val eSeen = HashMap<Int, IntArray>()
    private val pSeen = HashMap<Int, IntArray>()
    private val saved = HashMap<Int, IntArray>()
    private var info = ""

    /**
     * 잰 값을 기억한다. **메모마다 따로** 기억했다가 차이까지 셈해 준다.
     *
     * @param idx  이 메모가 목록에서 몇 번째인가 — 편집·통과를 **같은 메모끼리** 견주는 열쇠
     * @param sx   메모가 **화면에서 실제로 그려진** x — 셈이 아니라 안드로이드가 답한 값
     * @param sy   같은 y
     */
    fun set(
        mode: String, idx: Int, sx: Int, sy: Int, mx: Int, my: Int,
        offX: Int, offY: Int, w: Int, h: Int, sb: Int
    ) {
        if (!ENABLED) return
        (if (mode.startsWith("E")) eSeen else pSeen)[idx] = intArrayOf(sx, sy)
        saved[idx] = intArrayOf(mx, my)
        // 🚨 짧게 적는다 — 알림 한 줄은 잘린다. 8/21에 "저장(3,1..." 로 끊겨
        //    정작 필요한 뒷부분을 못 봤다. 화면 크기(${w}x$h)는 이미 아는 값이라 뺀다.
        info = "레이어($offX,$offY) 상태바$sb"
    }

    /** 메모를 지우면 번호가 밀린다 — 남은 기억이 엉뚱한 메모에 붙지 않게 비운다. */
    fun forget() {
        eSeen.clear(); pSeen.clear(); saved.clear()
    }

    /**
     * 알림에 적을 한 줄. **Δ가 곧 답이다** —
     * 0이면 두 모드가 같은 자리, 아니면 그 숫자만큼 어긋난 것이다.
     *
     * 여러 메모 중 **가장 나쁜 것**을 적는다. 하나라도 어긋나면 고쳐진 게 아니다.
     */
    fun line(): String {
        if (!ENABLED) return ""
        val both = eSeen.keys.filter { pSeen.containsKey(it) }
        if (both.isEmpty()) {
            val e = eSeen.entries.firstOrNull()
            val p = pSeen.entries.firstOrNull()
            return "아직 못 견줌(편집 ${eSeen.size}·통과 ${pSeen.size}) " +
                   (e?.let { "편집(${it.value[0]},${it.value[1]}) " } ?: "") +
                   (p?.let { "통과(${it.value[0]},${it.value[1]}) " } ?: "") + info
        }
        val worst = both.maxByOrNull {
            abs(eSeen[it]!![0] - pSeen[it]!![0]) + abs(eSeen[it]!![1] - pSeen[it]!![1])
        }!!
        val e = eSeen[worst]!!; val p = pSeen[worst]!!; val m = saved[worst]
        return "편집(${e[0]},${e[1]}) 통과(${p[0]},${p[1]}) " +
               "Δ(${abs(e[0] - p[0])},${abs(e[1] - p[1])}) " +
               (m?.let { "저장(${it[0]},${it[1]}) " } ?: "") + info
    }

    /** 안내 띠를 얼마나 오래 띄울까 — 진단 중에는 길게(찍을 시간을 준다). */
    fun toastLen(): Int = if (ENABLED) android.widget.Toast.LENGTH_LONG else android.widget.Toast.LENGTH_SHORT

    /** 알림·안내 띠 뒤에 붙일 것. 꺼져 있거나 아직 못 쟀으면 빈 문자열. */
    fun suffix(): String = if (ENABLED && (eSeen.isNotEmpty() || pSeen.isNotEmpty())) "\n${line()}" else ""
}
