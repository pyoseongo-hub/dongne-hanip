package com.pyoseongo.memozzang

/**
 * 🎀 **테마 팩 — 한 벌** (2026-08-15).
 *
 * ## 🔑 파는 단위는 '한 벌'이다, 낱개가 아니라
 *
 * 이모티콘이 낱개로 안 팔리고 **세트**로 팔리는 이유와 같다.
 * 사람은 요소 하나하나가 아니라 **완성된 한 벌**에 돈을 낸다
 * (근거·조사는 `docs-수익-계획.md` "꾸미기도 판다").
 *
 * 글꼴 20개를 목록으로 늘어놓는 것보다 **"파스텔 한 벌"** 이 잘 팔린다.
 * 그래서 여기가 꾸미기의 **얼굴**이다 — 편집창에서 모드 바로 아래, 가장 먼저 만난다.
 *
 * ## 무엇을 담고 무엇을 안 담나
 * · 담는다 — 글자 색 · 글꼴 · 움직임 · 글자 효과 · 메모지 모양 · 스티커 · 바탕 진하기
 * · ❌ **글자 크기는 안 담는다.** 크기는 꾸밈이 아니라 **눈이 보이느냐**의 문제다.
 *   한 벌을 고르다 글씨가 작아지면, 큰글씨가 필요한 사람이 다치는 방향으로 움직인다.
 *   크기는 오직 사람이 직접 정한다.
 *
 * ## 계절 팩도 여기 있다
 * 벚꽃·눈·크리스마스는 따로 만든 장치가 아니라 **한 벌 세 개**다.
 * 장치를 안 늘리고도 "다시 오게 만드는" 자리를 만들었다.
 */
object Themes {

    /**
     * 한 벌.
     * @param key Lang 키 (이름은 언어마다 다르다)
     * @param swatch 단추에 칠할 대표색
     */
    class Pack(
        val key: String,
        val swatch: String,
        val color: String,
        val font: String,
        val move: Int,
        val fx: Int,
        val shape: Int,
        val sticker: Int,
        val bgAlpha: Int
    )

    /**
     * ⚠️ 글꼴은 **가상 폰에서 진짜 도착하는 것만** 쓴다.
     * 2026-08-13 에 여섯 개가 조용히 안 오는 것을 잡았다 — 목록에 있다고 오는 게 아니다.
     */
    val all = listOf(
        // 🌸 파스텔 — 가장 무난하고 가장 많이 고를 한 벌. 그래서 맨 앞이다.
        Pack("theme_pastel", "#FFB3C7", "#FFB3C7", "gaegu",
            Memo.MOVE_BREATH, Memo.FX_GRADIENT, Memo.SHAPE_POSTIT, Memo.STICKER_HEART, 225),
        // 🌃 네온 밤 — 종이를 안 깐다. 어두운 화면 위에서 글자만 빛난다
        Pack("theme_neon", "#40C4FF", "#40C4FF", "blackhan",
            Memo.MOVE_TWINKLE, Memo.FX_NEON, Memo.SHAPE_NONE, Memo.STICKER_STAR, 0),
        // 📓 공책 — 꾸밈을 싫어하는 사람의 한 벌. 이것도 하나 있어야 한다
        Pack("theme_note", "#F7F3E8", "#111111", "coding",
            Memo.MOVE_NONE, Memo.FX_NONE, Memo.SHAPE_TORN, Memo.STICKER_NONE, 235),
        // 💬 말풍선 — 말을 거는 메모. 꼬리가 붙는 유일한 한 벌
        Pack("theme_bubble", "#69F0AE", "#69F0AE", "jua",
            Memo.MOVE_SWAY, Memo.FX_SHADOW, Memo.SHAPE_BUBBLE, Memo.STICKER_CHECK, 215),
        // 🌸 벚꽃 (계절)
        Pack("theme_spring", "#FFB7C5", "#FFB7C5", "himelody",
            Memo.MOVE_SWAY, Memo.FX_NONE, Memo.SHAPE_CLOUD, Memo.STICKER_FLOWER, 225),
        // ❄️ 눈 (계절)
        Pack("theme_winter", "#FFFFFF", "#FFFFFF", "songmyung",
            Memo.MOVE_TWINKLE, Memo.FX_GRADIENT, Memo.SHAPE_CLOUD, Memo.STICKER_STAR, 200),
        // 🎄 크리스마스 (계절)
        Pack("theme_xmas", "#FF5252", "#FF5252", "jua",
            Memo.MOVE_SWAY, Memo.FX_SHADOW, Memo.SHAPE_TAG, Memo.STICKER_RIBBON, 230)
    )

    /** 지금 메모가 어느 한 벌과 똑같은가. 아니면 null (사람이 뒤에 손댄 것이다). */
    fun matching(m: Memo): Pack? = all.firstOrNull { p ->
        m.font == p.font && m.move == p.move && m.fx == p.fx &&
                m.shape == p.shape && m.sticker == p.sticker && m.bgAlpha == p.bgAlpha &&
                m.textColor == android.graphics.Color.parseColor(p.color)
    }
}
