package com.pyoseongo.memozzang

import android.app.AlarmManager
import android.app.AlertDialog
import android.app.TimePickerDialog
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.ComponentName
import android.content.Intent
import android.content.res.Configuration
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.graphics.drawable.Drawable
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.Icon
import android.graphics.drawable.InsetDrawable
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.SystemClock
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.provider.Settings
import android.service.quicksettings.TileService
import android.text.SpannableStringBuilder
import android.text.Spanned
import android.text.style.RelativeSizeSpan
import android.text.style.StyleSpan
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.ViewConfiguration
import android.view.ViewGroup
import android.view.WindowManager
import android.widget.Button
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.HorizontalScrollView
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.SeekBar
import android.widget.TextView
import android.widget.Toast
import java.util.Calendar
import kotlin.math.abs

class OverlayService : Service() {

    companion object {
        /** 퀵 설정 타일이 켜짐/꺼짐을 표시하려면 서비스가 떠 있는지 알아야 한다. */
        @Volatile
        var isRunning: Boolean = false
            private set

        /**
         * '실행 중' 알림을 다시 그리라고 서비스에 알리는 자리.
         *
         * **알림 합치기의 연결 고리다.** 메모가 바뀌거나 '알림에 고정'을 켜고 끄면
         * [MemoPin.refresh] 가 여기를 불러, 서비스가 자기 알림에 메모를 다시 싣는다.
         * 서비스가 떠 있지 않으면 null 이라 그냥 넘어간다.
         */
        @Volatile
        var refreshNotification: (() -> Unit)? = null

        /** 알람 알림 번호 시작점. 1(실행 중)·2(알림 메모)와 겹치지 않게 멀리 띄운다. */
        private const val ALARM_NOTI_BASE = 100

        /** 울리는 알람 소리를 끄는 손잡이 — 알림 지우기·앱 열기가 이걸 보낸다. */
        const val ACTION_STOP_RING = "com.pyoseongo.memozzang.STOP_RING"

        /**
         * 📦 프리미엄 화면이 닫혔다고 알려 주는 신호.
         *
         * 🚨 **편집창은 오버레이 창이라 앱 화면(Activity)보다 위에 있다** —
         * 그냥 화면을 열면 **편집창 뒤에서 열려 안 보인다** (2026-08-15 사용자:
         * *"여기를 누르면 자연스럽게 넘어가는 게 아니고 화면을 내리거나 취소.
         *   소비자가 알기 어렵게 해 놨어."*).
         * 그래서 열기 전에 편집창을 **감추고**, 닫히면 이 신호를 받아 **다시 보여 준다.**
         * (닫는 게 아니라 감추는 것이라 **적던 내용이 그대로 살아 있다.**)
         */
        const val ACTION_PLUS_CLOSED = "com.pyoseongo.memozzang.PLUS_CLOSED"
    }

    private lateinit var wm: WindowManager
    private lateinit var memoLayer: FrameLayout
    private lateinit var ctrlButton: View
    private var editMode = true
    private val memos = mutableListOf<Memo>()

    private val RED = Color.parseColor("#E53935")
    private val GREEN = Color.parseColor("#43A047")

    /** 손가락이 이만큼 움직이면 '탭'이 아니라 '끌기'로 본다. 기기 설정을 따른다. */
    private val touchSlop: Int by lazy { ViewConfiguration.get(this).scaledTouchSlop }

    /**
     * 글꼴 목록은 [Fonts] 가 들고 있다 — 구글 폰트에서 받아 오므로 **앱 용량이 안 늘어난다.**
     *
     * ⚠️ 옛 키(`serif`·`monospace`·`casual`·`condensed`·`black`)로 저장된 메모가 있을 수 있다.
     *    [Fonts.find] 가 못 찾으면 '기본'으로 돌려주므로 깨지지는 않는다.
     */
    private val fontOptions get() = Fonts.faces

    /**
     * 메모 모양 한 벌.
     *
     * 리뷰 조사에서 나온 결론이 **"슬라이더를 직접 만지게 하면 안 된다"** 였다.
     * 글자를 키워야 하는 사람일수록 설정을 안 찾는다 — 그래서 **고르는 것**으로 만들었다.
     *
     * ⚠️ **'시니어'라고 이름 붙이지 않는다** (사용자 지시 2026-08-08).
     * 늙었다는 인상을 주는 순간 정작 필요한 사람이 안 누른다. **'큰글씨'** 로 부른다.
     */
    private class Preset(
        val key: String,        // Lang 키
        val color: String,
        val outline: Int,
        val size: Float,
        // ⚠️ 글꼴 칸이 없다 (2026-08-11 사용자: "모드 글꼴이 겹치네. 모드 선택하면
        //    글꼴이 꺼지네"). 모드는 크기·색·테두리(읽히느냐)만 정하고,
        //    글꼴은 글꼴 줄에서만 고른다 — 두 축이 겹치지 않아야 안 싸운다.
        val alpha: Int
    )

    /**
     * 큰글씨가 맨 앞이다 — 가장 도움이 절실한 사람이 먼저 만나야 한다.
     *
     * 2026-08-11 사용자: "모드는 큰글씨 시각장애 또렷하고 크게" —
     * '또렷'을 큰글씨에 합쳤다(흰색·굵은 테두리 14·바탕판). 하나로 충분하다.
     * '손글씨'는 뺐다 — 글꼴이 글꼴 줄로 분리됐으니 모드에 남을 이유가 없다.
     * (청각용 진동은 여기가 아니라 **알람 자리의 📳** 다 — 알람 없는 메모엔 진동이 무의미)
     *
     * 🚨 **모드를 누르면 글씨가 작아졌다 — 셋 다** (2026-08-16 사용자:
     *    *"글씨 기본크기 50, 큰글씨 70 으로 맞춰"* → *"모드에서 작았어. 전부 테스트해.
     *    기본 맞춰."*).
     *
     *    | 모드 | 전 | 새 메모 기본([Memo.textSize]) |
     *    |---|---|---|
     *    | 큰글씨 | **48** | 50 ← *'큰글씨'가 기본보다 작았다* |
     *    | 형광 | **26** | 50 ← 절반으로 줄었다 |
     *    | 파스텔 | **21** | 50 ← 절반 아래로 줄었다 |
     *
     *    셋 다 **기본보다 작다.** 그러니 어떤 모드를 눌러도 글씨가 줄어든다 —
     *    특히 큰글씨는 **이름이 하는 약속을 정면으로 어겼고**, 하필 가장 도움이
     *    절실한 사람이 누르는 단추다(그래서 맨 앞에 뒀다).
     *
     *    ⚠️ **화면만 봐서는 티가 안 나는 부류다.** 모드를 누르면 색·테두리·바탕이
     *       한꺼번에 바뀌니 '뭔가 달라졌다'로 넘어간다. 숫자를 나란히 놓아야 보인다.
     *       이 숫자들은 슬라이더 위 끝이 **70** 이던 시절에 잡은 값이라, 위 끝을
     *       120 으로 열고 기본을 50 으로 올릴 때 **같이 안 올라온 것**이다.
     *
     *    → 모드는 **색·테두리·바탕**을 정하고, 크기는 기본(50)을 지킨다.
     *      큰글씨만 그보다 크다(70) — 그게 이 모드의 존재 이유다.
     *      일관성 검사가 "어떤 모드도 기본보다 작지 않다"를 지킨다.
     */
    private val presets = listOf(
        Preset("preset_big",    "#FFFFFF", 14, 70f, 130),
        Preset("preset_neon",   "#FFEB3B",  8, 50f, 0),
        Preset("preset_pastel", "#FFB3C7",  7, 50f, 0)
    )

    /**
     * 글자 크기 슬라이더의 위 끝.
     *
     * 예전에는 70이 한계였다. **큰글씨가 필요한 사람에게는 70도 작다** — 120까지 열었다.
     * 프리셋을 고른 뒤에도 크기·색을 계속 만질 수 있어야 한다는 게 사용자 지시다.
     */
    private val SIZE_MIN = 10
    private val SIZE_MAX = 120

    /** 고를 수 있는 글자 색. 밝은 배경·어두운 배경 양쪽을 고려해 골랐다. */
    private val textColors = listOf(
        "#FFEB3B", // 노랑 (기본)
        "#FFFFFF", // 흰색
        "#111111", // 검정
        "#FF5252", // 빨강
        "#69F0AE", // 연두
        "#40C4FF", // 하늘
        "#FF9100"  // 주황
    ).map { Color.parseColor(it) }

    /**
     * 글자를 두를 테의 색.
     *
     * 밝은 글자엔 검은 테, 어두운 글자엔 흰 테. 이래야 **배경이 무엇이든** 읽힌다.
     */
    private fun outlineColorFor(textColor: Int): Int {
        val lum = 0.299 * Color.red(textColor) +
                0.587 * Color.green(textColor) +
                0.114 * Color.blue(textColor)
        return if (lum > 140) Color.BLACK else Color.WHITE
    }

    /**
     * ✍️ 글자 진하기([Memo.textAlpha])를 색에 입힌다.
     *
     * 🚨 **글자 한 벌이 통째로 같이 옅어져야 한다.** 글자 속만 옅게 하고 테두리를
     *    그대로 두면, 진하기를 내릴수록 **테두리만 남아 글자가 속 빈 윤곽선**이 된다 —
     *    옅어지는 게 아니라 딴 모양이 되는 것이다. 그래서 속·테두리·번짐 **셋 다**
     *    이 함수를 지난다. 부르는 자리를 늘릴 때도 같은 규칙을 지킬 것.
     */
    private fun fade(color: Int, pct: Int): Int {
        val p = pct.coerceIn(Memo.TEXT_ALPHA_MIN, Memo.TEXT_ALPHA_MAX)
        if (p >= Memo.TEXT_ALPHA_MAX) return color
        return (color and 0x00FFFFFF) or ((255 * p / Memo.TEXT_ALPHA_MAX) shl 24)
    }

    /**
     * 메모 한 장의 겉모습을 한곳에서 정한다.
     *
     * 미리보기와 실제 화면이 서로 다른 코드로 그려지면 반드시 어긋난다.
     * 그리는 곳을 여기 하나로 모아 둔다.
     */
    private fun applyLook(tv: TextView, m: Memo) {
        tv.text = memoLabel(m)
        tv.textSize = m.textSize
        tv.setTextColor(fade(m.textColor, m.textAlpha))
        tv.typeface = resolveTypeface(m.font)
        applyPaper(tv, m)  // 🗒️ 바탕(모양) + ⭐ 스티커 + 여백
        applyFx(tv, m)     // ✒️ 테두리 + 글자 효과
        applyMove(tv, m)   // ✨ 움직임 — 편집·통과 어느 쪽으로 그려도 여기를 지난다
    }

    /**
     * 🗒️ 바탕(메모지 모양) · ⭐ 스티커 · **여백**을 한곳에서 정한다.
     *
     * 🚨 **여백이 여기 있는 이유** (2026-08-15). 예전에는 창을 만드는 두 곳
     * (`rebuildPassViews` · `attachMemoView`)이 각자 `setPadding` 을 갖고 있었다.
     * 여백은 글자 폭을 바꾸므로 **한쪽만 달라지면 두 모드에서 줄이 다르게 갈린다** —
     * 2026-08-12 밤 사용자 폰에서 실제로 났던 사고다. 검사로 "둘이 같은가"를 지키고
     * 있었지만, 스티커·말풍선 꼬리처럼 **여백이 메모마다 달라지는** 것이 생기면
     * 그 방식으로는 못 지킨다. 그래서 아예 **한 군데서만** 정한다.
     */
    private fun applyPaper(tv: TextView, m: Memo) {
        val mv = tv as? MemoTextView
        var padL = 10; var padT = 8; var padR = 10; var padB = 8

        if (m.shape != Memo.SHAPE_NONE) {
            /*
             * 🚨 **종이는 거의 투명해야 한다** (2026-08-15 사용자:
             * *"메모지도 더 투명해야 해. 이 통과 기능 쓸 거면 뒤가 보여야지, 거의 투명하게."*).
             *
             * 맞는 말이다. 처음엔 190(75%)으로 채웠는데 그러면 **뒤가 안 보인다** —
             * 이 앱의 전부인 '통과'와 앞뒤가 안 맞는다. 아래 앱이 눌리기는 하는데
             * **보이지가 않으면** 통과가 무슨 소용인가.
             *
             * → 채우기는 아주 옅게 두고, **모양은 '테'로 읽히게** 한다
             *   ([MemoShape.rimOf] 가 테를 진하게 잡는다). 포스트잇인지 말풍선인지는
             *   실루엣이 말해 준다 — 속을 칠하지 않아도 알아본다.
             * → 더 진한 종이를 원하면 **바탕 진하기 슬라이더**로 사람이 올린다.
             *
             * 🎚️ **바닥값을 없앴다 — 0 이면 테두리만** (2026-08-15 사용자:
             *    *"투명도 조절하게 해서 0은 테두리만 나오게"*).
             *    전에는 5 를 바닥으로 깔아 **아무리 내려도 속이 조금 남았다.**
             *    이제 슬라이더가 진짜로 끝까지 내려가고, 0 에서는 **테두리만** 뜬다 —
             *    아래 화면이 100% 다 보인다. '통과'를 끝까지 밀어붙인 자리다.
             */
            /*
             * 🖊️ **전부 우리가 그린다** (2026-08-16). 그림 파일을 따 쓰던 것을 되물렸다 —
             *    래스터 가장자리는 아무리 다듬어도 자국이 남았고, 늘이면 같이 늘어났다.
             *    (사용자: *"테두리를 깔끔히 따든 새로 그리든 해야지"* / *"전부 다"*)
             *    색만 받은 그림에서 뽑아 [Paper.colorOf] 에 옮겼다.
             */
            val shape = MemoShape(m.shape, m.bgAlpha, resources.displayMetrics.density)
            tv.background = shape
            padL += shape.extraLeftDp()
            padR += shape.extraRightDp()
            padB += shape.extraBottomDp()
            padT += shape.extraTopDp()
        } else {
            tv.background = memoBg(m.bgAlpha)
        }

        mv?.sticker = m.sticker
        mv?.stickerPx = 0f
        if (mv != null && m.sticker != Memo.STICKER_NONE) {
            /*
             * ⭐ 스티커 크기 = 글자 크기 × 이 값.
             *
             * 2026-08-17 사용자가 폰 화면을 보내며 *"스티커 사이즈는 맥스 아니면
             * 조금 더 키워주면 좋고"* → 0.72 → **1.15**. 이제 **글자보다 크다.**
             *
             * 왜 글자보다 커도 되나: 스티커는 글자 옆에 **따로 앉는다**(왼쪽 여백을
             * 그만큼 넓혀 둔다). 글자를 덮지 않으므로 키워도 읽기가 안 나빠진다.
             * 오히려 곁눈질로 볼 때 **먼저 눈에 들어오는 것이 스티커**라 이 편이 맞다.
             *
             * ⚠️ 더 키우려면 이 숫자만 올리면 된다 — 자리(padL)는 아래에서 저절로 따라간다.
             *    다만 너무 키우면 메모 한 장이 화면 폭을 다 먹는다. 1.15 는 글자 50pt 에서
             *    스티커가 약 58pt 로, 한 줄짜리 메모가 폭을 넘지 않는 선이다.
             */
            mv.stickerPx = m.textSize * resources.displayMetrics.density * 1.15f
            // 스티커가 앉을 자리를 왼쪽에 낸다. 안 내면 첫 글자를 덮는다.
            padL += (mv.stickerPx / resources.displayMetrics.density).toInt() + 4
        }
        tv.setPadding(dp(padL), dp(padT), dp(padR), dp(padB))
    }

    /** 예전 그대로 — 그림자 층 한 겹을 통째로 **테두리**에 쓴다. 효과가 없을 때의 길이다. */
    private fun outlineByShadow(tv: TextView, m: Memo) {
        if (m.outline > 0) {
            // 치우침 없는(offset 0) 그림자는 사방으로 퍼져 테두리처럼 보인다.
            tv.setShadowLayer(m.outline.toFloat(), 0f, 0f,
                fade(outlineColorFor(m.textColor), m.textAlpha))
        } else {
            tv.setShadowLayer(0f, 0f, 0f, Color.TRANSPARENT)
        }
    }

    /**
     * 테두리를 **획 굵기(px)** 로 환산한다.
     *
     * 테두리 슬라이더(0~14)는 원래 '흐림 반지름'이라 획으로 그대로 쓰면 터무니없이 굵다.
     * 글자가 클수록 테도 굵어야 균형이 맞으므로 **글자 크기에 비례**시킨다.
     * 획은 선 한가운데를 기준으로 그려지니 실제로 밖으로 나가는 건 이 값의 절반이다.
     */
    private fun strokePxFor(m: Memo): Float {
        if (m.outline <= 0) return 0f
        val d = resources.displayMetrics.density
        /*
         * 🚨 **획은 흐림보다 훨씬 얇아야 한다** (2026-08-15 사용자가 폰에서:
         * *"글자 효과 쓰면 글자가 뭉개지듯 합쳐 보여. 가독성 떨어짐."*).
         *
         * 처음에 0.10 을 썼다. 기본 테두리가 **최대치 14**라 50sp 글자에서 획이
         * 13.75px — 획은 선 한가운데를 기준으로 그려지니 **사방 7px씩 번진다.**
         * 한글은 'ㅁ·ㅂ·ㅎ'처럼 **속이 뚫린 글자**가 많아서, 7px이면 그 구멍이 메워지고
         * 획끼리 붙는다. 그게 '뭉개져 보인다'의 정체다.
         *
         * 테두리가 원래 쓰던 그림자(흐림)는 **퍼지면서 옅어진다** — 같은 14라도 순한다.
         * 획은 끝까지 진하다. 그래서 **같은 숫자를 쓰면 안 된다.**
         * 글자 높이의 3.5% 로 낮추고, 그 위에 5% 상한을 둔다(50sp 에서 약 4.8px).
         */
        val byOutline = (m.outline / 14f) * m.textSize * d * 0.035f
        return byOutline.coerceAtMost(m.textSize * d * 0.05f)
    }

    /** 🌈 그라데이션의 끝 색 — 같은 색 계열에서 조금 돌리고 밝힌다. 튀지 않게. */
    private fun gradPartner(c: Int): Int {
        val (h, l) = hueLightOf(c)
        return hueLightColor((h + 55) % 360, (l + 18).coerceAtMost(96))
    }

    /**
     * ✒️ **글자 효과**를 건다 (2026-08-14).
     *
     * ⚠️ **테두리를 먼저 지킨다.** 효과가 그림자 층을 쓰는 경우(네온)에는 테두리를 획으로
     * 옮겨 그린다([MemoTextView]) — 배경이 무엇일지 모르는 앱이라 테를 잃으면 안 읽힌다.
     * 효과가 없거나 물감 무늬만 쓰는 것(그라데이션·무지개)이면 그림자 층이 비니
     * 예전 길([outlineByShadow])을 그대로 탄다.
     */
    private fun applyFx(tv: TextView, m: Memo) {
        val mv = tv as? MemoTextView
        mv?.clearFx()
        when (if (mv == null) Memo.FX_NONE else m.fx) {
            /*
             * ❌ [Memo.FX_SHADOW] 는 여기 없다 — 2026-08-15 에 뺐다.
             *    사용자: *"글자 효과 그림자도 배경 진하기와 겹치니 빼고 다른 거 넣어."*
             *    그림자는 글자 뒤에 **어두운 판**을 까는 일이고, 배경 진하기 슬라이더가
             *    하는 일도 그것이다. 같은 결과를 내는 손잡이가 둘이면 갈래가 아니라 혼란이다.
             *    그 자리에 [Memo.FX_RAINBOW] 를 넣었다 — **색만** 건드리니 안 겹친다.
             *    옛 메모에 남아 있는 값은 [MemoStore] 가 읽으면서 '없음'으로 바꾼다.
             */
            Memo.FX_RAINBOW -> {
                // 무지개는 물감 무늬(shader)만 쓴다 — 그림자 층을 안 건드리니
                // 테두리는 **예전 길 그대로** 살아 있다 (그라데이션과 똑같다).
                // ⚠️ 그래서 획(strokePx)은 안 건다 — 걸면 테가 두 겹이 되어 뭉개진다.
                mv?.rainbow = true
                outlineByShadow(tv, m)
            }
            Memo.FX_NEON -> {
                mv?.strokePx = strokePxFor(m)
                mv?.strokeColor = fade(outlineColorFor(m.textColor), m.textAlpha)
                // 글자색으로 번지게 한다. ⚠️ 너무 넓게 번지면 글자 사이가 메워져
                //    **읽기 어려워진다** (2026-08-15 사용자 지적). 0.32 → 0.18 로 줄였다.
                //    25 는 안드로이드 그림자 흐림의 위 끝이라 그 아래에 상한을 둔다.
                tv.setShadowLayer((m.textSize * 0.18f).coerceIn(5f, 18f), 0f, 0f,
                    fade(m.textColor, m.textAlpha))
            }
            Memo.FX_GRADIENT -> {
                // 그라데이션은 물감의 무늬(shader)만 쓴다 — 그림자 층을 안 건드리니
                // 테두리는 예전 그대로 살아 있다.
                mv?.gradTo = gradPartner(m.textColor)
                outlineByShadow(tv, m)
            }
            else -> outlineByShadow(tv, m)
        }
        tv.invalidate()
    }

    /**
     * 🌈 무지개 자리(0~360)와 밝기(0~100)를 색 하나로.
     *
     * 밝기 50 = 무지개에서 고른 색 그대로, 0 으로 갈수록 검정, 100 으로 갈수록 하양.
     * 슬라이더 두 개로 검정·하양까지 다 닿게 하려고 이렇게 접었다 —
     * 밝기 반쪽은 명도(V)를, 나머지 반쪽은 채도(S)를 움직인다.
     */
    private fun hueLightColor(hue: Int, light: Int): Int {
        val h = hue.coerceIn(0, 360).toFloat()
        val l = light.coerceIn(0, 100) / 100f
        return if (l <= 0.5f) Color.HSVToColor(floatArrayOf(h, 1f, l * 2f))
        else Color.HSVToColor(floatArrayOf(h, (1f - l) * 2f, 1f))
    }

    /** 색을 두 슬라이더 자리로 되돌린다. [hueLightColor] 의 역함수 (근사면 충분하다). */
    private fun hueLightOf(c: Int): Pair<Int, Int> {
        val hsv = FloatArray(3)
        Color.colorToHSV(c, hsv)
        val light = hsv[2] * (2f - hsv[1]) / 2f
        return hsv[0].toInt().coerceIn(0, 360) to (light * 100).toInt().coerceIn(0, 100)
    }

    /**
     * 글꼴 이름을 실제 [Typeface] 로 바꾼다.
     *
     * ⚠️ **안드로이드 기본 글꼴 이름이 모든 폰에 다 있는 게 아니다.**
     * `casual`(손글씨)은 AOSP 에는 정의돼 있지만 **삼성 같은 제조사 폰에는 없는 경우가 많다.**
     * 없으면 `Typeface.create` 가 **아무 말 없이 기본 글꼴을 돌려준다** —
     * 사용자 눈에는 "손글씨를 골랐는데 아무 일도 안 일어남"으로 보인다
     * (2026-08-08 사용자 보고: **"이게 손글씨인데 전혀 손글씨가 아닌데"**).
     *
     * 그래서 **정말 바뀌었는지 확인하고**, 그대로면 눈에 띄게 다른 것으로 대신한다.
     * 조용히 실패하느니 비슷한 것이라도 보여 주는 편이 낫다.
     */
    /**
     * 프리셋이 정한 글꼴을 지금 쓸 수 있는가.
     *
     * ⚠️ **큰글씨 프리셋은 반드시 무료여야 한다** — 글씨를 키워야 하는 사람에게
     *    돈을 받는 앱이 되면 안 된다. (프리셋이 글꼴을 안 건드리게 된 2026-08-11부터는
     *    플러스 글꼴과 얽힐 일 자체가 없어졌다.)
     */
    /** 글꼴이 뒤늦게 도착했을 때 고르는 화면의 흐림을 걷어 주는 자리 (편집 창이 채운다). */
    private var fontRepaint: (() -> Unit)? = null

    /**
     * 💳 제목 뒤에 붙이는 작은 **프리미엄** 꼬리표.
     *
     * 사용자 지시(2026-08-13): *"유료가 어떤 건지 확실히 선을 그어서 보여 주고,
     * 나중에 필요시 결제."* — 체험 기간에도 **어디까지가 프리미엄인지 보여 준다.**
     * 체험이 끝난 뒤에 처음 알면 배신감이지만, 첫날부터 알고 있으면 그냥 정보다.
     *
     * ⚠️ **이미 산 사람에게는 안 보인다.** 산 뒤에도 '프리미엄'이라고 계속 적혀 있으면
     * 자기가 못 쓰는 줄 안다.
     * ⚠️ 자물쇠 그림은 쓰지 않는다 — 벽을 그리는 그림이다 (Plus 의 파는 방식 규칙).
     */
    /**
     * 📦 **묶음 한 장을 연다** (2026-08-15).
     *
     * 예전에는 "프리미엄 기능이에요" 라는 **토스트 하나로 끝**이었다.
     * 그건 벽만 세우고 문은 안 보여 준 것이다 — 사고 싶어도 살 데가 없었다.
     * 이제는 무엇이 들었는지 보여 주는 화면([PlusActivity])으로 데려간다.
     *
     * ⚠️ 서비스에서 화면을 여는 것이라 NEW_TASK 가 있어야 한다.
     */
    /**
     * 지금 떠 있는 **편집창**. 서비스 어디에서든 잡아야 해서 클래스 자리에 둔다.
     *
     * 🚨 예전에는 `dialogRef` 가 editMemo 안의 **지역 변수**뿐이었다 — 그래서
     * [openPlus] 에서 편집창을 감추려 했을 때 **보이지가 않아 컴파일이 깨졌다**
     * (2026-08-15). 창을 밖에서 다루려면 밖에 있어야 한다.
     * ⚠️ 닫힐 때 반드시 null 로 비운다. 닫힌 창을 붙들고 있으면 나중에
     *    show() 가 **죽은 창을 되살리려** 든다.
     */
    private var editDialog: android.app.Dialog? = null

    /** 프리미엄 화면을 열면서 **우리가** 편집창을 감췄는가. 되돌릴 때만 쓴다. */
    private var plusHidDialog = false

