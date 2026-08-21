package com.pyoseongo.memozzang

import android.content.Context
import android.graphics.Color
import android.widget.TextView
import org.json.JSONArray
import org.json.JSONObject

/**
 * 메모 한 장.
 *
 * [view] 는 오버레이 화면에 붙었을 때만 채워진다. 저장 대상이 아니다.
 * [voice] 는 앱 전용 폴더에 있는 녹음 파일 이름. 없으면 null ([VoiceMemo] 참고).
 */
data class Memo(
    var text: String,
    var x: Int,
    var y: Int,
    // 처음 만들어지는 메모가 20으로는 작았다 (2026-08-12 사용자: "첫 모드 크기 50 설정").
    // 저장된 메모는 자기 크기를 갖고 있으니, 이 기본값은 **새 메모에만** 적용된다.
    var textSize: Float = 50f,
    var textColor: Int = DEFAULT_COLOR,
    var bgAlpha: Int = 0,
    var font: String = "sans-serif",
    var voice: String? = null,
    /**
     * 글자 외곽선 굵기(0이면 없음).
     *
     * 이 앱은 배경을 투명하게 두는 것이 전부라, **글자가 어떤 배경 위에 놓일지 알 수 없다.**
     * 흰 배경 앱 위의 노란 글씨처럼 안 보이는 조합이 생기면
     * "중요한 메모를 잊지 않게 한다"는 목적 자체가 깨진다.
     * 글자색 반대쪽 색으로 테를 둘러 어떤 배경에서도 읽히게 한다.
     */
    var outline: Int = DEFAULT_OUTLINE,

    /**
     * 시간 알람.
     *
     * [ALARM_OFF] 안 씀 · [ALARM_SHOW] 그때 띄우기 · [ALARM_SOUND] 계속 띄우고 소리.
     * 사용자가 정한 두 가지다(2026-08-08) — 사람들이 원하는 상황이 딱 둘이라서다:
     * "오후 3시 병원"(그때만 보여 줘) 과 "아침 8시 약"(계속 보이되 그때 알려 줘).
     */
    var alarmMode: Int = ALARM_OFF,
    var alarmHour: Int = 8,
    var alarmMinute: Int = 0,
    /** 매일 반복할지. [ALARM_SHOW] 는 성격상 한 번뿐이라 이 값을 안 본다. */
    var alarmDaily: Boolean = true,
    /** [ALARM_SHOW] 가 이미 떴는지. 뜨기 전에는 화면에서 숨긴다. */
    var alarmShown: Boolean = false,

    /**
     * 🔁 **사라질 시각** — 루틴 메모 (2026-08-21 사용자: *"루틴으로 메모를 띄우고
     * 지우고 싶은 이용자도 있을 수 있으니, 확인 말고도 나타나고 사라지는 기능을
     * 알람과 연동시켜 줘."*).
     *
     * `-1` 이면 안 씀. 그러면 예전 그대로 — 뜨면 계속 떠 있다.
     *
     * ## 이미 반쪽은 있었다
     *
     * [ALARM_SHOW] 가 *"그때 띄우기"* 를 이미 한다. 없던 것은 **내리는 쪽**뿐이라,
     * 새 갈래를 만들지 않고 **뜨는 알람에 짝을 붙였다.** 그래서 쓰던 사람에게는
     * 아무것도 안 바뀌고(기본 `-1`), 시각을 정한 사람만 루틴이 된다.
     *
     * ## 지우는 게 아니라 **숨긴다**
     *
     * *"지우고"* 라고 하셨지만 진짜로 지우면 다음 날 띄울 것이 없다. 그래서
     * [alarmShown] 을 `false` 로 되돌린다 — 화면에서는 사라지고 글은 남는다.
     * 매일 반복이면 다음 날 그 시각에 다시 뜬다.
     *
     * ⚠️ **자정을 넘어가도 된다** (밤 10시에 떠서 새벽 2시에 사라지기).
     *    "지금보다 뒤에 오는 첫 번째 그 시각"으로 잡으므로 저절로 풀린다.
     */
    var hideHour: Int = -1,
    var hideMinute: Int = 0,

    /**
     * ✅ **확인 메모.**
     *
     * 사용자가 잡아 준 이 앱의 정체(2026-08-09)에서 나온 기능이다 —
     * *"가스불 켰는지 에어컨 껐는지… 현대인의 습관적 건망증."*
     *
     * 📌 **가스불은 '알려 줄 일'이 아니라 '확인해 준 일'이다.**
     * 앱이 시키는 게 아니라 **내가 남긴 표시를 내가 보는 것**이다.
     *
     * [CONFIRM_OFF] 안 씀 · [CONFIRM_ONCE] 한 번 · [CONFIRM_DAILY] 매일 아침 다시 물음.
     */
    var confirmMode: Int = CONFIRM_OFF,

    /** 확인을 누른 시각(밀리초). 0이면 아직 안 눌렀다. */
    var confirmedAt: Long = 0L,

    /*
     * 🗑️ **자리 옮김(drift)은 2026-08-18에 뺐다** — 사용자 판단:
     *    *"10분에 한 칸. 이 기능 삭제. 움직임 아무 쓸모 없다는 게 판단."*
     *
     *    있던 것: 확인을 안 한 메모가 10분마다 18dp 씩 위아래로 옮겨 다녔다.
     *    "사람 눈은 안 움직이는 것을 지워 버린다"는 이유였는데,
     *    실제로는 **10분을 기다려야 한 칸이고 네 번 중 두 번은 제자리로 돌아와서**
     *    쓰는 사람이 움직임을 느낄 수가 없었다. 값은 못 하면서 칸·검사·문구만 차지했다.
     *
     *    ⚠️ 저장 칸(`drift`·`driftStep`)도 함께 뺐다. 옛 메모에 그 값이 남아 있어도
     *       읽지 않으니 그냥 무시된다 — 다시 넣지 말 것.
     */

    /**
     * 확인을 기다리는 동안 **깜박일지**. (사용자 요청 2026-08-09: "깜박임도 선택하게")
     *
     * 켜 두는 것이 기본이다 — 안 깜박이면 눈에 안 들어와 이 기능의 뜻이 절반 사라진다.
     * 다만 회의·영화처럼 **가만히 있어야 할 자리**도 있고, 깜박임을 싫어하는 사람도 있다.
     * 꺼도 **또렷하게(1.0) 보이고 자리는 계속 옮긴다** — 알림 수단이 아주 없어지지는 않는다.
     */
    var confirmBlink: Boolean = true,

    /**
     * ✨ **움직임** — 꾸미기이면서 '눈에 띄게 하는 힘' (2026-08-13 사용자:
     * "꾸미기도 필요해. 글꼴 말고도 늘릴 수 있는 것").
     *
     * 두 축이 만나는 자리다. 예쁘라고 넣는 것이면서, **눈에 익어 안 보이게 되는 것**
     * (치우지 않는 메모의 유일한 약점)을 막는 장치이기도 하다.
     *
     * [MOVE_NONE] 안 씀 · [MOVE_SWAY] 살랑 · [MOVE_BREATH] 숨쉬기 · [MOVE_TWINKLE] 반짝
     *
     * ⚠️ 아주 약해야 한다. 크게 움직이면 **글을 읽기 어려워지고**, 이 앱은
     * 읽히는 것이 전부다. 흔들림 3도·크기 4% 를 넘기지 말 것.
     */
    var move: Int = MOVE_NONE,

    /**
     * ✒️ **글자 효과** (2026-08-14). 꾸미기 두 번째 갈래다.
     *
     * [FX_NONE] 없음 · [FX_NEON] 네온 · [FX_GRADIENT] 그라데이션 · [FX_RAINBOW] 무지개
     *
     * 🚨 **테두리를 잡아먹지 않게 만들었다.** TextView 의 그림자 층은 한 겹뿐인데
     * 이 앱은 그 한 겹을 **테두리**(읽히느냐의 문제)에 쓰고 있었다.
     * 효과가 그 자리를 뺏으면 흰 배경 위 노란 글씨가 사라진다 —
     * 그래서 테두리는 획으로 따로 그린다([MemoTextView]).
     */
    var fx: Int = FX_NONE,

    /**
     * 🗒️ **메모지 모양** (2026-08-15). 꾸미기 세 번째 갈래 — 체감이 가장 크다.
     *
     * [SHAPE_NONE] 네모(지금까지) · [SHAPE_POSTIT] 포스트잇 · [SHAPE_BUBBLE] 말풍선 ·
     * [SHAPE_TORN] 찢은 종이 · [SHAPE_CLOUD] 뭉게구름 · [SHAPE_TAG] 꼬리표 ·
     * [SHAPE_PILL] 알약 · [SHAPE_FRAME] 금테 · [SHAPE_DASH] 점선 테 ·
     * [SHAPE_WAVE] 물결 · [SHAPE_UNDER] 밑줄 · [SHAPE_CORNER] 모서리 하트 …
     *
     * 종이 색은 **사람이 안 고른다** — 모양마다 정해져 있다([Paper.colorOf]).
     * 구름은 하늘빛, 배너는 코럴이라야 그 모양으로 읽히기 때문이다.
     * 글자와 부딪히는 것은 **진하기 슬라이더**가 막는다 — 끝까지 내리면 테두리만 남는다.
     */
    var shape: Int = SHAPE_NONE,

    /**
     * ⭐ **스티커** (2026-08-15). 메모 왼쪽에 붙는 작은 그림.
     *
     * 처음에는 [android.graphics.Path] 로 직접 그렸는데, 사용자가 *"촌스러"* 라고 해서
     * **말랑한 3D 그림 파일로 바꿨다** (`res/drawable-nodpi/st_*.webp` · [Stickers]).
     * 그림은 사용자가 **디자인 AI 로 뽑은 것**이다 (남의 아이콘이 아니다) — [Stickers] 참고.
     */
    var sticker: Int = STICKER_NONE,

    /**
     * ⏰ **알람 예고 깜박임** — 알람이 울리기 몇 분 **전부터** 깜박여 미리 알린다.
     * (2026-08-10 사용자: "깜박이는 알람 울리기 10분전 20분전 이런식")
     *
     * 0 = 안 씀. 10·20·30·60분 중 하나.
     * '그때 띄우기' 메모는 이 시간만큼 **일찍 나타나서** 깜박인다 —
     * 숨어 있는 채로 깜박일 수는 없기 때문이다. 10시 약속을 9시 50분부터 예고하는 그림이다.
     */
    var blinkBefore: Int = 0,

    /**
     * 📅 **내일 울리기** (2026-08-10 사용자: "예약 알람… 그리고 오늘이나 내일").
     *
     * 지금까지는 시각이 오늘 안 지났으면 무조건 오늘이었다 — "내일 아침 병원"을
     * 저녁에 적으면 맞지만, **낮에 미리 적어 둘 방법이 없었다.**
     * 켜면 오늘 시각이 안 지났어도 내일로 잡는다. 한 번 울리면 저절로 꺼진다.
     *
     * 🐞 상황-검사가 잡은 함정 (2026-08-10, 약속 상황 100회 중 절반 실패):
     * "내일"을 '지금 기준 +1일'로 셈하면 **내일이 실제로 오면 또 하루가 밀린다** —
     * 재시작할 때마다 알람이 모레·글피로 도망간다. 그래서 고른 **시각**을 같이 적어 두고,
     * 날이 바뀌면 표시가 저절로 힘을 잃게 한다 ([wantsTomorrow]).
     */
    var alarmTomorrow: Boolean = false,

    /** '내일'을 고른 시각. [alarmTomorrow] 가 켜져 있을 때만 뜻이 있다. */
    var alarmTomorrowAt: Long = 0L,

    /**
     * 🔔 알림음 (2026-08-11 사용자: "무료. 소리는 선택할 수 있게").
     *
     * 폰에 있는 알림음의 URI 문자열. "" 이면 시스템 기본음이다.
     * 파일을 앱에 넣지 않고 폰의 소리 목록에서 고르게 한다 — 저작권 문제가 없고,
     * 인터넷 권한 없음 원칙과도 맞는다. **무료 기능이다** (Plus 목록에 안 올린다).
     */
    var soundUri: String = "",

    /**
     * 📳 알람 때 세게 진동 (2026-08-11 사용자: "진동모드 청각 장애용").
     *
     * 소리를 못 듣는 사람에게는 진동이 알람이다. 큰글씨와 같은 이유로 **영원히 무료**다 —
     * 장애를 보조하는 기능에 돈을 받으면 안 된다.
     */
    var alarmVibrate: Boolean = false,
    /**
     * 🔔 '그 시각에 나타나기' 알람이 나타나며 **소리도 같이** 낼지 (2026-08-13 사용자:
     * "알람이면 소리도 같이 받을 수 있어야지, 따로따로네. 선택할 수 있게").
     */
    var alarmShowSound: Boolean = false,
    /**
     * ✍️ **글자 진하기** (0~100 %, 기본 100). 2026-08-16 사용자:
     * *"글씨도 투명도 조절해서 쓸 수는 없나."*
     *
     * ## ⚠️ 이 손잡이가 **못 하는 일**을 먼저 적어 둔다
     * 이건 **옅게 하는 쪽으로만** 간다. 진하게 하는 쪽은 **물리적으로 막혀 있다** —
     * 통과 모드의 메모 창은 창 자체의 알파가 0.78 이고(안드로이드 12 의 0.8 초과 시
     * 터치 차단 규칙), 창 안에서 글자는 이미 **꽉 찬 불투명**이다. 100 % 가 곧 0.78 이다.
     * 그러니 *"활성화하면 글씨가 약해진다"* 는 이걸로 안 풀린다. 그건 창 알파의 몫이다.
     *
     * ## 그럼 왜 넣나
     * 반대쪽이 쓸모 있기 때문이다. 이 앱은 **남의 앱 위에 늘 떠 있다** — 화면을 덜
     * 가리고 싶은 순간이 반드시 온다. 여태 그럴 때 손잡이가 **메모지 진하기 하나뿐**
     * 이었는데, 종이를 다 지워도 글자는 그대로 진했다. 이제 글자까지 같이 옅어진다.
     *
     * 바닥값([TEXT_ALPHA_MIN])을 둔 이유: 0 까지 열어 두면 **글자가 통째로 사라진
     * 메모**를 만들 수 있다. 그 메모는 고장 난 것처럼 보이고, 되돌릴 손잡이도
     * 안 보이는 자리에 있다 — 빠져나올 길이 없는 상태는 만들지 않는다.
     */
    var textAlpha: Int = 100
) {
    var view: TextView? = null

    companion object {
        val DEFAULT_COLOR: Int = Color.parseColor("#FFEB3B")

        /** ✨ 움직임 갈래. 저장되는 숫자라 **순서를 바꾸지 말 것**. */
        const val MOVE_NONE = 0
        const val MOVE_SWAY = 1      // 살랑살랑 좌우로
        const val MOVE_BREATH = 2    // 커졌다 작아졌다
        const val MOVE_TWINKLE = 3   // 밝기가 톡톡

        /** ✒️ 글자 효과 갈래. 저장되는 숫자라 **순서를 바꾸지 말 것**. */
        const val FX_NONE = 0
        /**
         * ❌ **그림자 — 뺐다** (2026-08-15 사용자: *"글자 효과 그림자도 배경 진하기와
         * 겹치니 빼고 다른 거 넣어"*). 맞는 말이다. 그림자는 글자 뒤에 **어두운 판**을
         * 까는 일이라 **배경 진하기 슬라이더가 하는 일과 겹친다** — 고를 것이 둘인데
         * 결과가 비슷하면 그건 갈래가 아니라 혼란이다.
         *
         * ⚠️ **숫자는 지우지 않는다.** 이미 이 값으로 저장된 메모가 있을 수 있고,
         * 뒤 숫자를 하나씩 당기면 **저장된 네온이 그림자로 바뀐다.** 값은 그대로 두고
         * [MemoStore] 가 읽을 때 [FX_NONE] 으로 바꿔 준다.
         */
        const val FX_SHADOW = 1      // (안 씀 — 위 설명 참고)
        const val FX_NEON = 2        // 글자색으로 번지는 빛
        const val FX_GRADIENT = 3    // 위에서 아래로 색이 흐른다
        const val FX_RAINBOW = 4     // 무지개 — 그림자 대신 넣은 것

        /** 🗒️ 메모지 모양. 저장되는 숫자라 **순서를 바꾸지 말 것**. */
        const val SHAPE_NONE = 0
        const val SHAPE_POSTIT = 1   // 오른쪽 아래 귀가 접힌 포스트잇
        const val SHAPE_BUBBLE = 2   // 꼬리가 달린 말풍선
        const val SHAPE_TORN = 3     // 아래를 찢어 낸 종이
        const val SHAPE_CLOUD = 4    // 뭉게구름
        const val SHAPE_TAG = 5      // 왼쪽이 뾰족한 꼬리표
        /*
         * 🖼️ **테만 두르는 것들** (2026-08-15 사용자: *"네모칸에 구애받지 말고
         * 도형·패턴, 테두리만 둘러도 여러 개 만들 수 있겠어"*).
         *
         * 맞는 말이다. 지금까지는 모양 = **속을 칠한 종이**였는데, 그러면 뒤가 가려져
         * '통과'와 부딪힌다. **선만 두르면** 뒤는 그대로 다 보이면서 메모는 예뻐진다 —
         * 이 앱에서는 그쪽이 오히려 정답에 가깝다. 만드는 값도 거의 안 든다.
         */
        const val SHAPE_PILL = 6     // 알약 — 모서리가 완전히 둥근 것
        const val SHAPE_FRAME = 7    // 금테 라벨 — 겹테를 두른 크림 종이
        const val SHAPE_DASH = 8     // 점선 테만
        const val SHAPE_WAVE = 9     // 물결치는 가장자리
        const val SHAPE_UNDER = 10   // 밑줄 하나만
        /*
         * 💕 2026-08-15 에 여섯을 더 넣었다 (사용자: *"이 메모장을 하트 하나 만들어 봐"*,
         *    *"메모지 모양도 다른 거 추가해 봐"*).
         *    앞의 것들이 '네모를 손본 것'에 머물러 있어서, 이번에는 **네모가 아예 아닌 것**과
         *    **문구점 느낌**으로 갈랐다 — 하트·티켓·리본 배너 / 두 겹 테·모서리만·생각풍선.
         */
        const val SHAPE_HEART = 11    // 💗 하트 — 사용자가 콕 집어 말한 것
        const val SHAPE_TICKET = 12   // 🎟 티켓 — 양옆이 반달로 파인 표
        const val SHAPE_BANNER = 13   // 🎀 리본 배너 — 양끝이 제비꼬리
        const val SHAPE_DOUBLE = 14   // ▤ 두 겹 테 (선만)
        const val SHAPE_CORNER = 15   // ⌜⌝ 모서리만 (선만)
        const val SHAPE_THOUGHT = 16  // 💭 분홍 생각풍선
        const val SHAPE_MEMO = 17     // 📝 크림 접힌 메모

        /**
         * 속이 아예 없는 **선 장식**인가. 뒤가 그대로 다 보인다.
         *
         * 🔧 2026-08-16 에 셋으로 줄었다. 전에는 금테·점선도 여기 있었는데,
         * 그러면 **진하기 슬라이더가 그 둘에서만 먹통**이었다 — 종이 색을 정해 놓고
         * 칠하지는 않았으니 앞뒤가 안 맞는다. 이제 그 둘도 속을 칠하고,
         * *"0은 테두리만"* 은 슬라이더가 알아서 한다.
         * 여기 남은 셋은 **칠할 속이라는 게 없는** 것들이다 (겹테·모서리·밑줄).
         */
        fun shapeIsOutlineOnly(shape: Int): Boolean =
            shape == SHAPE_UNDER || shape == SHAPE_DOUBLE || shape == SHAPE_CORNER

        /**
         * ⭐ 스티커. 저장되는 숫자라 **순서를 바꾸지 말 것**.
         *
         * 6번부터는 2026-08-15 에 늘린 것이다 (사용자: *"하트나 고양이 발자국, 별
         * 이런 거. 여자들이 좋아할 만한"*).
         *
         * ⚠️ 갈래를 늘리면 **그림 파일도 같이 넣어야 한다** — [Stickers.drawableOf] 와
         *    `res/drawable-nodpi/st_*.webp`. 안 넣으면 화면에서 조용히 사라진다.
         *    일관성 검사가 이 짝을 지킨다.
         */
        const val STICKER_NONE = 0
        const val STICKER_HEART = 1
        const val STICKER_STAR = 2
        const val STICKER_CHECK = 3
        const val STICKER_FLOWER = 4
        const val STICKER_RIBBON = 5
        const val STICKER_PAW = 6       // 🐾 고양이 발자국 (사용자가 콕 집어 말한 것)
        const val STICKER_CLOVER = 7    // 🍀 네잎클로버
        const val STICKER_MOON = 8      // 🌙 초승달
        const val STICKER_CROWN = 9     // 👑 왕관
        const val STICKER_BUTTERFLY = 10 // 🦋 나비
        const val STICKER_SPARKLE = 11  // ✨ 반짝 — 요즘 스티커의 얼굴 격인 네 갈래 별
        const val STICKER_HEART_SPARKLE = 12 // 💖 반짝이는 하트 (받은 그림에 딸려 있었다)
        /*
         * 🐾 2026-08-16 에 아기 동물 여섯을 더했다 (사용자: *"스티커추가"*,
         *    이어서 *"고양이 강아지얼굴포함 6개"*).
         *
         * 앞의 열둘은 하트·별 같은 **기호**인데, 이 여섯은 **캐릭터**다 — 크기가 커도
         * 안 촌스럽고, 메모 하나하나에 성격이 붙는다.
         *
         * 🐱 고양이·강아지는 **전신과 얼굴 둘 다** 둔다. 작게 붙일수록 전신은
         *    무엇인지 안 보이고(몸이 자리를 다 먹는다), 얼굴은 눈·코가 커서 살아남는다.
         *    큰 스티커는 전신, 작은 스티커는 얼굴 — 사용자가 그때그때 고른다.
         *
         * ⚠️ 숫자는 **끝에만 붙인다.** 중간에 끼우면 이미 저장된 스티커가 딴것이 된다.
         */
        const val STICKER_CAT = 13      // 🐱 아기 고양이 (전신)
        const val STICKER_DOG = 14      // 🐶 아기 강아지 (전신)
        const val STICKER_PANDA = 15    // 🐼 아기 판다
        const val STICKER_OTTER = 16    // 🦦 아기 수달
        const val STICKER_CAT_FACE = 17 // 🐱 아기 고양이 얼굴
        const val STICKER_DOG_FACE = 18 // 🐶 아기 강아지 얼굴
        /*
         * 🐾 2026-08-17 에 얼굴 여섯을 더했다 (사용자: *"추가 스티커"*).
         *
         * 앞의 넷과 **같은 갈래를 더 채운 것**이다 — 종이 다르면 고르는 재미가 생긴다.
         * 고양이·강아지가 각각 셋이 된 까닭: 사람마다 키우는 놈이 다르다.
         * ⚠️ 숫자는 **끝에만 붙인다.** 중간에 끼우면 이미 저장된 스티커가 딴것이 된다.
         */
        const val STICKER_OTTER_FACE = 19 // 🦦 수달 얼굴
        const val STICKER_PANDA_FACE = 20 // 🐼 판다 얼굴
        const val STICKER_CAT_SIAM = 21   // 🐱 샴 고양이
        const val STICKER_CAT_BLACK = 22  // 🐱 검은 고양이
        const val STICKER_DOG_GOLDEN = 23 // 🐶 골든 리트리버
        const val STICKER_DOG_WHITE = 24  // 🐶 흰 강아지

        /*
         * ── 📋 고를 수 있는 것들의 **유일한 목록** ──────────────────
         *
         * 🚨 2026-08-15 에 여기로 모았다. 그전에는 목록이 **두 군데**에 있었다 —
         *    편집창(OverlayService)이 칩을 그릴 때 쓰는 목록과, 파는 화면(Plus)이
         *    "모양 5가지"라고 **손으로 적어 둔 숫자**. 모양을 다섯에서 열로 늘리는 순간
         *    파는 화면은 **거짓말하는 화면**이 된다. 그래서 한 곳에서만 적는다.
         *
         * 짝은 (값, Lang 키)다. '안 씀'은 여기 없다 — 그것은 켬/끔 스위치가 맡는다.
         */
        val MOVES = listOf(
            MOVE_SWAY to "move_sway", MOVE_BREATH to "move_breath",
            MOVE_TWINKLE to "move_twinkle"
        )
        val FXS = listOf(
            FX_NEON to "fx_neon", FX_GRADIENT to "fx_gradient", FX_RAINBOW to "fx_rainbow"
        )
        /**
         * 🗒️ 고를 수 있는 메모지.
         *
         * ✏️ **17개 전부 [MemoShape] 가 선으로 그린다.** 2026-08-15 에 그림(webp)을
         *    통째로 걷어냈다 — 사용자: *"테두리를 깔끔히 따든 새로 그리든 해야지,
         *    내가 준 걸 너무 그대로 쓰려고 하면 어떻게"*, *"세 가지가 아니라 전부 다"*.
         *    받은 그림을 따내면 가장자리에 톱니가 남고, 글자 칸에 맞춰 늘리면 찌그러진다.
         *    선으로 그리면 **어떤 크기에서도 깨끗하고**, 색과 굵기를 우리가 정할 수 있다.
         *
         * 🔢 **숫자는 그대로 두고 그리는 쪽만 바꿨다.** 예전에 포스트잇(1)을 골라 둔
         *    메모는 그대로 1이다 — 저장된 값은 한 자도 안 건드렸다.
         */
        val SHAPES = listOf(
            SHAPE_MEMO to "shape_memo", SHAPE_POSTIT to "shape_postit",
            SHAPE_BUBBLE to "shape_bubble", SHAPE_THOUGHT to "shape_thought",
            SHAPE_CLOUD to "shape_cloud", SHAPE_TORN to "shape_torn",
            SHAPE_TAG to "shape_tag", SHAPE_PILL to "shape_pill",
            SHAPE_WAVE to "shape_wave", SHAPE_FRAME to "shape_frame",
            SHAPE_DASH to "shape_dash", SHAPE_BANNER to "shape_banner",
            /*
             * 💔 [SHAPE_HEART] 는 **여기 없다** (2026-08-16). 사용자가 폰에서 써 보고:
             *    *"하트는 실패. 패스 맞추기 어렵고 의미없다."*
             *    하트는 글자를 담는 그릇으로는 상극이다 — 위가 파이고 아래가 모이는데
             *    메모 칸은 글을 따라 가로로 길어진다. 대신 사용자가 준 길을 탔다:
             *    *"모서리만 변경으로 모서리에 작은 하트로 대신해"* → [SHAPE_CORNER].
             *    ⚠️ 숫자 11 은 **살려 둔다.** 지우고 뒤를 당기면 저장된 티켓이
             *       하트 자리로 밀려온다. 읽을 때 '없음'으로 바꾼다.
             */
            SHAPE_TICKET to "shape_ticket",
            SHAPE_DOUBLE to "shape_double", SHAPE_CORNER to "shape_corner",
            SHAPE_UNDER to "shape_under"
        )
        val STICKERS = listOf(
            STICKER_HEART to "sticker_heart", STICKER_STAR to "sticker_star",
            STICKER_SPARKLE to "sticker_sparkle", STICKER_CHECK to "sticker_check",
            STICKER_FLOWER to "sticker_flower", STICKER_RIBBON to "sticker_ribbon",
            STICKER_PAW to "sticker_paw", STICKER_CLOVER to "sticker_clover",
            STICKER_MOON to "sticker_moon", STICKER_CROWN to "sticker_crown",
            STICKER_BUTTERFLY to "sticker_butterfly",
            STICKER_HEART_SPARKLE to "sticker_heart_sparkle",
            // 🐾 동물은 맨 뒤에 몰아 둔다 — 기호와 갈래가 달라 섞으면 고르기 어렵다
            STICKER_CAT to "sticker_cat", STICKER_DOG to "sticker_dog",
            STICKER_PANDA to "sticker_panda", STICKER_OTTER to "sticker_otter",
            STICKER_CAT_FACE to "sticker_cat_face", STICKER_DOG_FACE to "sticker_dog_face",
            STICKER_OTTER_FACE to "sticker_otter_face",
            STICKER_PANDA_FACE to "sticker_panda_face",
            STICKER_CAT_SIAM to "sticker_cat_siam", STICKER_CAT_BLACK to "sticker_cat_black",
            STICKER_DOG_GOLDEN to "sticker_dog_golden", STICKER_DOG_WHITE to "sticker_dog_white"
        )

        /** 새 메모는 테를 두른 채로 시작한다 — 안 보이는 것보다 낫다. */
        // 처음부터 최대치(슬라이더 끝 14)로 — 어떤 배경 위에서도 읽히게
        // (2026-08-12 사용자: "테두리도 처음부터 최대치")
        const val DEFAULT_OUTLINE = 14

        /** ✍️ [textAlpha] 의 위·아래 끝. 아래를 25 로 막는 이유는 그 칸 설명에 적었다. */
        const val TEXT_ALPHA_MAX = 100
        const val TEXT_ALPHA_MIN = 25

        const val ALARM_OFF = 0
        const val ALARM_SHOW = 1    // 그때 띄우기 (그전에는 숨어 있다)
        const val ALARM_SOUND = 2   // 계속 띄우고, 그 시각에 소리

        const val CONFIRM_OFF = 0
        const val CONFIRM_ONCE = 1    // 한 번 누르면 끝
        const val CONFIRM_DAILY = 2   // 날이 바뀌면 다시 물어본다 (약·가스불)

        /**
         * 확인한 뒤 `✓ 07:02 확인함` 을 화면에 남겨 두는 시간. **10분.**
         *
         * 🔻 **한 시간 → 10분** (2026-08-17 사용자: *"확인 한시간 길고 확인후
         *    십분뒤사라짐"*). 처음엔 한 시간이었다 — *"집을 나서고 불안해지는 건
         *    대개 그 안"* 이라고 봤기 때문이다.
         *
         * ⚠️ **선택지로 만들지 않았다.** 사용자가 *"아님 사라짐 시간을 몇 개 줄까"*
         *    라고 물었지만, 칸을 늘리면 메모를 만들 때마다 *"몇 분으로 할까"* 하는
         *    고민이 생긴다. 낱개 판매도 테마 팩도 같은 이유로 뺐다([Plus] 참고).
         *    **고민이 생기는 자리마다 안 쓰는 사람이 생긴다.**
         *
         * ⏳ 다시 늘릴 상황: 가스불·문단속은 **집을 나선 뒤 20~30분**에 불안해진다.
         *    그때는 이미 사라진 뒤라 편집 모드로 들어가야 볼 수 있다.
         *    실제로 그게 불편하다는 말이 나오면 30분으로 올릴 것 — 이 숫자 하나만 고치면 된다.
         *    (`tools/상황-검사.mjs` 의 거울도 같이 고쳐야 한다)
         */
        const val CONFIRM_KEEP_MS = 10 * 60 * 1000L
    }

    /**
     * 지금 **확인을 기다리는 중**인가.
     *
     * 기다리는 동안 이 메모는 —
     * · 터치를 **받는** 창이 된다 (눌러야 확인이 되니까)
     * · 또렷하게 보이고 **깜박인다**
     */
    fun awaitingConfirm(now: Long = System.currentTimeMillis()): Boolean = when (confirmMode) {
        CONFIRM_OFF -> false
        CONFIRM_ONCE -> confirmedAt == 0L
        // 매일: 마지막으로 확인한 날이 오늘이 아니면 다시 기다린다
        else -> !sameDay(confirmedAt, now)
    }

    private fun sameDay(a: Long, b: Long): Boolean {
        if (a == 0L) return false
        val ca = java.util.Calendar.getInstance().apply { timeInMillis = a }
        val cb = java.util.Calendar.getInstance().apply { timeInMillis = b }
        return ca.get(java.util.Calendar.YEAR) == cb.get(java.util.Calendar.YEAR) &&
                ca.get(java.util.Calendar.DAY_OF_YEAR) == cb.get(java.util.Calendar.DAY_OF_YEAR)
    }

    /**
     * 지금 화면에 보여 줄 메모인가.
     *
     * 사용자 지시(2026-08-09): **"확인창도 지우거나 사라지게."**
     * 확인이 끝났는데 `✓ 07:02 확인함` 이 하루 종일 남아 있으면 화면이 지저분해진다.
     * 그렇다고 누르자마자 없애면 **"내가 껐던가?"** 를 확인할 수가 없다 —
     * 가스불이라면 **언제 껐는지가 이 기능의 전부**다.
     *
     * 그래서 **확인 뒤 10분만 ✓ 표시로 남기고 사라진다** ([CONFIRM_KEEP_MS]).
     * 방금 했는지는 그 안에 떠올린다. 그 뒤로는 화면이 깨끗해진다.
     * ⚠️ 편집 모드에서는 안 숨긴다 — 안 보이면 고칠 수도 지울 수도 없다.
     */
    fun showOnScreen(now: Long = System.currentTimeMillis()): Boolean {
        if (confirmMode == CONFIRM_OFF) return true
        if (awaitingConfirm(now)) return true
        return now - confirmedAt < CONFIRM_KEEP_MS
    }

    /**
     * 확인이 끝난 메모에 **뒤에** 붙는 한 줄. 예: `✓ 07:02 확인함`
     *
     * 🚨 **처음엔 글 앞에 `✓ 07:02` 만 붙였다가 고쳤다** (2026-08-09).
     *    사용자가 자기 화면을 보고 **"이 앞의 시간은 뭐지?"** 라고 물었다.
     *    만든 사람도 못 알아보는 표시는 남들은 더 못 알아본다.
     *    · 앞에 붙으니 `✓ 07:02 약국 들리기` 가 되어 **약속 시각처럼 읽혔다**
     *    · 숫자만 있으니 그게 '확인한 시각'인지 알 길이 없었다
     *    → **줄을 나누고 '확인함'이라는 말을 붙인다.** 시각은 남긴다 —
     *      가스불이라면 **언제 껐는지가 이 기능의 전부**이기 때문이다.
     *
     * @param doneWord 화면에 쓸 '확인함' (언어마다 다르므로 밖에서 넣어 준다)
     * @param sep 줄바꿈(화면) 또는 가운뎃점(알림·위젯처럼 한 줄만 되는 곳)
     */
    fun confirmSuffix(doneWord: String, sep: String = "\n"): String {
        if (confirmMode == CONFIRM_OFF || confirmedAt == 0L || awaitingConfirm()) return ""
        val c = java.util.Calendar.getInstance().apply { timeInMillis = confirmedAt }
        return String.format(
            java.util.Locale.US, "%s✓ %02d:%02d %s", sep,
            c.get(java.util.Calendar.HOUR_OF_DAY), c.get(java.util.Calendar.MINUTE), doneWord
        )
    }

    /** 아직 뜰 때가 안 된 예약 메모인가. 활성화 모드에서는 숨긴다. */
    fun waitingForAlarm(): Boolean = alarmMode == ALARM_SHOW && !alarmShown

    /**
     * 🔁 **루틴 메모인가** — 뜰 시각과 사라질 시각이 둘 다 정해져 있는가.
     *
     * ⚠️ 이 한 곳으로만 판단한다. 곳곳에서 `hideHour >= 0` 을 직접 보면
     *    한 곳만 고쳐져 반쪽이 된다 — 이 앱이 여러 번 겪은 실수다.
     */
    fun hasHideTime(): Boolean = alarmMode == ALARM_SHOW && hideHour >= 0

    /**
     * 지금도 '내일'로 밀어야 하는가.
     * 고른 **그날** 안에서만 참이다 — 자정이 지나면 그 '내일'이 오늘이 됐으니 그만 민다.
     */
    fun wantsTomorrow(now: Long = System.currentTimeMillis()): Boolean =
        alarmTomorrow && sameDay(alarmTomorrowAt, now)
}

