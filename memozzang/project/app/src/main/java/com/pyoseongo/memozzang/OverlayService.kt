package com.pyoseongo.memozzang

import android.app.AlertDialog
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.ComponentName
import android.content.Intent
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.IBinder
import android.provider.Settings
import android.service.quicksettings.TileService
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.ViewConfiguration
import android.view.WindowManager
import android.widget.Button
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.HorizontalScrollView
import android.widget.LinearLayout
import android.widget.SeekBar
import android.widget.TextView
import android.widget.Toast
import kotlin.math.abs

class OverlayService : Service() {

    companion object {
        /** 퀵 설정 타일이 켜짐/꺼짐을 표시하려면 서비스가 떠 있는지 알아야 한다. */
        @Volatile
        var isRunning: Boolean = false
            private set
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
        } catch (e: Exception) {
            Typeface.DEFAULT
        }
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

    private fun overlayType(): Int = WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY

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

        // 권한이 없는 상태로 여기까지 오면(설정에서 방금 껐다든지) addView 가 예외를 던진다.
        // 조용히 죽는 것보다 이유를 알려 주고 끝내는 편이 낫다.
        if (!Settings.canDrawOverlays(this)) {
            Toast.makeText(this, Lang.s(this, "need_permission"), Toast.LENGTH_LONG).show()
            stopSelf()
            return
        }

        wm = getSystemService(WINDOW_SERVICE) as WindowManager

        memoLayer = FrameLayout(this)
        val attached = runCatching { wm.addView(memoLayer, layerParams(touchable = true)) }.isSuccess
        if (!attached) {
            Toast.makeText(this, Lang.s(this, "need_permission"), Toast.LENGTH_LONG).show()
            stopSelf()
            return
        }

        isRunning = true
        refreshTile()

        addControlButton()

        memos.addAll(MemoStore.load(this))
        if (memos.isEmpty()) {
            memos.add(Memo(Lang.s(this, "first_memo"), dp(30), dp(160)))
        }
        memos.forEach { attachMemoView(it) }

        memoLayer.setBackgroundColor(Color.parseColor("#22000000"))
        showEditBar()
        Toast.makeText(this, Lang.s(this, "edit_hint"), Toast.LENGTH_LONG).show()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int = START_STICKY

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

        var downX = 0f
        var downY = 0f
        var startX = 0
        var startY = 0
        var moved = false
        var downTime = 0L
        ctrlButton.setOnTouchListener { _, e ->
            when (e.action) {
                MotionEvent.ACTION_DOWN -> {
                    downX = e.rawX; downY = e.rawY
                    startX = p.x; startY = p.y
                    moved = false; downTime = System.currentTimeMillis()
                    true
                }
                MotionEvent.ACTION_MOVE -> {
                    // gravity 가 END 라 x 는 오른쪽에서부터 잰다 — 부호가 반대다
                    val dx = downX - e.rawX
                    val dy = e.rawY - downY
                    if (abs(dx) > touchSlop || abs(dy) > touchSlop) moved = true
                    p.x = startX + dx.toInt()
                    p.y = startY + dy.toInt()
                    runCatching { wm.updateViewLayout(ctrlButton, p) }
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
        runCatching { wm.updateViewLayout(memoLayer, layerParams(touchable = editMode)) }
        ctrlButton.background = circleDrawable(if (editMode) RED else GREEN)
        memoLayer.setBackgroundColor(
            if (editMode) Color.parseColor("#22000000") else Color.TRANSPARENT
        )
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
                val m = Memo(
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

    private fun attachMemoView(m: Memo) {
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

        var downRawX = 0f
        var downRawY = 0f
        var startLeft = 0
        var startTop = 0
        var moved = false

        tv.setOnTouchListener { v, e ->
            when (e.action) {
                MotionEvent.ACTION_DOWN -> {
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
                    lp.leftMargin = startLeft + dx.toInt()
                    lp.topMargin = startTop + dy.toInt()
                    v.layoutParams = lp
                    true
                }
                MotionEvent.ACTION_UP -> {
                    m.x = lp.leftMargin
                    m.y = lp.topMargin
                    // 옮긴 위치는 바로 저장한다.
                    // v1 은 모드를 전환할 때만 저장해서, 옮기다 앱이 죽으면 위치가 되돌아갔다.
                    if (moved) saveMemos() else editMemo(m)
                    true
                }
                MotionEvent.ACTION_CANCEL -> {
                    m.x = lp.leftMargin
                    m.y = lp.topMargin
                    true
                }
                else -> false
            }
        }
    }

    // ---------- 메모 편집 (폰트 선택 + 실시간 미리보기) ----------
    private fun editMemo(m: Memo) {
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

    /** 저장하면 알림 메모와 홈 위젯도 같이 갱신된다 ([MemoStore.save] 안에서 처리). */
    private fun saveMemos() = MemoStore.save(this, memos)

    private fun buildNotification(): Notification {
        val chId = "overlay"
        val ch = NotificationChannel(
            chId, Lang.s(this, "overlay_channel"), NotificationManager.IMPORTANCE_MIN
        )
        (getSystemService(NOTIFICATION_SERVICE) as NotificationManager)
            .createNotificationChannel(ch)
        return Notification.Builder(this, chId)
            .setContentTitle(Lang.s(this, "app_title"))
            .setContentText(Lang.s(this, "overlay_running"))
            .setSmallIcon(R.drawable.ic_tile_memo)
            .setOngoing(true)
            .build()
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
        if (isRunning) {
            saveMemos()
            runCatching { wm.removeView(memoLayer) }
            runCatching { wm.removeView(ctrlButton) }
        }
        isRunning = false
        refreshTile()
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null
}