    /**
     * 💰 `모든 기능 ₩1,000 →` 한 줄. 값은 **플레이가 준 문구**를 쓴다.
     *
     * 못 읽었을 때만 [Plus.PRICE_KRW] 로 물러난다 — 통신이 끊겼거나 플레이가
     * 아직 답하기 전이다. [PlusActivity] 의 값 칸과 **같은 규칙**을 쓴다.
     * (두 자리가 다른 값을 보여 주면 그게 더 나쁘다)
     */
    /**
     * 📦 묶음 띠에 적을 글. **결제하고 돌아왔을 때 다시 칠하려고** 따로 뺐다
     * (2026-08-18 마무리 점검).
     *
     * 예전에는 이 글을 띠를 만드는 자리에서 곧바로 지었다. 그러면 파는 화면에서
     * **결제를 끝내고 돌아와도 띠가 그대로** — 방금 산 사람에게 "전 기능 평생
     * ₩1,000" 을 계속 들이민다. 설정을 닫았다 열어야 바뀌는데 그걸 알 리가 없다.
     */
    private fun plusBannerText(): CharSequence {
        if (Plus.bought(this)) return Lang.s(this, "plus_owned")
        val head =
            if (Plus.inTrial(this))
                Lang.s(this, "plus_trial_short").replace("%d", Plus.daysLeft(this).toString()) +
                        "  ·  " + Lang.s(this, "plus_free_basic")
            // 체험이 끝난 뒤 — 남은 날이 없으니 첫 줄은 '무료'만 남는다
            else Lang.s(this, "plus_free_basic")
        val buy = plusPriceLine()
        return SpannableStringBuilder("$head\n$buy").apply {
            setSpan(RelativeSizeSpan(1.3f), head.length + 1, length,
                Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
            setSpan(StyleSpan(Typeface.BOLD), head.length + 1, length,
                Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
        }
    }

    /** 지금 떠 있는 묶음 띠. 설정 카드가 닫히면 없어지므로 약하게만 들고 있는다. */
    private var plusBanner: TextView? = null

    private fun plusPriceLine(): String {
        val price = Billing.priceText()
            ?: Lang.s(this, "plus_price").replace("%d", "%,d".format(Plus.PRICE_KRW))
        return Lang.s(this, "plus_all_for").replace("%s", price)
    }

    private fun openPlus() {
        // 🚨 **편집창을 먼저 감춘다.** 오버레이 창은 앱 화면보다 위라, 안 감추면
        //    프리미엄 화면이 **뒤에서 열려 안 보인다** — 누른 사람은 "아무 일도 안 났네"
        //    라고 느낀다 (2026-08-15 사용자가 잡아 줌).
        //    ⚠️ dismiss 가 아니라 **hide** 다. 적던 내용이 살아 있어야 한다.
        plusHidDialog = editDialog?.isShowing == true
        if (plusHidDialog) runCatching { editDialog?.hide() }
        runCatching {
            startActivity(
                android.content.Intent(this, PlusActivity::class.java)
                    .addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK)
            )
        }.onFailure {
            // 못 열었으면 도로 보여 준다
            if (plusHidDialog) { plusHidDialog = false; runCatching { editDialog?.show() } }
            Toast.makeText(this, Lang.s(this, "plus_only"), Toast.LENGTH_SHORT).show()
        }
    }

    private fun plusTag(): String =
        if (Plus.bought(this)) "" else "  · " + Lang.s(this, "premium_tag")

    private fun resolveTypeface(key: String): Typeface =
        Fonts.get(this, key) {
            // 글꼴이 뒤늦게 도착했다. 지금 화면에 있는 것들을 그 글꼴로 다시 그린다.
            memos.forEach { m -> m.view?.typeface = Fonts.get(this, m.font) {} }
            rebuildPassViews()
            fontRepaint?.invoke()   // 고르는 화면이 열려 있으면 '받는 중' 표시를 걷는다
        }

    /**
     * 활성화 모드에서 메모 창에 씌우는 투명도.
     *
     * 🚨 **이 앱의 목숨줄이다. 1.0으로 되돌리지 말 것.**
     *
     * 안드로이드 12(API 31)부터 '믿을 수 없는 터치(untrusted touch events)'를 막는다.
     * 공식 문서가 **우리를 콕 집어** 대상으로 적어 뒀다 —
     * "`SYSTEM_ALERT_WINDOW` 권한이 필요한 오버레이(`TYPE_APPLICATION_OVERLAY` 등)에
     * `FLAG_NOT_TOUCHABLE`을 쓰는 앱". 이 서비스가 정확히 그것이다.
     *
     * 걸리면 초록 모드에서 메모 위를 눌러도 **아래 앱에 아무 일도 안 일어난다.**
     * 화면은 멀쩡해 보이므로 눈으로는 원인을 못 찾는다.
     *
     * 빠져나갈 구멍은 **'충분히 반투명한 창' 하나뿐이다**:
     * - `SYSTEM_ALERT_WINDOW` 권한은 **면제 사유가 아니다** (문서 명시)
     * - `TYPE_APPLICATION_OVERLAY` 는 '믿을 수 있는 창'이 **아니다** (문서 명시)
     * - **`targetSdk` 를 낮춰도 못 피한다** — '모든 앱' 항목이다
     *
     * 기준값은 **0.8**이고 **이하**여야 통과다. 제조사가 더 낮게 잡을 수 있어 여유를 뒀다.
     * ⚠️ **뷰 배경만 투명하게 해서는 소용없다 — 창(window) 알파여야 한다.**
     * ⚠️ 여러 오버레이 창이 겹치면 **불투명도가 합산된다.**
     *    새 오버레이 창을 추가하면 `docs-안드로이드12-터치통과.md` 의 표를 다시 계산할 것.
     *
     * 실기기 확인: `adb logcat | grep "Untrusted touch"`
     * → `Untrusted touch due to occlusion by com.pyoseongo.memozzang` 이 뜨면 막힌 것.
     */
    private val PASS_ALPHA = 0.78f

    /**
     * 🎚️ **통과 모드 선명도 — 사람이 직접 정한다** (2026-08-16 사용자:
     * *"글씨 진하기가 지금 활성화시 흐림인데, 반투명 포기하고 직접 조절하게 만들 수 있나."*).
     *
     * 만들 수 있다. 다만 **무엇을 맞바꾸는지 알고 정해야 하는 값**이라 그냥 열지 않고
     * 경계선을 이름에 적어 뒀다([SAFE_ALPHA]).
     *
     * ## 무엇을 맞바꾸나
     * 안드로이드 12 는 오버레이의 불투명도가 **0.8 을 넘으면 그 아래로 터치를 안 보낸다.**
     * 그러니 0.8 위로 올리면 **그 창이 덮은 자리에서 아래 앱이 안 눌린다.**
     * 창이 터치를 가져가는 것도 아니라서 그 자리는 **아무 일도 안 나는 자리**가 된다.
     *
     * ## 그래서 손해를 최대한 줄인다
     * 0.8 아래에서는 겹치는 메모를 **한 창에 묶는다** — 창이 겹치면 불투명도가
     * 합산돼 0.8 을 넘어 버리기 때문이다. 그런데 0.8 위로 올린 순간 그 이유가
     * 사라지고, 묶어 두면 **화면 폭 전체가 띠로 막힌다.**
     * → 그때는 **메모마다 딱 맞는 창**을 하나씩 준다. 그러면 막히는 자리가
     *   **메모가 실제로 덮은 네모**뿐이고, 나머지 화면은 그대로 눌린다.
     *   (그래서 이 값을 올리는 것이 '통과를 끄는 것'이 아니라 '메모 자리만 포기'가 된다)
     */
    private val SAFE_ALPHA = 0.80f

    /** 사람이 고른 통과 선명도(30~100). 안 골랐으면 [PASS_ALPHA] 그대로. */
    private fun passAlpha(): Float {
        val v = getSharedPreferences("settings", MODE_PRIVATE)
            .getInt("pass_alpha", (PASS_ALPHA * 100).toInt())
        return v.coerceIn(PASS_ALPHA_MIN, 100) / 100f
    }

    private val PASS_ALPHA_MIN = 30

    /**
     * 🎚️ 바탕·종이 진하기 슬라이더의 최대값.
     *
     * 사용자가 세 번에 걸쳐 이 값을 밀어 내렸다 —
     * *"메모지도 더 투명해야 해, 거의 투명하게"*(190→46) →
     * *"기본 배경 진하기를 5로"*(46→5) →
     * *"투명도 조절하게 해서 **0은 테두리만** 나오게"*(바닥값 아예 없앰, 2026-08-15).
     *
     * 방향이 한결같다: **통과 기능을 쓰려면 뒤가 보여야 한다.**
     * 이제 0 이면 종이가 아예 없고 [PaperShape] 의 테두리만 뜬다.
     */
    private val ALPHA_MAX = 200

    /**
     * 🧪 시험지 갈래와 **한 쪽에 올릴 개수**.
     *
     * 열 개면 두 칸씩 다섯 줄 = 96~432dp 로, Pixel 5(851dp)에서 넉넉히 안 넘친다.
     * 갈래를 늘리면 쪽이 늘 뿐 시험지는 안 깨진다 — 모양이 열일곱이 됐을 때
     * 시험지가 통째로 비어 나온 것이 이 값이 없어서였다.
     */
    private val SHEETS = listOf("shapes", "stickers", "fx")
    private val SHEET_PER_PAGE = 10

    /** 시험지 맨 끝의 '꾸밈 없음' 잣대. 어떤 갈래 값과도 안 겹치는 숫자라야 한다. */
    private val SHEET_NONE = Int.MIN_VALUE

    /**
     * 🖼️ 그림으로 고르는 칩 한 변 (스티커 줄).
     *
     * 2026-08-16 에 사용자가 폰 화면을 보내며 *"너무커 반으로 줄여"* — 그때는
     * 화면 폭의 3분의 1(약 104dp)이었다. 까닭과 고친 자리는 [decorRow] 의 addView 참고.
     *
     * 이어서 *"설정에는 잘 보여. 글씨에 비해 작아"* — 그래서 **칸이 아니라 그림을** 키웠다.
     * 칸은 52 → 60dp 로 조금만 늘리고 **안쪽 여백을 6 → 3dp 로 줄여** 그림이
     * 40 → 54dp 가 됐다(35% 크다). 칸을 키우는 것보다 여백을 줄이는 쪽이
     * 줄 높이를 덜 흔든다 — 글씨 칩(약 36dp)과 나란히 놓이기 때문이다.
     */
    private val STICKER_CHIP get() = dp(60)

    /**
     * **편집 모드 전용** 전체 화면 레이어.
     *
     * 활성화 모드에서는 이 창을 아예 쓰지 않는다 — 걷어내고 [rebuildPassViews] 가
     * 메모마다 작은 창을 띄운다. 화면 전체를 덮는 창이 어떤 앱의 터치를 막았기 때문이다.
     *
     * 이 창은 터치를 **받는** 창이라 통과 제한과 무관하다 → 또렷하게 1.0.
     */
    /**
     * 🧭 **편집 레이어는 화면 (0,0) 에서 시작해야 한다** (2026-08-21, 사용자 승인 "A").
     *
     * 두 모드가 메모 자리를 **다른 자로** 잰다 —
     * 편집은 **레이어 안** 좌표(여백), 통과는 **화면** 좌표(창 x/y).
     * 셈으로 적으면 차이가 이렇게 남는다:
     * ```
     * 편집 화면y = 레이어실제top + clampY(원점 + m.y) - 원점
     * 통과 화면y =                clampY(원점 + m.y)
     * 차이       = 레이어실제top - 원점
     * ```
     * 즉 **레이어의 실제 위치와 우리가 쓰는 원점이 같아야만** 두 모드가 겹친다.
     *
     * ## 🚨 오늘 두 번 실패한 것이 사실 한 쌍이었다
     *
     * 8/21 낮에 원점을 0 으로 없앴는데(24fe66c) **더 심해졌다.** 위 식 그대로다 —
     * 원점만 0 으로 만들고 **레이어는 여전히 (0,0) 이 아니었다.** 차이가
     * `레이어top - 0` 만큼 그대로 남았다. **반쪽만 고친 것이었다.**
     *
     * → 그래서 둘을 **같이** 한다: `FLAG_LAYOUT_NO_LIMITS` 로 레이어를 진짜 (0,0) 부터
     *   덮게 하고, 원점은 재지 않고 0 으로 쓴다. 그러면 차이가 `0 - 0 = 0` 이다.
     *
     * ⚠️ **이 깃발과 "원점 = 0" 은 한 쌍이다.** 하나만 빼면 오늘 사고가 그대로 돌아온다.
     *    일관성 검사가 **둘을 묶어서** 지킨다.
     * ⚠️ 이 창이 **상태바 자리까지 덮는다.** 알림창을 못 내릴 수 있다 —
     *    빠져나오는 길은 **원을 길게 누르기**가 여전히 있다(그 창은 늘 맨 위다).
     */
    /**
     * 🕐 **창을 상태바 자리까지 쓰게 한다** (2026-08-21 사용자: *"시계칸 못 가. 없애라고 했잖아."*).
     *
     * ## 우리 코드를 다 고쳐도 못 올라가던 진짜 까닭
     *
     * 8/21에 `clampMemoY` 의 상태바 막이를 뺐다. 그런데도 메모가 시계 자리로
     * **여전히 못 올라갔다.** 우리가 막고 있던 게 아니었다 —
     * **안드로이드 11(API 30)부터 창이 기본으로 시스템 바를 피해 앉는다.**
     * `WindowManager.LayoutParams.fitInsetsTypes` 의 기본값이 "상태바·내비바를 다 피하라"다.
     *
     * 즉 창 자체가 상태바 아래로 밀려 있으니, 그 **안에서** 메모를 아무리 위로 올려 봐야
     * 상태바 밑이 천장이었다. 조임을 빼도 티가 안 난 게 그래서다.
     *
     * ## 두 모드가 어긋나던 것과도 같은 뿌리다
     *
     * 편집 레이어는 밀려 있고([layerOffset] 이 잡으려던 그 값), 통과 창은 저마다
     * 따로 밀린다. **밀리는 양이 다르면 그만큼 자리가 갈린다.**
     * 여기서 둘 다 `0` 으로 두면 **둘 다 화면 (0,0) 기준**이 되어 갈릴 구석이 없어진다.
     *
     * ⚠️ API 30 미만은 이 값이 없다. 그때는 `FLAG_LAYOUT_IN_SCREEN` 이 같은 일을 한다.
     * ⚠️ **메모를 담는 창은 전부 이걸 거쳐야 한다.** 한 곳만 빠지면 그 창만 밀려
     *    다시 어긋난다 — 일관성 검사가 개수를 센다.
     */
    private fun WindowManager.LayoutParams.useFullScreenArea(): WindowManager.LayoutParams {
        if (Build.VERSION.SDK_INT >= 30) runCatching { fitInsetsTypes = 0 }
        /*
         * 🕳️ **구멍(펀치홀·노치) 자리도 쓰겠다고 밝힌다** (2026-08-22).
         *
         * 사용자: *"시계 배터리바는 따로 진행"* — 남아 있던 앱 쪽 제약이 이것 하나다.
         * 이 값을 안 정하면 기본값(`DEFAULT`)이라, 창이 **구멍을 피해 아래에 앉을 수**
         * 있다. 접은 화면(커버)에는 시계 옆에 카메라 구멍이 있어 그 줄 전체가 막힌다.
         * 펼친 화면은 구멍 자리가 달라 안 걸렸다 — **같은 앱이 화면마다 달랐던 까닭.**
         *
         * ⚠️ **이걸 켜도 시계·배터리 글자 자체는 못 가릴 수 있다.** 그건 앱이 정하는
         *    것이 아니라 안드로이드가 창을 쌓는 순서다 — 상태바는 TYPE_APPLICATION_OVERLAY
         *    보다 늘 위에 그려진다. 여기서 하는 일은 **창을 그 자리까지 넓히는 것**까지다.
         *    폰에서 확인하기 전에는 된다고 말하지 않는다.
         */
        if (Build.VERSION.SDK_INT >= 28) runCatching {
            layoutInDisplayCutoutMode =
                WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
        }
        return this
    }

    private fun editLayerParams(): WindowManager.LayoutParams =
        WindowManager.LayoutParams(
            WindowManager.LayoutParams.MATCH_PARENT,
            WindowManager.LayoutParams.MATCH_PARENT,
            overlayType(),
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                    WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or
                    WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
            PixelFormat.TRANSLUCENT
        ).useFullScreenArea()

    private fun overlayType(): Int = WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY

    private fun dp(v: Int): Int = (v * resources.displayMetrics.density).toInt()

    /**
     * 편집창 오른쪽에 비워 두는 세로 띠의 너비.
     *
     * 사용자 요청(2026-08-08): "표시한 데 비워도. 크기·색상 바에 걸려 드래그가 잘 안 됨."
     * 슬라이더가 폭을 꽉 채우고 있으면 **화면을 위아래로 넘길 자리가 없다.**
     * 어디를 잡아도 슬라이더가 잡힌다. 그래서 오른쪽 한 줄을 통째로 비워
     * **언제나 여기를 잡고 넘길 수 있게** 한다.
     */
    private val SCROLL_STRIP = 56

    /**
     * 슬라이더와 스크롤이 **서로 뺏지 않게** 가른다.
     *
     * 두 동작이 한 자리에서 부딪힌다:
     * · 가로로 그으면 → 값을 맞추려는 것 (슬라이더가 가져야 한다)
     * · 세로로 그으면 → 화면을 넘기려는 것 (스크롤이 가져야 한다)
     *
     * 🚨 처음에는 손가락이 닿는 순간 무조건 슬라이더가 가져가게 했다. 그러면
     *    **슬라이더 위에서는 화면이 안 넘어간다** — 사용자가 겪은 "드래그가 잘 안 됨"이다.
     *    그래서 일단 잡아 두되, **세로가 더 크면 곧바로 놓아 준다.**
     */
    private fun SeekBar.keepDragInScroll() {
        var x0 = 0f
        var y0 = 0f
        setOnTouchListener { v, e ->
            when (e.actionMasked) {
                MotionEvent.ACTION_DOWN -> {
                    x0 = e.x; y0 = e.y
                    // 먼저 잡아 둔다. 안 그러면 스크롤이 판단하기도 전에 채 간다.
                    v.parent?.requestDisallowInterceptTouchEvent(true)
                }
                MotionEvent.ACTION_MOVE -> {
                    val dx = abs(e.x - x0)
                    val dy = abs(e.y - y0)
                    if (dy > dx && dy > touchSlop) {
                        v.parent?.requestDisallowInterceptTouchEvent(false)   // 넘기려는 것
                    }
                }
                MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL ->
                    v.parent?.requestDisallowInterceptTouchEvent(false)
            }
            false   // 값 계산은 SeekBar 가 알아서 한다
        }
    }

    // 메모 카드 배경 (둥근 모서리 + 살짝 테두리)
    private fun memoBg(alpha: Int): GradientDrawable {
        val d = GradientDrawable()
        d.cornerRadius = dp(10).toFloat()
        d.setColor(Color.argb(alpha, 22, 24, 30))
        if (alpha > 12) {
            d.setStroke(dp(1), Color.argb(minOf(alpha + 50, 220), 255, 255, 255))
        }
        return d
    }

    override fun onCreate() {
        super.onCreate()
        startForeground(1, buildNotification())

        // 권한이 없는 상태로 여기까지 오면(설정에서 방금 껐다든지) addView 가 예외를 던진다.
        // 조용히 죽는 것보다 이유를 알려 주고 끝내는 편이 낫다.
        if (!Settings.canDrawOverlays(this)) {
            Toast.makeText(this, Lang.s(this, "need_permission"), Toast.LENGTH_LONG).show()
            stopSelf()
            return
        }

        wm = getSystemService(WINDOW_SERVICE) as WindowManager

        // ✨ 편집 층도 아이를 안 자른다 — 화면 가장자리에 놓인 메모가 흔들릴 때
        //    (통과 모드에서 잘리던 것과 같은 이유. 여기는 층이 화면 전체라 덜하지만
        //     가장자리에서는 똑같이 난다)
        memoLayer = FrameLayout(this).apply {
            clipChildren = false
            clipToPadding = false
        }
        attachEditLayer()
        if (!layerAttached) {
            Toast.makeText(this, Lang.s(this, "need_permission"), Toast.LENGTH_LONG).show()
            stopSelf()
            return
        }

        isRunning = true
        refreshTile()

        /*
         * 💳 **산 기록을 조용히 되살린다** (2026-08-17 사용자: *"유료 결제자가
         * 휴대폰을 바꾸면 어떻게 되나?"*).
         *
         * 결제는 폰이 아니라 **구글 계정**에 붙는다. [Billing.start] 가 붙으면서
         * 산 기록을 훑어 [Plus.setBought] 를 채운다 — 폰을 바꾼 사람도 되살아난다.
         *
         * ## 왜 여기(서비스 시작)에 두나 — 여기 말고는 부르는 데가 없었다
         *
         * 그전에는 **[PlusActivity] 를 열어야만** 조회가 돌았다. 길이 둘이라
         * 대개는 괜찮았다:
         * · 안드로이드 계정 백업이 `plus.xml`(산 표시)을 새 폰으로 옮겨 준다
         * · 체험이 새로 시작되니 30일 동안은 어차피 다 열려 있다
         *
         * 그런데 **백업을 꺼 둔 사람**은 30일 뒤에 잠긴다. 파는 화면을 열기 전까지
         * **돈을 냈는데 못 쓰는 상태**가 된다 — 이 앱이 가장 피해야 하는 실패다
         * ([Plus] 의 "한 번 산 것을 도로 뺏지 않는다"와 같은 줄기다).
         * 켜질 때 한 번 물어보면 그 틈이 통째로 사라진다.
         *
         * ⚠️ **인터넷 권한이 필요 없다.** 플레이 스토어 앱과 프로세스 사이 통신이다.
         *    플레이가 없는 폰(에뮬레이터·중국 롬)에서는 [Billing.State.UNAVAILABLE]
         *    로 조용히 물러난다 — 서비스는 한 줄도 안 바뀐다.
         * ⚠️ 화면을 다시 그릴 필요가 없어 콜백을 안 넘긴다. 잠금은 [Plus.can] 이
         *    그때그때 물어보므로, 값이 켜지면 다음 그리기부터 저절로 반영된다.
         */
        Billing.start(this)

        // 녹음을 붙이는 일은 VoiceAttachActivity 에서 벌어진다. 끝나면 여기로 알려 온다.
        MemoStore.onExternalChange = { reloadMemos() }

        // 알림 합치기: 메모가 바뀌거나 '알림에 고정'을 켜고 끄면 이 알림을 다시 그린다.
        refreshNotification = { runCatching { startForeground(1, buildNotification()) } }
        // 서비스가 막 떴다 → 따로 떠 있던 알림 메모가 있으면 지우고 이 알림에 합친다
        MemoPin.refresh(this)
        // 메모에서 떨어져 나온 녹음 파일이 있으면 지운다
        VoiceMemo.purgeOrphans(this)

        addControlButton()

        memos.addAll(MemoStore.load(this))
        if (memos.isEmpty()) {
            memos.add(Memo(Lang.s(this, "first_memo"), dp(30), dp(160)))
        }
        memos.forEach { attachMemoView(it) }
        refreshVisibility()
        scheduleAlarms()

        memoLayer.setBackgroundColor(Color.parseColor("#22000000"))
        showEditBar()
        Toast.makeText(this, Lang.s(this, "edit_hint"), Toast.LENGTH_LONG).show()

        // 🔰 처음 5회는 다음 누를 곳이 깜박여 알려 준다
        startGuideIfNeeded()

        watchdogHandler.postDelayed(watchdog, 3000)

        // 🆘 알림이 막혀 있으면 비상 '끄기' 단추가 통째로 안 보인다 —
        //    안드로이드 13부터는 알림 권한이 없으면 '실행 중' 알림도 알림창에 안 뜬다.
        //    조용히 두면 사용자는 나중에야 알게 된다. 켤 때 미리 말해 준다.
        if (!notificationsVisible()) {
            Toast.makeText(this, Lang.s(this, "notif_why"), Toast.LENGTH_LONG).show()
        }
    }

    /**
     * 알림이 실제로 알림창에 뜨는 상태인가.
     *
     * 🚨 **"알림도 안 보여"의 정체가 여기다** (2026-08-08 사용자 보고).
     * 안드로이드 13 규칙: 알림 권한을 거절하면 **포그라운드 서비스 알림도 알림창에서 감춰진다**
     * (작업 관리자에만 남는다). 앱은 정상 동작하므로 코드 어디에서도 티가 안 난다.
     *
     * 권한만 보면 안 된다 — 사용자가 설정에서 앱 알림을 통째로 끌 수도 있다.
     */
    private fun notificationsVisible(): Boolean {
        if (Build.VERSION.SDK_INT >= 33 &&
            checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) !=
            android.content.pm.PackageManager.PERMISSION_GRANTED
        ) return false
        return runCatching {
            (getSystemService(NOTIFICATION_SERVICE) as NotificationManager).areNotificationsEnabled()
        }.getOrDefault(true)
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        // 🔕 울리고 있는 알람 소리 끄기 — 알림을 지우거나 앱을 열면 여기로 온다.
        if (intent?.action == ACTION_STOP_RING) stopAlarmRing()
        // 📦 프리미엄 화면이 닫혔다 — **우리가 감춘 경우에만** 도로 보여 준다.
        //    ⚠️ 첫 화면(MainActivity)에서 연 경우에도 이 신호가 온다. 그때 무턱대고
        //       show() 하면 **이미 닫힌 옛 편집창이 되살아난다.** 표시를 보고 가른다.
        if (intent?.action == ACTION_PLUS_CLOSED) {
            if (plusHidDialog) {
                plusHidDialog = false
                runCatching { editDialog?.show() }
            }
            // 💳 그 사이에 샀을 수 있다. 띠를 다시 칠한다 —
            //    안 그러면 방금 산 사람에게 값을 계속 들이민다.
            runCatching { plusBanner?.text = plusBannerText() }
        }
        // 🧪 에뮬레이터 검사가 모드를 바꿀 때 쓰는 손잡이 (2026-08-12 "오류를 줄이려면").
        //    이 서비스는 exported=false 라 다른 앱은 못 부른다 — adb(검사)만 닿는다.
        if (intent?.action == "com.pyoseongo.memozzang.TEST_TOGGLE" && isRunning) toggleMode()
        /*
         * 🧪 **통과 선명도를 밖에서 정하는 손잡이** (2026-08-16).
         *
         * 사용자: *"선명도 다시 확인. 100에서 눌리고, 진해진 차이가 안 나."*
         * 눈으로 코드를 봐서는 원인이 안 잡혀서 **가상 폰에서 재 보려고** 열었다 —
         * 30% 와 100% 로 각각 찍어 노란 점 수를 세면 **정말 안 바뀌는지**가 숫자로 나온다.
         * (사람 손으로는 "덜 진한 것 같기도 하고"가 되어 판정이 안 된다)
         */
        if (intent?.action == "com.pyoseongo.memozzang.TEST_PASS_ALPHA" && isRunning) {
            val pct = intent.getIntExtra("pct", (PASS_ALPHA * 100).toInt())
            getSharedPreferences("settings", MODE_PRIVATE)
                .edit().putInt("pass_alpha", pct).apply()
            android.util.Log.i("memozzang", "PASSALPHA set=$pct now=${passAlpha()}")
            if (!editMode) rebuildPassViews()
        }
        // 🧪 사용자 폰에서 본 '통과에서만 줄바뀜' 그림(2026-08-12 밤)을 재현하는 표본:
        //    오른쪽 끝에 붙는 메모 + 이모지 메모. 검사가 편집·통과의 메모 자리를 비교한다.
        if (intent?.action == "com.pyoseongo.memozzang.TEST_SEED" && isRunning) {
            val a = Memo("새 메모", dp(9999), dp(200))   // x 는 조임(clampMemoX)이 끌어온다
            val b = Memo("⏰🔑📅 메모", dp(40), dp(340))
            // 예약(그 시각에 나타나기) 표본 — 통과에서는 숨고, 편집에서는 ⏰시각이
            // 붙어 보여야 정상이다. 검사가 y=500dp 띠를 보고 둘 다 확인한다.
            val cal = java.util.Calendar.getInstance().apply {
                add(java.util.Calendar.HOUR_OF_DAY, 2)
            }
            val c = Memo("예약 메모", dp(40), dp(500)).apply {
                alarmMode = Memo.ALARM_SHOW
                alarmHour = cal.get(java.util.Calendar.HOUR_OF_DAY)
                alarmMinute = cal.get(java.util.Calendar.MINUTE)
            }
            // 🗒️⭐ 꾸민 메모 표본 (2026-08-15). 모양·스티커를 넣고 나서 깨달았다 —
            //    **검사가 심는 메모에는 꾸밈이 하나도 없어서**, 종이가 그려지는지도
            //    스티커가 글자를 덮지 않는지도 가상 폰이 한 번도 안 봤다.
            //    ⚠️ 자리는 화면 아래쪽(89%)이다. 예약 띠(58~76%)와 위쪽 상자 비교(52%)를
            //       건드리지 않는 자리를 골랐다 — 있던 판정을 흔들면 안 된다.
            val d = Memo("꾸민 메모", dp(40), dp(760)).apply {
                shape = Memo.SHAPE_POSTIT
                sticker = Memo.STICKER_HEART
                move = Memo.MOVE_SWAY
                fx = Memo.FX_RAINBOW
            }
            memos.add(a); memos.add(b); memos.add(c); memos.add(d)
            attachMemoView(a); attachMemoView(b); attachMemoView(c); attachMemoView(d)
            testSeedA = a
            saveMemos()
            refreshVisibility()
            if (!editMode) rebuildPassViews()
        }
        // 🔤 글꼴이 **진짜로 오는가**를 기계가 확인한다 (2026-08-13 글꼴 27개로 늘리며).
        //    구글 폰트 이름을 한 글자라도 틀리면 그 글꼴은 **영영 안 온다** — 그런데
        //    화면은 조용히 시스템 글꼴로 대체돼서 **틀린 줄도 모른다.**
        //    "확인 못 한 것은 넣지 않는다"를 글꼴에도 적용하는 장치다.
        //    가상 폰(플레이 서비스 있음)에서 전부 요청해 보고 25초 뒤 결과를 로그에 적는다.
        if (intent?.action == "com.pyoseongo.memozzang.TEST_FONTS" && isRunning) {
            Fonts.faces.forEach { resolveTypeface(it.key) }   // 받아 오기를 건다
            Handler(Looper.getMainLooper()).postDelayed({
                Fonts.faces.forEach { f ->
                    val state = when {
                        f.google == null -> "system"
                        Fonts.isReady(f.key) -> "ok"
                        Fonts.isLoading(f.key) -> "slow"
                        else -> "FAIL"
                    }
                    android.util.Log.i("memozzang", "FONTCHECK $state ${f.key} (${f.google})")
                }
                android.util.Log.i("memozzang", "FONTCHECK done")
            }, 25_000)
        }
        // 📸 스토어 스크린샷·시연 영상용 표본 (2026-08-13 사용자: 스크린샷에 개인 앱과
        //    타사 로고가 그대로 나온다 → 가상 폰에서 진짜 앱 화면을 찍기로 했다).
        //    검사 표본(TEST_SEED)과 갈라 둔다 — 저쪽은 오른쪽 끝·이모지처럼 **일부러
        //    괴롭히는 값**이라 홍보물에 쓸 그림이 아니다. 여기는 홍보 문구를 심는다.
        //    --es shot 으로 장면을 고른다: home(기본) · lock
        if (intent?.action == "com.pyoseongo.memozzang.TEST_SHOT" && isRunning) {
            memos.forEach { m -> m.view?.let { memoLayer.removeView(it) } }
            memos.clear()
            clearPassViews()
            val shot = intent.getStringExtra("shot") ?: "home"
            /*
             * 🎨 자리·크기·색 (2026-08-13 사용자가 세 번에 걸쳐 잡아 준 것):
             *  · "텍스트 배치도 한쪽으로, 다른 어플 통과지만 눈에 보이기 좋게"
             *    → **왼쪽 위 빈 자리**에 둔다. 아이콘·검색창을 가로지르면 지저분하다
             *  · "누가 그렇게 늘어놔"
             *    → 같은 줄에 같은 간격으로 세우면 그건 메모가 아니라 **할 일 목록**이다.
             *      크기를 달리하고 들여쓰기를 어긋내 **실제로 붙여 둔 것처럼** 만든다
             *  · "메시지마다 색도 다르게"
             *    → 색을 달리해 **색 고르기가 되는 앱**이라는 것도 같이 보인다
             *
             * (글, 왼쪽dp, 위dp, 글자크기, 색)
             */
            val plan = when (shot) {
                // 다른 앱 위 장면은 **하나만**. 셋을 깔면 키패드를 뒤덮어 지저분하고
                // 무엇을 보여 주는 그림인지 흐려진다 (2026-08-13 키패드에 셋을 깔아 보고 알았다)
                "one", "lock" -> listOf(
                    Shot("가스불 껐나?", 36, 200, 52f, "#FFEB3B")
                )
                // 설정 화면을 찍을 때는 메모 하나면 된다 (창이 화면을 거의 덮는다)
                // 편집 창을 찍을 때는 표본을 **아주 작게** 둔다 — 메모 층이 창 위에
                // 그려져서(2026-08-13 확인) 큰 글씨면 설정 화면을 통째로 덮는다.
                "edit", "alarm" -> listOf(Shot("퇴근 후 분유 사기", 24, 640, 13f, "#FFEB3B"))
                // 홈 화면은 **둘**. 큰 것 하나 + 작은 것 하나가 가장 자연스럽다.
                //
                // ⚠️ **크기는 한 줄에 들어가는 선까지만.** 66sp 로 찍었더니
                //    "가스불 껐 / 나?" 로 쪼개져 둘째 메모와 겹쳤다 (2026-08-13).
                //    셈: 화면 1080px, 440dpi(배율 2.75) → x=40dp 에서 쓸 수 있는 폭이
                //    약 915px. 일곱 글자면 글자당 130px = **46sp 언저리가 한계**다.
                else -> listOf(
                    Shot("가스불 껐나?", 36, 150, 46f, "#FFEB3B"),
                    Shot("약국 들르기", 150, 262, 34f, "#69F0AE")
                )
            }
            /*
             * 🧪 **시험판 — 눈으로 확인하려고 만든 장면** (2026-08-15 사용자:
             * *"효과 하나씩 같이 켜지는 거 없는지 등 테스트해 보고 수정"*).
             *
             * 말로 "고쳤습니다" 하는 것보다 **모양·스티커·효과를 한 장에 늘어놓고**
             * 보는 편이 빠르다. 폰에서 하나씩 눌러 보지 않아도 어긋난 것이 바로 보인다.
             * ⚠️ 홍보물이 아니다 — 스토어에 올릴 그림과 갈라 둔다.
             *
             * 🚨 **목록을 여기에 다시 적지 않는다** (2026-08-15). 전에는 여섯 개를
             *    손으로 적어 뒀는데, 그날 모양이 열로 늘자 시험지가 **다섯만 보여 주는
             *    거짓말**이 될 뻔했다. [Memo.SHAPES] 를 그대로 돈다 — 새 모양을 넣으면
             *    시험지에 저절로 나타난다.
             *
             * 🚨 **자리는 화면 안에.** 지난번 시험지에서 여섯 중 둘(꼬리표·스티커)이
             *    안 나왔다. 130dp 씩 아래로 쌓아 770dp 까지 내려갔던 탓이다 —
             *    Pixel 5 는 851dp 인데 아래쪽은 손잡이·표시줄이 먹는다.
             *    그래서 **두 칸씩 나란히**, 위 520dp 안에서 끝낸다.
             *
             * 📄 **그리고 넘치면 쪽을 나눈다** (2026-08-16). 위 규칙을 적어 놓고도
             *    또 넘겼다 — 모양이 열일곱으로 늘자 아홉 줄, **768dp** 까지 내려갔다.
             *    찍어 보니 시험지가 **통째로 비어 있었다.**
             *    ⚠️ 이 사고의 고약한 점: *"모양을 늘렸더니 시험지가 안 나온다"* 는
             *       **모양이 잘못됐다는 신호처럼 보인다.** 멀쩡한 코드를 뜯을 뻔했다.
             *    → 쪽마다 [SHEET_PER_PAGE] 개까지만 올린다. `shapes2` 처럼 뒤에 숫자를
             *      붙이면 다음 쪽이다. **갈래를 늘려도 쪽 수만 늘지 시험지는 안 깨진다.**
             */
            /*
             * 🎨 **모드 시험지** (2026-08-16 사용자: *"모드에서 작았어. 전부 테스트해."*).
             *
             * 모드는 색·테두리·크기·바탕을 **한꺼번에** 바꾼다. 그래서 한 칸이 틀려도
             * 나머지가 같이 바뀌는 통에 **눈으로는 안 걸린다** — 큰글씨가 기본보다
             * 작았던 것을 아무도 못 본 이유가 그것이다.
             * 셋을 한 장에 나란히 놓으면 크기 차이가 **그 자리에서** 보인다.
             *
             * ⚠️ 여기서는 목록([presets])을 그대로 돈다. 손으로 적으면 모드를
             *    늘렸을 때 시험지가 거짓말을 한다 (모양에서 이미 겪었다).
             */
            if (shot == "modes") {
                presets.forEachIndexed { i, p ->
                    val m = Memo(
                        "${Lang.s(this, p.key)} 가나다",
                        dp(20), dp(96 + i * 120),          // 큰글씨(70sp)가 겹치지 않을 간격
                        textSize = p.size
                    ).apply {
                        textColor = Color.parseColor(p.color)
                        outline = p.outline
                        bgAlpha = p.alpha
                    }
                    memos.add(m); attachMemoView(m)
                }
                // 견줄 잣대 — **손대지 않은 새 메모**. 모드가 이보다 작으면 그 자리에서 보인다
                val plain = Memo("기본 가나다", dp(20), dp(96 + presets.size * 120))
                memos.add(plain); attachMemoView(plain)
                saveMemos()
                refreshVisibility()
                if (editMode) toggleMode() else rebuildPassViews()
                return START_STICKY
            }
            if (shot.trimEnd { it.isDigit() } in SHEETS) {
                val base = shot.trimEnd { it.isDigit() }
                val page = shot.takeLastWhile { it.isDigit() }.toIntOrNull()?.coerceAtLeast(1) ?: 1
                val kinds: List<Pair<Int, String>> = when (base) {
                    "shapes" -> Memo.SHAPES
                    "stickers" -> Memo.STICKERS
                    else -> Memo.FXS
                }
                val cols = if (base == "fx") 1 else 2
                // 맨 끝의 '꾸밈 없음'은 견줄 잣대다 — 마지막 쪽에 붙는다
                val none = if (base == "fx") "효과 없음 가나다" else "꾸밈 없음"
                val all = kinds.map { it.first to Lang.s(this, it.second) } + (SHEET_NONE to none)
                val perPage = if (cols == 1) SHEET_PER_PAGE / 2 else SHEET_PER_PAGE
                val samples = all.drop((page - 1) * perPage).take(perPage)
                    .mapIndexed { i, (kind, label) ->
                        val col = i % cols
                        val rowN = i / cols
                        Memo(
                            label,
                            dp(20 + col * 178), dp(96 + rowN * 84),
                            textSize = if (cols == 1) 32f else 20f
                        ).apply {
                            if (kind == SHEET_NONE) return@apply     // 잣대는 맨몸이다
                            when (base) {
                                "shapes" -> shape = kind
                                // 스티커는 종이 위에 얹어 봐야 글자를 덮는지 보인다
                                "stickers" -> { sticker = kind; shape = Memo.SHAPE_POSTIT }
                                else -> fx = kind
                            }
                        }
                    }
                samples.forEach { memos.add(it); attachMemoView(it) }
                saveMemos()
                refreshVisibility()
                /*
                 * 통과(초록)로 — 뒤가 보이는지도 같이 본다.
                 *
                 * 🐞 **이미 통과 모드일 때를 빠뜨렸었다** (2026-08-15).
                 *    시험지를 셋 잇달아 찍으면 첫 장이 통과로 바꿔 놓는다. 그러면 둘째 장은
                 *    `if (editMode)` 가 거짓이라 [toggleMode] 를 안 타는데,
                 *    통과 모드의 메모는 [rebuildPassViews] 가 만든 창으로만 보인다 —
                 *    바로 위에서 [clearPassViews] 로 지워 놓고 다시 안 만들면 **빈 화면**이다.
                 *    "메모를 넣었는데 아무것도 안 보인다"가 여기서 나온다.
                 */
                if (editMode) toggleMode() else rebuildPassViews()
                return START_STICKY
            }
            var first: Memo? = null
            plan.forEach { s ->
                val m = Memo(s.text, dp(s.x), dp(s.y), textSize = s.size).apply {
                    textColor = Color.parseColor(s.color)
                }
                memos.add(m)
                attachMemoView(m)
                if (first == null) first = m
            }
            // 📝 설정 화면도 찍는다 (2026-08-13 사용자가 정리해 준 설명 5·6번 —
            //    "알람 기능으로 특정 시간에 소리와 화면에 보이게, 점멸로 눈에 띄게",
            //    "다양한 폰트로 꾸밈 가능"). 그 둘은 **보여 줄 화면이 있어야** 전달된다.
            //    편집 창을 열어 두면 찍는 쪽이 쓸어올려 가며 글꼴·알람 자리를 찍는다.
            if (shot == "edit" || shot == "alarm" || shot == "decor") {
                shotScrollToAlarm = (shot == "alarm")
                // 🟡 금줄이 실제로 어떻게 보이는지 찍는 장면 (2026-08-15 사용자:
                //    "금줄 스샷 찍어서 보여 줘"). 꾸미기 칸으로 굴려 놓는다 —
                //    거기가 금줄이 네 칸 연달아 나오는 자리라 한 장에 다 담긴다.
                shotScrollToDecor = (shot == "decor")
                // 🔔 알람 화면은 **켜 놓고** 찍는다. 꺼진 채로 찍으면 아래가 전부
                //    회색이라 "무엇을 할 수 있는 화면인지"가 안 보인다 (2026-08-13 확인).
                //    사용자가 정리해 준 설명 5번 그대로 보이게 맞춘다 —
                //    "특정 시간에 소리와 화면에 보이게, 점멸로 눈에 띄게".
                if (shot == "alarm") first?.apply {
                    alarmMode = Memo.ALARM_SHOW   // 그 시각에 나타나기
                    alarmShowSound = true         // + 소리도
                    alarmVibrate = true
                    alarmDaily = true
                    alarmHour = 8; alarmMinute = 0
                    blinkBefore = 10              // 미리 깜박여 예고
                }
                first?.let { editMemo(it) }
            }
            saveMemos()
            refreshVisibility()
            // 🎯 **끝나면 반드시 편집 모드로 둔다.** 찍는 쪽이 "한 번 누르면 통과"라고
            //    셈할 수 있어야 한다 — 2차 촬영에서 설정 앱이 뜰 때 앱이 잠깐 죽었다
            //    되살아났는데(가상 폰 메모리), 되살아난 모드를 몰라 통과인 줄 알고
            //    찍은 장면이 편집이었다. 상태를 못 박아 두면 그런 일이 없다.
            if (!editMode) toggleMode() else rebuildPassViews()
        }
        // 🧪 외국어 줄바뀜 표본 (사용자 2026-08-13: "외국어 모드에서도 테스트 줄바뀜 등").
        //    오른쪽 끝 표본(a)의 글을 언어별 문장으로 바꾼다 — 아랍어(오른쪽→왼쪽),
        //    태국어(조합 문자), 긴 키릴·독일어가 위험군이다. adb 로 유니코드를 넘기면
        //    깨지기 쉬워 문장은 앱 안에 둔다.
        if (intent?.action == "com.pyoseongo.memozzang.TEST_LANG" && isRunning) {
            val samples = mapOf(
                "ar" to "ملاحظة جديدة مهمة جدا",
                "th" to "บันทึกใหม่สำคัญมาก",
                "ru" to "Новая важная заметка",
                "de" to "Wichtige neue Notiz",
                "ja" to "新しいメモ、大事な用事"
            )
            val t = samples[intent.getStringExtra("lang")]
            val a = testSeedA
            if (t != null && a != null) {
                a.text = t
                a.view?.let { applyLook(it, a) }
                refreshMemoView(a)
                saveMemos()
                if (!editMode) rebuildPassViews()
            }
        }
        return START_STICKY
    }

