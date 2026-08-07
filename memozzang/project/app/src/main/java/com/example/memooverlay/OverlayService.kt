package com.example.memooverlay

import android.app.AlertDialog
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.IBinder
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.HorizontalScrollView
import android.widget.LinearLayout
import android.widget.SeekBar
import android.widget.TextView
import android.widget.Toast
import org.json.JSONArray
import org.json.JSONObject

class OverlayService : Service() {

    private lateinit var wm: WindowManager
    private lateinit var memoLayer: FrameLayout
    private lateinit var ctrlButton: View
    private var editMode = true
    private val memos = mutableListOf<MemoData>()

    private val RED = Color.parseColor("#E53935")
    private val GREEN = Color.parseColor("#43A047")

    // 폰트 옵션: 키, 실제 Typeface 패밀리명
    private val fontOptions = listOf(
        "sans-serif" to "sans-serif",
        "serif" to "serif",
        "monospace" to "monospace",
        "casual" to "casual",
        "condensed" to "sans-serif-condensed",
        "black" to "sans-serif-black"
    )

    private fun resolveTypeface(key: String): Typeface {
        return try {
            val family = fontOptions.find { it.first == key }?.second ?: "sans-serif"
            Typeface.create(family, Typeface.NORMAL) ?: Typeface.DEFAULT
        } catch (e: Exception) { Typeface.DEFAULT }
    }

    data class MemoData(
        var text: String,
        var x: Int,
        var y: Int,
        var textSize: Float = 20f,
        var textColor: Int = Color.parseColor("#FFEB3B"),
        var bgAlpha: Int = 0,
        var font: String = "sans-serif"
    ) {
        var view: TextView? = null
    }

    private fun layerParams(touchable: Boolean): WindowManager.LayoutParams {
        var flags = WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN
        if (!touchable) flags = flags or WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE
        return WindowManager.LayoutParams(
            WindowManager.LayoutParams.MATCH_PARENT,
            WindowManager.LayoutParams.MATCH_PARENT,
            overlayType(), flags, PixelFormat.TRANSLUCENT
        )
    }

    private fun overlayType(): Int =
        if (Build.VERSION.SDK_INT >= 26) WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
        else @Suppress("DEPRECATION") WindowManager.LayoutParams.TYPE_PHONE

    private fun dp(v: Int): Int = (v * resources.displayMetrics.density).toInt()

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
        wm = getSystemService(WINDOW_SERVICE) as WindowManager

        memoLayer = FrameLayout(this)
        wm.addView(memoLayer, layerParams(touchable = true))

        addControlButton()

        loadMemos()
        if (memos.isEmpty()) {
            memos.add(MemoData(Lang.s(this, "first_memo"), dp(30), dp(160)))
        }
        memos.forEach { attachMemoView(it) }

