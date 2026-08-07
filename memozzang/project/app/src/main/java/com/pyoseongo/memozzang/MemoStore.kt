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
    var voice: String? = null
) {
    var view: TextView? = null

    companion object {
        val DEFAULT_COLOR: Int = Color.parseColor("#FFEB3B")
    }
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
                        o.optString("voice", "").ifEmpty { null }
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
            val body = m.text.trim()
            val mark = if (VoiceMemo.exists(ctx, m.voice)) "🎙 " else ""
            // 글 없이 녹음만 붙은 메모도 있으니 둘 다 비었을 때만 뺀다
            if (body.isEmpty() && mark.isEmpty()) null else mark + body
        }
}