    /** 가상 폰 검사(TEST_SEED)가 심은 오른쪽 끝 표본 — TEST_LANG 이 글만 바꿔 가며 쓴다. */
    private var testSeedA: Memo? = null

    /** 📸 편집 창의 '알람' 제목 — 촬영이 그 자리로 굴려 갈 때 쓴다. */
    private var shotAlarmAnchor: View? = null

    /** 📸 다음에 편집 창을 열면 알람 자리로 굴려 놓으라는 표시. */
    private var shotScrollToAlarm = false
    private var shotScrollToDecor = false
    private var shotDecorAnchor: View? = null

    /** 📸 홍보물용 표본 메모 한 장의 설계 (TEST_SHOT 이 쓴다). */
    private data class Shot(
        val text: String, val x: Int, val y: Int, val size: Float, val color: String
    )

    /**
     * 모드 원의 크기 — **보이는 것과 눌리는 것을 따로 둔다.**
     *
     * 사용자 지시(2026-08-08): "버튼을 좀 줄이자. 터치만 가능한 크기면 됨."
     * 실제로 쇼핑 앱 위에 띄운 화면에서 **원이 앱의 프로필 아이콘을 덮고 있었다.**
     * '가리지 않는다'가 이 앱의 전부인데 정작 우리 버튼이 가리고 있었던 셈이다.
     *
     * 다만 **눌리는 자리까지 같이 줄이면 안 된다.** 잘 안 눌리면 사용자가 짜증을 낸다.
     * 그렇다고 눌리는 자리를 너무 넓게 두면 **안 보이는 곳이 터치를 먹는다** —
     * 사용자는 왜 안 눌리는지 모른다. 이것도 '가리지 않는다'를 어기는 것이다.
     *
     * ⚠️ **2026-08-08 다시 키웠다 (40 → 48).** 사용자 보고: "버튼이 작아서 그런가
     * 눌렸다 안눌렸다." 40dp 는 구글이 권하는 최소 터치 크기(48dp)보다 작았다.
     * **보이는 원은 28dp 그대로다** — 사용자가 줄이라고 한 것은 '보이는 것'이었다.
     */
    private val CTRL_TOUCH = 48   // 창 크기 = 눌리는 자리 (구글 권장 최소치)
    private val CTRL_DOT = 28     // 실제로 보이는 원

    /**
     * 길게 눌러 앱을 끄기까지 걸리는 시간.
     *
     * 🚨 **예전 값은 0.6초였고, 그게 "작동 안 됨"의 정체였다** (2026-08-08).
     * 28dp 짜리 작은 원을 조준해서 누르면 0.6초는 **그냥 넘는다.**
     * 그러면 앱이 **아무 말 없이 꺼졌다.** 사용자 눈에는 "눌렀는데 아무 일도 안 일어남"이다.
     *
     * 그래서 ① 1.2초로 늘리고 ② 그 시점에 **진동 + 안내를 띄운다.**
     * 이제 앱이 조용히 사라지는 일은 없다.
     */
    private val HOLD_TO_QUIT = 1200L

    private fun circleDrawable(color: Int): Drawable {
        val dot = GradientDrawable().apply {
            shape = GradientDrawable.OVAL
            setColor(color)
            // 원이 작아졌으니 테두리도 같이 얇게. 3dp 는 28dp 원에서 너무 두껍다.
            setStroke(dp(2), Color.WHITE)
        }
        // 보이는 원만 안쪽으로 밀어 넣는다. 창(=눌리는 자리)은 그대로다.
        val pad = dp((CTRL_TOUCH - CTRL_DOT) / 2)
        return InsetDrawable(dot, pad, pad, pad, pad)
    }

    /**
     * 모드 원의 창 설정. **필드로 들고 있어야 다시 띄울 때 그 자리 그대로 뜬다.**
     * ([bringControlToFront] 가 이걸 쓴다)
     */
    private lateinit var ctrlParams: WindowManager.LayoutParams

    /**
     * 🚨 **모드 원을 맨 위로 다시 올린다. 이 앱이 먹통이 되던 진짜 원인이 여기였다.**
     *
     * 2026-08-08 사용자 보고: "두어 번 터치하고 밀리는 느낌 들더니 다시 먹통."
     *
     * 안드로이드는 `addView` 로 붙인 창을 **먼저 붙어 있던 창들 위에** 올린다.
     * 그런데 우리는 모드를 바꿀 때마다 전체 화면 편집 레이어를 **뗐다 다시 붙인다.**
     * 그래서 두 번째로 편집 모드에 들어가는 순간 —
     *
     * | 순서 | 위에 있는 창 |
     * |---|---|
     * | 앱을 켠 직후 | 원 (나중에 붙었으니 위) ✅ |
     * | 활성화 모드로 갔다가 **다시 편집 모드** | **전체 화면 레이어** (방금 붙었으니 위) ❌ |
     *
     * 전체 화면 레이어는 터치를 **받는** 창이다. 원 위에 올라앉으면
     * **원을 누를 수 없고, 화면 전체의 터치도 그 창이 먹는다.** 폰이 죽은 것처럼 보인다.
     *
     * 📜 **첫 버전에는 이 문제가 없었다** (사용자 지적: "제일 처음 만든 건 이런 거 없었는데").
     *    그때는 창을 한 번만 붙이고 `updateViewLayout` 으로 깃발만 바꿨다 → 순서가 안 바뀐다.
     *    b69c1536 에서 '전체 화면 창을 걷어낸다'로 바꾸면서 이 함정이 생겼다.
     *
     * ⚠️ **`wm.addView` 를 새로 부르는 곳을 만들면 반드시 이 함수를 뒤에 붙일 것.**
     */
    private fun bringControlToFront() {
        if (!::ctrlButton.isInitialized || !::ctrlParams.isInitialized) return
        // 바로 떼야(removeViewImmediate) 그 자리에서 다시 붙일 수 있다
        runCatching { wm.removeViewImmediate(ctrlButton) }
        runCatching { wm.addView(ctrlButton, ctrlParams) }
    }

    private fun addControlButton() {
        ctrlButton = View(this).apply {
            background = circleDrawable(RED)
        }
        val size = dp(CTRL_TOUCH)
        val p = WindowManager.LayoutParams(
            size, size, overlayType(),
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.END
            x = dp(12); y = dp(90)
        }
        ctrlParams = p

        var downX = 0f
        var downY = 0f
        var startX = 0
        var startY = 0
        var moved = false
        // 길게 눌러 끄기가 '예약'된 상태인가. 안내를 띄운 뒤에만 켜진다.
        var quitArmed = false

        // 끌기로 볼지 누르기로 볼지 가르는 거리.
        // 🚨 예전에는 touchSlop 그대로였다. 28dp 원을 누르면 손가락이 조금 구르는 것만으로도
        //    '끌기'가 되어 **아무 일도 안 일어났다.** 두 배로 늘려 여유를 준다.
        val dragSlop = touchSlop * 2

        val holdHandler = Handler(Looper.getMainLooper())
        val armQuit = Runnable {
            quitArmed = true
            vibrate()
            Toast.makeText(this, Lang.s(this, "hold_to_quit"), Toast.LENGTH_SHORT).show()
        }
        fun endPress() {
            holdHandler.removeCallbacks(armQuit)
            ctrlButton.alpha = 1f
        }

        ctrlButton.setOnTouchListener { _, e ->
            when (e.actionMasked) {
                MotionEvent.ACTION_DOWN -> {
                    stopAlarmRing()    // 어디를 만지든 울리는 알람부터 조용해진다
                    downX = e.rawX; downY = e.rawY
                    startX = p.x; startY = p.y
                    moved = false; quitArmed = false
                    ctrlButton.alpha = 0.55f          // 눌렸다는 것이 눈에 보이게
                    holdHandler.postDelayed(armQuit, HOLD_TO_QUIT)
                    true
                }
                MotionEvent.ACTION_MOVE -> {
                    // gravity 가 END 라 x 는 오른쪽에서부터 잰다 — 부호가 반대다
                    val dx = downX - e.rawX
                    val dy = e.rawY - downY
                    if (!moved && (abs(dx) > dragSlop || abs(dy) > dragSlop)) {
                        moved = true
                        // 끌기로 바뀌면 '끄기 예약'은 취소한다 — 옮기려다 꺼지면 안 된다
                        holdHandler.removeCallbacks(armQuit)
                        quitArmed = false
                    }
                    if (moved) {
                        // 🆘 화면 밖으로 끌려 나가면 다시 누를 수가 없다 — 안쪽에 가둔다.
                        //    이 원은 갇혔을 때 빠져나오는 길 중 하나다. 잃어버리면 안 된다.
                        val dm = resources.displayMetrics
                        p.x = (startX + dx.toInt()).coerceIn(0, maxOf(0, dm.widthPixels - size))
                        p.y = (startY + dy.toInt()).coerceIn(0, maxOf(0, dm.heightPixels - size))
                        runCatching { wm.updateViewLayout(ctrlButton, p) }
                    }
                    true
                }
                MotionEvent.ACTION_UP -> {
                    endPress()
                    if (!moved) {
                        // 안내를 본 뒤에 뗐을 때만 끈다. 그 전이면 무조건 모드 전환이다.
                        if (quitArmed) quitByUser() else { vibrate(); toggleMode() }
                    }
                    true
                }
                // 🚨 예전에는 `else -> false` 였다. 시스템이 터치를 거둬 가면(ACTION_CANCEL)
                //    누름 표시가 그대로 남고 '끄기 예약'도 살아 있었다 — 손을 뗐는데 꺼지는 일이 났다.
                MotionEvent.ACTION_CANCEL -> {
                    endPress()
                    quitArmed = false
                    true
                }
                else -> false
            }
        }
        // 다른 네 곳처럼 감싼다 — 실행 중 오버레이 권한이 회수되면 여기서
        // BadTokenException 이 나는데, 원이 안 보이는 것(알림으로 끌 수 있다)이
        // 앱이 통째로 죽는 것보다 낫다. (2026-08-11 고문 검사 '안전핀'이 잡음)
        runCatching { wm.addView(ctrlButton, p) }
            .onFailure { android.util.Log.e("memozzang", "원 붙이기 실패", it) }
    }

    /** 짧은 진동. 눌린 것이 손에 느껴져야 "눌렸나?" 하는 의심이 없어진다. */
    private fun vibrate() {
        runCatching {
            val v = if (Build.VERSION.SDK_INT >= 31) {
                (getSystemService(VIBRATOR_MANAGER_SERVICE) as VibratorManager).defaultVibrator
            } else {
                @Suppress("DEPRECATION")
                getSystemService(VIBRATOR_SERVICE) as Vibrator
            }
            v.vibrate(VibrationEffect.createOneShot(18, VibrationEffect.DEFAULT_AMPLITUDE))
        }
    }

    /** 사용자가 원을 길게 눌러 끈 경우. **조용히 사라지지 않게** 한마디 남기고 내려간다. */
    private fun quitByUser() {
        Toast.makeText(this, Lang.s(this, "stopped"), Toast.LENGTH_SHORT).show()
        stopSelf()
    }

    /**
     * 활성화 모드에서 띄우는 **메모 한 장짜리 작은 창들.**
     *
     * 🚨 **이 앱이 화면 전체를 덮는 창을 갖고 있던 것이 문제였다** (2026-08-08 사용자 보고:
     * "다른 앱에서는 잘 되는데 이미지 앱에서 터치가 안 된다").
     *
     * 손가락을 통과시키더라도 **창은 여전히 거기 있었다.** 어떤 앱에서는 그게 걸린다.
     * '가리지 않는다'가 전부인 앱이 화면 전체를 덮는 창을 두는 것 자체가 모순이었다.
     *
     * 그래서 활성화 모드에서는 **전체 화면 창을 통째로 걷어내고**,
     * 메모가 있는 자리에만 글자 크기만 한 작은 창을 띄운다.
     * → **메모가 없는 자리에는 창이 아예 없다.** 막힐 것이 없다.
     *
     * 편집 모드는 그대로 전체 화면 레이어를 쓴다 — 터치를 '받는' 창이라
     * 통과 제한과 무관하고, 끌기·편집이 그 안에서 이뤄지기 때문이다.
     */
    private val passViews = mutableListOf<View>()

    /**
     * 편집 레이어가 지금 붙어 있는가.
     *
     * 🚨 **이걸 안 세면 화면 전체가 먹통이 된다** (2026-08-08 사용자가 갇혔다).
     *
     * 모드를 바꿀 때마다 전체 화면 창을 붙였다 뗀다. 그런데
     * - `removeView` 는 **바로 떼지 않는다**(다음 프레임에 처리된다).
     *   뗀 직후 다시 붙이면 "이미 붙어 있다"며 예외가 난다 → 붙이기가 조용히 실패한다
     * - 그 상태로 모드가 어긋나면 **편집 레이어가 활성화 모드에 그대로 남는다.**
     *   이 창은 `FLAG_NOT_TOUCHABLE` 이 없어서 **화면 전체의 터치를 삼킨다.**
     *   사용자 눈에는 "폰이 죽었다"로 보인다.
     *
     * 그래서 ① 붙었는지를 직접 세고 ② `removeViewImmediate` 로 **그 자리에서** 뗀다.
     */
    private var layerAttached = false

    /**
     * 편집 레이어가 화면에서 실제로 시작하는 자리.
     *
     * 🚨 **두 모드에서 메모 위치가 어긋나던 원인이다** (2026-08-09 사용자:
     * "붉은 버튼 텍스트 위치, 초록 버튼 텍스트 위치 달라").
     *
     * · 편집 모드: 메모는 전체 화면 레이어 **안의 자식**이다 → 좌표가 레이어 기준
     * · 활성화 모드: 메모마다 **제 창**이다 → 좌표가 화면 기준
     *
     * 둘이 같을 거라고 믿었는데 아니었다. `MATCH_PARENT` 창이 상태표시줄만큼
     * 밀려 있어서, 편집 모드에서 놓은 자리보다 활성화 모드에서 **그만큼 위**로 떴다.
     * 사진에서 **원은 그대로인데 메모만 내려간 것**이 그 증거였다.
     *
     * ⚠️ 플래그로 맞추려 들지 않는다 — 안드로이드 버전·제조사마다 다르다.
     *    **실제로 재서** 그 값을 쓴다. 둘이 원래 같은 폰이라면 0이 나와 아무 일도 안 생긴다.
     */
    /*
     * 🗑️ **`layerOffsetX/Y` 를 지웠다 — 이제 잴 필요가 없다 (2026-08-21).**
     *
     * 편집 레이어에 `FLAG_LAYOUT_NO_LIMITS` 를 달아 **진짜 (0,0) 부터** 덮게 만들었다
     * ([editLayerParams] 설명 참고). 그러면 원점은 **정의상 (0,0)** 이라 잴 것이 없다.
     *
     * ⚠️ **이 둘은 한 쌍이다.** 깃발을 빼면 원점이 (0,0) 이 아니게 되고, 그때는
     *    이 자리에 잰 값을 다시 넣어야 한다. 하나만 되돌리면 8/21 사고가 그대로 돌아온다.
     *    일관성 검사가 **둘을 묶어서** 지킨다.
     *
     * 🚨 재는 방식이 왜 나빴는지도 남긴다: 통과 모드에서는 레이어를 **떼어 놓기 때문에**
     *    (`enforceLayerState`) 화면이 바뀌어도 **다시 잴 수가 없었다.** 값이 굳은 채로
     *    통과 창이 그려지고, 편집으로 넘어가는 순간 다시 재어지면서 메모가 뛰었다 —
     *    사용자가 *"폴더폰 열어서 화면 전환하면 더 차이가 나"* 라고 한 그 증상이다.
     */

    /**
     * 기준점을 다시 재고, **잰 값으로 메모 자리를 다시 잡는다.**
     *
     * ⚠️ 재기만 하면 반쪽이다. 창을 붙이는 순간의 [attachMemoView] 는 **아직 옛 값**으로
     *    여백을 잡아 놓았고, 새로 잰 값은 한 프레임 뒤에야 온다. 다시 안 잡으면
     *    그 옛 값이 화면에 그대로 남는다.
     */
    private fun remeasureAndRelayout() {
        // 🗑️ 기준점 재기는 뺐다(위 설명). 이제 **다시 조이기만** 한다.
        if (editMode) memos.forEach { refreshMemoView(it) } else rebuildPassViews()
    }

    private fun attachEditLayer() {
        if (layerAttached) return
        // 실패를 삼키더라도 **로그는 남긴다** — 가상 폰 검사(2026-08-12)에서 창이
        // 조용히 안 붙는 일을 겪었는데, 안전핀이 이유까지 숨겨 원인을 못 찾았다.
        if (runCatching { wm.addView(memoLayer, editLayerParams()) }
                .onFailure { android.util.Log.e("memozzang", "편집층 붙이기 실패", it) }
                .isSuccess) {
            layerAttached = true
            // 붙자마자는 아직 자리가 안 잡혀 있다. 한 프레임 뒤에 재고 **다시 잡는다** —
            // 재기만 하면 방금 옛 값으로 붙인 메모가 그대로 남는다(폴더블 사고의 반쪽).
            memoLayer.post { remeasureAndRelayout() }
            // 🚨 방금 붙인 전체 화면 창이 **원 위에 올라앉았다.** 원을 다시 맨 위로.
            //    이걸 빼면 두 번째 편집 모드부터 원을 누를 수 없다 (= 먹통).
            bringControlToFront()
        }
    }

    private fun detachEditLayer() {
        if (!layerAttached) return
        // removeView 가 아니라 removeViewImmediate — 바로 떼야 곧바로 다시 붙일 수 있다
        runCatching { wm.removeViewImmediate(memoLayer) }
        layerAttached = false
    }

    /**
     * 🆘 **자동 복구.** 모드와 실제 창 상태가 어긋나면 그 자리에서 바로잡는다.
     *
     * 사용자 지시(2026-08-08): **"혹시 멈추더라도 사용자가 바로 해결할 수 있게."**
     * 가장 좋은 해결은 **사용자가 손대기 전에 스스로 풀리는 것**이다.
     *
     * 어긋나면 벌어지는 일: 활성화 모드인데 편집 레이어가 남아 있으면
     * 그 전체 화면 창이 **화면 전체의 터치를 삼킨다.** 폰이 죽은 것처럼 보인다.
     * [attachEditLayer] 가 실패할 수 있는 이상 "붙였으니 됐다"고 믿으면 안 된다.
     */
    private fun enforceLayerState() {
        if (!isRunning) return
        if (editMode && !layerAttached) attachEditLayer()
        if (!editMode && layerAttached) detachEditLayer()
    }

    /** 3초마다 위 검사를 돌리는 파수꾼. 불리언 두 개 비교라 비용은 없는 것과 같다. */
    private val watchdogHandler = Handler(Looper.getMainLooper())
    private val watchdog = object : Runnable {
        override fun run() {
            enforceLayerState()
            noticeScreenChange()    // 접었다 폈나 — 알림이 안 와도 스스로 안다
            refreshConfirmState()   // 날이 바뀌면 '매일' 메모가 다시 깨어난다
            if (isRunning) watchdogHandler.postDelayed(this, 3000)
        }
    }

    /** 마지막으로 본 화면 크기. 0이면 아직 안 봤다. */
    private var seenScreenW = 0
    private var seenScreenH = 0

    /**
     * 📱 **화면이 바뀐 걸 스스로 알아챈다** (2026-08-18 폴더블 사고에서 붙였다).
     *
     * [onConfigurationChanged] 만 믿을 수가 없다. 이건 **서비스**라, 접었다 펴는
     * 화면 갈아타기가 어떤 폰에서 어떻게 오는지 우리가 못 정한다 —
     * 안 오면 창은 **접힌 화면 크기 그대로** 남고, 아무도 다시 잡아 주지 않는다.
     *
     * 파수꾼이 3초마다 도는 김에 폭·높이를 견줘 본다. **정수 비교 둘**이라
     * 비용은 없는 것과 같고, 안 바뀐 날은 아무 일도 안 한다.
     * (첫 바퀴는 값을 적어 두기만 한다 — 그때 다시 그리면 켤 때마다 헛일을 한다)
     */
    private fun noticeScreenChange() {
        val w = resources.displayMetrics.widthPixels
        val h = resources.displayMetrics.heightPixels
        if (w <= 0 || h <= 0) return
        if (seenScreenW == 0) { seenScreenW = w; seenScreenH = h; return }
        if (w == seenScreenW && h == seenScreenH) return
        seenScreenW = w; seenScreenH = h
        android.util.Log.i("memozzang", "화면이 바뀌었다 ${w}x$h — 자리를 다시 잡는다")
        onScreenGeometryChanged()
    }

    private fun clearPassViews() {
        stopBlink()
            stopMove()   // 걷어낸 뷰를 계속 붙들고 있으면 샌다
        // ⚠️ removeView 가 아니라 removeViewImmediate.
        //    removeView 는 다음 프레임에 처리된다 — 모드를 빨리 여러 번 바꾸면
        //    걷힌 줄 알았던 창들이 **쌓인다.** 사용자가 느낀 "밀리는 느낌"이 이것이다.
        passViews.forEach { runCatching { wm.removeViewImmediate(it) } }
        passViews.clear()
    }

    /** 활성화 모드의 메모들을 다시 띄운다. 메모가 바뀌었을 때도 이걸 부른다. */
    // ---------- ✅ 확인 메모 ----------

    /*
     * 🗑️ **자리 옮김은 뺐다** (2026-08-18 사용자 판단: *"10분에 한 칸. 이 기능 삭제.
     *    움직임 아무 쓸모 없다는 게 판단."*).
     *
     *    확인 안 한 메모를 10분마다 18dp 씩 위아래로 옮기던 것이다. 뜻은 좋았는데
     *    **쓰는 사람이 못 느꼈다** — 한 칸을 보려면 10분을 기다려야 하고,
     *    네 칸 중 두 칸은 제자리로 돌아온다. 즉 20분 뒤에 봐도 그 자리다.
     *    각인은 **터짐**(알람 순간 30초)이 맡는다. 그쪽은 폰에서 확인됐다.
     *
     *    ⚠️ 되살리자는 말이 나오면 이 줄을 먼저 볼 것. 값을 못 하면서
     *       설정 칸·저장 칸·검사·문구를 넷 다 차지하던 기능이다.
     */

    /**
     * 깜박임. **소리 없이 눈으로만 말하는** 것이 이 앱이 알람 앱과 갈리는 지점이다.
     *
     * 🚨 **처음엔 AlphaAnimation 을 썼는데 안 깜박였다** (2026-08-09 사용자: "깜박임 확인 안 됨").
     *    원인이 둘이었고 **둘 다 눈에 안 보이는 종류**다 —
     *    ① `startAnimation` 을 **창에 붙이기 전에** 불렀다. 안 붙은 뷰는 그릴 일이 없으니
     *       애니메이션이 시작되지 않는다
     *    ② 개발자 옵션이나 접근성에서 **애니메이션을 꺼 둔 폰**에서는 지속시간이 0이 된다.
     *       '배터리 절약'을 켜면 저절로 그렇게 되기도 한다
     *
     * 그래서 **애니메이션을 아예 안 쓴다.** 0.7초마다 알파를 손으로 바꾼다.
     * 폰 설정에 휘둘리지 않고, 창을 건드리지 않아 비용도 거의 없다.
     */
    private val blinkHandler = Handler(Looper.getMainLooper())
    private val blinkViews = mutableListOf<View>()
    private var blinkDim = false

    private val blinkTick = object : Runnable {
        override fun run() {
            if (blinkViews.isEmpty()) return
            blinkDim = !blinkDim
            blinkViews.forEach { it.alpha = if (blinkDim) 0.35f else 1f }
            blinkHandler.postDelayed(this, 700)
        }
    }

    // ─────────────────────────────────────────────────────────────
    // ✨ 움직임 (2026-08-13) — 꾸미기이면서 '눈에 띄게 하는 힘'
    //
    // 치우지 않는 메모의 유일한 약점은 **눈에 익어 안 보이게 되는 것**이다.
    // 아주 약하게 움직이면 그게 풀린다. 그리고 예쁘다 — 두 축이 만나는 자리다.
    //
    // ⚠️ **약해야 한다.** 크게 움직이면 글을 읽기 어려워지고, 이 앱은 읽히는 것이 전부다.
    //    흔들림 3도 · 크기 4% 를 넘기지 않는다.
    // ⚠️ 깜박임(blinkViews)과 **따로 돈다.** 확인 메모가 깜박이는 것과 겹쳐도
    //    서로 알파를 덮어쓰지 않게, 움직임은 **회전·크기**만 건드린다
    //    (반짝임만 알파를 쓰는데, 그건 깜박이지 않는 메모에만 준다).
    private val moveHandler = Handler(Looper.getMainLooper())
    private val moveViews = mutableMapOf<View, Int>()

    private val moveTick = object : Runnable {
        override fun run() {
            if (moveViews.isEmpty()) return
            /*
             * 🚨 **시간으로 센다 — 몇 번 돌았는지로 세면 안 된다** (2026-08-15 사용자 발견:
             * *"움직임 세 가지, 저장에 보이는 거하고 초록불 실행하면 속도 등 움직임이 다르네"*).
             *
             * 예전에는 `movePhase++` 로 **돈 횟수**를 셌다. 그런데 통과 모드는 메모 창을
             * 통째로 다시 만들기 때문에([rebuildPassViews]) 시계가 **여러 개 겹쳐 돌 수**
             * 있었고, 그러면 한 번 틱에 위상이 두세 칸씩 뛰어 **같은 '살랑'인데 편집에서는
             * 느리고 통과에서는 빨랐다.**
             *
             * 시각(uptimeMillis)으로 위상을 구하면 시계가 몇 개든 **속도가 같다** —
             * 겹침을 막는 것과 별개로, 애초에 겹쳐도 안 틀리게 만드는 쪽이 튼튼하다.
             * (겹침 자체는 [applyMove] 가 막는다. 두 겹으로 지킨다.)
             */
            val t = (SystemClock.uptimeMillis() % 3_600_000L) / 480.0
            moveViews.forEach { (v, kind) ->
                when (kind) {
                    Memo.MOVE_SWAY -> v.rotation = (Math.sin(t) * 3.0).toFloat()
                    Memo.MOVE_BREATH -> {
                        val k = (1.0 + Math.sin(t) * 0.04).toFloat()
                        v.scaleX = k; v.scaleY = k
                    }
                    Memo.MOVE_TWINKLE ->
                        // 깜박이는 메모에는 안 준다 — 알파를 서로 덮어쓴다
                        if (v !in blinkViews) v.alpha = (0.72 + Math.sin(t) * 0.28).toFloat()
                }
            }
            moveHandler.postDelayed(this, MOVE_TICK_MS)
        }
    }

    /**
     * 이 메모에 움직임을 건다(안 쓰면 걷어 낸다). 창을 다시 그릴 때마다 부른다.
     *
     * 🚨 **시계는 언제나 한 개만 돈다.** 예전에는 `moveViews.size == 1` 일 때만
     * 시계를 걸었는데, 통과 모드는 창을 통째로 다시 만들어서 이 조건이 **여러 번**
     * 참이 됐다 — 그때마다 시계가 하나씩 더 붙어 **움직임이 점점 빨라졌다.**
     * 걸기 전에 반드시 걷어 낸다.
     */
    /**
     * ✨ 이 움직임이 **뷰 밖으로 삐져나가는가.**
     *
     * 반짝임(알파)은 안 나간다 — 그리는 자리가 그대로다.
     * 살랑(회전)·숨쉬기(확대)는 **모양이 창 밖으로 나간다.**
     */
    private fun moveNeedsRoom(m: Memo): Boolean =
        m.move == Memo.MOVE_SWAY || m.move == Memo.MOVE_BREATH

    /**
     * 🚨 **흔들리면 모서리가 잘리던 것** (2026-08-16 사용자가 폰에서: *"흔들릴때 잘림"*).
     *
     * 살랑은 뷰를 **±3° 돌리고**, 숨쉬기는 **4% 키운다.** 그런데 창(window)은
     * **돌리기 전 크기**로 잡혀 있다 — 돌아간 네 귀퉁이가 그 밖으로 나가면
     * 안드로이드가 **잘라 버린다.** 금테처럼 테가 또렷한 모양에서 특히 눈에 띈다.
     *
     * ⚠️ 이건 그리는 코드가 아무리 맞아도 안 고쳐진다. 잘리는 곳이 **창의 끝**이라
     *    모양 쪽을 아무리 손봐도 소용이 없다 — 창을 넓혀야 한다.
     *
     * 얼마나: 폭 w 짜리를 3° 돌리면 위아래로 `w/2 × sin3° ≈ w × 0.026` 만큼 나간다.
     * 숨쉬기는 사방으로 `w × 0.02`. 둘 중 큰 쪽에 여유를 붙여 **3.5%** 로 잡는다.
     * (위 끝을 두는 이유는 늘 같다 — 바깥에서 오는 값이라 무한정 커질 수 있다)
     */
    private fun movePadPx(widthPx: Int): Int =
        (widthPx * 0.035f).toInt().coerceIn(dp(8), dp(40))

    private fun applyMove(v: View, m: Memo) {
        moveViews.remove(v)
        v.rotation = 0f; v.scaleX = 1f; v.scaleY = 1f
        if (m.move != Memo.MOVE_NONE) moveViews[v] = m.move
        moveHandler.removeCallbacks(moveTick)              // 겹치지 않게 먼저 걷는다
        if (moveViews.isNotEmpty()) moveHandler.postDelayed(moveTick, MOVE_TICK_MS)
    }

    /** 움직임 시계 간격. 편집·통과 어느 쪽이든 같은 값을 쓴다. */
    private val MOVE_TICK_MS = 120L

    /** 창을 통째로 지울 때 — 남은 참조가 없어야 시계가 헛돌지 않는다. */
    private fun stopMove() {
        moveHandler.removeCallbacks(moveTick)
        moveViews.clear()
        // 위상은 시각(uptimeMillis)에서 바로 구하므로 되돌릴 것이 없다.
        // (예전에는 여기서 movePhase 를 0으로 되돌렸다 — 그 칸 자체가 없어졌다.)
    }

    private fun startBlink(v: View) {
        if (v in blinkViews) return          // 두 번 넣으면 두 배로 깜박인다
        blinkViews.add(v)
        // 여럿이어도 시계는 하나만 돈다
        if (blinkViews.size == 1) {
            blinkDim = false
            blinkHandler.postDelayed(blinkTick, 700)
        }
    }

    private fun stopBlink() {
        blinkHandler.removeCallbacks(blinkTick)
        blinkViews.clear()
        blinkDim = false
    }

    // ---------- 🔰 점멸 안내 (처음 5회) ----------
    /**
     * 처음 쓰는 사람에게 **다음 누를 곳이 스스로 깜박여** 순서를 알려 준다
     * (2026-08-12 사용자: "설명서보다 점멸로 순서 알려주면 어떨까" +
     * "점멸 설명은 처음 사용 5회 — 연세가 있으면 잘 까먹어").
     *
     * 흐름(켜면 편집 모드로 시작하므로):
     *   ② ➕ 새 메모가 5초 깜박 → 눌러서 메모를 만들고 →
     *   ③ 저장하면 원이 5초 깜박 → 눌러서 초록(통과)이 되면 → ⑨ 이번 안내 끝.
     * 규칙: **처음 5회 실행까지만** · **한 번에 하나만** 깜박 · 5초 지나면 조용히 멈춘다
     * (재촉하지 않는다 — 다음 실행에 또 알려 주면 된다).
     */
    // 순서는 사용자가 번호로 확정 (2026-08-12): ① ➕ → ② 글 쓰는 칸 → ③ 저장 → ④ 원.
    // 그리고 **5초 제한 없이, 누를 때까지** 깜박인다 ("5초가 아닌 터치 시까지 점멸").
    private val GUIDE_MAX_RUNS = 5
    private var guideStep = 0            // 0 안 함 · 2 ➕ 깜박 · 3 원 깜박 · 9 끝
    private var guideAddBtn: View? = null
    private var guideTarget: View? = null

    /**
     * 안내 전용 **센 펄스** — 확인 메모의 은은한 깜박임(0.35)으로는 안 보였다
     * (2026-08-12 사용자: "점멸이 약한 건지 안 보임"). 투명 0.15까지 떨어뜨리고
     * 12% 커졌다 작아지며 0.35초로 빠르게 — 눈이 안 갈 수가 없게.
     */
    private var guidePulse: View? = null
    private val guidePulseTick = object : Runnable {
        override fun run() {
            val v = guidePulse ?: return
            val toDim = v.alpha > 0.5f
            v.alpha = if (toDim) 0.15f else 1f
            v.scaleX = if (toDim) 1f else 1.12f
            v.scaleY = if (toDim) 1f else 1.12f
            blinkHandler.postDelayed(this, 350)
        }
    }

    private fun guidePulseStart(v: View) {
        guidePulseStop()
        guidePulse = v
        v.alpha = 1f; v.scaleX = 1.12f; v.scaleY = 1.12f
        blinkHandler.postDelayed(guidePulseTick, 350)
    }

    private fun guidePulseStop() {
        blinkHandler.removeCallbacks(guidePulseTick)
        guidePulse?.let { it.alpha = 1f; it.scaleX = 1f; it.scaleY = 1f }
        guidePulse = null
    }

    private fun startGuideIfNeeded() {
        val sp = getSharedPreferences("settings", MODE_PRIVATE)
        val runs = sp.getInt("guide_runs", 0) + 1
        sp.edit().putInt("guide_runs", runs).apply()
        if (runs > GUIDE_MAX_RUNS) { guideStep = 0; return }
        guideStep = 2
        guideBlink()
    }

    /** 지금 단계의 대상 **하나만**, 누를 때까지 깜박인다. */
    private fun guideBlink() {
        val target = when (guideStep) {
            2 -> guideAddBtn
            3 -> if (::ctrlButton.isInitialized) ctrlButton else null
            else -> null
        } ?: return
        guideTarget = target
        guidePulseStart(target)
    }

    /** 안내 점멸만 세운다. 확인 메모 등 다른 깜박임은 건드리지 않는다. */
    private fun guideQuiet() {
        guidePulseStop()
        guideTarget = null
    }

    /** 눌렀다 = 확인했다. 시각을 찍고 조용해진다. */
    private fun confirmMemo(m: Memo) {
        stopAlarmRing()                 // 알람이 울리는 중이었으면 이 터치로 조용해진다
        m.confirmedAt = System.currentTimeMillis()
        vibrate()
        saveMemos()
        rebuildPassViews()
        Toast.makeText(this, Lang.s(this, "confirmed"), Toast.LENGTH_SHORT).show()
    }

