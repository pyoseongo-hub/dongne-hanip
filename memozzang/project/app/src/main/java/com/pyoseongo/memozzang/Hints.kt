package com.pyoseongo.memozzang

/**
 * 💡 **적은 말을 보고 꾸밈을 권한다** (2026-08-16).
 *
 * 카카오톡을 조사하다 가져온 것이다 — 카톡은 "생일 축하해"를 치면
 * **폭죽 쏘기 배너**를 띄운다. 파는 게 아니라 **쓰게 만드는 장치**다.
 * 사용자: *"카카오 1·2 둘 다 좋은 기능이네."*
 *
 * ## 왜 필요한가 — 고를 것이 8,640가지다
 *
 * 글꼴 30 × 메모지 16 × 스티커 18 = **8,640**. 사람에게 이걸 다 뒤지라고 하면
 * 대부분 **기본값만 쓰고 만다.** 그러면 만들어 둔 것이 죽고, 산 사람도 산 값을 못 느낀다.
 *
 * 그래서 **먼저 한 개를 권한다.** "약"이라고 적으면 알약을, "가스불"이면 불을.
 * 고르는 일이 8,640분의 1에서 **살까 말까 하나**로 줄어든다.
 *
 * ## 지키는 것
 *
 * · **강제로 안 바꾼다.** 배너를 띄우고 **누를 때만** 바뀐다. 적는 대로 화면이
 *   저 혼자 변하면 그건 고장으로 읽힌다.
 * · **한 번에 하나만.** 여러 개가 맞아도 첫 번째만 권한다. 셋을 늘어놓으면
 *   또 고르는 일이 된다 — 줄이려고 만든 것이 늘리는 것이 된다.
 * · **이미 꾸민 메모에는 안 권한다.** 사람이 정한 것을 뒤엎지 않는다.
 * · **닫으면 그 메모에서는 다시 안 뜬다.** 두 번 권하면 그때부터는 잔소리다.
 *
 * ## ⚠️ 지금은 한국어와 영어만 본다
 *
 * 앱은 14개 언어인데 이 표는 **ko·en 만** 있다. 없는 언어는 그냥 배너가 안 뜰 뿐
 * 화면이 깨지지 않는다 — **모르는 말에 아무거나 권하는 것보다 조용한 편이 낫다.**
 * 언어를 더할 때는 번역이 아니라 **그 나라 사람이 실제로 적는 말**을 넣어야 한다
 * ("가스불"을 그대로 옮기면 가스레인지를 안 쓰는 나라에서는 뜻이 없다).
 */
object Hints {

    /**
     * 권할 것 한 벌.
     *
     * @param words   이 말들이 메모에 있으면 걸린다. **소문자로 적을 것** (비교를 낮춰서 한다)
     * @param sticker 권할 스티커. [Memo.STICKER_NONE] 이면 스티커는 안 건드린다
     * @param shape   권할 메모지. [Memo.SHAPE_NONE] 이면 메모지는 안 건드린다
     * @param key     배너에 띄울 말의 Lang 키
     */
    class Hint(
        val words: List<String>,
        val sticker: Int,
        val shape: Int,
        val key: String
    )

    /*
     * 🚨 **순서가 곧 우선순위다.** 위에서부터 먼저 걸리는 것 하나만 쓴다.
     *    그래서 **좁은 말을 위에** 둔다 — "가스불"이 "불"보다 위에 있어야
     *    가스불 메모에 엉뚱한 것이 붙지 않는다.
     */
    val ALL = listOf(
        // 💊 약 — 이 앱을 쓰는 큰 까닭 하나다(건망증). 알약 모양 메모지가 딱 맞는다
        Hint(listOf("약", "복용", "영양제", "처방", "pill", "medicine", "meds"),
            Memo.STICKER_NONE, Memo.SHAPE_PILL, "hint_pill"),
        // 🔥 가스불·문단속 — 확인 메모와 짝이다. 눈에 띄어야 하니 테두리를 두른다
        Hint(listOf("가스", "불 끄", "문단속", "잠그", "gas", "stove", "lock the"),
            Memo.STICKER_CHECK, Memo.SHAPE_FRAME, "hint_check"),
        // 🎂 생일·기념일 — 카톡이 폭죽을 띄우는 바로 그 자리다
        Hint(listOf("생일", "기념일", "축하", "birthday", "anniversary", "congrat"),
            Memo.STICKER_HEART_SPARKLE, Memo.SHAPE_BANNER, "hint_party"),
        // 🛒 장보기 — 목록이 길어지므로 포스트잇처럼 넓은 종이가 낫다
        Hint(listOf("장보기", "사기", "마트", "장 봐", "grocer", "shopping", "buy "),
            Memo.STICKER_CHECK, Memo.SHAPE_POSTIT, "hint_shopping"),
        // 🏥 병원·진료 — 시각이 중요한 약속이다. 꼬리표로 붙여 둔다
        Hint(listOf("병원", "진료", "치과", "예약", "clinic", "hospital", "dentist", "appointment"),
            Memo.STICKER_NONE, Memo.SHAPE_TAG, "hint_tag"),
        // 💰 돈 — 입금·이체는 늦으면 손해다. 티켓 모양이 '표' 느낌을 준다
        Hint(listOf("입금", "이체", "송금", "결제", "요금", "pay", "transfer", "bill"),
            Memo.STICKER_NONE, Memo.SHAPE_TICKET, "hint_ticket"),
        // 📞 전화·회의 — 말풍선이 곧 '말할 것'이라는 뜻이 된다
        Hint(listOf("전화", "통화", "회의", "미팅", "call", "meeting", "zoom"),
            Memo.STICKER_NONE, Memo.SHAPE_BUBBLE, "hint_bubble"),
        // 🐾 반려동물 — 밥·산책. 오늘 넣은 동물 스티커가 여기서 산다
        Hint(listOf("강아지", "산책", "사료", "dog", "walk the", "puppy"),
            Memo.STICKER_DOG_FACE, Memo.SHAPE_NONE, "hint_dog"),
        Hint(listOf("고양이", "냥이", "화장실 모래", "cat", "kitten", "litter"),
            Memo.STICKER_CAT_FACE, Memo.SHAPE_NONE, "hint_cat"),
        // 🧺 집안일 — 쓰레기·빨래. 찢은 종이가 '잠깐 쓰고 버리는 것' 느낌이다
        Hint(listOf("쓰레기", "분리수거", "빨래", "청소", "trash", "laundry", "clean"),
            Memo.STICKER_NONE, Memo.SHAPE_TORN, "hint_torn"),
        // ❤️ 마음 — 고마움·사랑. 이건 꾸밈 자체가 목적인 메모다
        Hint(listOf("사랑", "고마", "보고싶", "love", "thank", "miss you"),
            Memo.STICKER_HEART, Memo.SHAPE_CORNER, "hint_heart")
    )

    /**
     * 적은 말에 어울리는 것을 하나 찾는다. 없으면 null.
     *
     * ⚠️ **이미 꾸민 메모에는 아무것도 안 권한다** — 사람이 정한 것을 뒤엎지 않는다.
     *    (모양도 스티커도 '없음'인 메모만 대상이다)
     */
    fun suggest(text: String, m: Memo): Hint? {
        if (m.shape != Memo.SHAPE_NONE || m.sticker != Memo.STICKER_NONE) return null
        val t = text.lowercase()
        if (t.isBlank()) return null
        return ALL.firstOrNull { h -> h.words.any { t.contains(it) } }
    }
}