/**
 * 메모를 읽고 쓰는 유일한 곳.
 *
 * v2부터 메모가 보이는 자리가 셋(오버레이·알림·위젯)으로 늘었다.
 * 저장 코드가 흩어지면 한 곳에서 고친 메모가 다른 곳에 안 보이는 사고가 나므로
 * 읽기·쓰기를 여기 하나로 모았다. [save] 를 부르면 나머지 자리가 알아서 따라 갱신된다.
 */
object MemoStore {
    private const val PREF = "memos"
    private const val KEY = "data"

    /**
     * 오버레이 밖에서 메모가 바뀌었을 때 "다시 그려라"고 알리는 자리.
     *
     * 녹음을 붙이는 일은 [VoiceAttachActivity] 에서 벌어진다(서비스는 액티비티 결과를
     * 받을 수 없기 때문이다). 같은 프로세스라 이 한 칸이면 충분하다 —
     * 브로드캐스트를 쓸 이유가 없다. 서비스가 떠 있지 않으면 null 이라 그냥 넘어간다.
     */
    @Volatile
    var onExternalChange: (() -> Unit)? = null

    fun load(ctx: Context): MutableList<Memo> {
        val raw = ctx.getSharedPreferences(PREF, Context.MODE_PRIVATE)
            .getString(KEY, null) ?: return mutableListOf()
        // 저장 형식이 깨져 있어도 앱이 죽지 않고 빈 목록으로 시작하게 한다
        return runCatching {
            val arr = JSONArray(raw)
            val out = mutableListOf<Memo>()
            for (i in 0 until arr.length()) {
                val o = arr.getJSONObject(i)
                out.add(
                    Memo(
                        o.optString("text", ""),
                        o.optInt("x", 0),
                        o.optInt("y", 0),
                        o.optDouble("size", 50.0).toFloat(),
                        o.optInt("color", Memo.DEFAULT_COLOR),
                        o.optInt("alpha", 0),
                        o.optString("font", "sans-serif"),
                        // optString 는 값이 없으면 "" 를 준다. 없음은 null 로 통일한다.
                        o.optString("voice", "").ifEmpty { null },
                        // v1 메모에는 이 칸이 없다 → 기본값을 줘서 읽히게 만든다
                        o.optInt("outline", Memo.DEFAULT_OUTLINE),
                        o.optInt("alarmMode", Memo.ALARM_OFF),
                        o.optInt("alarmHour", 8),
                        o.optInt("alarmMinute", 0),
                        o.optBoolean("alarmDaily", true),
                        o.optBoolean("alarmShown", false),
                        // 루틴(사라질 시각). 옛 메모에는 없다 → -1(안 씀)로 읽힌다
                        o.optInt("hideHour", -1),
                        o.optInt("hideMinute", 0),
                        o.optInt("confirmMode", Memo.CONFIRM_OFF),
                        o.optLong("confirmedAt", 0L),
                        o.optBoolean("confirmBlink", true),
                        o.optInt("move", Memo.MOVE_NONE),
                        // ❌ 그림자로 저장돼 있던 메모는 **'효과 없음'으로 읽는다.**
                        //    그림자를 뺐으니(배경 진하기와 겹쳐서) 그 값은 갈 곳이 없다.
                        //    숫자를 지우고 뒤를 당기면 저장된 네온이 그림자가 된다 —
                        //    그래서 숫자는 두고 **읽을 때** 바꾼다.
                        o.optInt("fx", Memo.FX_NONE)
                            .let { if (it == Memo.FX_SHADOW) Memo.FX_NONE else it },
                        // 💔 하트로 저장된 메모는 **없음으로 읽는다** (목록에서 뺐다).
                        //    그림자(FX_SHADOW)를 뺐을 때와 똑같은 길이다 —
                        //    숫자는 두고 **읽을 때** 바꾼다.
                        o.optInt("shape", Memo.SHAPE_NONE)
                            .let { if (it == Memo.SHAPE_HEART) Memo.SHAPE_NONE else it },
                        o.optInt("sticker", Memo.STICKER_NONE),
                        o.optInt("blinkBefore", 0),
                        o.optBoolean("alarmTomorrow", false),
                        o.optLong("alarmTomorrowAt", 0L),
                        o.optString("soundUri", ""),
                        o.optBoolean("alarmVibrate", false),
                        o.optBoolean("alarmShowSound", false),
                        // 옛 메모에는 이 칸이 없다 → 꽉 찬 진하기로 읽는다 (여태 그랬으니까)
                        o.optInt("textAlpha", Memo.TEXT_ALPHA_MAX)
                    )
                )
            }
            out
        }.getOrElse { mutableListOf() }
    }