    /**
     * 날이 바뀌면 '매일' 메모가 다시 확인 대기로 돌아온다.
     * 그런데 그때 화면을 다시 그려 주는 사람이 없으면 **어제 상태 그대로 남는다.**
     * 파수꾼이 3초마다 보는 김에 같이 확인한다 (비교 몇 번이라 비용은 없는 것과 같다).
     */
    private var lastAwaitingKey = ""

    private fun refreshConfirmState() {
        val key = memos.joinToString(",") {
            (if (it.awaitingConfirm()) "1" else "0") + (if (it.showOnScreen()) "v" else "h")
        }
        if (key == lastAwaitingKey) return
        lastAwaitingKey = key
        if (!editMode) rebuildPassViews()
        MemoStore.notifyChanged(this)   // 알림·위젯의 ✓ 표시도 같이 맞춘다
    }

    /**
     * 🔄 회전하면 다시 그린다 (2026-08-11 사용자: "회전모드에서 글씨 사라짐 있음").
     *
     * 회전해도 서비스 창들은 **옛 화면 폭으로 잰 그대로** 남는다 — 가로에서
     * 오른쪽에 있던 메모(x가 세로 폭보다 큼)는 세로로 돌아오면 화면 밖이라 사라진다.
     * 회전을 듣고 창을 다시 만들고, 기준점도 다시 잰다.
     */
    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        if (!isRunning) return
        onScreenGeometryChanged()
    }

    /**
     * 화면의 크기·방향이 바뀌었을 때 할 일 한 벌.
     *
     * 회전([onConfigurationChanged])과 접었다 펴기([noticeScreenChange])가 **같은 일**을
     * 해야 한다 — 둘이 갈라지면 한쪽에서만 나는 사고가 생긴다(폴더블이 그랬다).
     */
    private fun onScreenGeometryChanged() {
        seenScreenW = resources.displayMetrics.widthPixels
        seenScreenH = resources.displayMetrics.heightPixels
        // 🗑️ 기준점을 0 으로 되돌리고 다시 재던 자리 — 뺐다. 원점은 늘 (0,0) 이다.
        if (layerAttached) memoLayer.post { remeasureAndRelayout() }
        /*
         * 🚨 **편집 모드에서는 [rebuildPassViews] 가 그냥 돌아간다** (2026-08-18).
         *
         * 그 함수는 첫 줄에서 `if (editMode …) return` 한다 — 통과 창을 만드는 자리라
         * 맞는 동작이다. 그런데 그러면 **편집 모드로 돌렸을 때만 아무도 안 조인다.**
         * 가로에서 오른쪽에 있던 메모가 세로로 돌아오면 화면 밖에 남고,
         * 편집 모드에서 화면 밖 메모는 **잡을 수도 지울 수도 없다.**
         */
        if (editMode) memos.forEach { refreshMemoView(it) }
        rebuildPassViews()
        bringControlToFront()
    }

    /**
     * 🧯 메모 x 자리를 **읽을 수 있는 폭이 남게** 안쪽으로 끌어들인다.
     *
     * 2026-08-11 사용자: "오류난 메모가 계속 나오는데" — 오른쪽 끝에 몰린 메모가
     * 한 글자씩 **세로로** 깨져 보였다. 회전 조임이 폭을 56dp까지만 남긴 탓이다.
     * 글자 폭 하나(약 40dp)보다 겨우 큰 폭에서는 모든 글이 세로 한 줄이 된다.
     *
     * 그래서 조일 때 **최소 220dp(좁은 화면이면 절반)** 를 남긴다.
     * ⚠️ 편집(attachMemoView)·통과(rebuildPassViews) **두 모드가 같이 써야 한다** —
     *    한쪽만 조이면 두 모드의 줄바뀜이 어긋나고, 편집 모드에서 화면 밖 메모를
     *    잡을 수 없어 지우지도 못한다.
     */
    /**
     * 이 메모의 글이 **한 줄로 필요한 폭**(px). 가장 긴 줄 + 안쪽 여백.
     *
     * 처음엔 고정폭(220dp)을 남겼는데, 화면 절반이 넘는 폰에서는 **오른쪽 절반에
     * 메모를 못 놓고 글이 밀렸다** (2026-08-11 사용자: "오른쪽 텍스트 밀림").
     * 글 폭만큼만 남기면 오른쪽 끝까지 놓아도 안 밀리고, 세로 글자도 못 생긴다.
     */
    private fun memoNeedPx(tv: TextView, m: Memo): Int {
        // 🚨 화면에 그리는 글은 m.text 가 아니라 memoLabel — 🎙·⏰ 접두와 확인 꼬리가
        //    붙는다. 원문으로 재면 접두 폭만큼 모자라서, 오른쪽 끝 메모가 접두 붙는
        //    순간 줄이 갈린다 (2026-08-12 밤 사용자 폰: 편집 한 줄 ↔ 통과 두 줄).
        //    반드시 **실제로 그릴 글**로 잰다. (확인 꼬리줄은 화면에선 절반 크기라
        //    이 셈이 좀 후하게 나오는데, 후한 쪽은 줄이 안 갈리니 안전하다.)
        val label = memoLabel(m).toString()
        val longest = label.split("\n").maxOfOrNull { tv.paint.measureText(it) } ?: 0f
        /*
         * 🚨 **여백을 못 박으면 안 된다** (2026-08-15 사용자: *"오른쪽 화면 넘어가면 줄바꿈"*).
         *
         * 여기 dp(24) 가 박혀 있었다 — 예전에는 여백이 늘 좌우 10dp 라 맞는 값이었다.
         * 그런데 ⭐ 스티커를 넣으면서 **왼쪽 여백이 메모마다 달라졌다**(스티커 자리만큼 넓어진다).
         * 그러면 실제로 필요한 폭보다 **적게 계산**해서, 조임([clampMemoX])이 메모를
         * 화면 안으로 덜 끌어온다 → 오른쪽 끝에서 글이 갈린다. 사용자 화면에 그대로 났다.
         *
         * → 못 박지 말고 **지금 이 창의 진짜 여백**을 쓴다. 스티커가 붙든 말풍선 꼬리가
         *   달리든 저절로 맞는다. (여백은 applyPaper 가 이미 정해 놓은 뒤에 여기로 온다.)
         */
        val pad = tv.paddingLeft + tv.paddingRight
        return (longest.toInt() + pad + dp(4)).coerceAtLeast(dp(56))
    }

    /**
     * 🧭 **편집 레이어가 화면의 어디에서 시작하나 — 지금 잰다.**
     *
     * ## 이 값이 곧 사흘 동안 어긋나던 양이다
     *
     * 사용자 폰이 준 숫자(2026-08-21):
     * ```
     * 편집(3,1184)  통과(3,1074)  Δ(0,110)  저장(3,1074)  상태바110
     * ```
     * **Δ가 상태바 높이와 똑같다.** 같은 값 `clampMemoY(m.y)` 를 두 모드가
     * **다른 좌표계로** 쓰고 있었기 때문이다:
     * · 통과 — 창을 **화면** 좌표에 놓는다 → 1074
     * · 편집 — 메모를 **레이어 안** 여백으로 놓는다 → 화면에서는 `레이어top + 1074` = 1184
     *
     * ⚠️ 사용자가 짚어 준 결정적인 것: *"끝에서만 안 움직인 것. 가운데서는 차이나게 움직임."*
     *    화면 끝에서는 조임이 걸려 두 모드가 **우연히 같은 값**으로 눌렸을 뿐이다.
     *    가운데에서는 늘 110 씩 어긋나 있었다. **끝만 보고 고쳐졌다고 하면 안 된다.**
     *
     * `FLAG_LAYOUT_NO_LIMITS` 와 `fitInsetsTypes = 0` 을 줬는데도 이 폰의 레이어는
     * **여전히 상태바만큼 내려가 있다.** "0일 것이다"라고 믿으면 안 된다.
     *
     * ## 그래서 믿지 않고 **잰다**
     *
     * ⚠️ 예전에 재서 실패한 것과 **다른 점 둘**:
     * ① **쓰는 그 순간에 잰다.** 값을 들고 다니지 않는다 — 굳을 틈이 없다.
     * ② **편집 모드에서만 쓴다.** 그 모드에서는 레이어가 늘 붙어 있어 잴 수 있다.
     *    (통과 모드는 레이어를 떼므로 못 쟀고, 그래서 옛 값이 굳어 더 나빠졌다.)
     *
     * ✅ **레이어가 정말 (0,0) 이면 0을 돌려주므로 아무 일도 안 일어난다** —
     *    맞는 폰(폴드 펼친 화면)은 저절로 그대로다. 폰마다 손댈 필요가 없다.
     */
    private fun layerOriginOnScreen(): IntArray {
        val loc = IntArray(2)
        if (!layerAttached || memoLayer.width <= 0 || memoLayer.height <= 0) return loc
        runCatching { memoLayer.getLocationOnScreen(loc) }
        return loc
    }

    private fun clampMemoX(x: Int, layerW: Int, needPx: Int): Int {
        // 화면의 9할보다 긴 글은 어차피 줄바꿈이 자연스럽다 — 그만큼만 남긴다
        val keep = needPx.coerceAtMost(layerW * 9 / 10).coerceAtLeast(dp(56))
        return x.coerceIn(0, (layerW - keep).coerceAtLeast(0))
    }

    /** 상태바(시계·배터리·와이파이) 높이. 폰마다 달라서 시스템 값을 읽는다. */
    private fun statusBarPx(): Int {
        val id = resources.getIdentifier("status_bar_height", "dimen", "android")
        return if (id > 0) resources.getDimensionPixelSize(id) else dp(28)
    }

    /**
     * 🧯 메모 y 를 화면 안으로 조인다.
     * 위로는 **상태바 아래까지**, 아래로는 화면 안에 최소 56dp 가 남게.
     * ⚠️ clampMemoX 처럼 **통과·편집·끌기저장·끌기중 네 곳이 같이 써야** 반쪽이 안 된다.
     *
     * ---
     * # 🕐 **시계 줄은 아예 안 쓰기로 했다** (2026-08-23, 사용자 결정)
     *
     * 사용자: *"그냥 처음부터 위에 시계바는 없는 걸로 설정하면 어때."*
     *
     * 8/21에 이 막이를 뺐었다(*"위 막아논거 삭제해"*). 빼고 나니 메모가 시계 줄까지
     * 올라가긴 했는데, **끝까지 밀면 화면 밖으로 나가** 글자가 사라졌다. 사흘 동안
     * 네 판을 재며 쫓았고 그때마다 새 자리가 나왔다 — 레이어 원점, 통과 창의
     * NO_LIMITS, 구멍(펀치홀), 끌기 중 조임 없음. 넷을 다 고쳤는데도 남았다.
     *
     * **막이를 되돌리면 그 사고가 통째로 사라진다.** 위쪽 바닥값이 상태바 아래라
     * 메모는 화면 밖으로 나갈 길 자체가 없다. 잃는 것은 시계 줄 한 줄뿐이고,
     * 애초에 사용자가 2026-08-11에 *"맨 위 시계·배터리 자리는 메모가 가면 안 돼.
     * 겹쳐서 터치가 잘 안됨"* 이라고 했던 그 자리다. **제자리로 돌아온 셈이다.**
     *
     * ## 이번에는 되돌려도 안전하다 — 그때 막던 조건이 사라졌다
     *
     * 8/21 문서에 *"되살릴 때는 두 좌표계 문제를 먼저 풀고 나서 할 것"* 이라고
     * 적어 뒀다. **그 문제는 이제 풀렸다.** 그때는 편집이 이 값을 레이어 안 좌표로,
     * 통과는 화면 좌표로 썼다. 지금은 넷이 다 같다 —
     *   · 편집 레이어·통과 창 둘 다 `FLAG_LAYOUT_NO_LIMITS` + `fitInsetsTypes = 0`
     *   · 구멍 자리까지 쓰겠다고 밝힌다([useFullScreenArea])
     *   · 편집은 [layerOriginOnScreen] 으로 그때그때 화면 좌표로 옮긴다
     * 그래서 이 바닥값은 **두 모드에 똑같이** 걸린다. 갈릴 구석이 없다.
     * (상황 검사 8-2 가 6만 가지로 그것을 지킨다.)
     */
    private fun clampMemoY(y: Int, layerH: Int): Int =
        y.coerceIn(statusBarPx(), (layerH - dp(56)).coerceAtLeast(statusBarPx()))

    /*
     * 🗑️ **`clampMemoYInLayer` 를 지웠다 (2026-08-21).** 원점이 늘 (0,0) 이 된 순간
     *    `clampMemoY` 와 **글자 하나까지 같은 셈**이 됐다. 같은 일을 하는 이름이 둘이면
     *    한쪽만 고쳐져 또 갈린다 — 오늘 이미 겪었다. 부르던 자리는 [clampMemoY] 로 옮겼다.
     */


    /** 통과 메모 한 장의 그리기 재료 (합칠 조각). */
    /**
     * @param h 미리 잰 높이. @param w 미리 잰 **폭** — 창 크기를 숫자로 박는 데 쓴다.
     *          왜 폭까지 들고 다니는지는 [WRAP_CONTENT_창_함정] 참고.
     */
    private class PassPiece(
        val m: Memo, val tv: TextView, val ex: Int, val yTop: Int, val h: Int, val w: Int
    )

    /**
     * 🚨 **창 폭을 `WRAP_CONTENT` 로 두면 320dp 에서 줄이 갈린다** (2026-08-17).
     *
     * 사용자 폰: 편집 모드는 *"고양이 간식사기 퇴근중"* 이 한 줄인데,
     * 통과 모드에서만 *"고양이 간식사기 / 퇴근중"* 두 줄로 갈렸다. **선명도 82%.**
     *
     * ## 원인은 우리 셈이 아니라 안드로이드의 창 측정 규칙이다
     *
     * `ViewRootImpl.measureHierarchy()` 는 **폭이 `WRAP_CONTENT` 인 창**을 만나면
     * 화면 폭으로 재지 않는다. 먼저 **`config_prefDialogWidth`(폰에서 보통 320dp)**
     * 로 재 본다 — *"큰 화면에서 대화상자가 한 줄 글씨 때문에 화면 전체로 늘어나는
     * 것을 막으려고"* 안드로이드가 일부러 넣어 둔 규칙이다.
     *
     * 그 좁은 폭에서 아이가 **`MEASURED_STATE_TOO_SMALL` 을 신고하면** 다시 넓게 재는데,
     * **TextView 는 그 신고를 하지 않는다.** 좁으면 그냥 **줄을 바꿔 버린다.**
     * → 측정이 320dp 에서 끝나고, 창도 글자도 거기 맞춰 굳는다.
     *
     * ## 그래서 [android.widget.TextView.setMaxWidth] 로는 절대 안 고쳐진다
     *
     * `maxWidth` 는 **위 한도**일 뿐이다. 창이 이미 320dp 로 잡힌 뒤라 아무 힘이 없다.
     * (2026-08-10·08-12 에 줄바뀜을 두 번 잡았는데 그때는 둘 다 **묶음 창**(폭을 숫자로
     *  지정)이라 이 함정에 안 걸렸다. 선명도 80 초과에서 창을 하나씩 띄우기 시작하면서
     *  비로소 드러났다 — 그래서 "고쳤는데 또 났다"로 보인 것이다.)
     *
     * ## 고치는 법은 하나뿐 — **폭을 숫자로 박는다**
     *
     * 미리 [android.view.View.measure] 로 재 둔 `measuredWidth` 를 창 폭으로 넘긴다.
     * `WRAP_CONTENT` 를 안 쓰면 위 규칙 자체가 안 돈다.
     *
     * ✅ **사용자 폰에서 확인됐다** (2026-08-18: *"줄바뀜 잡았어"*).
     *    같은 메모·같은 선명도(82%)에서 두 줄로 갈리던 것이 한 줄로 나온다.
     *    위 설명은 이제 추측이 아니라 **재현하고 고치고 확인까지 끝난 사실**이다.
     *
     * ⚠️ **이 파일에서 메모를 담는 창은 폭에 `WRAP_CONTENT` 를 쓰지 않는다.**
     *    통과 창·확인 창 둘 다다. `tools/상황-검사.mjs` 가 이 규칙을 지킨다.
     *    (높이는 `WRAP_CONTENT` 여도 된다 — 위 규칙은 **폭에만** 걸린다)
     */
    /**
     * 🔼 **창을 못 물리면 메모가 그만큼 밀린다** (2026-08-18 위쪽 / 2026-08-21 왼쪽).
     *
     * 사용자: *"움직임 효과를 넣으면 위치가 살짝 내려오는데, 윗자리에서만 위 끝선에
     * 걸리나"* → 다음 확인: *"위에서만 그러고"*. **짐작이 맞았다.**
     * 사흘 뒤 같은 사용자: *"움직임 효과에 조금 자리변동"* — 이번엔 **왼쪽**이었다.
     *
     * ## 어쩌다 그렇게 되나
     *
     * 살랑·숨쉬기를 켜면 돌아간 모서리가 잘리지 않게 **창을 사방으로 [movePadPx] 만큼
     * 넓힌다.** 넓힌 만큼 창을 **위·왼쪽으로 물려** 글자 자리를 지킨다:
     *
     * ```
     * 창 위치   = 제자리 − pad
     * 안쪽 여백 = + pad        →  합치면 글자는 제자리
     * ```
     *
     * 그런데 통과 창에는 `FLAG_LAYOUT_NO_LIMITS` 가 없었다. 그 깃발이 없으면
     * **창은 화면 밖으로 못 나간다** — 시스템이 `-pad` 를 0 으로 도로 눌러 놓는다.
     * 그러면 **창은 안 물러났는데 안쪽 여백만 살아 있어** 메모가 `pad` 만큼 밀린다.
     *
     * ## 첫 고침은 반쪽이었다 — 그래서 사흘 뒤 다시 나왔다
     *
     * 처음엔 위쪽만 `padTop = pad.coerceAtMost(top - statusBarPx())` 로 막았다.
     * 그리고 이렇게 적어 뒀다: *"좌·우·아래는 그대로 pad 다. 거기는 물릴 자리가 있다."*
     * **그 문장이 틀렸다.** 화면 왼쪽 끝(x=0)에 놓인 메모도 왼쪽으로 못 물린다.
     * 증상이 위쪽에서 보였다고 원인이 위쪽에만 있는 것이 아니었다 —
     * **눈에 띈 축만 막으면 남은 축은 그대로 남는다.**
     *
     * ## 지금 고침 — **두 통과 창에도 `FLAG_LAYOUT_NO_LIMITS`**
     *
     * 편집 레이어는 이미 그 깃발을 달고 (0,0) 부터 덮고 있었다([editLayerParams]).
     * 통과 창만 안 달려 있었으니 애초에 **두 모드의 기준이 달랐다.** 이제 같다 —
     * 사방 모두 `pad` 를 쓰고, 창은 `-pad` 로 진짜 물러난다. 축을 가리지 않는다.
     *
     * 📐 사용자 화면 두 장을 픽셀로 재서 확인한 값: 통과가 편집보다 **오른쪽으로 38px**.
     *    `movePadPx(1080) = 1080 × 0.035 = 37.8` — **pad 와 정확히 같다.** 짐작이 아니다.
     */
    private object 위로_못_물리면_밀린다

    private object WRAP_CONTENT_창_함정

    /*
     * 🚨 **"특정 앱에서 안 눌림"의 정체** (2026-08-12 사용자, 갤러리에서 재현).
     *
     * 안드로이드 12+는 같은 앱의 **반투명 통과 창이 두 겹 이상 겹친 지점**의 터치를
     * 차단한다 (합산 불투명도 0.8 규칙: 0.78 한 겹은 통과, 두 겹이면 0.95 → 차단).
     * 통과 창은 전체 폭이라, 메모 두 장의 세로 구간이 겹치면 **그 띠 전체**가 죽었다.
     *
     * 그래서 **세로로 겹치는 메모들을 창 하나로 합친다** — 어느 지점이든 통과 창은
     * 최대 한 겹(0.78)이라 터치가 항상 통과한다. 겹치지 않는 메모는 지금처럼 따로다.
     */
    private fun rebuildPassViews() {
        clearPassViews()
        if (editMode || !isRunning) return
        // ⚠️ 레이어 폭은 **지금 방향** 기준이어야 한다. memoLayer 는 회전 전 폭이
        //    남아 있을 수 있어, 붙어 있지 않을 때는 displayMetrics 를 쓴다.
        val layerW = if (layerAttached && memoLayer.width > 0) memoLayer.width
                     else resources.displayMetrics.widthPixels
        val layerH = resources.displayMetrics.heightPixels
        val pieces = mutableListOf<PassPiece>()

        memos.forEach { m ->
            // 아직 뜰 때가 안 된 예약 메모 — 단, 예고 깜박임 구간이면 미리 나타난다
            if (m.waitingForAlarm() && !inPreAlarmWindow(m)) return@forEach
            if (!m.showOnScreen()) return@forEach     // 확인이 끝나고 시간이 지난 메모
            // ✒️ MemoTextView 여야 글자 효과가 걸린다 (편집 쪽과 반드시 같은 종류)
            // 여백은 여기서 안 정한다 — applyLook(applyPaper) 한곳에서만 정한다.
            val tv = MemoTextView(this)
            applyLook(tv, m)
            // 회전으로 화면이 좁아졌으면 자리를 화면 안으로 끌어들인다.
            // m.x 는 안 바꾼다 — 다시 돌리면 제자리로 돌아가야 하니 그리기만 조인다.
            val ex = clampMemoX(m.x, layerW, memoNeedPx(tv, m))
            val yTop = clampMemoY(m.y, layerH)

            /*
             * ✅ **확인을 기다리는 메모만 터치를 받는다.** 이 메모 자리만 아래 앱을 막고,
             * 누르는 순간 통과로 돌아간다. 터치를 받는 창은 0.8 규칙과 무관해
             * 1.0 으로 또렷하게 띄운다 — 그리고 **합칠 수도 없다** (터치를 받아야 하니).
             */
            // ⚠️ 예고 깜박임(뜨기 전 미리 보기) 중에는 확인을 받지 않는다 —
            //    45분 알람인데 35분(예고)에 눌러 '확인함'이 찍히는 모순이 있었다
            //    (2026-08-13 사용자 발견). 확인은 알람이 울린 뒤부터다.
            if (!m.waitingForAlarm() && m.awaitingConfirm()) {
                tv.maxWidth = (layerW - ex).coerceAtLeast(dp(48))
                tv.setOnClickListener { confirmMemo(m) }
                /*
                 * ✨ 확인 메모도 흔들린다 — 여기도 창을 넓혀야 안 잘린다 (위 [movePadPx]).
                 *
                 * ⚠️ 다만 이 창은 **터치를 받는 창**이다. 넓히면 넓힌 만큼 아래 앱의
                 *    터치도 막는다. 그래서 **흔들리는 메모에만** 넓힌다 — 안 흔들리면
                 *    pad 가 0 이고 예전과 한 글자도 안 달라진다.
                 */
                val pad = if (moveNeedsRoom(m)) movePadPx(memoNeedPx(tv, m)) else 0
                val host: View = if (pad == 0) tv else FrameLayout(this).apply {
                    clipChildren = false
                    clipToPadding = false
                    setPadding(pad, pad, pad, pad)
                    addView(tv)
                }
                /*
                 * 📏 폭을 **숫자로 박는다.** `WRAP_CONTENT` 를 쓰면 320dp 에서 줄이 갈린다
                 *    ([WRAP_CONTENT_창_함정]). 편집 레이어와 **같은 한도**로 재서 그 값을 쓴다.
                 */
                tv.measure(
                    View.MeasureSpec.makeMeasureSpec(
                        (layerW - ex).coerceAtLeast(dp(48)), View.MeasureSpec.AT_MOST
                    ),
                    View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED)
                )
                val p = WindowManager.LayoutParams(
                    tv.measuredWidth + pad * 2,
                    WindowManager.LayoutParams.WRAP_CONTENT,
                    overlayType(),
                    WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                            WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or
                            WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
                    PixelFormat.TRANSLUCENT
                ).apply {
                    gravity = Gravity.TOP or Gravity.START
                    // 넓힌 만큼 물러난다 — 글자 자리는 그대로여야 한다
                    x = ex - pad
                    y = yTop - pad
                    alpha = 1f
                }.useFullScreenArea()   // 🕐 편집 레이어와 **같은 기준**(화면 0,0)
                val added = runCatching { wm.addView(host, p); passViews.add(host) }
                    .onFailure { android.util.Log.e("memozzang", "확인 메모 창 붙이기 실패", it) }
                    .isSuccess
                // 📏 진단([Diag]) — 확인 메모 갈래도 같은 자로 (위 묶음 창과 같은 뜻)
                if (added) diagPassMeasureOne(m, tv)
                // ⚠️ 반드시 **붙인 뒤에** 깜박이기 시작한다 (위 startBlink 주석 참고)
                if (added && (m.confirmBlink || inPreAlarmWindow(m))) startBlink(tv)
                if (added) bringControlToFront()
            } else {
                // 통과 메모는 바로 안 붙이고 조각으로 모은다 — 아래에서 겹침을 보고 합친다.
                // 높이는 편집 레이어와 같은 폭 제한(AT_MOST layerW-ex)으로 미리 잰다.
                tv.measure(
                    View.MeasureSpec.makeMeasureSpec(
                        (layerW - ex).coerceAtLeast(dp(48)), View.MeasureSpec.AT_MOST
                    ),
                    View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED)
                )
                pieces.add(PassPiece(m, tv, ex, yTop, tv.measuredHeight, tv.measuredWidth))
            }
        }

        /*
         * 📏 줄바뀜은 예전 규칙 그대로다: 레이어 폭짜리 틀(FrameLayout)에 왼쪽 여백으로
         * 글자를 앉혀 편집 레이어와 같은 방식으로 잰다 (2026-08-10 두 번 잡아낸 문제).
         * 달라진 것은 **틀 하나에 몇 장이 들어가느냐**뿐이다.
         */
        pieces.sortBy { it.yTop }
        /*
         * 🎚️ 선명도가 [SAFE_ALPHA] 를 넘으면 **안 묶는다** (그 이유는 SAFE_ALPHA 설명).
         *    묶는 까닭은 '창이 겹치면 불투명도가 합산되니까'인데, 이미 넘긴 뒤에는
         *    그 걱정이 없어지고 묶으면 **화면 폭 전체가 띠로 막힐** 뿐이다.
         */
        /*
         * ⚠️ 이름을 `alpha` 로 두면 **빌드가 깨진다** (2026-08-16 에 실제로 깨졌다).
         *    아래 `WindowManager.LayoutParams(...).apply { alpha = ... }` 안에서
         *    코틀린은 창의 속성보다 **여기 있는 지역 변수를 먼저 찾는다.**
         *    그러면 val 에 값을 넣는 꼴이 되어 'val cannot be reassigned' 가 난다.
         *    → apply 안에서 쓰는 속성 이름(alpha·x·y·gravity…)은 지역 변수로 쓰지 않는다.
         */
        val passA = passAlpha()
        val tight = passA > SAFE_ALPHA
        var i = 0
        while (i < pieces.size) {
            var j = i
            var bottom = pieces[i].yTop + pieces[i].h
            while (!tight && j + 1 < pieces.size && pieces[j + 1].yTop <= bottom) {
                j++
                bottom = maxOf(bottom, pieces[j].yTop + pieces[j].h)
            }
            val group = pieces.subList(i, j + 1)
            val top = group.first().yTop
            // ✨ 흔들리는 메모가 하나라도 있으면 창을 그만큼 넓힌다 ([movePadPx] 참고).
            //    없으면 0 이라 예전과 완전히 같다 — 안 흔들리는 메모는 아무것도 안 바뀐다.
            val pad = if (group.any { moveNeedsRoom(it.m) }) movePadPx(layerW) else 0
            val root = FrameLayout(this).apply {
                // 넓힌 창 안에서도 **틀이 또 자르지 않게** 한다. 둘 다 꺼야 한다 —
                // 창만 넓히고 이걸 안 끄면 틀 경계에서 똑같이 잘린다.
                clipChildren = false
                clipToPadding = false
                setPadding(pad, pad, pad, pad)
            }
            group.forEach { piece ->
                // 딱 맞는 창일 때는 왼쪽 여백을 **창 자리로 옮긴다** — 여백을 남기면
                // 그만큼 창이 넓어져 막히는 자리가 괜히 커진다
                val ex = if (tight) 0 else piece.ex
                if (tight) piece.tv.maxWidth = (layerW - piece.ex).coerceAtLeast(dp(48))
                root.addView(piece.tv, FrameLayout.LayoutParams(
                    FrameLayout.LayoutParams.WRAP_CONTENT,
                    FrameLayout.LayoutParams.WRAP_CONTENT
                ).apply { leftMargin = ex; topMargin = piece.yTop - top })
            }
            /*
             * 📏 딱 맞는 창일 때도 폭을 **숫자로 박는다** — `WRAP_CONTENT` 를 쓰면
             *    안드로이드가 320dp 로 재서 줄이 갈린다 ([WRAP_CONTENT_창_함정]).
             *    `tight` 면 묶지 않으므로 group 은 늘 한 장이고, 그 장의 잰 폭을 쓴다.
             */
            val p = WindowManager.LayoutParams(
                if (tight) group.first().w + pad * 2 else layerW + pad * 2,
                WindowManager.LayoutParams.WRAP_CONTENT,
                overlayType(),
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                        WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or
                        WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE or
                        WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
                PixelFormat.TRANSLUCENT
            ).apply {
                // 편집 레이어와 같은 기준점(화면 왼쪽 위)이라 좌표가 그대로 맞는다.
                // ⚠️ 창을 pad 만큼 넓혔으니 **그만큼 왼쪽·위로 물러난다** — 안 그러면
                //    메모가 통째로 pad 만큼 밀려 편집 모드와 자리가 어긋난다.
                //    (틀 안쪽 여백이 아이를 다시 pad 만큼 밀어 주므로 셈이 맞는다)
                gravity = Gravity.TOP or Gravity.START
                x = (if (tight) group.first().ex else 0) - pad
                y = top - pad
                alpha = passA
            }.useFullScreenArea()   // 🕐 편집 레이어와 **같은 기준**(화면 0,0)
            val added = runCatching { wm.addView(root, p); passViews.add(root) }
                .onFailure { android.util.Log.e("memozzang", "통과 메모 창 붙이기 실패", it) }
                .isSuccess
            if (added && Diag.ENABLED) diagPassMeasure(group)   // 📏 [diagPassMeasure]
            if (added) group.forEach { g -> if (inPreAlarmWindow(g.m)) startBlink(g.tv) }
            i = j + 1
        }
        // 메모 창들도 방금 붙었으니 원보다 위다. 통과 창이라 터치를 막지는 않지만,
        // 메모가 원과 겹치면 원이 가려져 보인다 — 원은 늘 맨 위에 보여야 한다.
        if (passViews.isNotEmpty()) bringControlToFront()
    }

    private fun toggleMode() {
        editMode = !editMode
        // 🔰 안내 마지막 단계: 초록(통과)이 됐으면 이번 안내는 끝
        if (!editMode && guideStep == 3) { guideStep = 9; guideQuiet() }
        ctrlButton.background = circleDrawable(if (editMode) RED else GREEN)

        if (editMode) {
            // 작은 창들을 걷고 편집 레이어를 다시 올린다
            clearPassViews()
            memoLayer.setBackgroundColor(Color.parseColor("#22000000"))
            attachEditLayer()
            refreshVisibility()
            showEditBar()
            Toast.makeText(this, Lang.s(this, "edit_hint") + Diag.suffix(), Diag.toastLen()).show()
        } else {
            hideEditBar()
            saveMemos()
            // 🚨 전체 화면 창을 **통째로 걷어낸다.** 이게 이 모드의 핵심이다.
            detachEditLayer()
            rebuildPassViews()
            Toast.makeText(this, Lang.s(this, "pass_hint") + Diag.suffix(), Diag.toastLen()).show()
        }
        // 붙이기·떼기가 조용히 실패했을 수 있다. 여기서 한 번 못을 박는다.
        enforceLayerState()
    }

    private var editBar: LinearLayout? = null

    private fun showEditBar() {
        if (editBar != null) return
        // 어두운 띠는 뺐다 (2026-08-11 사용자: "띠는 없어도 되는데") —
        // 단추 알약 하나만 화면 **가운데쯤** 띄운다 ("중간쯤 못 올려?").
        val bar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER
        }
        val addBtn = Button(this).apply {
            text = Lang.s(this@OverlayService, "new_memo")
            textSize = 17f
            setOnClickListener {
                // 새 메모는 ➕ 단추 **바로 옆, 같은 줄**에 생긴다 (2026-08-11 사용자:
                // "기왕이면 버튼 옆에 보이면 사용자도 알기 쉬우니"). 단추 자리는
                // 폰마다 다르니 고정값이 아니라 **지금 단추의 실제 위치**(bar.x/y)를 쓴다.
                val sw = resources.displayMetrics.widthPixels
                val barTop = bar.y.takeIf { it > 0f }?.toInt()
                    ?: (resources.displayMetrics.heightPixels / 2)
                val leftOfBtn = (bar.x.toInt() - dp(220)).coerceAtLeast(dp(8))
                val m = Memo(
                    Lang.s(this@OverlayService, "new_memo_text"),
                    clampMemoX(leftOfBtn, sw, dp(220)),
                    (barTop + dp(10)).coerceAtLeast(0)
                )
                if (guideStep == 2) guideQuiet()   // 눌렀으니 재촉 끝 - 다음은 저장 뒤에
                memos.add(m); attachMemoView(m); editMemo(m)
            }
        }
        bar.addView(addBtn)
        /*
         * 자리 역사: 처음엔 화면 맨 아래(Gravity.BOTTOM) 띠였다 → 내비게이션 바·홈 화면
         * 검색창과 겹쳐 안 보였다 (2026-08-09 "위로 배치, 안 보임" → 시스템 바 높이만큼,
         * 2026-08-11 "너무 아래에 있어서 위로" → +120dp).
         * 결국 **화면 세로 가운데**로 (2026-08-11 "중간쯤 못 올려?"). 가운데는 어떤 폰에서도
         * 시스템 UI 와 안 겹쳐서 인셋 계산 자체가 필요 없어졌다. 아래 60% 지점이 아니라
         * 정가운데인 이유: 엄지가 닿고, 메모가 주로 놓이는 위쪽을 안 가린다.
         */
        val lp = FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.WRAP_CONTENT,
            FrameLayout.LayoutParams.WRAP_CONTENT,
            Gravity.CENTER
        )
        memoLayer.addView(bar, lp)
        editBar = bar
        // 🔰 안내 중이면 새로 만든 ➕ 단추를 깜박인다 (편집 모드에 다시 들어와도 이어진다)
        guideAddBtn = addBtn
        if (guideStep == 2) guideBlink()
    }

    private fun hideEditBar() {
        // 떼려는 단추가 안내 점멸 중이면 먼저 세운다 - 떠난 창을 깜박이면 유령이 남는다
        if (guideTarget === guideAddBtn) guideQuiet()
        guideAddBtn = null
        editBar?.let { memoLayer.removeView(it) }
        editBar = null
    }

    private fun attachMemoView(m: Memo) {
        // ✒️ MemoTextView 여야 글자 효과가 걸린다 (통과 모드 쪽과 반드시 같은 종류)
        // 여백은 여기서 안 정한다 — applyLook(applyPaper) 한곳에서만 정한다.
        val tv = MemoTextView(this)
        applyLook(tv, m)
        m.view = tv
        // 통과 모드와 **같은 조임**(clampMemoX)을 쓴다. 여기만 안 조이면
        // 화면 밖 메모는 편집 모드에서도 못 잡아 지울 수가 없다 (2026-08-11).
        val screenW = resources.displayMetrics.widthPixels
        val screenH = resources.displayMetrics.heightPixels
        val lp = FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.WRAP_CONTENT,
            FrameLayout.LayoutParams.WRAP_CONTENT
        ).apply {
            /*
             * 🧭 **[Memo.x]·[Memo.y] 는 화면 좌표다** (통과 모드가 그대로 쓰는 값).
             *    편집은 **레이어 안 여백**으로 놓으므로 **레이어가 시작하는 자리를 뺀다.**
             *    이 한 뺄셈이 사용자 숫자의 Δ(0,110) 을 없앤다 ([layerOriginOnScreen]).
             */
            val org = layerOriginOnScreen()
            leftMargin = clampMemoX(m.x, screenW, memoNeedPx(tv, m)) - org[0]
            topMargin = clampMemoY(m.y, screenH) - org[1]
        }
        memoLayer.addView(tv, lp)
        // 📏 진단([Diag]) — 붙은 뒤 한 프레임 뒤에 **안드로이드에게 직접** 자리를 묻는다.
        //    ⚠️ 셈을 다시 하지 않는다. 다시 하면 '그 셈이 맞는지'를 재는 꼴이 된다.
        if (Diag.ENABLED) memos.indexOf(m).takeIf { it >= 0 }?.let { i ->
            tv.post {
                val loc = IntArray(2)
                runCatching { tv.getLocationOnScreen(loc) }
                    .onSuccess { diagMeasure("E편집", i, loc[0], loc[1]) }
            }
        }

        var downRawX = 0f
        var downRawY = 0f
        var startLeft = 0
        var startTop = 0
        var moved = false

        tv.setOnTouchListener { v, e ->
            when (e.action) {
                MotionEvent.ACTION_DOWN -> {
                    stopAlarmRing()    // 편집 중 메모를 만져도 울리는 알람이 꺼진다
                    downRawX = e.rawX; downRawY = e.rawY
                    startLeft = lp.leftMargin; startTop = lp.topMargin
                    moved = false
                    true
                }
                MotionEvent.ACTION_MOVE -> {
                    val dx = e.rawX - downRawX
                    val dy = e.rawY - downRawY
                    // 반드시 '누른 지점'과 비교해야 한다.
                    // v1 은 직전 프레임과 비교해서(m.x 를 매 프레임 덮어썼다),
                    // 천천히 끌면 문턱을 한 번도 못 넘어 손을 뗄 때 편집창이 떴다.
                    if (abs(dx) > touchSlop || abs(dy) > touchSlop) moved = true
                    /*
                     * 🧯 **끄는 동안에도 조인다** (2026-08-23, 사용자 폰 숫자가 답했다).
                     *
                     * 예전에는 손을 뗄 때만 조였다. 그런데 잰 값이 이랬다 —
                     *   1장: 저장(0,75) · 화면의 글자 11,730px (다 보임)
                     *   2장: 저장(0,78) · 화면의 글자    46px (밑동만)
                     * **저장은 3px 움직였는데 화면은 70px 움직였다.**
                     * 그리는 자리가 저장 값을 안 따른다는 뜻이다 — 그러니 저장 값만
                     * 아무리 조여도 화면은 안 고쳐진다. **그림 쪽을 조여야 한다.**
                     *
                     * 여기와 ACTION_UP 이 **글자 하나까지 같은 셈**을 쓴다. 그래야
                     * 손을 떼는 순간에 그림이 튀지 않고, 손님 눈에는 화면 끝에서
                     * 메모가 **서 버리는 것**으로 보인다 — "여기가 끝"이 보인다.
                     */
                    val org = layerOriginOnScreen()
                    val layerW = memoLayer.width.takeIf { it > 0 }
                        ?: resources.displayMetrics.widthPixels
                    lp.leftMargin = clampMemoX(
                        startLeft + dx.toInt() + org[0], layerW, memoNeedPx(tv, m)
                    ) - org[0]
                    lp.topMargin = clampMemoY(
                        startTop + dy.toInt() + org[1], resources.displayMetrics.heightPixels
                    ) - org[1]
                    v.layoutParams = lp
                    true
                }
                MotionEvent.ACTION_UP -> {
                    // 저장할 때도 조인다 — 화면 밖에 세워 둔 좌표가 다시는 저장되지 않게.
                    // 한 번 끌기만 해도 '오류난 메모'의 좌표가 영구히 고쳐진다.
                    // 🧭 여백은 **레이어 안** 좌표, 저장은 **화면** 좌표 — 그래서 더한다.
                    val org = layerOriginOnScreen()
                    m.x = clampMemoX(lp.leftMargin + org[0], memoLayer.width
                        .takeIf { it > 0 } ?: resources.displayMetrics.widthPixels,
                        memoNeedPx(tv, m))
                    // topMargin 도 레이어 안 좌표다 (위 addView 와 같은 자리)
                    m.y = clampMemoY(lp.topMargin + org[1], resources.displayMetrics.heightPixels)
                    // 🧭 되돌릴 때는 다시 **뺀다** — 여백은 레이어 안 좌표라야 한다
                    lp.leftMargin = m.x - org[0]; lp.topMargin = m.y - org[1]; v.layoutParams = lp
                    // 옮긴 위치는 바로 저장한다.
                    // v1 은 모드를 전환할 때만 저장해서, 옮기다 앱이 죽으면 위치가 되돌아갔다.
                    if (moved) saveMemos() else editMemo(m)
                    true
                }
                MotionEvent.ACTION_CANCEL -> {
                    /*
                     * 🚨 **여기도 조여야 한다** (2026-08-18 마무리 점검).
                     *
                     * 예전에는 `lp` 값을 **그대로** 옮겨 적었다. 끌기가 중간에 끊기는 일
                     * (다른 창이 끼어들기·시스템 제스처)이 있는데, 그때 손가락이 화면
                     * 밖을 향해 있었으면 **화면 밖 좌표가 메모에 박힌다.**
                     *
                     * 여기서는 저장을 안 하니 당장은 티가 안 난다. 그런데 잠시 뒤
                     * **엉뚱한 곳이 저장을 부른다** — 확인 누름·
                     * 알람 울림은 전부 [saveMemos] 로 목록 전체를 적는다.
                     * 그 순간 화면 밖 좌표가 **영구히 굳는다.** 이게 예전에 사용자가
                     * 본 "오류난 메모가 계속 나오는데"의 한 갈래다.
                     *
                     * 손 뗄 때([MotionEvent.ACTION_UP])와 **같은 조임**을 쓴다.
                     */
                    // 🧭 여백은 **레이어 안** 좌표, 저장은 **화면** 좌표 — 그래서 더한다.
                    val org = layerOriginOnScreen()
                    m.x = clampMemoX(lp.leftMargin + org[0], memoLayer.width
                        .takeIf { it > 0 } ?: resources.displayMetrics.widthPixels,
                        memoNeedPx(tv, m))
                    m.y = clampMemoY(lp.topMargin + org[1], resources.displayMetrics.heightPixels)
                    // 🧭 되돌릴 때는 다시 **뺀다** — 여백은 레이어 안 좌표라야 한다
                    lp.leftMargin = m.x - org[0]; lp.topMargin = m.y - org[1]; v.layoutParams = lp
                    true
                }
                else -> false
            }
        }
    }

    // ---------- 메모 편집 (폰트 선택 + 실시간 미리보기) ----------
    private fun editMemo(m: Memo) {
        shotDecorAnchor = null   // 📸 이 창의 것으로 다시 잡는다
        val origText = m.text
        val origSize = m.textSize
        val origAlpha = m.bgAlpha
        val origTextAlpha = m.textAlpha
        val origFont = m.font
        val origColor = m.textColor
        val origOutline = m.outline
        // 꾸미기(움직임·글자 효과)도 '취소'로 되돌려야 한다 — 골라 보다 만 것이 남으면 안 된다
        val origMove = m.move
        val origFx = m.fx
        val origShape = m.shape
        val origSticker = m.sticker
        val origAlarmMode = m.alarmMode
        val origAlarmHour = m.alarmHour
        val origAlarmMinute = m.alarmMinute
        val origAlarmDaily = m.alarmDaily
        val origAlarmShown = m.alarmShown
        val origConfirmMode = m.confirmMode
        val origConfirmedAt = m.confirmedAt
        val origConfirmBlink = m.confirmBlink
        val origBlinkBefore = m.blinkBefore
        val origSoundUri = m.soundUri
        val origAlarmVibrate = m.alarmVibrate
        // 어제 고른 '내일'은 오늘이 됐다 - 표시를 정리해야 단추가 사실을 말한다
        if (m.alarmTomorrow && !m.wantsTomorrow()) m.alarmTomorrow = false
        val origAlarmTomorrow = m.alarmTomorrow

        // 🎨 One UI 다크 (2026-08-10 사용자가 시안 '가' 선택).
        //    섹션마다 '포커스 블록' 카드 하나 — 삼성 One UI 가 눈을 모으는 방식이다.
        //    카드가 곧 구분선이라, 선 없이도 어디까지가 한 덩이인지 보인다.
        val box = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.parseColor("#0D1119"))
            // 맨 아래 여백을 넉넉히 — 마지막 항목이 삭제/취소/저장 단추에 딱 붙으면
            // 손가락으로 잡기가 어렵다
            setPadding(dp(16), dp(10), dp(16), dp(16))
        }
        /*
         * 띠(슬라이더) 차림. **section() 바로 옆에 둔다** — 2026-08-15 에 글자 크기 칸을
         * 위로 옮기면서 여기가 아래에 있어 컴파일이 깨졌다(Unresolved reference).
         * 어느 카드에서든 쓰는 것이라, 쓰는 자리보다 반드시 위에 있어야 한다.
         */
        // 띠 그림: 무지개(색상 0~360)와, 검정→고른 색→하양(밝기 0~100)
        fun trackDrawable(colors: IntArray) = GradientDrawable(
            GradientDrawable.Orientation.LEFT_RIGHT, colors
        ).apply { cornerRadius = dp(8).toFloat() }

        val rainbow = IntArray(13) { Color.HSVToColor(floatArrayOf(it * 30f, 1f, 1f)) }

        // 테두리·크기·배경 조절도 색·밝기처럼 **두꺼운 띠**로 (2026-08-11 사용자:
        // "글자 크기 밝기 색상처럼 바 형태로"). 가는 줄은 눈에도 손에도 안 잡힌다.
        fun thickTrack(bar: SeekBar) {
            bar.progressDrawable = android.graphics.drawable.ColorDrawable(Color.TRANSPARENT)
            bar.background = trackDrawable(
                intArrayOf(Color.parseColor("#2A2E36"), Color.parseColor("#FFD54F"))
            )
        }
        fun thickParams() = LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT, dp(30)
        ).apply { marginEnd = dp(SCROLL_STRIP); topMargin = dp(6) }

        // 지금부터 만드는 항목이 들어갈 카드. section() 이 새 카드로 바꿔 끼운다.
        var card: LinearLayout = box
        /*
         * 🟡 **프리미엄 칸에는 금줄을 두른다** (2026-08-15 사용자:
         * *"사용하면서 숙지하게, 유료 기능 테두리에 색이나 반짝 효과로 알 수 있게.
         *   이미지처럼 프리미엄 금줄 하던가."*).
         *
         * 글씨로 '프리미엄'이라고 적어 두는 것만으로는 **읽어야 알 수 있다.**
         * 테두리 색은 읽지 않아도 눈에 들어온다 — 쓰다 보면 저절로
         * "금줄 = 나중에 값을 받는 것"이 몸에 익는다. 체험이 끝나 잠겨도 놀랄 일이 없다.
         *
         * ⚠️ **자물쇠가 아니다.** 금줄은 벽이 아니라 **표시**다 —
         *    체험 중에는 다 열려 있고, 금줄이 둘린 칸도 그냥 쓰인다
         *    (Plus 의 "자물쇠를 안 그린다" 규칙).
         */
        fun section(plus: Boolean = false) {
            card = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                background = GradientDrawable().apply {
                    cornerRadius = dp(26).toFloat()
                    setColor(Color.parseColor("#1B212F"))
                    if (plus) setStroke(dp(2), Color.parseColor("#FFD54F"))
                }
                // 첫 화면(MainActivity)의 카드와 같은 숨통 (2026-08-10 사용자:
                // "안에 작은 사각 키워서 위에처럼 맞춰") — 안 여백이 좁으면
                // 내용물이 오그라들어 보인다
                setPadding(dp(20), dp(14), dp(20), dp(20))
            }
            box.addView(card, LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { topMargin = dp(14) })
        }

        val input = EditText(this).apply {
            setText(m.text); minLines = 2; textSize = 18f
            // 어두운 카드 위라 테마 글자색에 맡기면 묻힌다 (2026-08-10 사용자: "안 보임").
            // 흰 글자를 못 박는다 — 이 창은 항상 어두운 판이다.
            setTextColor(Color.parseColor("#F2F4F8"))
            setHintTextColor(Color.parseColor("#8C95A6"))
        }
        section()
        card.addView(input)

        // 😊 이모지 한 줄 (2026-08-11 사용자: "이모티라던가… 일단은 늘려줘").
        // 이모지는 글자라서 폰의 이모지 글꼴(삼성이면 삼성 모양)로 그려진다 —
        // 파일도 권한도 필요 없다. 탭 한 번이면 커서 자리에 들어간다.
        val emojiRow = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        listOf(
            "⏰", "💊", "🛒", "✅", "❗", "🔥", "📞", "📅",
            "💰", "🏥", "🔑", "🧺", "❤️", "⭐"
        ).forEach { e ->
            emojiRow.addView(TextView(this).apply {
                text = e
                textSize = 22f
                setPadding(dp(7), dp(4), dp(7), dp(6))
                setOnClickListener {
                    val pos = input.selectionStart.coerceAtLeast(0)
                    input.text.insert(pos, e)
                }
            })
        }
        card.addView(HorizontalScrollView(this).apply {
            addView(emojiRow)
            isHorizontalScrollBarEnabled = false
        }, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply { topMargin = dp(4) })

        /*
         * 💡 **적은 말을 보고 꾸밈을 하나 권한다** (2026-08-16, 카카오 조사에서).
         *
         * 까닭과 규칙은 [Hints] 에 적어 뒀다. 여기는 **띄우고 누르면 적용**만 한다.
         *
         * ⚠️ **저 혼자 바꾸지 않는다.** 적는 대로 화면이 변하면 고장으로 읽힌다.
         *    누를 때만 바뀌고, 닫으면 이 메모에서는 다시 안 뜬다.
         * ⚠️ 스티커·메모지 줄은 **아래에서 만들어진다.** 그래서 여기서는 값만 넣고,
         *    칩 표시를 다시 칠하는 일은 [hintRepaint] 에 담아 뒀다가 나중에 채운다 —
         *    안 그러면 권한 대로 바뀌었는데 **칩은 안 골라진 것처럼 보인다.**
         */
        var hintRepaint: (() -> Unit)? = null
        var hintClosed = false
        val hintView = TextView(this).apply {
            textSize = 14.5f
            setTextColor(Color.parseColor("#FFD54F"))
            background = GradientDrawable().apply {
                cornerRadius = dp(14).toFloat()
                setColor(Color.parseColor("#2A2413"))
                setStroke(dp(1), Color.parseColor("#7A6420"))
            }
            setPadding(dp(14), dp(11), dp(14), dp(11))
            visibility = View.GONE
        }
        fun refreshHint() {
            val h = if (hintClosed) null else Hints.suggest(input.text.toString(), m)
            if (h == null) { hintView.visibility = View.GONE; return }
            hintView.visibility = View.VISIBLE
            hintView.text = "💡 " + Lang.s(this@OverlayService, h.key)
            hintView.setOnClickListener {
                if (h.shape != Memo.SHAPE_NONE) m.shape = h.shape
                if (h.sticker != Memo.STICKER_NONE) m.sticker = h.sticker
                hintClosed = true                 // 한 번 썼으면 그만 권한다
                hintView.visibility = View.GONE
                hintRepaint?.invoke()
                refreshMemoView(m)
            }
        }
        // 닫는 길 — 길게 누르면 이 메모에서는 다시 안 뜬다.
        // ⚠️ 'X' 단추를 따로 안 만든다. 배너가 두 줄이 되면 그때부터 방해물이다.
        hintView.setOnLongClickListener {
            hintClosed = true; hintView.visibility = View.GONE; true
        }
        input.addTextChangedListener(object : android.text.TextWatcher {
            override fun afterTextChanged(s: android.text.Editable?) = refreshHint()
            override fun beforeTextChanged(s: CharSequence?, a: Int, b: Int, c: Int) {}
            override fun onTextChanged(s: CharSequence?, a: Int, b: Int, c: Int) {}
        })
        card.addView(hintView, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply { topMargin = dp(8) })
        refreshHint()          // 고치는 중인 메모에도 바로 보여 준다

        // ---- 모드 (프리셋) ----
        // 아래 조절 칸들보다 **먼저** 놓는다. 대부분은 여기서 끝내고, 더 만지고 싶은 사람만
        // 아래로 내려간다. 실제 적용은 조절 칸들이 다 만들어진 뒤에 채워 넣는다.
        var applyPreset: ((Preset) -> Unit)? = null
        // 값이 바뀔 때마다 '지금 어느 모드인지' 표시를 다시 칠한다
        var repaintPresets: (() -> Unit)? = null

        section()
        card.addView(TextView(this).apply {
            text = Lang.s(this@OverlayService, "preset")
            textSize = 16f
            setPadding(0, dp(14), 0, dp(4))
        })

        val presetRow = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        val presetChips = mutableListOf<TextView>()
        presets.forEach { p ->
            val chip = TextView(this).apply {
                text = Lang.s(this@OverlayService, p.key)
                textSize = 15f
                tag = p
                setTextColor(Color.parseColor("#111111"))
                setPadding(dp(15), dp(9), dp(15), dp(9))
                setOnClickListener { applyPreset?.invoke(p) }
            }
            presetChips.add(chip)
            val lp = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { marginEnd = dp(8) }
            presetRow.addView(chip, lp)
        }
        card.addView(HorizontalScrollView(this).apply { addView(presetRow) })

        /*
         * 📦 **묶음 띠** — 지금 상태를 사실대로 한 줄로. 누르면 무엇이 들었는지 보여 준다.
         *
         * 사용자가 정리해 준 말이 이 앱이 파는 방식 전체다 (2026-08-15):
         * > *"60일 무료. 프리미엄 기능은 60일간 무료로 쓸 수 있습니다.
         * >  기본 기능도 **광고 없이 평생 무료**. **사용해 봐야 값어치를 알고 아낌없이 결제.**"*
         *
         * (⚠️ 위 인용은 그때 한 말 그대로다. **지금은 체험이 30일**이고
         *  *"광고 없음"* 도 2026-08-17 에 뺐다 — 인용은 기록이라 고치지 않는다)
         *
         * 그래서 이 띠는 **파는 자리가 아니라 알리는 자리**다. 체험 동안은 잠긴 것이
         * 하나도 없어서, 안 알려 주면 프리미엄이 있는 줄도 모른 채 한 달이 지나간다.
         * 그러면 잠기는 날이 곧 배신감이 된다.
         * ⚠️ 겁주지 않는다 — "곧 잠깁니다" 같은 말을 안 쓴다. 남은 날만 적는다.
         */
        card.addView(TextView(this).apply {
            plusBanner = this
            /*
             * 📏 **한 줄에 들어가야 한다** (2026-08-18 사용자: *"길어"*).
             *    그전에는 네 토막이라 두 줄로 넘어갔다. 이제 두 토막이다:
             *    `체험 30일 남음 · 모든 기능 ₩1,000 →`
             *
             * 💰 값은 **플레이가 준 것**을 쓴다 — 손으로 적으면 14개 언어를 쓰는 앱이
             *    일본 손님에게도 원화를 보여 준다([Billing.priceText] · [PlusActivity] 와 같은 규칙).
             */
            /*
             * 📏 **줄바꿈을 우리가 정한다** (2026-08-18 사용자: *"길어"*).
             *
             * 그전에는 네 토막을 한 줄에 이어 붙여 놓고 안드로이드가 알아서 접게
             * 뒀다. 그러면 **문장 한가운데가 갈려** 깨져 보인다("… 값 / 보기 →").
             * 이제 `\n` 을 우리가 넣어 **두 줄을 짜 둔다** — 어디서 갈릴지 우리가 안다.
             *
             * 문구는 사용자가 직접 적어 준 그대로다:
             *   `체험 30일 남음 · 기본 기능 무료`
             *   `전 기능 평생 ₩1,000`
             *
             * 💰 값은 **플레이가 준 것**을 쓴다 — 손으로 적으면 14개 언어를 쓰는 앱이
             *    일본 손님에게도 원화를 보여 준다([plusPriceLine]).
             */
            /*
             * 🔠 **둘째 줄만 키운다** (2026-08-18 사용자: *"결제라는 문구만 키워"*).
             *
             * 두 줄은 하는 일이 다르다:
             *   첫 줄 `체험 30일 남음 · 기본 기능 무료` — **알리는 줄**
             *   둘째 줄 `전 기능 평생 ₩1,000`          — **누르게 하는 줄**
             *
             * 같은 크기로 두면 둘 다 안내문으로 읽혀 지나친다. 2026-08-15 에
             * 사용자가 *"소비자가 알기 어렵게 해 놨어"* 라고 한 것과 같은 문제다.
             * 값이 적힌 줄이 커야 눈이 거기서 멈춘다.
             */
            text = plusBannerText()
            textSize = 14f
            setTextColor(Color.parseColor("#FFE082"))
            setPadding(dp(16), dp(13), dp(16), dp(13))
            background = GradientDrawable().apply {
                cornerRadius = dp(14).toFloat()
                setColor(Color.parseColor("#2B2416"))
                // 🖱️ **누를 수 있는 것처럼 보여야 한다** (2026-08-15 사용자:
                //    "소비자가 알기 어렵게 해 놨어"). 테를 진하게 하고 여백을 키워
                //    '글줄'이 아니라 '단추'로 읽히게 한다.
                setStroke(dp(1), Color.parseColor("#8A7430"))
            }
            setOnClickListener { openPlus() }
        }, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply { topMargin = dp(14) })

        /*
         * ❌ **'한 벌로 꾸미기'(테마 팩) 는 뺐다** — 2026-08-15.
         *
         * 사용자: *"모드 / 한 벌 꾸미기 빼. 큰 특징이 없어. 자기가 다 꾸미게 해.
         * 겹치고 헷갈려."*
         *
         * 맞는 지적이다. 바로 위에 **모드**(큰글씨·형광·파스텔)가 이미 있었고,
         * 그것도 "한 번 눌러 여러 칸이 한꺼번에 바뀌는" 것이다. 같은 일을 하는 줄이
         * 두 개 겹쳐 있으니 **무엇을 누른 건지 알 수 없게** 된다 —
         * 아래 꾸미기 네 줄의 칩 테두리가 한 벌 때문에 저 혼자 움직이기도 했다.
         *
         * 그래서 **한 벌을 없애고, 고르는 것은 사람에게 다 돌려줬다.**
         * 대신 고를 것을 크게 늘렸다 (모양 5→10 · 스티커 5→10) —
         * 미리 짜 준 일곱 벌보다 **직접 섞어 만드는 쪽**이 경우의 수가 비교가 안 된다.
         *
         * ⚠️ 되살리고 싶어지면 먼저 이 문단을 읽을 것. 뺀 이유는 '만들기 귀찮아서'가
         *    아니라 **모드와 겹쳐서**다. 모드를 먼저 없애지 않는 한 같은 문제가 돌아온다.
         */

        // ---- 폰트 선택 줄 ----
        val fontLabel = TextView(this).apply {
            // 💳 **프리미엄이라고 미리 적어 둔다** (2026-08-13 사용자: "유료가 어떤 건지
            //    확실히 선을 그어서 보여 주고"). 체험이 끝난 뒤에 처음 알면 그게 배신감이지만,
            //    첫날부터 알고 있으면 그냥 정보다.
            //    ⚠️ 자물쇠는 안 쓴다 — 자물쇠는 벽을 그리는 그림이다 (Plus 의 파는 방식 규칙).
            text = Lang.s(this@OverlayService, "font") + plusTag()
            textSize = 16f
            setPadding(0, dp(14), 0, dp(4))
        }
        section(plus = true)
        card.addView(fontLabel)

        /*
         * 🔤 **글꼴 고르는 자리 — 2026-08-13 크게 손봤다** (사용자: "폰트 기능 업그레이드
         * 신경써줘"). 글꼴이 프리미엄이 되었으니 값어치를 해야 한다. 셋을 고쳤다:
         *
         * ① **갈래로 묶는다.** 26개를 한 줄에 늘어놓으면 아무도 끝까지 안 민다.
         *    차분한 것 → 손글씨 → 굵은 것 → 개성 순으로, 갈래마다 줄을 나눈다.
         * ② **미리보기를 내 메모 글로 한다.** "Aa"로는 한글이 어떻게 보이는지 알 수 없다.
         *    지금 쓰고 있는 글의 앞부분을 그 글꼴로 보여 준다 — 그게 진짜 미리보기다.
         * ③ **안 온 글꼴을 알려 준다.** 이게 2026-08-10 "글꼴도 안 보이는데" 의 뿌리다 —
         *    글꼴이 아직 안 왔으면 조용히 시스템 글꼴로 그려지는데, 사용자 눈에는
         *    **"눌러도 안 바뀐다"** 로 보인다. 이제 흐리게 + "받는 중" 이라고 적어 준다.
         */
        val fontButtons = mutableListOf<TextView>()

        fun refreshFontSelection(selectedKey: String) {
            fontButtons.forEach { btn ->
                val key = btn.tag as String
                val on = key == selectedKey
                btn.setBackgroundColor(
                    if (on) Color.parseColor("#FFD54F") else Color.parseColor("#2A2E36")
                )
                btn.setTextColor(
                    if (on) Color.parseColor("#111111") else Color.parseColor("#CCCCCC")
                )
                // 아직 안 온 글꼴은 흐리게 — 고장이 아니라 기다리는 중이라는 표시다
                btn.alpha = if (Fonts.isReady(key)) 1f else 0.5f
            }
        }

        // 미리보기 글: 내가 쓰고 있는 글의 앞부분. 빈 메모면 한글·영문이 다 보이는 표본.
        val sample = m.text.trim().take(6).ifEmpty { "가나다 Aa" }

        Fonts.Group.entries.forEach { group ->
            val inGroup = fontOptions.filter { it.group == group }
            if (inGroup.isEmpty()) return@forEach

            card.addView(TextView(this).apply {
                text = Lang.s(this@OverlayService, "font_group_" + group.name.lowercase())
                textSize = 12.5f
                setTextColor(Color.parseColor("#9AA3B5"))
                setPadding(0, dp(10), 0, dp(4))
            })

            val row = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
            inGroup.forEach { face ->
                val key = face.key
                val btn = TextView(this).apply {
                    // 미리보기 글 + 이름. 한국어가 아닐 때는 글꼴의 원래 이름을 보여 준다
                    // — 번역할 수 없는 고유명사다.
                    val name = if (Lang.get(this@OverlayService) == Lang.KO) face.label
                               else (face.google ?: face.label)
                    text = "$sample\n$name"
                    textSize = 17f
                    tag = key
                    typeface = resolveTypeface(key)   // 없는 글꼴이면 대체품이 그대로 보인다
                    setLineSpacing(0f, 0.95f)
                    setPadding(dp(16), dp(10), dp(16), dp(10))
                    setOnClickListener {
                        // 💳 프리미엄 글꼴. 체험 기간에는 늘 통과한다 (Plus 참고).
                        if (face.plus && !Plus.can(this@OverlayService, Plus.Feature.FONTS)) {
                            openPlus()
                            return@setOnClickListener
                        }
                        // 아직 안 온 글꼴을 고르면 **왜 안 바뀌는지** 알려 준다.
                        // 예전에는 아무 말이 없어 고장으로 보였다.
                        if (!Fonts.isReady(key)) {
                            Toast.makeText(
                                this@OverlayService, Lang.s(this@OverlayService, "font_loading"),
                                Toast.LENGTH_SHORT
                            ).show()
                        }
                        m.font = key
                        m.view?.typeface = resolveTypeface(key)
                        refreshFontSelection(key)
                        repaintPresets?.invoke()
                    }
                }
                val lp = LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT
                ).apply { marginEnd = dp(8) }
                row.addView(btn, lp)
                fontButtons.add(btn)
            }
            card.addView(HorizontalScrollView(this).apply { addView(row) })
        }
        refreshFontSelection(m.font)
        // 글꼴이 뒤늦게 도착하면 흐림을 걷어 준다 — 기다린 보람이 눈에 보여야 한다
        fontRepaint = { runCatching { refreshFontSelection(m.font) } }

        /*
         * ---- 🎨 꾸미기 네 줄 (움직임 · 글자 효과 · 메모지 모양 · 스티커) ----
         *
         * 🔀 **켬/끔 스위치** (2026-08-15 사용자: *"메모지 모양 on off.
         *    기능 중 '안 씀' 있으면 온 오프"*).
         *
         * 예전에는 '안 씀'이 고르는 칩 하나로 끼어 있었다. 그런데 '안 씀'은
         * **다른 것들과 같은 층이 아니다** — 살랑·숨쉬기·반짝은 "무엇을"이고,
         * 안 씀은 "쓰냐 마냐"다. 층이 다른 것을 한 줄에 늘어놓으면
         * **끄려고 칩을 뒤지게** 된다. 스위치로 갈라 두면 끄는 길이 언제나 같은 자리다.
         *
         * 껐다 켜면 **직전에 고른 것으로 돌아온다** — 껐다고 고른 것까지 잊으면
         * 다시 고르는 수고가 생긴다.
         */
        /**
         * @param iconOf 값 → 그림 자원 번호(없으면 0). 주면 칩에 **글씨 대신 그림**을 얹는다.
         *   2026-08-16 사용자: *"스티커에도 고르려면 글씨보다 이미지 띄워 주는 게 좋겠어."*
         *   맞는 말이다 — 스티커는 **이름이 아니라 생김새로 고르는 것**인데
         *   '하트·별·반짝' 이라고 글씨만 적어 두면 고르기 전에는 무엇이 나올지 알 수 없다.
         *   (모양·움직임·효과는 그림 파일이 없으니 지금처럼 글씨로 둔다)
         */
        fun decorRow(
            titleKey: String,
            descKey: String,
            options: List<Pair<Int, String>>,   // (값, Lang 키). '안 씀'은 여기 없다
            noneValue: Int,
            get: () -> Int,
            set: (Int) -> Unit,
            iconOf: ((Int) -> Int)? = null
        ): (Int) -> Unit {
            section(plus = true)
            val head = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER_VERTICAL
            }
            head.addView(TextView(this).apply {
                text = Lang.s(this@OverlayService, titleKey) + plusTag()
                textSize = 16f
                // 📸 촬영이 굴러올 기준점 — 꾸미기 첫 칸(움직임) 하나면 된다
                if (shotDecorAnchor == null) shotDecorAnchor = this
            }, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
            val sw = TextView(this).apply {
                textSize = 14f
                setPadding(dp(16), dp(7), dp(16), dp(7))
            }
            head.addView(sw)
            card.addView(head, LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { topMargin = dp(16); bottomMargin = dp(2) })

            card.addView(TextView(this).apply {
                text = Lang.s(this@OverlayService, descKey)
                textSize = 12.5f
                setTextColor(Color.parseColor("#9AA3B5"))
                setPadding(0, 0, 0, dp(6))
            })

            val row = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
            val btns = mutableListOf<View>()
            // 껐을 때도 기억해 둔다 — 다시 켜면 이걸로 돌아온다
            var last = get().takeIf { it != noneValue } ?: options.first().first

            fun paint(sel: Int) {
                val on = sel != noneValue
                sw.text = Lang.s(this@OverlayService, if (on) "sw_on" else "sw_off")
                sw.background = GradientDrawable().apply {
                    cornerRadius = dp(20).toFloat()
                    setColor(Color.parseColor(if (on) "#FFD54F" else "#2A2E36"))
                }
                sw.setTextColor(Color.parseColor(if (on) "#111111" else "#8A93A5"))
                btns.forEach { b ->
                    val picked = on && (b.tag as Int) == sel
                    b.background = GradientDrawable().apply {
                        cornerRadius = dp(20).toFloat()
                        setColor(Color.parseColor(if (picked) "#FFD54F" else "#2A2E36"))
                    }
                    // 그림 칩에는 글자가 없다 — 있을 때만 색을 바꾼다
                    (b as? TextView)?.setTextColor(
                        Color.parseColor(if (picked) "#111111" else "#CCCCCC"))
                    // 꺼져 있으면 칩을 흐리게 — 지금 안 쓰고 있다는 것이 보여야 한다
                    b.alpha = if (on) 1f else 0.45f
                }
            }

            // 프리미엄 검사는 한 곳에서. 통과하면 true.
            fun gate(): Boolean {
                if (Plus.can(this@OverlayService, Plus.Feature.DECORATE)) return true
                openPlus()
                return false
            }

            fun choose(v: Int) {
                set(v)
                if (v != noneValue) last = v
                paint(v)
                refreshMemoView(m)
            }

            sw.setOnClickListener {
                if (get() != noneValue) choose(noneValue)     // 끄는 것은 언제나 무료다
                else if (gate()) choose(last)
            }

            options.forEach { (kind, key) ->
                val res = iconOf?.invoke(kind) ?: 0
                val b: View = if (res != 0) ImageView(this).apply {
                    setImageResource(res)
                    tag = kind
                    // 이름은 **읽어 주는 기능(TalkBack)** 을 위해 남긴다 —
                    // 눈으로는 그림으로 고르고, 소리로는 이름으로 고른다
                    contentDescription = Lang.s(this@OverlayService, key)
                    setPadding(dp(3), dp(3), dp(3), dp(3))
                    scaleType = ImageView.ScaleType.FIT_CENTER
                    setOnClickListener { if (gate()) choose(kind) }
                } else TextView(this).apply {
                    text = Lang.s(this@OverlayService, key)
                    textSize = 15f
                    tag = kind
                    setPadding(dp(15), dp(9), dp(15), dp(9))
                    // 꺼져 있어도 칩을 누르면 켜지면서 그것이 골라진다 — 두 번 안 누르게
                    setOnClickListener { if (gate()) choose(kind) }
                }
                /*
                 * 🚨 **크기는 반드시 여기서 정한다** (2026-08-16 에 사용자: *"너무커 반으로 줄여"*).
                 *
                 * 그림 칩이 화면 폭의 3분의 1만큼 커져 있었다. 까닭은 위 apply 안에서
                 * `layoutParams = ...` 로 크기를 정해 놨는데 **이 addView 가 그걸 덮어썼기**
                 * 때문이다 — addView(view, params) 는 뷰가 갖고 있던 params 를 버린다.
                 * 그래서 WRAP_CONTENT 가 되고, 그림은 `drawable-nodpi` 라 화면 밀도와
                 * 상관없이 **원본 256px 그대로** 펼쳐졌다.
                 *
                 * ⚠️ 크기를 정하는 자리를 둘로 나누지 말 것. 하나는 조용히 무시된다.
                 */
                row.addView(b, LinearLayout.LayoutParams(
                    if (res != 0) STICKER_CHIP else LinearLayout.LayoutParams.WRAP_CONTENT,
                    if (res != 0) STICKER_CHIP else LinearLayout.LayoutParams.WRAP_CONTENT
                ).apply { marginEnd = dp(8) })
                btns.add(b)
            }
            paint(get())
            card.addView(HorizontalScrollView(this).apply { addView(row) })
            return { v -> paint(v) }
        }

        // ✨ 움직임 — 꾸미기이면서 '눈에 띄게 하는 힘'. 글꼴 바로 아래 둔다
        // ⚠️ 고를 것의 목록은 **Memo 한 곳에만** 적혀 있다. 여기에 또 적으면
        //    파는 화면(Plus)의 개수와 언젠가 어긋난다 — 그 화면이 거짓말을 하게 된다.
        decorRow("move", "move_desc", Memo.MOVES, Memo.MOVE_NONE, { m.move }, { m.move = it })
        /*
         * 🌫️ **움직이면 글자가 조금 흐려 보인다 — 미리 말해 둔다** (2026-08-18 사용자:
         *    *"기능상 약간의 흐려짐 있다는 안내문"*).
         *
         * 까닭: 살랑은 뷰를 **돌리고**(±3°) 숨쉬기는 **키운다**(4%). 돌리거나 키운
         * 그림은 화소가 격자에 딱 안 맞아 안드로이드가 **가장자리를 섞어서** 그린다
         * (안티에일리어싱). 그래서 가만히 있을 때보다 글자 획이 아주 조금 부드러워진다.
         *
         * ⚠️ **우리가 고칠 수 있는 것이 아니다.** 돌린 글자를 또렷하게 그리는 방법은
         *    안드로이드가 주지 않는다. 선명도 안내문([pass_alpha_note])과 같은 성격이라
         *    같은 자리·같은 모양으로 적는다 — **못 고치는 것은 숨기지 말고 말한다.**
         *    모르고 보면 "글꼴이 깨졌나" 싶지만, 알고 보면 값을 치르고 얻는 것이 된다.
         */
        card.addView(TextView(this).apply {
            text = Lang.s(this@OverlayService, "move_note")
            textSize = 12.5f
            setTextColor(Color.parseColor("#7C8598"))
            setPadding(0, dp(6), 0, 0)
            setLineSpacing(dp(2).toFloat(), 1f)
        })

        // ✒️ 글자 효과 — 테두리는 그대로 두고 멋만 더한다
        // ❌ 그림자는 뺐다 (2026-08-15) — 배경 진하기와 하는 일이 겹쳤다.
        //    그 자리에 **무지개**를 넣었다. 색만 건드리니 어느 슬라이더와도 안 겹친다.
        decorRow("fx", "fx_desc", Memo.FXS, Memo.FX_NONE, { m.fx }, { m.fx = it })

        /*
         * 🗒️ 메모지 모양 — 꾸미기 중 체감이 가장 크다.
         *    종이 색은 사람이 안 고른다 (글자 색을 보고 자동으로 정한다).
         *
         * 🖼️ **뒤의 다섯은 네모 종이가 아니다** (2026-08-15 사용자:
         *    *"네모 칸에 구애받지 말고, 도형·패턴, 테두리만 둘러도 여러 개 만들 수 있겠어"*).
         *    알약 · 테만 · 점선 테 · 물결 · 밑줄. 이 중 셋은 **속을 아예 안 칠한다** —
         *    뒤가 100% 다 보이니 이 앱의 '통과'와 가장 잘 맞는 모양이기도 하다.
         */
        val paintShape = decorRow("shape", "shape_desc", Memo.SHAPES, Memo.SHAPE_NONE,
            { m.shape }, { m.shape = it })

        // ⭐ 스티커 — 전부 우리가 Path 로 직접 그렸다 (남의 이모티콘은 저작권 문제)
        //    뒤의 다섯은 2026-08-15 에 늘린 것 (사용자: "하트나 고양이 발자국, 별 이런 거")
        val paintSticker = decorRow("sticker", "sticker_desc", Memo.STICKERS, Memo.STICKER_NONE,
            { m.sticker }, { m.sticker = it },
            iconOf = { Stickers.drawableOf(it) })

        /*
         * 💡 이제야 두 줄이 다 만들어졌다 — 권함 배너가 부를 손을 여기서 채운다.
         *
         * ⚠️ 이 줄이 없으면 **권한 대로 바뀌었는데 칩은 안 골라진 것처럼 보인다.**
         *    값은 맞고 화면만 틀린, 사람이 "고장 났네" 하고 되돌리게 만드는 종류다.
         */
        hintRepaint = { paintShape(m.shape); paintSticker(m.sticker) }

        // ---- 글자 색 ----
        // 배경이 투명하다는 건 '무엇 위에 놓일지 모른다'는 뜻이다.
        // 색을 못 고르면 흰 배경 앱 위에서 노란 글씨가 사라진다.
        section()
        card.addView(TextView(this).apply {
            text = Lang.s(this@OverlayService, "text_color")
            textSize = 16f
            setPadding(0, dp(16), 0, dp(4))
        })

        val colorRow = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        val colorButtons = mutableListOf<TextView>()

        fun refreshColorSelection(selected: Int) {
            colorButtons.forEach { btn ->
                val c = btn.tag as Int
                btn.background = GradientDrawable().apply {
                    shape = GradientDrawable.OVAL
                    setColor(c)
                    // 고른 색은 테를 굵게 해서 티가 나게 한다
                    setStroke(dp(if (c == selected) 4 else 1), Color.parseColor("#EEEEEE"))
                }
            }
        }

        // 슬라이더로 색을 맞추면 슬라이더가 다시 자기 자신을 부르게 된다. 그걸 막는 빗장.
        var syncingColor = false
        // 아래에서 만들 색·밝기 슬라이더. 견본을 눌렀을 때 같이 움직여야 한다.
        var hueBar: SeekBar? = null
        var lightBar: SeekBar? = null
        var paintLightTrack: (() -> Unit)? = null

        fun setColor(c: Int, moveBars: Boolean) {
            m.textColor = c
            refreshMemoView(m)              // 화면의 진짜 메모로 바로 미리보기
            refreshColorSelection(c)
            repaintPresets?.invoke()
            if (moveBars && hueBar != null && lightBar != null) {
                syncingColor = true
                val (h, l) = hueLightOf(c)
                hueBar?.progress = h
                lightBar?.progress = l
                paintLightTrack?.invoke()
                syncingColor = false
            }
        }

        textColors.forEach { c ->
            val btn = TextView(this).apply {
                tag = c
                setOnClickListener { setColor(c, moveBars = true) }
            }
            val lp = LinearLayout.LayoutParams(dp(38), dp(38)).apply { marginEnd = dp(10) }
            colorRow.addView(btn, lp)
            colorButtons.add(btn)
        }
        refreshColorSelection(m.textColor)
        card.addView(HorizontalScrollView(this).apply { addView(colorRow) })

        // ---- 색 직접 맞추기 — 무지개 띠 + 밝기 ----
        // 견본 7개로는 결국 "내 배경에 맞는 색이 없다"가 된다.
        // 배경이 무엇일지 모르는 앱이라 색은 사용자가 끝까지 맞출 수 있어야 한다.
        // R·G·B 세 줄은 숫자를 아는 사람의 도구였다 — 2026-08-10 사용자가 '나' 안
        // (무지개에서 색을 고르고, 밝기로 어둡게/밝게)으로 바꾸라 했다.
        card.addView(TextView(this).apply {
            text = Lang.s(this@OverlayService, "custom_color")
            textSize = 14f
            setPadding(0, dp(14), 0, dp(2))
        })

        fun colorSlider(label: String, maxValue: Int, startValue: Int): SeekBar {
            val row = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER_VERTICAL
                setPadding(0, dp(6), 0, 0)
            }
            row.addView(TextView(this).apply {
                text = label
                textSize = 14f
                setTextColor(Color.parseColor("#CCCCCC"))
                width = dp(46)
            })
            val bar = SeekBar(this).apply {
                keepDragInScroll()
                max = maxValue
                progress = startValue
                // 띠 자체가 눈금이다 — 채워지는 줄은 지우고 손잡이만 남긴다
                progressDrawable = android.graphics.drawable.ColorDrawable(Color.TRANSPARENT)
            }
            row.addView(
                bar,
                LinearLayout.LayoutParams(0, dp(30), 1f)
                    .apply { marginEnd = dp(SCROLL_STRIP) }
            )
            card.addView(row)
            return bar
        }

        val (startHue, startLight) = hueLightOf(m.textColor)
        val hBar = colorSlider(Lang.s(this, "hue"), 360, startHue)
        val lBar = colorSlider(Lang.s(this, "brightness"), 100, startLight)
        hBar.background = trackDrawable(rainbow)
        hueBar = hBar
        lightBar = lBar
        paintLightTrack = {
            // 밝기 띠는 '지금 고른 색'을 가운데 둔다 — 무지개를 움직이면 같이 물든다
            val mid = Color.HSVToColor(floatArrayOf(hBar.progress.toFloat(), 1f, 1f))
            lBar.background = trackDrawable(intArrayOf(Color.BLACK, mid, Color.WHITE))
        }
        paintLightTrack?.invoke()

        val onCustomColor = object : SeekBar.OnSeekBarChangeListener {
            override fun onProgressChanged(s: SeekBar?, v: Int, u: Boolean) {
                if (syncingColor) return
                if (s === hBar) paintLightTrack?.invoke()
                setColor(
                    hueLightColor(hBar.progress, lBar.progress),
                    moveBars = false    // 자기 자신을 다시 움직이지 않게
                )
            }

            override fun onStartTrackingTouch(s: SeekBar?) {}
            override fun onStopTrackingTouch(s: SeekBar?) {}
        }
        hBar.setOnSeekBarChangeListener(onCustomColor)
        lBar.setOnSeekBarChangeListener(onCustomColor)

        // ---- 글자 테두리 (가독성) ----
        val outlineLabel = TextView(this).apply {
            text = "${Lang.s(this@OverlayService, "outline")}: ${m.outline}"
            textSize = 16f
            setPadding(0, dp(16), 0, 0)
        }
        val outlineBar = SeekBar(this).apply {
            keepDragInScroll()
            max = 14
            progress = m.outline
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                override fun onProgressChanged(s: SeekBar?, v: Int, u: Boolean) {
                    outlineLabel.text = "${Lang.s(this@OverlayService, "outline")}: $v"
                    m.outline = v
                    refreshMemoView(m)
                    repaintPresets?.invoke()
                }

                override fun onStartTrackingTouch(s: SeekBar?) {}
                override fun onStopTrackingTouch(s: SeekBar?) {}
            })
        }
        thickTrack(outlineBar)
        card.addView(outlineLabel); card.addView(outlineBar, thickParams())

        // ---- 글자 크기 ----
        // 🔙 2026-08-15 에 잠깐 꾸미기 카드 사이로 올렸다가 **되돌렸다** (사용자):
        //    *"60일간 전부 무료로 써 볼 수 있으니, 글씨 크기는 다시 거기에 맞는
        //    자리로 가도 된다."* 맞는 말이다 — 잠긴 것이 하나도 없는데 크기를
        //    미끼로 쓸 이유가 없다. **크기는 테두리·바탕과 한 묶음**이 자연스럽다
        //    (셋 다 '읽히느냐'를 다루는 칸이다).
        val sizeLabel = TextView(this).apply {
            text = "${Lang.s(this@OverlayService, "text_size")}: ${m.textSize.toInt()}"
            textSize = 16f
            setPadding(0, dp(16), 0, 0)
        }
        val sizeBar = SeekBar(this).apply {
            keepDragInScroll()
            max = SIZE_MAX - SIZE_MIN
            progress = (m.textSize.toInt() - SIZE_MIN).coerceIn(0, max)
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                override fun onProgressChanged(s: SeekBar?, v: Int, u: Boolean) {
                    val newSize = (v + SIZE_MIN).toFloat()
                    sizeLabel.text = "${Lang.s(this@OverlayService, "text_size")}: ${newSize.toInt()}"
                    m.textSize = newSize
                    // 🗒️ 크기가 바뀌면 스티커 크기·왼쪽 여백도 같이 바뀐다 —
                    //    textSize 만 바꾸면 스티커가 글자를 덮는다. 통째로 다시 그린다.
                    refreshMemoView(m)
                    repaintPresets?.invoke()
                }

                override fun onStartTrackingTouch(s: SeekBar?) {}
                override fun onStopTrackingTouch(s: SeekBar?) {}
            })
        }

        // ---- 배경 진하기 ----
        // 🎚️ 0 에서 무슨 일이 나는지 이름에 적어 준다 — 안 적으면 끝까지 내려 볼
        //    생각을 못 한다 (사용자 지시: "0은 테두리만 나오게").
        fun alphaText(v: Int): String {
            val base = "${Lang.s(this@OverlayService, "bg_alpha")}: $v"
            return if (v == 0 && m.shape != Memo.SHAPE_NONE)
                "$base  (${Lang.s(this@OverlayService, "bg_alpha_line")})" else base
        }
        val alphaLabel = TextView(this).apply {
            text = alphaText(m.bgAlpha)
            textSize = 16f
            setPadding(0, dp(14), 0, 0)
        }
        val alphaBar = SeekBar(this).apply {
            keepDragInScroll()
            max = ALPHA_MAX; progress = m.bgAlpha
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                override fun onProgressChanged(s: SeekBar?, v: Int, u: Boolean) {
                    alphaLabel.text = alphaText(v)
                    m.bgAlpha = v
                    // 🗒️ 모양을 고른 메모는 바탕이 memoBg 가 아니라 종이(MemoShape)다 —
                    //    여기서 memoBg 로 덮으면 고른 모양이 사라진다. applyLook 을 탄다.
                    refreshMemoView(m)
                    repaintPresets?.invoke()
                }

                override fun onStartTrackingTouch(s: SeekBar?) {}
                override fun onStopTrackingTouch(s: SeekBar?) {}
            })
        }

        // ---- ✍️ 글자 진하기 ----
        // 2026-08-16 사용자: *"글씨도 투명도 조절해서 쓸 수는 없나."*
        // ⚠️ **옅게만 된다.** 100 이 이미 끝이다 — 통과 모드 창의 알파(0.78)가 위에서
        //    한 번 더 곱해지는데 그건 안드로이드 12 의 터치 통과 규칙이라 못 올린다.
        //    바로 아래 [Memo.textAlpha] 설명에 왜 그런지 적어 뒀다.
        val textAlphaLabel = TextView(this).apply {
            text = "${Lang.s(this@OverlayService, "text_alpha")}: ${m.textAlpha}"
            textSize = 16f
            setPadding(0, dp(14), 0, 0)
        }
        val textAlphaBar = SeekBar(this).apply {
            keepDragInScroll()
            // 슬라이더는 0 부터 세므로 **바닥값만큼 밀어서** 쓴다. 이러면 손잡이를
            // 끝까지 내려도 글자가 사라지지 않는다 (사라지면 되돌릴 길이 안 보인다).
            max = Memo.TEXT_ALPHA_MAX - Memo.TEXT_ALPHA_MIN
            progress = (m.textAlpha - Memo.TEXT_ALPHA_MIN).coerceIn(0, max)
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                override fun onProgressChanged(s: SeekBar?, v: Int, u: Boolean) {
                    val pct = v + Memo.TEXT_ALPHA_MIN
                    textAlphaLabel.text =
                        "${Lang.s(this@OverlayService, "text_alpha")}: $pct"
                    m.textAlpha = pct
                    refreshMemoView(m)
                }

                override fun onStartTrackingTouch(s: SeekBar?) {}
                override fun onStopTrackingTouch(s: SeekBar?) {}
            })
        }

        // ---- 🎚️ 통과 모드 선명도 (메모 **전체**에 적용) ----
        // 2026-08-16 사용자: "반투명 포기하고 직접 조절하게 만들 수 있나."
        // ⚠️ 이 칸만 **메모 하나가 아니라 전체**를 바꾼다. 이름에 그렇게 적어 둔다 —
        //    안 적으면 이 메모만 바뀌는 줄 알고 다른 메모까지 바뀐 것을 고장으로 읽는다.
        /*
         * 🗑️ 80% 를 넘기면 뜨던 경고를 **뺐다** (2026-08-16 사용자:
         *    *"눌리는 건 문제없어. 선명도 높여서 안 보이는 건 소비자 선택이니
         *    밑에 문구 '안 눌린다'는 빼."*).
         *
         *    막히는 자리는 **메모 글씨가 덮은 네모뿐**이고 나머지 화면은 그대로 눌린다.
         *    그 정도를 경고로 띄우면 아무도 슬라이더를 못 올린다.
         *
         *    ⚠️ [SAFE_ALPHA] 자체는 **그대로 살아 있다** — 80% 를 넘으면 메모마다
         *       딱 맞는 창을 주어 막히는 자리를 최소로 줄인다. 없어진 것은 문구뿐이다.
         */
        fun passText(v: Int): String =
            "${Lang.s(this@OverlayService, "pass_alpha")}: $v%"
        val passLabel = TextView(this).apply {
            text = passText((passAlpha() * 100).toInt())
            textSize = 16f
            setPadding(0, dp(14), 0, 0)
        }
        val passBar = SeekBar(this).apply {
            keepDragInScroll()
            max = 100 - PASS_ALPHA_MIN
            progress = ((passAlpha() * 100).toInt() - PASS_ALPHA_MIN).coerceIn(0, max)
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                override fun onProgressChanged(s: SeekBar?, v: Int, u: Boolean) {
                    val pct = v + PASS_ALPHA_MIN
                    passLabel.text = passText(pct)
                    getSharedPreferences("settings", MODE_PRIVATE)
                        .edit().putInt("pass_alpha", pct).apply()
                    // 통과 모드 창은 **다시 만들어야** 알파가 먹는다 (창 속성이라서).
                    // 편집 모드에서는 지금 눈에 안 보이지만, 통과로 넘어가면 바로 적용된다.
                    if (!editMode) rebuildPassViews()
                }

                override fun onStartTrackingTouch(s: SeekBar?) {}
                override fun onStopTrackingTouch(s: SeekBar?) {}
            })
        }

        section()
        thickTrack(sizeBar); thickTrack(alphaBar); thickTrack(textAlphaBar); thickTrack(passBar)
        card.addView(sizeLabel); card.addView(sizeBar, thickParams())
        card.addView(alphaLabel); card.addView(alphaBar, thickParams())
        card.addView(textAlphaLabel); card.addView(textAlphaBar, thickParams())
        card.addView(passLabel); card.addView(passBar, thickParams())
        /*
         * 🔒 선명도 슬라이더 **아래**에 까닭을 한 줄 (2026-08-17).
         *
         * 이 값은 더 손볼 것이 없다 — 0.8 은 안드로이드가 정한 선이고 우리가 못 넘는다.
         * 그러면 남는 일은 **왜 그런지 알려 주는 것**뿐이다. 모르면 "왜 더 안 진해지지,
         * 앱이 부실하네"가 된다. 알면 그냥 사실이 된다.
         *
         * ⚠️ 늘 떠 있게 둔다. 넘긴 뒤에 뜨면 그건 경고가 되고, 경고는 하루 전에 뺐다.
         */
        card.addView(TextView(this).apply {
            text = Lang.s(this@OverlayService, "pass_alpha_note")
            textSize = 12.5f
            setTextColor(Color.parseColor("#7C8598"))
            setPadding(0, dp(6), 0, 0)
            setLineSpacing(dp(2).toFloat(), 1f)
        })

        // 확인·알람 카드는 녹음 바로 위에 둔다 (2026-08-11 사용자: "알람 확인 위치를 녹음 위로")
        // ---- ✅ 확인 받기 (가스불·문단속) ----
        // 사용자가 잡아 준 정체에서 나온 것: "가스불 켰는지 에어컨 껐는지".
        // 이건 '알려 줄 일'이 아니라 **'확인해 준 일'** 이다.
        section(plus = true)
        card.addView(TextView(this).apply {
            text = Lang.s(this@OverlayService, "confirm")
            textSize = 16f
            setPadding(0, dp(16), 0, dp(4))
        })
        val confirmHint = TextView(this).apply {
            text = Lang.s(this@OverlayService, "confirm_hint")
            textSize = 13f
            setTextColor(Color.parseColor("#777777"))
            setPadding(0, dp(6), 0, 0)
        }
        val confirmModes = listOf(
            Memo.CONFIRM_OFF to "confirm_off",
            Memo.CONFIRM_ONCE to "confirm_once",
            Memo.CONFIRM_DAILY to "confirm_daily"
        )
        val confirmRow = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        val confirmChips = mutableListOf<TextView>()
        var repaintConfirm: (() -> Unit)? = null
        repaintConfirm = {
            confirmChips.forEach { c ->
                val on = (c.tag as Int) == m.confirmMode
                c.background = GradientDrawable().apply {
                    cornerRadius = dp(20).toFloat()
                    setColor(Color.parseColor(if (on) "#FFCB4D" else "#2A2E36"))
                }
                c.setTextColor(Color.parseColor(if (on) "#111111" else "#CCCCCC"))
            }
            confirmHint.visibility =
                if (m.confirmMode == Memo.CONFIRM_OFF) View.GONE else View.VISIBLE
        }
        confirmModes.forEach { (mode, key) ->
            val chip = TextView(this).apply {
                text = Lang.s(this@OverlayService, key)
                textSize = 15f
                tag = mode
                setPadding(dp(15), dp(9), dp(15), dp(9))
                setOnClickListener {
                    // 🔒 확인 메모는 플러스. 끄는 것(OFF)은 언제나 되어야 한다 —
                    //    산 적 없는 사람이 켜 놓은 걸 못 끄면 갇힌다.
                    if (mode != Memo.CONFIRM_OFF &&
                        !Plus.can(this@OverlayService, Plus.Feature.CONFIRM)
                    ) {
                        openPlus()
                        return@setOnClickListener
                    }
                    m.confirmMode = mode
                    // 켤 때는 '아직 확인 안 함'에서 시작해야 바로 눈에 띈다
                    if (mode != Memo.CONFIRM_OFF) m.confirmedAt = 0L
                    repaintConfirm?.invoke()
                }
            }
            confirmChips.add(chip)
            confirmRow.addView(chip, LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { marginEnd = dp(8) })
        }
        // 깜박일지 고르는 칩. '안 씀'일 때는 볼 이유가 없어 같이 숨는다.
        val blinkChip = TextView(this).apply {
            textSize = 15f
            setPadding(dp(15), dp(9), dp(15), dp(9))
        }
        fun paintBlink() {
            // 점멸도 프리미엄이다 (2026-08-13). 칩은 좁아서 꼬리표를 앞이 아니라
            // 켬/끔 뒤에 붙인다 — 줄이 길어지면 잘려서 오히려 안 읽힌다.
            blinkChip.text = Lang.s(this@OverlayService, "confirm_blink") +
                "  " + Lang.s(this@OverlayService, if (m.confirmBlink) "on" else "off") +
                plusTag()
            blinkChip.background = GradientDrawable().apply {
                cornerRadius = dp(20).toFloat()
                setColor(Color.parseColor(if (m.confirmBlink) "#FFCB4D" else "#2A2E36"))
            }
            blinkChip.setTextColor(Color.parseColor(if (m.confirmBlink) "#111111" else "#CCCCCC"))
            blinkChip.visibility =
                if (m.confirmMode == Memo.CONFIRM_OFF) View.GONE else View.VISIBLE
        }
        blinkChip.setOnClickListener { m.confirmBlink = !m.confirmBlink; paintBlink() }

        // 🗑️ 여기 있던 **자리 옮김 켬/끔 칩은 2026-08-18에 뺐다** (기능 자체를 뺐다).
        //    까닭은 '확인 메모' 절 맨 위(🗑️ 자리 옮김은 뺐다)에 적어 뒀다.

        // 칩들의 손잡이(setOnClickListener)는 그대로 두고, **다시 그리는 일만 덧붙인다.**
        // 손잡이를 다시 달면 위에 써 둔 플러스 검사가 두 벌이 되어 나중에 한쪽만 고치게 된다.
        val basePaint = repaintConfirm
        repaintConfirm = { basePaint?.invoke(); paintBlink() }
        repaintConfirm?.invoke()
        card.addView(HorizontalScrollView(this).apply { addView(confirmRow) })
        card.addView(blinkChip, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.WRAP_CONTENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply { topMargin = dp(8) })
        card.addView(confirmHint)

        // ---- 알람 ----
        // 🎚️ 스위치 셋 구조 (2026-08-13 사용자 확정: "간단히 스위치로", ON/OFF 글씨판,
        //    이모지 없음). 모드 칩(안 씀/나타나기/소리)의 갈래가 '둘 다'를 못 담아
        //    갈아엎었다. **저장 칸은 그대로다**:
        //    알람 ON = alarmMode != OFF · 글씨 ON = ALARM_SHOW ·
        //    소리 ON = ALARM_SOUND 또는 (SHOW && alarmShowSound)
        section(plus = true)
        var alarmOn = m.alarmMode != Memo.ALARM_OFF
        var textOn = m.alarmMode == Memo.ALARM_SHOW
        var soundOn = m.alarmMode == Memo.ALARM_SOUND ||
                (m.alarmMode == Memo.ALARM_SHOW && m.alarmShowSound)

        fun makeSwitch(): TextView = TextView(this).apply {
            textSize = 14f
            typeface = Typeface.DEFAULT_BOLD
            setPadding(dp(14), dp(7), dp(14), dp(7))
        }
        fun paintSwitch(v: TextView, on: Boolean) {
            v.text = if (on) "ON  ●" else "●  OFF"
            v.setTextColor(Color.parseColor(if (on) "#111111" else "#8A93A5"))
            v.background = GradientDrawable().apply {
                cornerRadius = dp(17).toFloat()
                setColor(Color.parseColor(if (on) "#FFD54F" else "#2A2E36"))
            }
        }
        // 끈 구역은 **회색으로 죽는다** — 치워 버리지 않아야 '있는데 꺼져 있음'이 보인다
        fun setAliveDeep(v: View, on: Boolean) {
            v.isEnabled = on
            if (v is ViewGroup) for (i in 0 until v.childCount) setAliveDeep(v.getChildAt(i), on)
        }
        fun setAlive(v: View, on: Boolean) {
            v.alpha = if (on) 1f else 0.32f
            setAliveDeep(v, on)
        }
        val alarmSw = makeSwitch()
        val soundSw = makeSwitch()
        val textSw = makeSwitch()

        card.addView(LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(0, dp(16), 0, dp(2))
            addView(TextView(this@OverlayService).apply {
                // 알람은 통째로 프리미엄이다 (진동 포함 — 진동만 열어 두면 그걸로
                // 알람을 대신 쓸 수 있어 선이 무너진다. 2026-08-13 사용자 판단)
                text = Lang.s(this@OverlayService, "alarm") + plusTag()
                textSize = 16f
                // 📸 홍보물 촬영이 이 자리로 굴려 간다 — 편집 모드에서는 메모 층이
                //    터치를 받아 **쓸어올리기가 창에 안 닿는다**(2026-08-13에 확인).
                //    손으로 굴리는 대신 자리를 알려 주는 편이 확실하다.
                shotAlarmAnchor = this
            }, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
            addView(alarmSw)
        }, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT
        ))
        // 이름만으로는 모른다 (2026-08-11 사용자: "무슨 기능인지 알기 쉽게") —
        // 설명 한 줄을 **항상** 보여 준다. 안 쓸 때도 이게 뭔지는 알아야 켠다.
        card.addView(TextView(this).apply {
            text = Lang.s(this@OverlayService, "alarm_desc")
            textSize = 12.5f
            setTextColor(Color.parseColor("#9AA3B5"))
            setPadding(0, 0, 0, dp(8))
        })

        // 시각·반복 줄은 '안 씀'일 때 숨긴다 — 안 쓸 사람에게 보일 이유가 없다
        val alarmDetail = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(0, dp(8), 0, 0)
        }
        val alarmHint = TextView(this).apply {
            text = Lang.s(this@OverlayService, "alarm_hint")
            textSize = 12.5f
            setTextColor(Color.parseColor("#9AA3B5"))
            setPadding(0, dp(6), 0, 0)
        }

        fun timeText() = clockText(m.alarmHour, m.alarmMinute)

        val timeBtn = TextView(this).apply {
            text = timeText()
            textSize = 20f
            setTextColor(Color.parseColor("#111111"))
            background = GradientDrawable().apply {
                cornerRadius = dp(20).toFloat()
                setColor(Color.parseColor("#FFD54F"))
            }
            setPadding(dp(18), dp(8), dp(18), dp(8))
        }
        // 📅 오늘/내일 — "내일 아침 병원"을 낮에 미리 적을 수 있게 (사용자 2026-08-10)
        val dayBtn = TextView(this).apply {
            textSize = 15f
            setPadding(dp(14), dp(9), dp(14), dp(9))
        }

        fun paintDay() {
            dayBtn.text = Lang.s(
                this@OverlayService, if (m.alarmTomorrow) "tomorrow" else "today"
            )
            dayBtn.setTextColor(Color.parseColor(if (m.alarmTomorrow) "#111111" else "#CCCCCC"))
            dayBtn.background = GradientDrawable().apply {
                cornerRadius = dp(20).toFloat()
                setColor(Color.parseColor(if (m.alarmTomorrow) "#FFD54F" else "#2A2E36"))
            }
        }

        /*
         * 🕐 **오전·오후를 두 칸으로 벌려 놓는다** (2026-08-18 사용자:
         * *"알람시계 오전 오후 있지만 터치시 구분이 안됨 … 터치시 알수있게 수정"*).
         *
         * 값은 처음부터 맞았다([clockText] 참고) — 안 보였을 뿐이다.
         * 시스템 시각 고르기 창의 오전/오후는 **고르는 순간에만** 보이고, 창을 닫고
         * 나면 어디에도 안 남는다. 그래서 편집창에 아예 붙박이로 둔다.
         *
         * ⚠️ **한 칸짜리 토글로 안 만든다.** 이 카드의 오늘/내일·매일/한 번은 한 칸이
         *    번갈아 바뀌는데, 오전/오후는 그러면 안 된다 —
         *    *"지금 오후인가, 누르면 오후가 되는 건가"* 를 알 수 없다. 그게 바로
         *    사용자가 짚은 "구분이 안 됨"이다. **둘 다 보이고 켜진 쪽만 노랗다.**
         *
         * ⚠️ 폰이 24시간제면 아예 안 보인다 — `14:00` 은 이미 안 헷갈리고,
         *    거기에 오전/오후를 더하면 그게 새 혼란이 된다.
         */
        val use12h = !android.text.format.DateFormat.is24HourFormat(this)
        val amBtn = TextView(this).apply {
            text = Lang.s(this@OverlayService, "am")
            textSize = 15f
            setPadding(dp(16), dp(9), dp(16), dp(9))
        }
        val pmBtn = TextView(this).apply {
            text = Lang.s(this@OverlayService, "pm")
            textSize = 15f
            setPadding(dp(16), dp(9), dp(16), dp(9))
        }
        fun paintAmPm() {
            val pm = m.alarmHour >= 12
            listOf(amBtn to !pm, pmBtn to pm).forEach { (v, on) ->
                v.setTextColor(Color.parseColor(if (on) "#111111" else "#CCCCCC"))
                v.background = GradientDrawable().apply {
                    cornerRadius = dp(20).toFloat()
                    setColor(Color.parseColor(if (on) "#FFD54F" else "#2A2E36"))
                }
            }
        }

        val repeatBtn = TextView(this).apply {
            textSize = 15f
            setPadding(dp(14), dp(9), dp(14), dp(9))
        }

        fun paintRepeat() {
            repeatBtn.text = Lang.s(
                this@OverlayService, if (m.alarmDaily) "alarm_daily" else "alarm_once"
            )
            repeatBtn.setTextColor(Color.parseColor(if (m.alarmDaily) "#111111" else "#CCCCCC"))
            repeatBtn.background = GradientDrawable().apply {
                cornerRadius = dp(20).toFloat()
                setColor(Color.parseColor(if (m.alarmDaily) "#FFD54F" else "#2A2E36"))
            }
        }

        // 🔔 알림음 단추 — 소리 알람일 때만 보인다 (2026-08-11 사용자: "무료.
        //    소리는 선택할 수 있게"). 폰의 소리 목록에서 고른다 — 무료 기능이다.
        val soundBtn = TextView(this).apply {
            textSize = 15f
            setTextColor(Color.parseColor("#CCCCCC"))
            setPadding(dp(14), dp(9), dp(14), dp(9))
            background = GradientDrawable().apply {
                cornerRadius = dp(20).toFloat()
                setColor(Color.parseColor("#2A2E36"))
            }
        }

        fun paintSound() {
            val name = if (m.soundUri.isEmpty()) Lang.s(this@OverlayService, "sound_default")
            else runCatching {
                RingtoneManager.getRingtone(this@OverlayService, Uri.parse(m.soundUri))
                    ?.getTitle(this@OverlayService)
            }.getOrNull() ?: Lang.s(this@OverlayService, "sound_default")
            soundBtn.text = Lang.s(this@OverlayService, "sound_label") + ": " + name
        }
        soundBtn.setOnClickListener { pickAlarmSound(m) { paintSound() } }

        // 📳 세게 진동 (2026-08-11 사용자: "진동모드 청각 장애용").
        //    소리를 못 듣는 사람에게는 이게 알람이다 — 큰글씨처럼 영원히 무료다.
        val vibBtn = TextView(this).apply {
            textSize = 15f
            setPadding(dp(14), dp(9), dp(14), dp(9))
        }
        fun paintVib() {
            vibBtn.text = Lang.s(this@OverlayService, "vibrate")
            vibBtn.setTextColor(Color.parseColor(if (m.alarmVibrate) "#111111" else "#CCCCCC"))
            vibBtn.background = GradientDrawable().apply {
                cornerRadius = dp(20).toFloat()
                setColor(Color.parseColor(if (m.alarmVibrate) "#FFD54F" else "#2A2E36"))
            }
        }
        vibBtn.setOnClickListener {
            m.alarmVibrate = !m.alarmVibrate
            paintVib()
            if (m.alarmVibrate) alarmBuzz()   // 켜는 순간 맛보기 — 어떤 느낌인지 바로 안다
        }

        // 알람 예고 깜박임 줄 — 울리기 전에 미리 깜박여 알린다 (사용자 2026-08-10)
        val blinkBeforeLabel = TextView(this).apply {
            text = Lang.s(this@OverlayService, "blink_before")
            textSize = 14f
            setTextColor(Color.parseColor("#CCCCCC"))
            setPadding(0, dp(10), 0, dp(4))
        }
        val blinkBeforeRow = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        val blinkBeforeChips = mutableListOf<TextView>()
        val blinkBeforeScroll = HorizontalScrollView(this).apply { addView(blinkBeforeRow) }

        fun paintBlinkBefore() {
            blinkBeforeChips.forEach { chip ->
                val minutes = chip.tag as Int
                val on = minutes == m.blinkBefore
                chip.setTextColor(Color.parseColor(if (on) "#111111" else "#CCCCCC"))
                chip.background = GradientDrawable().apply {
                    cornerRadius = dp(20).toFloat()
                    setColor(Color.parseColor(if (on) "#FFD54F" else "#2A2E36"))
                }
            }
        }
        // 40·50분 추가 (2026-08-13 사용자 스케치: "10 20 30 40 50 1시간")
        listOf(0, 10, 20, 30, 40, 50, 60).forEach { minutes ->
            val chip = TextView(this).apply {
                text = when {
                    minutes == 0 -> Lang.s(this@OverlayService, "alarm_off")
                    minutes == 60 -> Lang.s(this@OverlayService, "hour_before")
                    else -> String.format(Lang.s(this@OverlayService, "min_before"), minutes)
                }
                textSize = 15f
                tag = minutes
                setPadding(dp(14), dp(9), dp(14), dp(9))
                setOnClickListener {
                    m.blinkBefore = minutes
                    paintBlinkBefore()
                }
            }
            val lp = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { marginEnd = dp(8) }
            blinkBeforeRow.addView(chip, lp)
            blinkBeforeChips.add(chip)
        }
        paintBlinkBefore()

        // 실제 그리기는 구역들을 다 만든 뒤(alarmRepaint)에 채운다 — 아래 조립부 참고
        var alarmRepaint: (() -> Unit)? = null
        fun paintAlarm() { alarmRepaint?.invoke() }

        timeBtn.setOnClickListener {
            val picker = TimePickerDialog(
                this,
                { _, h, min ->
                    m.alarmHour = h; m.alarmMinute = min
                    m.alarmShown = false          // 시각이 바뀌었으니 다시 기다린다
                    // 시각을 바꿨으면 옛 확인 기록도 새로 시작한다 (위 알람 칩과 같은 이유)
                    if (m.confirmMode != Memo.CONFIRM_OFF) {
                        m.confirmedAt = 0L
                    }
                    timeBtn.text = timeText()
                    paintAmPm()               // 고른 오전/오후가 칩에도 그대로 보인다
                },
                // 🕐 **폰 설정을 따른다** (2026-08-18). 예전에는 `false` 를 못 박아
                //    24시간제로 쓰는 사람에게도 12시간 창을 띄웠다 — 폰 어디서나
                //    14:00 으로 보던 사람이 여기서만 "오후 2시"를 만난다.
                m.alarmHour, m.alarmMinute,
                android.text.format.DateFormat.is24HourFormat(this)
            )
            // 서비스에서 띄우는 창이라 오버레이 종류로 바꿔 줘야 뜬다
            picker.window?.setType(overlayType())
            picker.show()
        }
        repeatBtn.setOnClickListener {
            m.alarmDaily = !m.alarmDaily
            paintAlarm()   // 매일<->한 번에 따라 오늘/내일 단추가 나타나고 사라진다
        }

        alarmDetail.addView(
            timeBtn,
            LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { marginEnd = dp(10) }
        )
        if (use12h) {
            // 시각 바로 오른쪽에 붙인다 — 떨어뜨려 두면 무엇의 오전/오후인지 모른다
            alarmDetail.addView(
                amBtn,
                LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.WRAP_CONTENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT
                ).apply { marginEnd = dp(4) }
            )
            alarmDetail.addView(
                pmBtn,
                LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.WRAP_CONTENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT
                ).apply { marginEnd = dp(10) }
            )
            // 누르면 12시간을 옮긴다. 분은 그대로 — 사람이 바꾸려는 건 오전/오후뿐이다.
            fun setPm(pm: Boolean) {
                val now = m.alarmHour >= 12
                if (now == pm) return
                m.alarmHour = if (pm) m.alarmHour + 12 else m.alarmHour - 12
                m.alarmShown = false          // 시각이 바뀌었으니 다시 기다린다
                // 시각을 바꿨으면 옛 확인 기록도 새로 시작한다 (시각 단추와 같은 이유)
                if (m.confirmMode != Memo.CONFIRM_OFF) {
                    m.confirmedAt = 0L
                }
                timeBtn.text = timeText()
                paintAmPm()
                refreshMemoView(m)            // 메모에 적힌 시각도 같이 바뀐다
            }
            amBtn.setOnClickListener { setPm(false) }
            pmBtn.setOnClickListener { setPm(true) }
        }
        alarmDetail.addView(
            dayBtn,
            LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { marginEnd = dp(10) }
        )
        alarmDetail.addView(repeatBtn)

        /*
         * 🔁 **루틴 — 사라질 시각** (2026-08-21 사용자: *"루틴으로 메모를 띄우고 지우고"*).
         *
         * '그때 띄우기'에만 붙인다. '소리'는 계속 떠 있는 메모라 내릴 시각이 뜻이 없다.
         * ⚠️ 낱말은 **"지운다"가 아니라 "사라진다"** 로 쓴다 — 글이 없어진다고 오해하면
         *    무서워서 못 쓴다. 실제로도 [Memo.alarmShown] 만 되돌리지 글은 그대로다.
         */
        fun hideText(): String =
            if (m.hideHour < 0) Lang.s(this@OverlayService, "hide_off")
            else clockText(m.hideHour, m.hideMinute)

        val hideBtn = TextView(this).apply {
            textSize = 15f
            setPadding(dp(14), dp(9), dp(14), dp(9))
        }
        fun paintHide() {
            val on = m.hideHour >= 0
            hideBtn.text = Lang.s(this@OverlayService, "hide_label") + " · " + hideText()
            hideBtn.setTextColor(if (on) Color.parseColor("#111111") else Color.parseColor("#9AA3B5"))
            hideBtn.background = GradientDrawable().apply {
                cornerRadius = dp(18).toFloat()
                setColor(if (on) Color.parseColor("#FFD54F") else Color.parseColor("#2A3040"))
            }
        }
        paintHide()
        hideBtn.setOnClickListener {
            val picker = TimePickerDialog(
                this,
                { _, h, min ->
                    m.hideHour = h; m.hideMinute = min
                    paintHide()
                },
                if (m.hideHour >= 0) m.hideHour else 9, m.hideMinute,
                android.text.format.DateFormat.is24HourFormat(this)
            )
            /*
             * 🧯 **끄는 길을 같은 창 안에 둔다.** 칩을 다시 눌러 끄게 하면
             *    "몇 번 눌러야 꺼지지?"가 된다 — 손님이 30~60대다. 창 안에 '안 씀'을 둔다.
             */
            picker.setButton(
                android.app.AlertDialog.BUTTON_NEUTRAL,
                Lang.s(this, "hide_off")
            ) { _, _ -> m.hideHour = -1; paintHide() }
            picker.window?.setType(overlayType())
            picker.show()
        }
        val hideHint = TextView(this).apply {
            text = Lang.s(this@OverlayService, "hide_hint")
            textSize = 12.5f
            setTextColor(Color.parseColor("#9AA3B5"))
            setPadding(0, dp(6), 0, 0)
        }
        dayBtn.setOnClickListener {
            m.alarmTomorrow = !m.alarmTomorrow
            m.alarmTomorrowAt = System.currentTimeMillis()
            m.alarmShown = false          // 날이 바뀌었으니 다시 기다린다
            // 날을 바꿨으면 옛 확인 기록도 새로 시작한다 (위 알람 칩과 같은 이유)
            if (m.confirmMode != Memo.CONFIRM_OFF) {
                m.confirmedAt = 0L
            }
            paintDay()
        }
        // ── 조립: 알람 스위치 아래 구역들. 끈 구역은 회색으로 죽는다 (확정 디자인) ──
        fun titleRowOf(labelKey: String, sw: TextView) = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(0, dp(12), 0, 0)
            addView(TextView(this@OverlayService).apply {
                text = Lang.s(this@OverlayService, labelKey)
                textSize = 16f
            }, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
            addView(sw)
        }
        val soundSub = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setPadding(dp(12), dp(6), 0, 0)
            addView(soundBtn, LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { marginEnd = dp(10) })
            addView(vibBtn)
        }
        val textDesc = TextView(this).apply {
            text = Lang.s(this@OverlayService, "text_alarm_desc")
            textSize = 12.5f
            setTextColor(Color.parseColor("#9AA3B5"))
        }
        val textSub = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(12), 0, 0, 0)
            addView(blinkBeforeLabel)
            addView(blinkBeforeScroll)
        }
        val detailWrap = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            addView(alarmDetail)
            addView(hideBtn)      // 🔁 루틴 — 사라질 시각
            addView(hideHint)
            addView(titleRowOf("sound_alarm", soundSw))
            addView(soundSub)
            addView(titleRowOf("text_alarm", textSw))
            addView(textDesc)
            addView(textSub)
            addView(alarmHint)
        }
        card.addView(detailWrap)

        alarmRepaint = {
            paintSwitch(alarmSw, alarmOn)
            paintSwitch(soundSw, soundOn)
            paintSwitch(textSw, textOn)
            setAlive(detailWrap, alarmOn)
            if (alarmOn) {
                setAlive(soundSub, soundOn)
                setAlive(textSub, textOn)
                // '매일'은 소리 전용 알람에만 있다 (글씨 알림의 매일은 아직 없다)
                setAlive(repeatBtn, !textOn)
                // 오늘/내일은 '한 번' 알람에만 뜻이 있다
                setAlive(dayBtn, !m.alarmDaily)
            }
            /*
             * 🔁 사라질 시각은 **'그때 띄우기'에만** 뜻이 있다.
             *    '소리'는 계속 떠 있는 메모라 내릴 시각이 뜻이 없다 — 그때는 감춘다.
             */
            setAlive(hideBtn, alarmOn && textOn)
            setAlive(hideHint, alarmOn && textOn)
            paintSound(); paintVib(); paintRepeat(); paintDay(); paintAmPm(); paintHide()
        }
        // 아래를 다 끄면 알람도 꺼진다 — 채널 없는 알람은 없다.
        // 총 스위치를 켜면 소리부터 켜 준다 — 보통 기대하는 알람이 그것이다.
        fun syncAlarm() {
            /*
             * 🔁 **루틴이면 매일이다** (2026-08-21).
             *
             * 예전에는 '그때 띄우기'면 무조건 `alarmDaily = false` 였다 — 한 번 뜨고 끝이니
             * 맞는 값이었다. 그런데 **사라질 시각을 정하면 그건 루틴**이고, 루틴은
             * 되풀이돼야 뜻이 있다("아침 7시에 뜨고 9시에 사라지고, 내일 또").
             * → 사라질 시각이 있으면 매일, 없으면 예전 그대로 한 번.
             * ⚠️ 이 한 줄이 없으면 루틴이 **딱 하루만** 돌고 조용히 멈춘다.
             */
            if (textOn) m.alarmDaily = m.hideHour >= 0
            m.alarmMode = when {
                !alarmOn -> Memo.ALARM_OFF
                textOn -> Memo.ALARM_SHOW
                soundOn -> Memo.ALARM_SOUND
                else -> Memo.ALARM_OFF
            }
            m.alarmShowSound = textOn && soundOn
            if (m.alarmMode == Memo.ALARM_SHOW) m.alarmShown = false
            // 알람을 다시 맞추면 옛 확인 기록은 새로 — '45분 알람에 35분 확인함' 모순 방지
            if (m.alarmMode != Memo.ALARM_OFF && m.confirmMode != Memo.CONFIRM_OFF) {
                m.confirmedAt = 0L
            }
            paintAlarm()
            refreshMemoView(m)
        }
        alarmSw.setOnClickListener {
            alarmOn = !alarmOn
            if (alarmOn && !soundOn && !textOn) soundOn = true
            syncAlarm()
        }
        soundSw.setOnClickListener {
            soundOn = !soundOn
            if (!soundOn && !textOn) alarmOn = false
            syncAlarm()
        }
        textSw.setOnClickListener {
            textOn = !textOn
            if (!soundOn && !textOn) alarmOn = false
            syncAlarm()
        }
        paintAlarm()

        // ---- 음성 메모 ----
        // 녹음은 폰의 녹음 앱이 한다. 우리는 결과 파일만 받는다 ([VoiceMemo] 참고).
        // 녹음 버튼을 누르면 이 편집창을 닫아야 해서, 아래에서 만들 대화상자를 미리 담아 둔다.
        var dialogRef: AlertDialog? = null

        val voiceLabel = TextView(this).apply {
            text = Lang.s(this@OverlayService, "voice")
            textSize = 16f
            setPadding(0, dp(18), 0, dp(6))
        }
        section()
        card.addView(voiceLabel)

        val voiceRow = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }

        fun voiceButton(label: String, onTap: () -> Unit) = TextView(this).apply {
            text = label
            textSize = 15f
            setTextColor(Color.parseColor("#111111"))
            background = GradientDrawable().apply {
                cornerRadius = dp(20).toFloat()
                setColor(Color.parseColor("#FFD54F"))
            }
            setPadding(dp(16), dp(9), dp(16), dp(9))
            setOnClickListener { onTap() }
        }

        // 🔴 녹음 단추 — 어두운 알약 안에 빨간 원 + "녹음" (2026-08-10 사용자가 '가' 안 선택).
        //    이모지(🎙)는 폰마다 다르게 그려져서 뺐다 — 빨간 원은 어디서나 녹음이다.
        fun recordButton(label: String, onTap: () -> Unit) = TextView(this).apply {
            text = label
            textSize = 15f
            setTextColor(Color.parseColor("#F2F4F8"))
            background = GradientDrawable().apply {
                cornerRadius = dp(20).toFloat()
                setColor(Color.parseColor("#1C222F"))
                setStroke(dp(1), Color.parseColor("#3A4254"))
            }
            val dot = GradientDrawable().apply {
                shape = GradientDrawable.OVAL
                setColor(Color.parseColor("#E53935"))
                setSize(dp(16), dp(16))
            }
            compoundDrawablePadding = dp(8)
            setCompoundDrawablesWithIntrinsicBounds(dot, null, null, null)
            setPadding(dp(16), dp(9), dp(16), dp(9))
            setOnClickListener { onTap() }
        }

        val hasVoice = VoiceMemo.exists(this, m.voice)
        if (hasVoice) {
            voiceRow.addView(
                voiceButton(Lang.s(this, "voice_play")) { playVoice(m) },
                LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.WRAP_CONTENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT
                ).apply { marginEnd = dp(8) }
            )
            voiceRow.addView(
                voiceButton(Lang.s(this, "voice_delete")) {
                    VoiceMemo.delete(this, m.voice)
                    m.voice = null
                    saveMemos()
                    refreshMemoView(m)
                    Toast.makeText(
                        this, Lang.s(this, "voice_removed"), Toast.LENGTH_SHORT
                    ).show()
                },
                LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.WRAP_CONTENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT
                ).apply { marginEnd = dp(8) }
            )
        }
        voiceRow.addView(
            recordButton(Lang.s(this, if (hasVoice) "voice_again" else "voice_add")) {
                // 편집 중인 내용을 먼저 확정해 둔다.
                // 녹음은 다른 화면에서 저장되므로, 여기서 안 굳히면 돌아올 때 덮여 사라진다.
                m.text = input.text.toString()
                m.textSize = (sizeBar.progress + SIZE_MIN).toFloat()
                m.bgAlpha = alphaBar.progress
                refreshMemoView(m)
                saveMemos()
                dialogRef?.dismiss()
                startVoiceAttach(m)
            }
        )
        card.addView(HorizontalScrollView(this).apply { addView(voiceRow) })

        // ---- 모드를 누르면 아래 조절 칸들이 다 같이 움직인다 ----
        // 여기서 채우는 이유: 위 조절 칸들이 이제야 전부 만들어졌기 때문이다.
        // 프리셋은 '한 번에 맞춰 주는 것'이지 '잠그는 것'이 아니다 —
        // 고른 뒤에도 크기·색·테두리를 계속 만질 수 있어야 한다(사용자 지시).
        applyPreset = { p ->
            m.textColor = Color.parseColor(p.color)
            m.outline = p.outline
            m.textSize = p.size
            // 글꼴은 안 건드린다 (2026-08-11 "모드 선택하면 글꼴이 꺼지네") —
            // 고른 글꼴은 모드를 바꿔도 그대로 산다.
            m.bgAlpha = p.alpha

            // 조절 칸을 실제 값으로 되돌려 놓는다. 안 그러면 다음에 슬라이더를 건드리는 순간
            // 옛 값으로 튄다.
            sizeBar.progress = (p.size.toInt() - SIZE_MIN).coerceIn(0, sizeBar.max)
            alphaBar.progress = p.alpha.coerceIn(0, alphaBar.max)
            outlineBar.progress = p.outline.coerceIn(0, outlineBar.max)
            setColor(m.textColor, moveBars = true)

            refreshMemoView(m)
            repaintPresets?.invoke()
        }

        // 지금 메모 값이 어느 모드와 똑같은지 보고 그 단추에 굵은 테를 두른다.
        // 사용자가 슬라이더를 건드려 값이 달라지면 테가 사라진다 — 그게 사실이라 맞다.
        // (2026-08-08 사용자 지적: "모드 선택하면 테두리 같은 게 있어야 선택한 줄 알지")
        repaintPresets = {
            presetChips.forEach { chip ->
                val p = chip.tag as Preset
                val on = m.textColor == Color.parseColor(p.color) &&
                        m.outline == p.outline &&
                        m.textSize == p.size &&
                        m.bgAlpha == p.alpha
                chip.background = GradientDrawable().apply {
                    cornerRadius = dp(20).toFloat()
                    setColor(Color.parseColor(p.color))
                    setStroke(
                        dp(if (on) 4 else 1),
                        Color.parseColor(if (on) "#FFFFFF" else "#00000000")
                    )
                }
            }
        }
        repaintPresets?.invoke()

        /**
         * 🚨 **편집창은 반드시 스크롤 안에 들어가야 한다** (2026-08-08 사용자 보고:
         * "이제 다 되는데 글씨 크기가 잘려서 기능을 못 해").
         *
         * `AlertDialog.setView` 에 그냥 넣은 뷰는 **스크롤되지 않는다.** 화면보다 길면
         * 넘치는 부분이 잘리고, 그 자리는 **영영 손이 닿지 않는다.**
         * 글자 크기 슬라이더와 그 아래 음성 메모가 통째로 그 상태였다.
         *
         * ⚠️ 항목을 더 넣을수록 이 문제는 조용히 커진다. 폰이 크면 안 보이고,
         *    작은 폰·큰 글꼴 설정에서만 잘린다 — 만든 사람 눈에는 잘 안 띈다.
         */
        val scroll = ScrollView(this).apply {
            addView(box)
            isFillViewport = true
        }

        // ⚠️ 항상 어두운 판으로 띄운다. 카드를 #1B212F 로 칠해 놨으니, 폰이 밝은 테마면
        //    테마 글자색(검정)이 카드에 묻혀 안 보인다 — 테마를 못 박아야 짝이 맞는다.
        val dialog = AlertDialog.Builder(this, android.R.style.Theme_Material_Dialog_Alert)
            .setTitle(Lang.s(this, "edit_title"))
            .setView(scroll)
            .setPositiveButton(Lang.s(this, "save")) { _, _ ->
                m.text = input.text.toString()
                m.textSize = (sizeBar.progress + SIZE_MIN).toFloat()
                m.bgAlpha = alphaBar.progress
                // 🔰 안내 중 첫 저장 → 다음 순서(원을 눌러 초록으로)를 깜박여 알린다
                if (guideStep == 2) { guideStep = 3; guideBlink() }
                refreshMemoView(m)
                refreshVisibility()
                saveMemos()
            }
            .setNegativeButton(Lang.s(this, "cancel")) { _, _ ->
                // 녹음은 되돌리지 않는다 — 이 창 밖에서 이미 저장까지 끝난 일이다
                m.text = origText; m.textSize = origSize; m.bgAlpha = origAlpha; m.font = origFont
                m.textAlpha = origTextAlpha
                m.textColor = origColor; m.outline = origOutline
                m.move = origMove; m.fx = origFx
                m.shape = origShape; m.sticker = origSticker
                m.alarmMode = origAlarmMode
                m.alarmHour = origAlarmHour; m.alarmMinute = origAlarmMinute
                m.alarmDaily = origAlarmDaily; m.alarmShown = origAlarmShown
                m.confirmMode = origConfirmMode; m.confirmedAt = origConfirmedAt
                m.confirmBlink = origConfirmBlink; m.blinkBefore = origBlinkBefore
                m.soundUri = origSoundUri; m.alarmVibrate = origAlarmVibrate
                m.alarmTomorrow = origAlarmTomorrow
                refreshMemoView(m)
                refreshVisibility()
            }
            .setNeutralButton(Lang.s(this, "delete")) { _, _ ->
                stopVoice()
                // 메모를 지우면 붙어 있던 녹음 파일도 같이 지운다. 안 그러면 파일만 남는다.
                VoiceMemo.delete(this, m.voice)
                m.view?.let { memoLayer.removeView(it) }
                memos.remove(m)
                // 📏 지우면 번호가 밀린다 — 옛 기억이 엉뚱한 메모에 붙지 않게 비운다
                Diag.forget()
                saveMemos()   // 안에서 알람을 통째로 다시 잡으므로 지운 메모 것은 사라진다
            }
            .create()
        dialogRef = dialog
        editDialog = dialog              // 밖(openPlus)에서도 이 창을 잡아야 한다
        dialog.setOnDismissListener {
            if (editDialog === dialog) editDialog = null
            plusBanner = null            // 창과 함께 사라진 뷰를 계속 붙들지 않는다
        }
        dialog.window?.setType(overlayType())
        dialog.show()
        // 📸 촬영이 "금줄 자리를 찍겠다"고 했으면 꾸미기 칸으로 굴려 놓는다
        if (shotScrollToDecor) {
            shotScrollToDecor = false
            scroll.post {
                shotDecorAnchor?.let { a ->
                    val r = android.graphics.Rect(0, 0, a.width, a.height)
                    scroll.offsetDescendantRectToMyCoords(a, r)
                    scroll.scrollTo(0, (r.top - dp(56)).coerceAtLeast(0))
                }
            }
        }
        // 📸 촬영이 "알람 자리를 찍겠다"고 했으면 거기로 굴려 놓는다
        if (shotScrollToAlarm) {
            shotScrollToAlarm = false
            scroll.post {
                shotAlarmAnchor?.let { a ->
                    // ⚠️ a.top 은 **바로 위 부모 안에서의 자리**다 (알람 제목은 가로줄
                    //    안에 있어 거의 0이 나온다). 6차 촬영이 안 굴러간 이유가 이것이다.
                    //    굴릴 창 기준으로 다시 재야 한다.
                    val r = android.graphics.Rect(0, 0, a.width, a.height)
                    scroll.offsetDescendantRectToMyCoords(a, r)
                    scroll.scrollTo(0, (r.top - dp(40)).coerceAtLeast(0))
                }
            }
        }
        // 📐 화면 가득 채운다 (2026-08-10 사용자: "왜 화면이 꽉 차 보이지 않지.
        //    배경 그림이 보이고 전체적으로 작아서 답답").
        //    대화상자의 기본 폭은 좁게 잡혀 양옆이 뜬다 — 설정 '페이지'처럼 꽉 채워야
        //    카드도 칩도 제 폭을 갖는다. ⚠️ show() **뒤에** 불러야 먹는다.
        //    그리고 창 배경(껍데기)에 여백이 박혀 있어 MATCH_PARENT 로 키워도
        //    가장자리가 떴다 (사용자: "레이어가 두 개 보이는데") — 껍데기를 우리 판
        //    색으로 갈아 끼워야 끝까지 찬다.
        dialog.window?.setBackgroundDrawable(
            android.graphics.drawable.ColorDrawable(Color.parseColor("#0D1119"))
        )
        dialog.window?.setLayout(
            WindowManager.LayoutParams.MATCH_PARENT,
            WindowManager.LayoutParams.MATCH_PARENT
        )
        // 🔘 아래 단추들이 기본 크기로는 너무 작았다 (2026-08-11 사용자: "너무 작고
        //    안 보여"). show() 뒤에야 단추가 생기므로 여기서 키운다.
        //    저장 = 노란 알약(가장 눈에 띄게), 삭제 = 붉은 글씨(위험한 일), 취소 = 회색.
        dialog.getButton(AlertDialog.BUTTON_POSITIVE)?.apply {
            text = Lang.s(this@OverlayService, "save")
            textSize = 19f
            setTypeface(typeface, android.graphics.Typeface.BOLD)
            setTextColor(Color.parseColor("#141414"))
            background = GradientDrawable().apply {
                cornerRadius = dp(24).toFloat()
                setColor(Color.parseColor("#FFCB4D"))
            }
            setPadding(dp(28), dp(10), dp(28), dp(10))
        }
        dialog.getButton(AlertDialog.BUTTON_NEGATIVE)?.apply {
            textSize = 17f
            setTextColor(Color.parseColor("#C7CCD8"))
            setPadding(dp(20), dp(10), dp(20), dp(10))
        }
        dialog.getButton(AlertDialog.BUTTON_NEUTRAL)?.apply {
            textSize = 17f
            setTypeface(typeface, android.graphics.Typeface.BOLD)
            setTextColor(Color.parseColor("#FF6E62"))
            setPadding(dp(20), dp(10), dp(20), dp(10))
        }

        // 🔰 안내 사슬 (사용자가 번호로 확정한 순서, 2026-08-12):
        //    ② 글 쓰는 칸이 **터치될 때까지** 펄스 → ③ 저장이 **눌릴 때까지** 펄스.
        //    저장을 누르면 위 저장 손잡이가 ④ 원 펄스로 잇는다. 닫히면 정리.
        if (guideStep == 2) {
            val saveBtn = dialog.getButton(AlertDialog.BUTTON_POSITIVE)
            guidePulseStart(input)
            input.setOnTouchListener { _, _ ->
                if (guidePulse === input) {
                    guidePulseStop()
                    saveBtn?.let { guidePulseStart(it) }
                }
                false   // 입력은 평소처럼 - 손짓만 걷는다
            }
            dialog.setOnDismissListener {
                // ⚠️ 닫힘 리스너는 **하나뿐**이다. 여기서 다시 달면 위에서 단 것이
                //    사라진다 — 그래서 위에서 하던 일(편집창 놓기)을 여기서도 해 준다.
                if (editDialog === dialog) editDialog = null
                plusBanner = null        // 위 리스너에서 하던 것 — 여기서도 해 준다
                // 저장을 눌렀으면 이미 원 펄스가 시작됐다 - 그건 살려 둔다
                if (guidePulse === input || guidePulse === saveBtn) guidePulseStop()
            }
        }
    }

    /** 메모를 지금 값으로 다시 그린다. 🎙 표시도 여기서 붙는다. */
    private fun refreshMemoView(m: Memo) {
        m.view?.let {
            applyLook(it, m)
            // 접두(🎙·⏰)가 붙거나 떨어지면 글 폭이 변한다 — 편집 쪽 조임(leftMargin)도
            // 같이 다시 재야 통과 모드와 같은 자리·같은 줄바뀜이 유지된다.
            (it.layoutParams as? FrameLayout.LayoutParams)?.let { lp ->
                val org = layerOriginOnScreen()   // 🧭 붙일 때와 **같은 셈**
                lp.leftMargin = clampMemoX(
                    m.x, resources.displayMetrics.widthPixels, memoNeedPx(it, m)
                ) - org[0]
                // 세로 조임도 같이 — 가로로 돌리면 화면 높이가 크게 준다.
                // (붙일 때[attachMemoView]와 같은 셈이라야 두 자리가 안 어긋난다)
                lp.topMargin = clampMemoY(m.y, resources.displayMetrics.heightPixels) - org[1]
                it.layoutParams = lp
            }
        }
    }

    /**
     * 🕐 **시각을 사람이 읽는 대로 적는다** (2026-08-18 사용자: *"알람시계 오전 오후
     * 있지만 터치시 구분이 안됨"*).
     *
     * 값 자체는 처음부터 맞았다 — [TimePickerDialog] 는 12시간 모드로 띄워도
     * 되돌려 주는 시각이 **0~23시**고, 알람도 `Calendar.HOUR_OF_DAY` 로 잡는다.
     * 틀린 것은 **보여 주는 쪽**이었다: 고를 때는 "오후 2시" 라고 골라 놓고
     * 단추에는 `14:00` 이 찍혔다. 같은 것을 두 가지 말로 하고 있었다.
     *
     * 폰이 12시간제면 `오후 2:00`, 24시간제면 `14:00`.
     * **폰 설정을 따른다** — 이 앱만 다르게 적으면 그게 또 헷갈림이 된다.
     */
    private fun clockText(h: Int, min: Int): String {
        if (android.text.format.DateFormat.is24HourFormat(this))
            return String.format("%02d:%02d", h, min)
        val h12 = when { h == 0 -> 12; h > 12 -> h - 12; else -> h }
        return Lang.s(this, if (h < 12) "am" else "pm") + " " + String.format("%d:%02d", h12, min)
    }

    /** 녹음·예약이 붙은 메모는 화면에서도 티가 나야 한다. */
    private fun memoLabel(m: Memo): CharSequence {
        val mark = StringBuilder()
        // 그림 대신 글자 (2026-08-13 사용자: "그림 빼자, 텍스트로 전달")
        if (VoiceMemo.exists(this, m.voice)) mark.append(Lang.s(this, "voice_mark") + " ")
        // 아직 안 뜬 예약 메모에만 붙인다. 뜨고 나면 표시가 사라져 깔끔해진다.
        // 시각 숫자까지 — "왜 안 보이지?"의 답이 ⏰ 하나로는 안 됐다 (2026-08-12 밤
        // 사용자가 예약 메모를 오류로 오해). 설명문 대신 숫자 하나만 붙인다.
        if (m.waitingForAlarm()) {
            // 시계 그림 없이 숫자만 (2026-08-13 사용자: "이 시계 그림도 빼")
            mark.append(clockText(m.alarmHour, m.alarmMinute) + " ")
        }
        // ⚠️ 확인 대기에 👆 를 붙였다가 뺐다 (2026-08-09 사용자: "이모티 손가락 빼. 촌스러").
        //    맞는 말이다 — **깜박임과 자리 옮김만으로 이미 충분히 눈에 띈다.**
        //    거기에 이모지까지 얹으면 군더더기고, 메모가 싸구려로 보인다.
        // ⚠️ 확인 표시는 **글 뒤 한 줄로** 간다 ([Memo.confirmSuffix] 주석 참고).
        //    앞에 붙였더니 약속 시각처럼 읽혔다.
        val head = mark.toString() + m.text
        val tail = m.confirmSuffix(Lang.s(this, "confirm_done"))
        if (tail.isEmpty()) return head

        /*
         * ⚠️ **확인 줄만 글씨를 절반으로 줄인다** (2026-08-09 사용자: "시간 확인함 글씨가 크니 줄이라고").
         *
         * 메모 글씨를 48로 키워 놓은 사람에게 `✓ 07:02 확인함` 까지 48로 나오면
         * **곁다리가 본문만큼 커진다.** 본문이 먼저 읽혀야 한다.
         * 크기를 따로 정하지 않고 **본문의 절반**으로 두는 이유: 사용자가 본문 크기를
         * 10에서 120까지 바꾸는데, 고정값을 쓰면 어느 한쪽에서 반드시 어색해진다.
         */
        return SpannableStringBuilder(head).apply {
            val from = length
            append(tail)
            setSpan(RelativeSizeSpan(0.5f), from, length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
        }
    }

    // ---------- 음성 메모 ----------

    private var player: MediaPlayer? = null

    private fun playVoice(m: Memo) {
        val name = m.voice ?: return
        val f = VoiceMemo.file(this, name)
        if (!f.exists()) {
            Toast.makeText(this, Lang.s(this, "voice_failed"), Toast.LENGTH_SHORT).show()
            return
        }
        stopVoice()
        val ok = runCatching {
            player = MediaPlayer().apply {
                setDataSource(f.absolutePath)
                setOnCompletionListener { stopVoice() }
                prepare()
                start()
            }
        }.isSuccess
        if (!ok) {
            stopVoice()
            Toast.makeText(this, Lang.s(this, "voice_failed"), Toast.LENGTH_SHORT).show()
        }
    }

    private fun stopVoice() {
        player?.let { p -> runCatching { p.stop() }; runCatching { p.release() } }
        player = null
    }

    /**
     * 녹음 앱을 연다.
     *
     * 서비스는 다른 앱의 결과를 받을 수 없어서 [VoiceAttachActivity] 를 거친다.
     * 메모는 목록에서의 자리(index)로 넘긴다 — 바로 앞에서 저장했으므로 저장본과 순서가 같다.
     */
    private fun startVoiceAttach(m: Memo) {
        if (!VoiceMemo.isRecorderAvailable(this)) {
            Toast.makeText(this, Lang.s(this, "voice_no_app"), Toast.LENGTH_LONG).show()
            return
        }
        val index = memos.indexOf(m)
        if (index < 0) return
        runCatching { startActivity(VoiceAttachActivity.intentFor(this, index)) }
    }

    /**
     * 오버레이 밖(녹음 붙이기)에서 메모가 바뀌었을 때 화면을 다시 만든다.
     *
     * 편집 바는 나중에 붙은 것이 위로 오므로, 메모를 다시 붙인 뒤 맨 위로 올려 준다.
     *
     * 🚨 **알람도 반드시 다시 잡는다** (2026-08-18 마무리 점검).
     *
     * [scheduleAlarms] 가 `AlarmManager` 에 넘기는 것은 `OnAlarmListener` 이고,
     * 그 안에 **[Memo] 객체 자체가 들어 있다**(`{ onAlarmFired(m) }`).
     * 그런데 여기서 목록을 통째로 갈아 끼우면 그 객체들은 **버려진 것**이 된다.
     * 다시 안 잡으면 이런 일이 벌어진다 —
     *
     *   ① 알람이 울린다 → [onAlarmFired] 가 **버려진 메모**에 `alarmShown = true` 를 적는다
     *   ② 곧이어 [saveMemos] 가 **새 목록**을 저장한다 → 방금 적은 것이 사라진다
     *   ③ '그때 띄우기' 메모는 **영영 안 나타나고**, 알람은 **내일 또 운다**
     *
     * 문법도 안 깨지고 로그도 안 남는 종류라, 다시 잡는 줄 하나로 막는다.
     */
    private fun reloadMemos() {
        memos.forEach { m -> m.view?.let { v -> runCatching { memoLayer.removeView(v) } } }
        memos.clear()
        memos.addAll(MemoStore.load(this))
        memos.forEach { attachMemoView(it) }
        refreshVisibility()
        rebuildPassViews()
        scheduleAlarms()
        if (editMode) {
            hideEditBar()
            showEditBar()
        }
    }

    /**
     * 저장하면 알림 메모·홈 위젯이 같이 갱신되고([MemoStore.save] 안에서 처리),
     * 시간 알람도 다시 잡힌다.
     */
    private fun saveMemos() {
        MemoStore.save(this, memos)
        scheduleAlarms()
    }

    // ---------- 시간 알람 ----------

    /**
     * 잡아 둔 알람들. 취소하려면 들고 있어야 한다.
     *
     * 🔑 **권한이 필요 없는 이유가 여기 있다.**
     * `AlarmManager` 에 `PendingIntent` 대신 **`OnAlarmListener`** 를 넘기면
     * 안드로이드가 `SCHEDULE_EXACT_ALARM` 권한을 요구하지 않는다(공식 문서 명시).
     * 대신 **우리 프로세스가 살아 있어야** 하는데 —
     * 메모짱은 오버레이가 켜져 있는 동안 포그라운드 서비스로 이미 살아 있다.
     * 남들은 못 맞추는 조건을 우리는 공짜로 맞춘다.
     *
     * ⚠️ 한계: 화면을 오래 끄고 두면(Doze) 늦어질 수 있다. Doze 를 뚫는
     *    `...AndAllowWhileIdle` 계열은 리스너 방식에 없기 때문이다.
     *    사용자가 배터리 최적화에서 빼 주면 영향이 크게 준다.
     * ⚠️ 메모짱을 끄면 알람도 안 울린다. 이 앱은 '메모를 띄워 두는 앱'이라
     *    꺼져 있는데 알람만 우는 것이 오히려 이상하다.
     */
    private val alarmListeners = mutableListOf<AlarmManager.OnAlarmListener>()

    private fun alarmManager() = getSystemService(ALARM_SERVICE) as AlarmManager

    private fun cancelAlarms() {
        val am = alarmManager()
        alarmListeners.forEach { runCatching { am.cancel(it) } }
        alarmListeners.clear()
    }

    /** 다음에 울릴 시각. 오늘 그 시각이 지났으면 내일로 넘긴다. */
    private fun nextTriggerAt(m: Memo): Long {
        val c = Calendar.getInstance().apply {
            set(Calendar.HOUR_OF_DAY, m.alarmHour)
            set(Calendar.MINUTE, m.alarmMinute)
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
        }
        if (c.timeInMillis <= System.currentTimeMillis()) {
            c.add(Calendar.DAY_OF_YEAR, 1)
        } else if (m.wantsTomorrow()) {
            // 📅 '내일' — 오늘 시각이 안 지났어도 하루를 더 민다 (낮에 미리 적는 내일 약속).
            //    wantsTomorrow 는 고른 날 안에서만 참이다 — 날이 바뀌면 더 안 민다.
            c.add(Calendar.DAY_OF_YEAR, 1)
        }
        return c.timeInMillis
    }

    /**
     * 🔁 **다음에 사라질 시각** (루틴 메모).
     *
     * "지금보다 뒤에 오는 **첫 번째** 그 시각"이다. 그래서 자정을 넘는 루틴
     * (밤 10시에 떠서 새벽 2시에 사라지기)도 따로 셈할 것 없이 저절로 풀린다.
     *
     * ⚠️ [nextTriggerAt] 과 달리 '내일'([wantsTomorrow])은 안 본다 —
     *    그건 **뜰 시각**을 하루 미는 장치라 내리는 쪽과는 상관이 없다.
     */
    private fun nextHideAt(m: Memo): Long {
        val c = Calendar.getInstance().apply {
            set(Calendar.HOUR_OF_DAY, m.hideHour)
            set(Calendar.MINUTE, m.hideMinute)
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
        }
        if (c.timeInMillis <= System.currentTimeMillis()) c.add(Calendar.DAY_OF_YEAR, 1)
        return c.timeInMillis
    }

    /**
     * 🔁 **루틴 메모를 내린다.** 지우는 게 아니라 **숨긴다** ([Memo.hideHour] 참고).
     *
     * 매일 반복이면 [saveMemos] → [scheduleAlarms] 가 **내일 뜰 시각을 다시 잡아 준다** —
     * `alarmShown` 이 `false` 로 돌아갔으니 저쪽에서 '아직 안 뜬 메모'로 보이기 때문이다.
     * 한 번짜리면 여기서 알람을 끈다.
     */
    private fun onHideFired(m: Memo) {
        m.alarmShown = false
        if (!m.alarmDaily) m.alarmMode = Memo.ALARM_OFF
        refreshVisibility()
        saveMemos()
        rebuildPassViews()   // 통과 모드면 방금 사라진 메모의 창을 걷는다
        refreshMemoView(m)   // 편집 모드면 그 자리에서 숨긴다
    }

    /**
     * ⏰ 알람이 다가와 **미리 깜박일 때**인가.
     * (2026-08-10 사용자: "깜박이는 알람 울리기 10분전 20분전 이런식")
     *
     * [nextTriggerAt] 은 늘 미래를 돌려주므로, "다음 울림까지 남은 시간 ≤ 예고 시간"이
     * 곧 예고 구간이다. 알람이 울리고 나면 다음 울림은 내일이라 저절로 빠져나온다.
     */
    private fun inPreAlarmWindow(m: Memo): Boolean {
        if (m.alarmMode == Memo.ALARM_OFF || m.blinkBefore <= 0) return false
        // 이미 뜬 한 번짜리 예약 메모는 예고할 다음 울림이 없다
        if (m.alarmMode == Memo.ALARM_SHOW && m.alarmShown) return false
        return nextTriggerAt(m) - System.currentTimeMillis() <= m.blinkBefore * 60_000L
    }

    /** 메모가 바뀔 때마다 통째로 다시 잡는다. 개별로 관리하면 반드시 어긋난다. */
    private fun scheduleAlarms() {
        cancelAlarms()
        if (!isRunning) return
        val am = alarmManager()
        memos.forEach { m ->
            if (m.alarmMode == Memo.ALARM_OFF) return@forEach
            /*
             * 🔁 이미 뜬 예약 메모 — 예전에는 "더 잡을 것이 없다"고 그냥 넘겼다.
             *    루틴 메모(사라질 시각이 있는 것)는 **내릴 알람**을 여기서 잡는다.
             *    (2026-08-21 사용자: *"루틴으로 메모를 띄우고 지우고"*)
             */
            if (m.alarmMode == Memo.ALARM_SHOW && m.alarmShown) {
                if (m.hasHideTime()) {
                    val hide = AlarmManager.OnAlarmListener { onHideFired(m) }
                    alarmListeners.add(hide)
                    runCatching {
                        am.setExact(AlarmManager.RTC_WAKEUP, nextHideAt(m), "memozzang", hide, null)
                    }
                }
                return@forEach
            }

            val listener = AlarmManager.OnAlarmListener { onAlarmFired(m) }
            alarmListeners.add(listener)
            runCatching {
                am.setExact(
                    AlarmManager.RTC_WAKEUP, nextTriggerAt(m),
                    "memozzang", listener, null   // null = 메인 스레드에서 받는다
                )
            }

            // 예고 깜박임이 켜져 있으면 **그 시작 시각에도** 한 번 깨워 화면을 다시 그린다.
            // 안 그러면 예고 구간에 들어서도 아무도 rebuildPassViews 를 안 불러 안 깜박인다.
            if (m.blinkBefore > 0) {
                val preAt = nextTriggerAt(m) - m.blinkBefore * 60_000L
                if (preAt > System.currentTimeMillis()) {
                    val pre = AlarmManager.OnAlarmListener {
                        refreshVisibility()
                        rebuildPassViews()
                    }
                    alarmListeners.add(pre)
                    runCatching {
                        am.setExact(AlarmManager.RTC_WAKEUP, preAt, "memozzang", pre, null)
                    }
                }
            }
        }
    }

    /**
     * 🎆 알람 순간에 한 번 터뜨린다. 까닭과 맞바꿈은 [BurstView] 에 적어 뒀다.
     *
     * ⚠️ **여기서 실패해도 알람은 울려야 한다.** 꾸밈 때문에 알림을 놓치면
     *    이 앱이 지는 것이다 — 그래서 붙이기를 runCatching 으로 감싸고, 실패하면
     *    조용히 물러난다. 상황 검사 [안전핀] 이 이 감쌈을 지킨다.
     */
    private fun showBurst(m: Memo) {
        if (!Plus.can(this, Plus.Feature.ALARM)) return
        val side = (resources.displayMetrics.widthPixels * 0.62f).toInt()
        val v = BurstView(this, m.textColor)
        val p = WindowManager.LayoutParams(
            side, side, overlayType(),
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                    WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or
                    WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.START
            // 메모 한가운데에서 터뜨린다. 화면 밖으로 나가면 조각이 잘려 보인다
            x = (m.x - side / 2).coerceIn(
                0, (resources.displayMetrics.widthPixels - side).coerceAtLeast(0))
            y = (m.y - side / 2).coerceIn(
                0, (resources.displayMetrics.heightPixels - side).coerceAtLeast(0))
            // 🚨 0.8 을 넘기지 않는다 — 30초 동안 화면 한복판이 안 눌리면 그건 고장이다.
            //    까닭은 [BurstView.WINDOW_ALPHA] 에 적어 뒀다.
            alpha = BurstView.WINDOW_ALPHA
        }
        // 앞엣것이 남아 있으면 먼저 거둔다 — 알람 둘이 잇달아 울리면 창이 쌓인다
        // (창이 겹치면 불투명도가 합산돼 결국 통과가 죽는다).
        stopBurst()
        val added = runCatching { wm.addView(v, p) }
            .onFailure { android.util.Log.w("memozzang", "터짐 효과 실패(알람은 그대로)", it) }
            .isSuccess
        if (!added) return
        burstView = v
        // 원은 늘 맨 위여야 한다 — 방금 붙인 창이 원을 가리면 빠져나갈 길이 안 보인다
        bringControlToFront()
        // 스스로 사라진다. 손이 필요한 순간이 하나라도 있으면 언젠가 남는다.
        watchdogHandler.removeCallbacks(burstCap)
        watchdogHandler.postDelayed(burstCap, BurstView.MS + 120L)
    }

    /** 지금 떠 있는 터짐 창. 30초를 다 채우기 전에 거둘 일이 있어 들고 있는다. */
    private var burstView: View? = null

    /**
     * 🚨 **터짐을 거두는 시계는 반드시 이름이 있어야 한다** (2026-08-18).
     *
     * 예전에는 `postDelayed({ stopBurst() }, …)` 처럼 **이름 없는 것**을 걸었다.
     * 이름이 없으면 [Handler.removeCallbacks] 로 **걷을 수가 없다.** 그러면
     * 알람이 잇달아 울릴 때 **앞엣것의 시계가 뒤엣것의 터짐을 죽인다** —
     *
     *   8시 00분 00초 알람 A → 터짐 A, 시계 A 는 8시 00분 30초에 울린다
     *   8시 00분 29초 알람 B → 터짐 B (A 는 [stopBurst] 로 이미 걷혔다)
     *   8시 00분 30초 → **시계 A 가 살아 있어 터짐 B 를 1초 만에 걷는다**
     *
     * 30초를 채우기로 한 것이 **1초로 줄어든다.** 화면만 봐서는 "가끔 짧다"로
     * 보여 원인을 잡기 어렵다. 이름을 붙여 새로 걸 때마다 앞엣것을 걷는다.
     */
    private val burstCap = Runnable { stopBurst() }

    /**
     * 터짐을 지금 멈춘다.
     *
     * 🔔 **알람을 끄면 같이 꺼져야 한다** (2026-08-17). 30초로 늘리면서 생긴 일이다 —
     * 사용자가 알람을 껐는데 조각이 계속 날아다니면 **끈 것이 안 꺼진 것처럼** 보인다.
     * 그래서 [stopAlarmRing] 이 이 함수를 함께 부른다.
     */
    private fun stopBurst() {
        watchdogHandler.removeCallbacks(burstCap)
        val v = burstView ?: return
        burstView = null
        runCatching { wm.removeViewImmediate(v) }
    }

    private fun onAlarmFired(m: Memo) {
        // '내일'은 그 한 번을 위한 것 — 울렸으니 다음부터는 보통 셈으로 돌아간다
        m.alarmTomorrow = false
        when (m.alarmMode) {
            Memo.ALARM_SHOW -> {
                // 숨어 있던 메모가 나타난다. 기본은 조용히 —
                // '소리도 울리기'를 켠 메모만 소리·진동까지 함께 낸다 (2026-08-13 사용자).
                m.alarmShown = true
                refreshMemoView(m)
                if (m.alarmShowSound) ringAlarm(m)
            }
            Memo.ALARM_SOUND -> {
                ringAlarm(m)
                // 한 번짜리는 울리고 끝. 매일이면 아래 saveMemos 가 내일로 다시 잡아 준다.
                if (!m.alarmDaily) m.alarmMode = Memo.ALARM_OFF
            }
        }
        refreshVisibility()
        saveMemos()
        rebuildPassViews()   // 활성화 모드면 방금 나타난 메모의 창을 띄운다
        // 🎆 **맨 마지막에** 터뜨린다 — 메모 창이 다 붙은 뒤라야 그 위에서 터진다.
        //    (먼저 띄우면 rebuildPassViews 가 붙이는 창들에 가려진다)
        showBurst(m)
    }

    /**
     * 🔔 알림음 고르기 (2026-08-11 사용자: "무료. 소리는 선택할 수 있게").
     *
     * 폰의 알림음·알람음 목록을 우리 대화상자로 보여 준다. 시스템 고르기 화면
     * (RINGTONE_PICKER)은 액티비티 결과가 필요해서 서비스에서 못 받는다 —
     * 녹음(VoiceAttachActivity)처럼 중간 화면을 만드는 대신, 목록은 직접 읽어
     * 그 자리에서 띄운다. 항목을 누르면 **바로 들려 준다** — 이름만 보고는 모른다.
     */
    private fun pickAlarmSound(m: Memo, onPicked: () -> Unit) {
        val rm = RingtoneManager(this).apply {
            setType(RingtoneManager.TYPE_NOTIFICATION or RingtoneManager.TYPE_ALARM)
        }
        val names = mutableListOf(Lang.s(this, "sound_default"))
        val uris = mutableListOf("")
        runCatching {
            val c = rm.cursor
            while (c.moveToNext()) {
                names.add(c.getString(RingtoneManager.TITLE_COLUMN_INDEX))
                uris.add(rm.getRingtoneUri(c.position).toString())
            }
        }
        var preview: android.media.Ringtone? = null
        fun stopPreview() { runCatching { preview?.stop() }; preview = null }
        val dlg = AlertDialog.Builder(this, android.R.style.Theme_Material_Dialog_Alert)
            .setTitle(Lang.s(this, "sound_pick"))
            .setSingleChoiceItems(
                names.toTypedArray(), uris.indexOf(m.soundUri).coerceAtLeast(0)
            ) { _, which ->
                m.soundUri = uris[which]
                stopPreview()
                if (uris[which].isNotEmpty()) runCatching {
                    preview = RingtoneManager.getRingtone(this, Uri.parse(uris[which]))
                    preview?.play()
                }
            }
            .setPositiveButton(Lang.s(this, "save"), null)
            .create()
        // 저장이든 바깥 탭이든, 닫히면 소리를 멈추고 단추 글씨를 새로 그린다
        dlg.setOnDismissListener { stopPreview(); onPicked() }
        dlg.window?.setType(overlayType())
        dlg.show()
    }

    /**
     * 📳 알람용 센 진동 — 짧은 손맛(vibrate 18ms)과는 다르다.
     * 소리를 못 듣는 사람에게는 이게 알람 그 자체다 (2026-08-11 "진동모드 청각 장애용").
     */
    private fun alarmBuzz() {
        runCatching {
            val v = if (Build.VERSION.SDK_INT >= 31) {
                (getSystemService(VIBRATOR_MANAGER_SERVICE) as VibratorManager).defaultVibrator
            } else {
                @Suppress("DEPRECATION")
                getSystemService(VIBRATOR_SERVICE) as Vibrator
            }
            v.vibrate(VibrationEffect.createWaveform(
                longArrayOf(0, 600, 250, 600, 250, 900), -1
            ))
        }
    }

    // ---------- 알람 소리 (직접 재생) ----------
    //
    // 처음에는 소리를 알림 채널(setSound)에 맡겼는데, 채널이 내는 소리는 **앱이 멈출
    // 방법이 없다.** 알람용 소리 파일은 긴 것이 많아 "알림음이 계속 울려. 터치로
    // 꺼져야 하는데"(2026-08-13 사용자)가 됐다. 그래서 소리는 앱이 MediaPlayer 로
    // 직접 낸다 — 반복 금지(isLooping=false), 터치·알림 닫기에서 stopAlarmRing().

    private var alarmPlayer: MediaPlayer? = null
    private val alarmSoundHandler = Handler(Looper.getMainLooper())
    private val alarmSoundCap = Runnable { releaseAlarmSound() }

    /*
     * 🚨 **소리가 저 혼자 끝난 것**과 **사람이 알람을 끈 것**은 다른 일이다
     *    (2026-08-18 사용자: *"30초 터지기로 한 거 아닌가. 두 번인가 터지고 마는데"*).
     *
     * 그전에는 둘을 한 함수로 묶어 놨었다. 그래서 [MediaPlayer] 의 재생이 끝나면
     * `setOnCompletionListener` 가 [stopAlarmRing] 을 부르고, 거기서 터짐까지 같이
     * 껐다. **기본 알림음은 2~4초**라 터짐이 두 번쯤 하고 멎었다 —
     * 30초로 늘려 놓은 것이 소리 길이에 묶여 있었던 셈이다.
     *
     * 소리와 터짐은 **길이가 다른 별개의 일**이다. 그래서 함수를 둘로 가른다:
     *  · [releaseAlarmSound] — 소리만 거둔다. 재생이 끝났을 때·안전망이 부른다
     *  · [stopAlarmRing]     — **사람이 껐을 때.** 소리도 터짐도 함께 멈춘다
     */

    /** 소리만 거둔다. **터짐은 건드리지 않는다.** */
    private fun releaseAlarmSound() {
        alarmSoundHandler.removeCallbacks(alarmSoundCap)
        alarmPlayer?.let { p -> runCatching { p.stop() }; runCatching { p.release() } }
        alarmPlayer = null
    }

    /**
     * 사람이 알람을 껐다 — 소리도 터짐도 멈춘다.
     *
     * 🎆 터짐을 같이 끄는 까닭 (2026-08-17): 알람을 껐는데 조각이 계속 날아다니면
     *    **끈 것이 안 꺼진 것처럼** 보인다.
     */
    private fun stopAlarmRing() {
        releaseAlarmSound()
        stopBurst()
    }

    /** 소리 나는 알림. 잠깐 떴다 사라지므로 상시 알림 하나 원칙과 부딪히지 않는다. */
    private fun ringAlarm(m: Memo) {
        // ⚠️ 안드로이드 8+는 소리가 **채널에 묶인다** — 만든 뒤에는 못 바꾼다.
        //    소리는 위의 직접 재생이 내므로 채널은 **소리 없이** 만든다(_q = quiet).
        //    예전 채널(memo_alarm…)은 소리가 박혀 있어 이름을 갈아탄다.
        val uriStr = m.soundUri
        val chId = if (m.alarmVibrate) "memo_alarm_q_v" else "memo_alarm_q"
        val nm = getSystemService(NOTIFICATION_SERVICE) as NotificationManager
        nm.createNotificationChannel(
            NotificationChannel(
                chId, Lang.s(this, "alarm_channel"), NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = Lang.s(this@OverlayService, "alarm_channel_desc")
                setSound(null, null)
                if (m.alarmVibrate) {
                    enableVibration(true)
                    vibrationPattern = longArrayOf(0, 600, 250, 600, 250, 900)
                }
            }
        )
        // 채널 진동은 폰 설정에 따라 안 올 수도 있다 — 직접도 한 번 떨어 준다.
        // 두 겹이어도 겹쳐 느껴질 뿐, 안 오는 것보다 낫다.
        if (m.alarmVibrate) alarmBuzz()
        // 소리는 직접 낸다. 고른 게 없으면 폰의 기본 알림음.
        // ⚠️ 앞선 **소리만** 거둔다 — 여기서 stopAlarmRing 을 부르면 곧 띄울 터짐까지 죽인다.
        releaseAlarmSound()
        runCatching {
            val soundUri = if (uriStr.isNotEmpty()) Uri.parse(uriStr)
                else RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
            alarmPlayer = MediaPlayer().apply {
                setDataSource(this@OverlayService, soundUri)
                setAudioAttributes(
                    AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_NOTIFICATION)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                        .build()
                )
                isLooping = false
                // 소리가 끝나도 **터짐은 계속 간다** (위 설명). 소리만 거둔다.
                setOnCompletionListener { releaseAlarmSound() }
                prepare()
                start()
            }
            // 파일이 아무리 길어도 이 시간이 지나면 스스로 멈춘다 — 안전망.
            alarmSoundHandler.postDelayed(alarmSoundCap, 30_000L)
            // ⚠️ 소리를 못 내도 **터짐은 살려 둔다.** 소리가 안 나는 상황일수록
            //    눈으로 알리는 것이 더 중요하다.
        }.onFailure { releaseAlarmSound() }
        val body = m.text.trim().ifEmpty { Lang.s(this, "no_memo") }
        val open = PendingIntent.getActivity(
            this, 0, Intent(this, MainActivity::class.java),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )
        // 알림을 옆으로 밀어 지워도 소리가 함께 꺼진다.
        // (알림을 눌러 앱이 열릴 때는 MainActivity 가 STOP_RING 을 보내 준다.)
        val silence = PendingIntent.getService(
            this, 1,
            Intent(this, OverlayService::class.java).setAction(ACTION_STOP_RING),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )
        val n = Notification.Builder(this, chId)
            .setSmallIcon(R.drawable.ic_tile_memo)
            .setContentTitle(Lang.s(this, "app_title"))
            .setContentText(body)
            .setStyle(Notification.BigTextStyle().bigText(body))
            .setCategory(Notification.CATEGORY_REMINDER)
            .setVisibility(Notification.VISIBILITY_PUBLIC)
            .setAutoCancel(true)
            .setContentIntent(open)
            .setDeleteIntent(silence)
            .build()
        // 메모마다 다른 번호를 줘야 여러 개가 겹쳐 사라지지 않는다
        runCatching { nm.notify(ALARM_NOTI_BASE + memos.indexOf(m), n) }
    }

    /**
     * 아직 뜰 때가 안 된 예약 메모를 숨긴다.
     *
     * **편집 모드에서는 숨기지 않고 흐리게만 보여 준다.** 안 보이면 고칠 수도 지울 수도 없다.
     */
    private fun refreshVisibility() {
        memos.forEach { m ->
            val waiting = m.waitingForAlarm()
            // 확인이 끝나고 시간이 지난 메모도 함께 숨긴다 (사용자: "확인창도 지우거나 사라지게")
            val hide = waiting || !m.showOnScreen()
            m.view?.visibility = if (hide && !editMode) View.GONE else View.VISIBLE
            m.view?.alpha = if (hide) 0.45f else 1f
        }
        /*
         * 편집 모드에서도 깜박여 준다.
         *
         * 안 그러면 '확인 받기'를 켠 사람이 **아무 일도 안 일어나는 걸 본다.**
         * 활성화 모드로 넘어가야 비로소 깜박이는데, 그걸 아는 사람이 없다 —
         * 2026-08-09 "깜박임 확인 안 됨"의 절반은 아마 이것이었다.
         * 켠 자리에서 바로 보여야 "됐구나"를 안다.
         */
        if (editMode) {
            stopBlink()
            memos.forEach { m ->
                if (m.awaitingConfirm() && m.confirmBlink) m.view?.let { startBlink(it) }
            }
        }
    }

    /**
     * 오버레이가 도는 동안 반드시 떠 있어야 하는 알림.
     *
     * **'알림에 고정'이 켜져 있으면 여기에 메모를 실어 보낸다.**
     * 그래야 알림이 둘로 늘지 않는다 ([MemoPin] 의 표 참고).
     *
     * 채널이 둘인 이유: 메모를 실을 때는 잠금화면에 보여야 해서 `IMPORTANCE_LOW` 가 필요하고,
     * 그냥 '실행 중'일 때는 `IMPORTANCE_MIN` 으로 최대한 조용히 있는 편이 낫다.
     * ⚠️ 안드로이드는 **이미 만들어진 채널의 중요도를 코드로 바꾸지 못하게** 한다.
     *    그래서 하나를 고쳐 쓰는 대신 **채널 둘을 두고 갈아 끼운다.**
     */

    /**
     * 📏 **메모가 화면 어디에 그려졌는지 잰다** (2026-08-21, 진단용 · [Diag]).
     *
     * ⚠️ **셈을 다시 하지 않는다.** 셈을 다시 하면 그 셈이 맞는지를 재는 꼴이 된다 —
     *    오늘 두 번 그렇게 틀렸다. **안드로이드에게 직접 묻는다**:
     *    · 편집 — 붙어 있는 메모 뷰의 `getLocationOnScreen`
     *    · 통과 — 그 메모를 담은 **창의 실제 params.x/y**
     *    둘 다 "화면의 어디"라 **같은 자로 잰 값**이고, 그래서 바로 견줄 수 있다.
     */
    private fun diagMeasure(mode: String, idx: Int, sx: Int, sy: Int) {
        if (!Diag.ENABLED) return
        val m = memos.getOrNull(idx) ?: return
        Diag.set(
            /*
             * 📐 **레이어가 진짜 (0,0) 에서 시작하는지 눈으로 확인할 값.**
             *
             * 셈에는 **안 쓴다** — 셈은 원점을 0 으로 못 박았다([editLayerParams]).
             * 여기서는 오직 **보고용**으로 재서 알림줄에 적는다. 그러면 아침에
             * 화면 한 장으로 판가름이 난다:
             *   · 레이어(0,0)  → `FLAG_LAYOUT_NO_LIMITS` 가 먹었다. 셈이 맞다
             *   · 레이어(0,63) → 안 먹었다. 그 63 이 곧 어긋나는 양이다
             *
             * ⚠️ 재서 **쓰지 않고 적기만** 하는 것이 핵심이다. 재서 쓰기 시작하면
             *    통과 모드에서 값이 굳는 8/21 사고로 되돌아간다.
             */
            mode, idx, sx, sy, m.x, m.y,
            layerTopLeftForReport()[0], layerTopLeftForReport()[1],
            resources.displayMetrics.widthPixels,
            resources.displayMetrics.heightPixels, statusBarPx()
        )
        runCatching { refreshNotification?.invoke() }
        /*
         * 🚨 **알림에 적는 것만으로는 안 보였다** (2026-08-21, 사흘째).
         *    사용자는 알림창을 내려서 찍는 대신 **화면을 그냥 찍는다.** 당연한 일이다 —
         *    사고가 보이는 곳이 화면이니까. 그래서 **화면 한가운데 뜨는 안내 띠**에 적는다.
         *    모드를 바꿀 때마다 저절로 뜨므로 **사용자가 따로 할 일이 없다.**
         * ⚠️ 잰 값은 창이 붙고 **한 프레임 뒤**에 온다. 그래서 띠를 여기서 한 번 더 띄운다.
         */
        if (Diag.ENABLED) runCatching {
            Toast.makeText(this, Diag.line(), Diag.toastLen()).show()
        }
    }

    /**
     * 📏 통과 묶음에서 **첫 메모의 글자 뷰**가 화면 어디에 놓였는지 잰다 ([Diag]).
     *
     * 🚨 **부르는 자리는 한 줄이어야 한다** (2026-08-21에 창순서 검사가 잡았다).
     *    그 검사는 `wm.addView` **12줄 안에** `bringControlToFront()` 가 오는지를 본다 —
     *    원이 메모에 가리면 **앱이 먹통**이 되는 자리라 양보할 수 없는 규칙이다.
     *    처음엔 부르는 자리에 설명을 넉 줄 달았는데, **코드가 아니라 그 주석이**
     *    규칙을 12줄 밖으로 밀어내 빨간불이 났다. 그래서 설명은 여기 둔다.
     *    ⚠️ 저 자리에 줄을 더 넣지 말 것.
     */
    private fun diagPassMeasureOne(m: Memo, tv: View) {
        if (!Diag.ENABLED) return
        val i = memos.indexOf(m)
        if (i < 0) return
        tv.post {
            val loc = IntArray(2)
            runCatching { tv.getLocationOnScreen(loc) }
                .onSuccess { diagMeasure("P통과", i, loc[0], loc[1]) }
        }
    }

    private fun diagPassMeasure(group: List<PassPiece>) {
        for (g in group) {
            val i = memos.indexOf(g.m)
            if (i < 0) continue
            g.tv.post {
                val loc = IntArray(2)
                runCatching { g.tv.getLocationOnScreen(loc) }
                    .onSuccess { diagMeasure("P통과", i, loc[0], loc[1]) }
            }
        }
    }

    /**
     * 📐 편집 레이어가 화면 어디에서 시작하는지 — **보고용으로만** 잰다 ([Diag]).
     * 셈에는 절대 쓰지 않는다(위 [diagMeasure] 설명). 못 재면 (-1,-1) 로 적어
     * "못 쟀다"와 "0 이다"를 갈라 준다 — 빈 칸이 두 뜻이면 못 읽는 자료다.
     */
    private fun layerTopLeftForReport(): IntArray {
        if (!layerAttached || memoLayer.width <= 0) return intArrayOf(-1, -1)
        val loc = IntArray(2)
        return runCatching { memoLayer.getLocationOnScreen(loc); loc }.getOrDefault(intArrayOf(-1, -1))
    }

    private fun buildNotification(): Notification {
        val pinned = MemoPin.isOn(this)

        val b: Notification.Builder
        if (pinned) {
            MemoPin.ensureChannel(this)
            b = Notification.Builder(this, MemoPin.CHANNEL)
        } else {
            // 🚨 채널 이름이 "overlay" → "overlay_v2" 로 바뀐 이유 (2026-08-08).
            //    예전 채널은 IMPORTANCE_MIN 이었다. MIN 은 **상태표시줄에 아이콘이 안 뜨고**
            //    알림창 맨 아래 '무음' 칸에 접혀 들어간다 — 사용자가 "알림도 안 보여"라고 한 이유다.
            //    그런데 🆘 비상 '끄기' 단추가 바로 이 알림에 달려 있다. **찾을 수 있어야 한다.**
            //    ⚠️ 안드로이드는 이미 만든 채널의 중요도를 코드로 못 올린다 → 새 채널을 판다.
            val chId = "overlay_v2"
            val nm = getSystemService(NOTIFICATION_SERVICE) as NotificationManager
            runCatching { nm.deleteNotificationChannel("overlay") }   // 설정에 유령이 남지 않게
            nm.createNotificationChannel(
                NotificationChannel(
                    chId, Lang.s(this, "overlay_channel"),
                    NotificationManager.IMPORTANCE_LOW
                ).apply {
                    setShowBadge(false)
                    enableVibration(false)
                    setSound(null, null)
                }
            )
            b = Notification.Builder(this, chId)
        }

        b.setSmallIcon(R.drawable.ic_tile_memo)
            .setOngoing(true)
            .setShowWhen(false)

        if (pinned) MemoPin.decorate(this, b)
        else b.setContentTitle(Lang.s(this, "app_title"))
            .setContentText(Lang.s(this, "overlay_running"))

        /*
         * 📏 **진단용 자([Diag]) — 어느 갈래든 붙는다** (2026-08-21).
         *
         * 🚨 첫 판은 `else` 안에만 붙여 놨다. 그런데 사용자가 **「알림에 고정」을 켜 두면**
         *    알림을 [MemoPin] 이 그려서 **숫자가 아예 안 떴다** — 자를 만들어 놓고
         *    자가 안 보였다. 그래서 `if/else` **밖으로** 뺐다.
         * ⚠️ `setSubText` 를 쓴다. 알림을 펼치지 않아도 머리줄에 보이므로
         *    사용자가 알림창만 내리면 바로 찍을 수 있다.
         */
        if (Diag.ENABLED) {
            val d = Diag.line()
            if (d.isNotEmpty()) b.setSubText(d)
        }

        // 🆘 비상 탈출구 — 오버레이가 화면 터치를 막아 버려도 알림창은 언제나 열린다.
        //    이 단추 한 번이면 서비스가 내려가고 모든 창이 걷힌다.
        //    ⚠️ 없애지 말 것. 사용자가 스스로 빠져나올 수 있는 마지막 길이다.
        b.addAction(
            Notification.Action.Builder(
                Icon.createWithResource(this, R.drawable.ic_tile_memo),
                Lang.s(this, "stop"),
                PendingIntent.getBroadcast(
                    this, 2,
                    Intent(this, MemoActionReceiver::class.java)
                        .setAction(MemoActionReceiver.ACTION_STOP),
                    PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
                )
            ).build()
        )
        return b.build()
    }

    /** 퀵 설정 타일에 "상태가 바뀌었으니 다시 물어보라"고 알린다. */
    private fun refreshTile() {
        runCatching {
            TileService.requestListeningState(
                this, ComponentName(this, MemoTileService::class.java)
            )
        }
    }

    override fun onDestroy() {
        MemoStore.onExternalChange = null
        refreshNotification = null
        watchdogHandler.removeCallbacks(watchdog)
        guidePulseStop()
        stopBlink()
        stopMove()
        stopVoice()
        stopAlarmRing()
        cancelAlarms()
        /*
         * 🚨 **끄는 표시를 먼저 세운다** (2026-08-18 마무리 점검).
         *
         * 예전에는 `isRunning = false` 가 아래 블록 **뒤**에 있었다. 그런데 그 블록의
         * [saveMemos] 는 [scheduleAlarms] 를 함께 부르고, [scheduleAlarms] 는
         * `if (!isRunning) return` 으로 스스로를 막는다 — 그 시점에 아직 참이었다.
         *
         * 그래서 **방금 [cancelAlarms] 로 거둔 알람이 그 자리에서 도로 걸렸다.**
         * 메모짱을 껐는데 알람이 살아남아, 오버레이가 없는 상태에서 소리가 난다.
         * 그때는 [stopAlarmRing] 을 부를 화면이 없어서 **끌 방법이 없다.**
         * 문서에는 *"메모짱을 끄면 알람도 안 울린다"* 고 적혀 있었는데 코드가 달랐다.
         *
         * 표시를 먼저 내리면 [scheduleAlarms] 가 첫 줄에서 돌아간다.
         * (저장 자체는 그대로 된다 — [MemoStore.save] 는 이 표시를 안 본다)
         */
        val wasRunning = isRunning
        isRunning = false
        if (wasRunning) {
            saveMemos()
            clearPassViews()
            detachEditLayer()                          // 활성화 모드였으면 이미 없다
            runCatching { wm.removeView(ctrlButton) }
        }
        // 오버레이가 내려가면 '실행 중' 알림도 함께 사라진다.
        // '알림에 고정'이 켜져 있었다면 여기서 단독 알림으로 되살린다 —
        // 안 그러면 메모가 통째로 안 보이게 된다.
        runCatching { MemoPin.refresh(this) }
        refreshTile()
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null
}
