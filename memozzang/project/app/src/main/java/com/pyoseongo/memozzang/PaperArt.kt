package com.pyoseongo.memozzang

/**
 * 🖨️ **이 파일은 도구가 만든다 — 손으로 고치지 말 것.**
 *
 * `tools/메모지-따내기.py` 가 원본 그림을 보고 **늘여도 되는 띠**를
 * 자동으로 재어 적는다. 그림을 갈면 도구를 다시 돌릴 것.
 *
 * 값은 0~1 비율이다 (가로 시작·끝, 세로 시작·끝).
 * 이 띠 **밖은 안 늘어난다** — 귀퉁이·물결·찢은 자국이 그대로 산다.
 */
object PaperArt {
    /** 이름 → (가로시작, 가로끝, 세로시작, 세로끝) */
    val band: Map<String, FloatArray> = mapOf(
        "memo" to floatArrayOf(0.583f, 0.802f, 0.488f, 0.708f),
        "talk" to floatArrayOf(0.424f, 0.643f, 0.343f, 0.560f),
        "torn" to floatArrayOf(0.129f, 0.348f, 0.121f, 0.341f),
        "pill" to floatArrayOf(0.305f, 0.524f, 0.369f, 0.585f),
        "tag" to floatArrayOf(0.202f, 0.421f, 0.430f, 0.647f),
        "dash" to floatArrayOf(0.607f, 0.826f, 0.383f, 0.600f),
        "fold" to floatArrayOf(0.331f, 0.550f, 0.625f, 0.842f),
        "bubble" to floatArrayOf(0.195f, 0.414f, 0.445f, 0.662f),
        "wave" to floatArrayOf(0.457f, 0.676f, 0.120f, 0.338f),
        "thought" to floatArrayOf(0.400f, 0.619f, 0.319f, 0.538f),
        "gold" to floatArrayOf(0.660f, 0.879f, 0.370f, 0.588f),
        "banner" to floatArrayOf(0.348f, 0.567f, 0.406f, 0.625f),
    )
}