    fun save(ctx: Context, memos: List<Memo>) {
        val arr = JSONArray()
        memos.forEach {
            arr.put(JSONObject().apply {
                put("text", it.text)
                put("x", it.x)
                put("y", it.y)
                put("size", it.textSize.toDouble())
                put("color", it.textColor)
                put("alpha", it.bgAlpha)
                put("font", it.font)
                put("outline", it.outline)
                if (it.alarmMode != Memo.ALARM_OFF) {
                    put("alarmMode", it.alarmMode)
                    put("alarmHour", it.alarmHour)
                    put("alarmMinute", it.alarmMinute)
                    put("alarmDaily", it.alarmDaily)
                    put("alarmShown", it.alarmShown)
                    put("hideHour", it.hideHour)
                    put("hideMinute", it.hideMinute)
                    put("blinkBefore", it.blinkBefore)
                    put("alarmTomorrow", it.alarmTomorrow)
                    put("alarmTomorrowAt", it.alarmTomorrowAt)
                    put("soundUri", it.soundUri)
                    put("alarmVibrate", it.alarmVibrate)
                    put("alarmShowSound", it.alarmShowSound)
                }
                if (it.confirmMode != Memo.CONFIRM_OFF) {
                    put("confirmMode", it.confirmMode)
                    put("confirmedAt", it.confirmedAt)
                    put("confirmBlink", it.confirmBlink)
                }
                // ✨ 움직임·✒️ 글자 효과는 확인 메모와 무관하다 — 밖에서 적는다.
                //    안 쓰는 값(0)은 안 적어 저장을 가볍게 둔다.
                if (it.move != Memo.MOVE_NONE) put("move", it.move)
                if (it.fx != Memo.FX_NONE) put("fx", it.fx)
                // 기본값(꽉 참)이면 안 적는다 — 저장을 가볍게 (움직임·효과와 같은 규칙)
                if (it.textAlpha != Memo.TEXT_ALPHA_MAX) put("textAlpha", it.textAlpha)
                if (it.shape != Memo.SHAPE_NONE) put("shape", it.shape)
                if (it.sticker != Memo.STICKER_NONE) put("sticker", it.sticker)
                it.voice?.let { v -> put("voice", v) }
            })
        }
        ctx.getSharedPreferences(PREF, Context.MODE_PRIVATE)
            .edit().putString(KEY, arr.toString()).apply()
        notifyChanged(ctx)
    }