        memoLayer.setBackgroundColor(Color.parseColor("#22000000"))
        showEditBar()
        Toast.makeText(this, Lang.s(this, "edit_hint"), Toast.LENGTH_LONG).show()
    }

    private fun circleDrawable(color: Int): GradientDrawable =
        GradientDrawable().apply {
            shape = GradientDrawable.OVAL
            setColor(color)
            setStroke(dp(3), Color.WHITE)
        }

    private fun addControlButton() {
        ctrlButton = View(this).apply {
            background = circleDrawable(RED)
        }
        val size = dp(52)
        val p = WindowManager.LayoutParams(
            size, size, overlayType(),
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.END
            x = dp(12); y = dp(90)
        }

        var downX = 0f; var downY = 0f; var startX = 0; var startY = 0
        var moved = false; var downTime = 0L
        ctrlButton.setOnTouchListener { _, e ->
            when (e.action) {
                MotionEvent.ACTION_DOWN -> {
                    downX = e.rawX; downY = e.rawY
                    startX = p.x; startY = p.y
                    moved = false; downTime = System.currentTimeMillis()
                    true
                }
                MotionEvent.ACTION_MOVE -> {
                    val dx = downX - e.rawX
                    val dy = e.rawY - downY
                    if (Math.abs(dx) > 15 || Math.abs(dy) > 15) moved = true
                    p.x = startX + dx.toInt()
                    p.y = startY + dy.toInt()
                    wm.updateViewLayout(ctrlButton, p)
                    true
                }
                MotionEvent.ACTION_UP -> {
                    if (!moved) {
                        if (System.currentTimeMillis() - downTime > 600) stopSelf()
                        else toggleMode()
                    }
                    true
                }
                else -> false
            }
        }
        wm.addView(ctrlButton, p)
    }

    private fun toggleMode() {
        editMode = !editMode
        wm.updateViewLayout(memoLayer, layerParams(touchable = editMode))
        ctrlButton.background = circleDrawable(if (editMode) RED else GREEN)
        memoLayer.setBackgroundColor(if (editMode) Color.parseColor("#22000000") else Color.TRANSPARENT)
        if (editMode) {
            showEditBar()
            Toast.makeText(this, Lang.s(this, "edit_hint"), Toast.LENGTH_SHORT).show()
        } else {
            hideEditBar()
            saveMemos()
            Toast.makeText(this, Lang.s(this, "pass_hint"), Toast.LENGTH_SHORT).show()
        }
    }

    private var editBar: LinearLayout? = null
    private fun showEditBar() {
        if (editBar != null) return
        val bar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER
            setBackgroundColor(Color.parseColor("#CC222222"))
            setPadding(dp(10), dp(10), dp(10), dp(10))
        }
        val addBtn = Button(this).apply {
            text = Lang.s(this@OverlayService, "new_memo")
            textSize = 17f
            setOnClickListener {
                val m = MemoData(
                    Lang.s(this@OverlayService, "new_memo_text"),
                    dp(40), dp(300)
                )
                memos.add(m); attachMemoView(m); editMemo(m)
            }
        }
        bar.addView(addBtn)
        val lp = FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.WRAP_CONTENT,
            Gravity.BOTTOM
        )
        memoLayer.addView(bar, lp)
        editBar = bar
    }

    private fun hideEditBar() {
        editBar?.let { memoLayer.removeView(it) }
        editBar = null
    }

    private fun attachMemoView(m: MemoData) {
        val tv = TextView(this).apply {
            text = m.text
            textSize = m.textSize
            setTextColor(m.textColor)
            typeface = resolveTypeface(m.font)
            background = memoBg(m.bgAlpha)
            setShadowLayer(3f, 1.5f, 1.5f, Color.parseColor("#66000000"))
            setPadding(dp(10), dp(8), dp(10), dp(8))
        }
        m.view = tv
        val lp = FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.WRAP_CONTENT,
            FrameLayout.LayoutParams.WRAP_CONTENT
        ).apply { leftMargin = m.x; topMargin = m.y }
        memoLayer.addView(tv, lp)

        var dX = 0f; var dY = 0f; var moved = false
        tv.setOnTouchListener { v, e ->
            when (e.action) {
                MotionEvent.ACTION_DOWN -> {
                    dX = e.rawX - lp.leftMargin
                    dY = e.rawY - lp.topMargin
                    moved = false; true
                }
                MotionEvent.ACTION_MOVE -> {
                    val nx = (e.rawX - dX).toInt()
                    val ny = (e.rawY - dY).toInt()
                    if (Math.abs(nx - m.x) > 10 || Math.abs(ny - m.y) > 10) moved = true
                    lp.leftMargin = nx; lp.topMargin = ny
                    v.layoutParams = lp
                    m.x = nx; m.y = ny; true
                }
                MotionEvent.ACTION_UP -> {
                    if (!moved) editMemo(m)
                    true
                }
                else -> false
            }
        }
    }

    // ---------- 메모 편집 (폰트 선택 + 실시간 미리보기) ----------
    private fun editMemo(m: MemoData) {
        val origText = m.text
        val origSize = m.textSize
        val origAlpha = m.bgAlpha
        val origFont = m.font

        val box = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(20), dp(10), dp(20), dp(4))
        }
        val input = EditText(this).apply {
            setText(m.text); minLines = 2; textSize = 18f
        }
        box.addView(input)

        // ---- 폰트 선택 줄 ----
        val fontLabel = TextView(this).apply {
            text = Lang.s(this@OverlayService, "font")
            textSize = 16f
            setPadding(0, dp(14), 0, dp(4))
        }
        box.addView(fontLabel)

        val fontRow = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        val fontButtons = mutableListOf<TextView>()

        fun refreshFontSelection(selectedKey: String) {
            fontButtons.forEach { btn ->
                val key = btn.tag as String
                btn.setBackgroundColor(
                    if (key == selectedKey) Color.parseColor("#FFD54F")
                    else Color.parseColor("#2A2E36")
                )
                btn.setTextColor(
                    if (key == selectedKey) Color.parseColor("#111111")
                    else Color.parseColor("#CCCCCC")
                )
            }
        }

        fontOptions.forEach { (key, family) ->
            val btn = TextView(this).apply {
                text = "Aa"
                textSize = 18f
                tag = key
                typeface = Typeface.create(family, Typeface.NORMAL) ?: Typeface.DEFAULT
                setPadding(dp(18), dp(10), dp(18), dp(10))
                setOnClickListener {
                    m.font = key
                    m.view?.typeface = resolveTypeface(key)
                    refreshFontSelection(key)
                }
            }
            val lp = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { marginEnd = dp(8) }
            fontRow.addView(btn, lp)
            fontButtons.add(btn)
        }
        refreshFontSelection(m.font)
        box.addView(HorizontalScrollView(this).apply { addView(fontRow) })

        // ---- 글자 크기 ----
        val sizeLabel = TextView(this).apply {
            text = "${Lang.s(this@OverlayService, "text_size")}: ${m.textSize.toInt()}"
            textSize = 16f
            setPadding(0, dp(16), 0, 0)
        }
        val sizeBar = SeekBar(this).apply {
            max = 60; progress = m.textSize.toInt() - 10
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                override fun onProgressChanged(s: SeekBar?, v: Int, u: Boolean) {
                    val newSize = (v + 10).toFloat()
                    sizeLabel.text = "${Lang.s(this@OverlayService, "text_size")}: ${newSize.toInt()}"
                    m.view?.textSize = newSize
                }
                override fun onStartTrackingTouch(s: SeekBar?) {}
                override fun onStopTrackingTouch(s: SeekBar?) {}
            })
        }

        // ---- 배경 진하기 ----
        val alphaLabel = TextView(this).apply {
            text = "${Lang.s(this@OverlayService, "bg_alpha")}: ${m.bgAlpha}"
            textSize = 16f
            setPadding(0, dp(14), 0, 0)
        }
        val alphaBar = SeekBar(this).apply {
            max = 200; progress = m.bgAlpha
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                override fun onProgressChanged(s: SeekBar?, v: Int, u: Boolean) {
                    alphaLabel.text = "${Lang.s(this@OverlayService, "bg_alpha")}: $v"
                    m.view?.background = memoBg(v)
                }
                override fun onStartTrackingTouch(s: SeekBar?) {}
                override fun onStopTrackingTouch(s: SeekBar?) {}
            })
        }

        box.addView(sizeLabel); box.addView(sizeBar)
        box.addView(alphaLabel); box.addView(alphaBar)

        val dialog = AlertDialog.Builder(this)
            .setTitle(Lang.s(this, "edit_title"))
            .setView(box)
            .setPositiveButton(Lang.s(this, "save")) { _, _ ->
                m.text = input.text.toString()
                m.textSize = (sizeBar.progress + 10).toFloat()
                m.bgAlpha = alphaBar.progress
                m.view?.apply {
                    text = m.text
                    textSize = m.textSize
                    typeface = resolveTypeface(m.font)
                    background = memoBg(m.bgAlpha)
                }
                saveMemos()
            }
            .setNegativeButton(Lang.s(this, "cancel")) { _, _ ->
                m.text = origText; m.textSize = origSize; m.bgAlpha = origAlpha; m.font = origFont
                m.view?.apply {
                    text = origText
                    textSize = origSize
                    typeface = resolveTypeface(origFont)
                    background = memoBg(origAlpha)
                }
            }
            .setNeutralButton(Lang.s(this, "delete")) { _, _ ->
                m.view?.let { memoLayer.removeView(it) }
                memos.remove(m)
                saveMemos()
            }
            .create()
        dialog.window?.setType(overlayType())
        dialog.show()
    }

    private fun saveMemos() {
        val arr = JSONArray()
        memos.forEach {
            arr.put(JSONObject().apply {
                put("text", it.text); put("x", it.x); put("y", it.y)
                put("size", it.textSize.toDouble())
                put("color", it.textColor); put("alpha", it.bgAlpha)
                put("font", it.font)
            })
        }
        getSharedPreferences("memos", Context.MODE_PRIVATE)
            .edit().putString("data", arr.toString()).apply()
    }

    private fun loadMemos() {
        val raw = getSharedPreferences("memos", Context.MODE_PRIVATE)
            .getString("data", null) ?: return
        val arr = JSONArray(raw)
        for (i in 0 until arr.length()) {
            val o = arr.getJSONObject(i)
            memos.add(
                MemoData(
                    o.getString("text"), o.getInt("x"), o.getInt("y"),
                    o.getDouble("size").toFloat(),
                    o.getInt("color"), o.getInt("alpha"),
                    if (o.has("font")) o.getString("font") else "sans-serif"
                )
            )
        }
    }

    private fun buildNotification(): Notification {
        val chId = "overlay"
        if (Build.VERSION.SDK_INT >= 26) {
            val ch = NotificationChannel(chId, "MemoZzang", NotificationManager.IMPORTANCE_MIN)
            (getSystemService(NOTIFICATION_SERVICE) as NotificationManager).createNotificationChannel(ch)
        }
        val builder = if (Build.VERSION.SDK_INT >= 26)
            Notification.Builder(this, chId) else @Suppress("DEPRECATION") Notification.Builder(this)
        return builder
            .setContentTitle(Lang.s(this, "app_title"))
            .setSmallIcon(android.R.drawable.ic_menu_edit)
            .build()
    }

    override fun onDestroy() {
        saveMemos()
        runCatching { wm.removeView(memoLayer) }
        runCatching { wm.removeView(ctrlButton) }
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null
}
