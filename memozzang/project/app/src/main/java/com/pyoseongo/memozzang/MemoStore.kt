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
 */
data class Memo(
    var text: String,
    var x: Int,
    var y: Int,
    var textSize: Float = 20f,
    var textColor: Int = DEFAULT_COLOR,
    var bgAlpha: Int = 0,
    var font: String = "sans-serif"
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
                        o.optString("font", "sans-serif")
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

    /** 알림·위젯에 뿌릴 줄 목록. 빈 메모는 뺀다. */
    fun textLines(ctx: Context): List<String> =
        load(ctx).map { it.text.trim() }.filter { it.isNotEmpty() }
}