    /** 메모가 바뀌었으니 알림·위젯도 다시 그리라고 알린다. */
    fun notifyChanged(ctx: Context) {
        MemoPin.refresh(ctx)
        MemoWidgetProvider.refresh(ctx)
    }

    /** 알림·위젯에 뿌릴 줄 목록. 빈 메모는 뺀다. 녹음이 붙은 메모는 [녹음] 을 앞에 단다 (그림 없이 글자로). */
    fun textLines(ctx: Context): List<String> =
        load(ctx).mapNotNull { m ->
            // 아직 뜰 때가 안 된 예약 메모는 알림·위젯에도 나오면 안 된다.
            // 화면에서만 숨기고 여기서 새어 나가면 '그때 띄우기'가 아니게 된다.
            if (m.waitingForAlarm()) return@mapNotNull null
            if (!m.showOnScreen()) return@mapNotNull null
            // 알림·위젯은 한 줄이라 줄바꿈 대신 가운뎃점으로 잇는다
            val body = m.text.trim() +
                m.confirmSuffix(Lang.s(ctx, "confirm_done"), "  ·  ")
            val mark = if (VoiceMemo.exists(ctx, m.voice)) Lang.s(ctx, "voice_mark") + " " else ""
            // 글 없이 녹음만 붙은 메모도 있으니 둘 다 비었을 때만 뺀다
            if (body.isEmpty() && mark.isEmpty()) null else mark + body
        }
}
