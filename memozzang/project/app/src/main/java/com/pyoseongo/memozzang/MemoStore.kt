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
    var textSize: Float = 20f,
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
    var alarmShown: Boolean = false
) {
    var view: TextView? = null

    companion object {
        val DEFAULT_COLOR: Int = Color.parseColor("#FFEB3B")

        /** 새 메모는 테를 두른 채로 시작한다 — 안 보이는 것보다 낫다. */
        const val DEFAULT_OUTLINE = 6

        const val ALARM_OFF = 0
        const val ALARM_SHOW = 1    // 그때 띄우기 (그전에는 숨어 있다)
        const val ALARM_SOUND = 2   // 계속 띄우고, 그 시각에 소리
    }

    /** 아직 뜰 때가 안 된 예약 메모인가. 활성화 모드에서는 숨긴다. */
    fun waitingForAlarm(): Boolean = alarmMode == ALARM_SHOW && !alarmShown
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
                        o.optDouble("size", 20.0).toFloat(),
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
                        o.optBoolean("alarmShown", false)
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
                }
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

    /** 알림·위젯에 뿌릴 줄 목록. 빈 메모는 뺀다. 녹음이 붙은 메모는 🎙 를 앞에 단다. */
    fun textLines(ctx: Context): List<String> =
        load(ctx).mapNotNull { m ->
            // 아직 뜰 때가 안 된 예약 메모는 알림·위젯에도 나오면 안 된다.
            // 화면에서만 숨기고 여기서 새어 나가면 '그때 띄우기'가 아니게 된다.
            if (m.waitingForAlarm()) return@mapNotNull null
            val body = m.text.trim()
            val mark = if (VoiceMemo.exists(ctx, m.voice)) "🎙 " else ""
            // 글 없이 녹음만 붙은 메모도 있으니 둘 다 비었을 때만 뺀다
            if (body.isEmpty() && mark.isEmpty()) null else mark + body
        }
}
