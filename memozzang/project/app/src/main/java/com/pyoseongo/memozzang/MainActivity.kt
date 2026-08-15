package com.pyoseongo.memozzang

import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.view.Gravity
import android.view.View
import android.widget.ArrayAdapter
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.Spinner
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat

class MainActivity : AppCompatActivity() {

    // 맨 앞이 '자동(폰 설정)'이다. 외국인이 깔았을 때 폰 언어를 그대로 따르게 하려는 것.
    private val langCodes = Lang.pickerCodes

    private fun dp(v: Int): Int = (v * resources.displayMetrics.density).toInt()

    /**
     * ✍️ 맨 아래에 음각으로 새길 이름. **빈 칸이면 아무것도 안 그린다.**
     *
     * 여기 한 줄만 고치면 된다 — 고칠 자리를 하나로 모아 둔 이유다.
     * ⚠️ 사람 이름이라 **번역 대상이 아니다** (Lang 에 안 넣는다).
     */
    private val SIGNATURE = "표성오"

    private fun roundBg(color: Int, radius: Int, strokeColor: Int = 0): GradientDrawable =
        GradientDrawable().apply {
            cornerRadius = dp(radius).toFloat()
            setColor(color)
            if (strokeColor != 0) setStroke(dp(1), strokeColor)
        }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (Build.VERSION.SDK_INT >= 33) {
            requestPermissions(arrayOf(android.Manifest.permission.POST_NOTIFICATIONS), 1)
        }
        // 화면 구성은 onResume 이 맡는다 — onCreate 뒤에 반드시 한 번 불리므로 여기서는 부르지 않는다.
    }

    /**
     * 알림의 '고정 해제' 버튼이나 퀵 설정 타일로 상태를 바꾸고 돌아올 수 있다.
     * 그때 화면의 켜짐/꺼짐 표시가 틀어지지 않도록 다시 그린다.
     */
    override fun onResume() {
        super.onResume()
        // 알람 알림을 눌러 앱이 열렸을 수 있다 — 울리고 있는 알람 소리부터 끈다.
        if (OverlayService.isRunning) {
            runCatching {
                startService(
                    Intent(this, OverlayService::class.java)
                        .setAction(OverlayService.ACTION_STOP_RING)
                )
            }
        }
        buildUi()
    }

    private fun stepCard(dotColor: Int, step: String, text: String): LinearLayout {
        val card = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            background = roundBg(Color.parseColor("#1B212C"), 18, Color.parseColor("#262D3A"))
            setPadding(dp(18), dp(16), dp(18), dp(16))
            elevation = dp(2).toFloat()
        }
        val dot = TextView(this).apply {
            background = GradientDrawable().apply {
                shape = GradientDrawable.OVAL
                setColor(dotColor)
            }
            layoutParams = LinearLayout.LayoutParams(dp(32), dp(32))
        }
        val textCol = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(16), 0, 0, 0)
        }
        textCol.addView(TextView(this).apply {
            this.text = step
            textSize = 11.5f
            setTextColor(Color.parseColor("#7C8598"))
            typeface = Typeface.DEFAULT_BOLD
            letterSpacing = 0.08f
        })
        textCol.addView(TextView(this).apply {
            this.text = text
            textSize = 16.5f
            setTextColor(Color.parseColor("#F2F4F8"))
            setPadding(0, dp(2), 0, 0)
        })
        card.addView(dot)
        card.addView(textCol)
        return card
    }

    /**
     * "메모가 보이는 곳" 목록의 카드 한 장.
     *
     * [state] 가 있으면 오른쪽에 켜짐/꺼짐을 표시하는 카드(누를 수 있는 것),
     * 없으면 안내만 하는 카드다.
     */
    private fun placeCard(
        title: String,
        hint: String,
        state: TextView? = null,
        onClick: (() -> Unit)? = null
    ): LinearLayout {
        val card = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            background = roundBg(Color.parseColor("#1B212C"), 18, Color.parseColor("#262D3A"))
            setPadding(dp(18), dp(14), dp(18), dp(14))
            onClick?.let { handler -> setOnClickListener { handler() } }
        }
        val col = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        col.addView(TextView(this).apply {
            text = title
            textSize = 15.5f
            setTextColor(Color.parseColor("#F2F4F8"))
        })
        col.addView(TextView(this).apply {
            text = hint
            textSize = 12.5f
            setTextColor(Color.parseColor("#7C8598"))
            setPadding(0, dp(3), 0, 0)
        })
        card.addView(
            col,
            LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
        )
        state?.let { card.addView(it) }
        return card
    }

    /**
     * 알림이 **실제로 알림창에 뜨는** 상태인가.
     *
     * 권한만 보면 모자란다 — 사용자가 설정에서 앱 알림을 통째로 껐을 수도 있다.
     * 그러면 알림 메모도, 🆘 비상 '메모 끄기' 단추도 같이 사라진다.
     */
    private fun hasNotifPermission(): Boolean {
        if (Build.VERSION.SDK_INT >= 33 &&
            checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) !=
            PackageManager.PERMISSION_GRANTED
        ) return false
        return runCatching {
            (getSystemService(android.app.NotificationManager::class.java))
                .areNotificationsEnabled()
        }.getOrDefault(true)
    }

    /**
     * 알림을 켜러 가는 길.
     *
     * ⚠️ `requestPermissions` 만으로는 부족하다. **두 번 거절당한 뒤에는 아무 일도 안 일어난다** —
     * 사용자는 눌렀는데 화면이 그대로라 앱이 고장 난 줄 안다.
     * 그래서 설정 화면을 **직접 열어 준다.** 거기엔 켜는 스위치가 눈에 보인다.
     */
    private fun openNotifSettings() {
        if (Build.VERSION.SDK_INT >= 33) {
            requestPermissions(arrayOf(android.Manifest.permission.POST_NOTIFICATIONS), 1)
        }
        val ok = runCatching {
            startActivity(
                Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                    .putExtra(Settings.EXTRA_APP_PACKAGE, packageName)
            )
        }.isSuccess
        if (!ok) runCatching {
            startActivity(
                Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS)
                    .setData(Uri.parse("package:$packageName"))
            )
        }
    }

    /**
     * 폰이 알림에 대해 실제로 답하는 값을 **그대로** 적는다. 해석하지 않는다.
     *
     * 이 줄 하나면 "알림이 안 보인다"의 원인이 셋 중 어디인지 바로 갈린다:
     * 권한 · 앱 전체 스위치 · 채널 스위치.
     */
    private fun notifDiagnosis(): String {
        val nm = getSystemService(android.app.NotificationManager::class.java)
        val perm = if (Build.VERSION.SDK_INT < 33) "필요없음(≤12)"
        else if (checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) ==
            PackageManager.PERMISSION_GRANTED
        ) "허용" else "거부"
        val appOn = runCatching { nm.areNotificationsEnabled() }.getOrDefault(true)
        val ch = runCatching { nm.getNotificationChannel("overlay_v2") }.getOrNull()
        val chTxt = when {
            ch == null -> "아직없음"
            ch.importance == android.app.NotificationManager.IMPORTANCE_NONE -> "꺼짐"
            else -> "켜짐(중요도 ${ch.importance})"
        }
        return "권한 $perm · 앱알림 ${if (appOn) "켜짐" else "꺼짐"} · 채널 $chTxt"
    }

    /** 시험 알림. 이것도 안 뜨면 원인은 앱 밖(폰 설정)에 있다. */
    private fun sendTestNotification() {
        val nm = getSystemService(android.app.NotificationManager::class.java)
        runCatching {
            nm.createNotificationChannel(
                android.app.NotificationChannel(
                    "test", "시험 알림", android.app.NotificationManager.IMPORTANCE_DEFAULT
                )
            )
            nm.notify(
                999,
                android.app.Notification.Builder(this, "test")
                    .setSmallIcon(R.drawable.ic_tile_memo)
                    .setContentTitle(Lang.s(this, "app_title"))
                    .setContentText(Lang.s(this, "notif_test"))
                    .setAutoCancel(true)
                    .build()
            )
        }
        Toast.makeText(this, notifDiagnosis(), Toast.LENGTH_LONG).show()
    }

    private fun styleStateChip(tv: TextView, on: Boolean) {
        tv.text = Lang.s(this, if (on) "on" else "off")
        tv.textSize = 13f
        tv.typeface = Typeface.DEFAULT_BOLD
        tv.setTextColor(
            if (on) Color.parseColor("#141414") else Color.parseColor("#9AA3B5")
        )
        tv.background = roundBg(
            if (on) Color.parseColor("#FFCB4D") else Color.TRANSPARENT,
            20,
            if (on) 0 else Color.parseColor("#333B4C")
        )
        tv.setPadding(dp(14), dp(6), dp(14), dp(6))
    }

    private fun buildUi() {
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            background = GradientDrawable(
                GradientDrawable.Orientation.TOP_BOTTOM,
                intArrayOf(
                    Color.parseColor("#161C29"),
                    Color.parseColor("#0A0D13")
                )
            )
            setPadding(dp(24), dp(36), dp(24), dp(30))
        }

        // 앱 아이콘 이미지 (은은한 원형 배경 위에 실제 아이콘 겹치기)
        val iconWrapper = android.widget.FrameLayout(this).apply {
            layoutParams = LinearLayout.LayoutParams(dp(88), dp(88)).apply {
                gravity = Gravity.CENTER_HORIZONTAL
                bottomMargin = dp(14)
            }
        }
        iconWrapper.addView(
            View(this).apply {
                background = GradientDrawable().apply {
                    shape = GradientDrawable.OVAL
                    setColor(Color.parseColor("#1E2534"))
                }
            },
            android.widget.FrameLayout.LayoutParams(dp(88), dp(88))
        )
        iconWrapper.addView(
            ImageView(this).apply { setImageResource(R.drawable.ic_memo) },
            android.widget.FrameLayout.LayoutParams(dp(60), dp(60)).apply {
                gravity = Gravity.CENTER
            }
        )
        root.addView(iconWrapper)

        root.addView(TextView(this).apply {
            text = Lang.s(this@MainActivity, "app_title")
            textSize = 32f
            typeface = Typeface.DEFAULT_BOLD
            setTextColor(Color.WHITE)
            gravity = Gravity.CENTER
            letterSpacing = 0.02f
            setPadding(0, 0, 0, dp(8))
        })
        root.addView(TextView(this).apply {
            text = Lang.s(this@MainActivity, "desc_main")
            textSize = 15.5f
            setTextColor(Color.parseColor("#9AA3B5"))
            gravity = Gravity.CENTER
            setPadding(dp(10), 0, dp(10), dp(28))
        })

        fun addCard(v: LinearLayout) {
            root.addView(v, LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { bottomMargin = dp(10) })
        }
        addCard(stepCard(Color.parseColor("#E53935"), "STEP 1", Lang.s(this, "desc_red")))
        addCard(stepCard(Color.parseColor("#E53935"), "STEP 2", Lang.s(this, "desc_red2")))
        addCard(stepCard(Color.parseColor("#43A047"), "STEP 3", Lang.s(this, "desc_green")))

        // 📖 설명서 (2026-08-11 사용자 요청) — 그림으로 보는 사용법 화면을 연다.
        //    회색 카드로 두면 묻힌다 (2026-08-11 사용자: "가독성 떨어져 눈에 잘 보이게") —
        //    노란 테두리 + 노란 제목으로 다른 카드와 확실히 갈라 놓는다.
        val guideCard = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            background = roundBg(Color.parseColor("#26210E"), 18, Color.parseColor("#FFCB4D"))
            setPadding(dp(18), dp(15), dp(18), dp(15))
            setOnClickListener { startActivity(Intent(this@MainActivity, GuideActivity::class.java)) }
        }
        guideCard.addView(TextView(this).apply {
            text = "📖 " + Lang.s(this@MainActivity, "guide_label")
            textSize = 17.5f
            typeface = Typeface.DEFAULT_BOLD
            setTextColor(Color.parseColor("#FFCB4D"))
        })
        guideCard.addView(TextView(this).apply {
            text = Lang.s(this@MainActivity, "guide_hint")
            textSize = 13.5f
            setTextColor(Color.parseColor("#E8DDB8"))
            setPadding(0, dp(3), 0, 0)
        })
        addCard(guideCard)

        // 회색 위 회색이라 안 보였다 (2026-08-11 사용자: "가독성 떨어져") —
        // 끄는 방법은 안전 정보라 묻히면 안 된다. 빨간 원과 이어지는 붉은 톤 + 흰 글씨.
        root.addView(TextView(this).apply {
            text = Lang.s(this@MainActivity, "desc_exit")
            textSize = 16.5f
            typeface = Typeface.DEFAULT_BOLD
            setTextColor(Color.parseColor("#FFFFFF"))
            gravity = Gravity.CENTER
            background = roundBg(Color.parseColor("#432222"), 14, Color.parseColor("#E57373"))
            setPadding(dp(18), dp(12), dp(18), dp(12))
        }, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.WRAP_CONTENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply {
            gravity = Gravity.CENTER_HORIZONTAL
            topMargin = dp(10); bottomMargin = dp(26)
        })

        // ---- v2: 메모가 보이는 곳 ----
        // 오버레이 창은 잠금화면보다 아래에 그려져서 폰을 잠그면 안 보인다.
        // 알림·위젯은 그 자리를 메우고, 둘 다 '다른 앱 위에 표시' 권한이 필요 없다.
        root.addView(TextView(this).apply {
            text = Lang.s(this@MainActivity, "more_places")
            textSize = 12f
            typeface = Typeface.DEFAULT_BOLD
            setTextColor(Color.parseColor("#7C8598"))
            letterSpacing = 0.08f
            setPadding(dp(4), 0, 0, dp(10))
        })

        // 알림 권한이 없으면 알림이 **조용히 안 뜬다.** 그런데 화면에는 '켜짐'이라고
        // 적혀 있으면 사용자는 앱이 고장 난 줄 안다 (2026-08-08 "알림 안 보이는데").
        // 그래서 켜짐/꺼짐을 **권한까지 보고** 정한다.
        val notifOk = hasNotifPermission()

        // 🆘 알림이 막혀 있으면 **비상 '메모 끄기' 단추까지 같이 사라진다.**
        //    그냥 넘기면 사용자는 갇혔을 때 빠져나올 길이 하나 줄어든 줄도 모른다.
        //    그래서 눈에 띄는 붉은 칸을 맨 위에 세우고, 누르면 바로 설정으로 보낸다.
        if (!notifOk) {
            val warn = TextView(this).apply {
                text = "⚠️ " + Lang.s(this@MainActivity, "notif_blocked") +
                        "\n" + Lang.s(this@MainActivity, "notif_why")
                textSize = 14f
                setTextColor(Color.parseColor("#FFD9D3"))
                background = roundBg(Color.parseColor("#4A2020"), 14, Color.parseColor("#7A3030"))
                setPadding(dp(16), dp(14), dp(16), dp(14))
                setOnClickListener { openNotifSettings() }
            }
            root.addView(warn, LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { bottomMargin = dp(10) })
        }

        val pinChip = TextView(this)
        styleStateChip(pinChip, MemoPin.isOn(this) && notifOk)
        addCard(
            placeCard(
                Lang.s(this, "pin_label"),
                if (notifOk) Lang.s(this, "pin_hint") else Lang.s(this, "notif_blocked"),
                state = pinChip
            ) {
                if (!hasNotifPermission()) {
                    Toast.makeText(this, Lang.s(this, "notif_needed"), Toast.LENGTH_LONG).show()
                    openNotifSettings()
                    return@placeCard
                }
                val turningOn = !MemoPin.isOn(this)
                MemoPin.setOn(this, turningOn)
                styleStateChip(pinChip, turningOn)
            }
        )
        // 🔎 **알림 진단 줄.**
        //    "알림이 안 보인다"를 두 번 눈감고 고쳤다가 두 번 다 못 맞혔다 (2026-08-08).
        //    추측을 멈추고 **폰이 실제로 답하는 값을 그대로 보여 준다.**
        //    누르면 시험 알림을 하나 띄운다 — 그것도 안 뜨면 원인이 앱 밖에 있다는 뜻이다.
        root.addView(TextView(this).apply {
            text = notifDiagnosis() + "\n" + Lang.s(this@MainActivity, "notif_test")
            textSize = 12f
            typeface = Typeface.MONOSPACE
            setTextColor(Color.parseColor("#8A93A6"))
            background = roundBg(Color.parseColor("#141A24"), 12, Color.parseColor("#232B39"))
            setPadding(dp(14), dp(10), dp(14), dp(10))
            setOnClickListener { sendTestNotification() }
        }, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply { bottomMargin = dp(10) })

        addCard(placeCard(Lang.s(this, "widget_label"), Lang.s(this, "widget_hint")))
        addCard(placeCard(Lang.s(this, "tile_label"), Lang.s(this, "tile_hint")))

        // 재부팅하면 오버레이가 사라진다 — '항상 띄워 둔다'는 목적과 어긋난다.
        // 다만 묻지도 않고 부팅 때 뭔가 띄우면 안 되므로 사용자가 켜야 동작한다.
        val bootChip = TextView(this)
        styleStateChip(bootChip, BootReceiver.isOn(this))
        addCard(
            placeCard(
                Lang.s(this, "autostart_label"),
                Lang.s(this, "autostart_hint"),
                state = bootChip
            ) {
                val turningOn = !BootReceiver.isOn(this)
                BootReceiver.setOn(this, turningOn)
                styleStateChip(bootChip, turningOn)
            }
        )

        root.addView(View(this), LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT, dp(16)
        ))

        val langCard = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            background = roundBg(Color.parseColor("#1B212C"), 18, Color.parseColor("#262D3A"))
            setPadding(dp(18), dp(4), dp(12), dp(4))
        }
        langCard.addView(TextView(this).apply {
            text = "🌐"
            textSize = 18f
            setPadding(0, 0, dp(10), 0)
        })
        langCard.addView(Spinner(this).apply {
            adapter = ArrayAdapter(
                this@MainActivity,
                android.R.layout.simple_spinner_dropdown_item,
                Lang.pickerNames(this@MainActivity)
            )
            setSelection(langCodes.indexOf(Lang.saved(this@MainActivity)).coerceAtLeast(0))
            onItemSelectedListener = object : android.widget.AdapterView.OnItemSelectedListener {
                override fun onItemSelected(
                    p: android.widget.AdapterView<*>?, v: android.view.View?, pos: Int, id: Long
                ) {
                    if (langCodes[pos] != Lang.saved(this@MainActivity)) {
                        Lang.set(this@MainActivity, langCodes[pos])
                        recreate()
                    }
                }
                override fun onNothingSelected(p: android.widget.AdapterView<*>?) {}
            }
        }, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
        root.addView(langCard, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply { bottomMargin = dp(26) })

        val startBtn = TextView(this).apply {
            text = Lang.s(this@MainActivity, "start")
            textSize = 19f
            typeface = Typeface.DEFAULT_BOLD
            setTextColor(Color.parseColor("#141414"))
            gravity = Gravity.CENTER
            background = roundBg(Color.parseColor("#FFCB4D"), 30)
            elevation = dp(4).toFloat()
            setPadding(0, dp(16), 0, dp(16))
            setOnClickListener { startOverlay() }
        }
        root.addView(startBtn, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ))

        root.addView(TextView(this).apply {
            text = Lang.s(this@MainActivity, "stop")
            textSize = 17f
            setTextColor(Color.parseColor("#9AA3B5"))
            gravity = Gravity.CENTER
            background = roundBg(Color.TRANSPARENT, 30, Color.parseColor("#333B4C"))
            setPadding(0, dp(14), 0, dp(14))
            setOnClickListener {
                stopService(Intent(this@MainActivity, OverlayService::class.java))
            }
        }, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply { topMargin = dp(12) })

        // 빌드 표시 — 폰에 깔린 게 어느 빌드인지 헷갈리지 않도록 맨 아래에 작게 찍는다
        root.addView(TextView(this).apply {
            text = "v${BuildConfig.VERSION_NAME} · ${BuildConfig.BUILD_STAMP}"
            textSize = 11f
            setTextColor(Color.parseColor("#4A5262"))
            gravity = Gravity.CENTER
            setPadding(0, dp(20), 0, 0)
        })

        /*
         * ✍️ **만든 사람 — 음각으로** (2026-08-15 사용자: *"개인적 욕심.
         * 체크한 부분에 희미하게, 잘 안 보이게 음각으로 내 이름 넣고 싶어."*).
         *
         * 음각(파 넣은 글씨)은 색으로 만드는 게 아니라 **빛으로** 만든다:
         * 글자를 **바탕보다 살짝 어둡게** 칠하고, 바로 **아래에 한 픽셀 밝은 그림자**를 둔다.
         * 그러면 눈이 "이 자리가 파여 있다"고 읽는다 — 위에서 빛이 온다고 여기기 때문이다.
         * (반대로 밝은 글자 + 위쪽 어두운 그림자면 양각이 된다.)
         *
         * ⚠️ **일부러 잘 안 보이게 둔다.** 바탕 #0A0D13 과의 차이가 거의 없다 —
         *    아는 사람 눈에만 들어오는 정도가 '음각'의 뜻이다. 대비를 올리면
         *    그건 그냥 작은 글씨지 새겨 넣은 것이 아니다.
         * ⚠️ 화면에 읽히라고 둔 글이 아니므로 **번역하지 않는다** (Lang 에 안 넣는다).
         *    사람 이름은 언어가 바뀐다고 바뀌지 않는다.
         */
        if (SIGNATURE.isNotBlank()) {
            root.addView(TextView(this).apply {
                text = SIGNATURE
                textSize = 12f
                letterSpacing = 0.28f
                gravity = Gravity.CENTER
                setTextColor(Color.parseColor("#12161F"))          // 바탕(#0A0D13)보다 아주 조금 밝게
                setShadowLayer(0.6f, 0f, 1f, Color.parseColor("#242B39"))  // 아래로 한 겹 — 파인 느낌
                setPadding(0, dp(10), 0, dp(6))
            })
        }

        val scroll = ScrollView(this).apply {
            addView(root)
            isFillViewport = true
            setBackgroundColor(Color.parseColor("#0A0D13"))
        }
        // ⚠️ targetSdk 35 부터 안드로이드가 **화면 끝까지 그리도록 강제**한다(edge-to-edge).
        // 그냥 두면 맨 아래 '메모 끄기'가 내비게이션 바에 가려 잘린다 (2026-08-08 사용자 보고).
        // 시스템 바 높이만큼 안쪽 여백을 준다.
        ViewCompat.setOnApplyWindowInsetsListener(scroll) { v, insets ->
            val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars())
            v.setPadding(0, bars.top, 0, bars.bottom)
            insets
        }
        val frame = android.widget.FrameLayout(this).apply { addView(scroll) }
        setContentView(frame)
        // 🔰 처음 5회: ⬇ 화살표(아래 더 있어요) → '메모 켜기' 펄스
        //    (2026-08-12 사용자: "첫 페이지도 화살표 설명, 메모 켜기 점멸")
        if (!guideRan) {
            guideRan = true
            firstRunGuide(scroll, frame, startBtn)
        }
    }

    // ---------- 🔰 처음 5회 점멸 안내 (첫 화면) ----------
    private val guideHandler = android.os.Handler(android.os.Looper.getMainLooper())
    private var guideRan = false
    private var pulsing: View? = null
    private val pulseTick = object : Runnable {
        override fun run() {
            val v = pulsing ?: return
            val toDim = v.alpha > 0.5f
            v.alpha = if (toDim) 0.15f else 1f
            v.scaleX = if (toDim) 1f else 1.12f
            v.scaleY = if (toDim) 1f else 1.12f
            guideHandler.postDelayed(this, 350)
        }
    }

    private fun pulseStart(v: View) {
        pulseStop()
        pulsing = v
        v.alpha = 1f; v.scaleX = 1.12f; v.scaleY = 1.12f
        guideHandler.postDelayed(pulseTick, 350)
    }

    private fun pulseStop() {
        guideHandler.removeCallbacks(pulseTick)
        pulsing?.let { it.alpha = 1f; it.scaleX = 1f; it.scaleY = 1f }
        pulsing = null
    }

    override fun onPause() {
        super.onPause()
        guideHandler.removeCallbacksAndMessages(null)
        pulseStop()
    }

    /**
     * ⬇ 화살표가 5초(또는 스크롤할 때까지) 펄스 → '메모 켜기' 단추가 5초 펄스.
     * 오버레이 쪽 안내(OverlayService)와 같은 규칙: 처음 5회 · 한 번에 하나 · 재촉 없음.
     */
    private fun firstRunGuide(
        scroll: ScrollView,
        frame: android.widget.FrameLayout,
        startBtn: View
    ) {
        val sp = getSharedPreferences("settings", MODE_PRIVATE)
        val runs = sp.getInt("main_guide_runs", 0) + 1
        if (runs > 5) return
        sp.edit().putInt("main_guide_runs", runs).apply()

        val arrow = TextView(this).apply {
            text = "⬇"
            textSize = 34f
            setTextColor(Color.parseColor("#FFCB4D"))
            setShadowLayer(8f, 0f, 0f, Color.BLACK)
        }
        frame.addView(arrow, android.widget.FrameLayout.LayoutParams(
            android.widget.FrameLayout.LayoutParams.WRAP_CONTENT,
            android.widget.FrameLayout.LayoutParams.WRAP_CONTENT,
            Gravity.BOTTOM or Gravity.END
        ).apply { rightMargin = dp(24); bottomMargin = dp(28) })

        var movedOn = false
        val toStart = Runnable {
            if (movedOn) return@Runnable
            movedOn = true
            arrow.visibility = View.GONE
            // '메모 켜기'는 **누를 때까지** 깜박인다 (2026-08-12 사용자:
            // "5초가 아닌 터치 시까지 점멸") - 누르면 화면이 넘어가며 멈춘다
            pulseStart(startBtn)
        }
        pulseStart(arrow)
        // 화살표만 5초 안전망을 남긴다 - 큰 화면은 스크롤할 게 없어 영영 안 넘어간다
        guideHandler.postDelayed(toStart, 5000)
        scroll.setOnScrollChangeListener { _, _, _, _, _ ->
            guideHandler.removeCallbacks(toStart)
            toStart.run()
            scroll.setOnScrollChangeListener(null)
        }
    }

    private fun startOverlay() {
        if (!Settings.canDrawOverlays(this)) {
            Toast.makeText(this, Lang.s(this, "need_permission"), Toast.LENGTH_LONG).show()
            startActivity(
                Intent(
                    Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                    Uri.parse("package:$packageName")
                )
            )
            return
        }
        val intent = Intent(this, OverlayService::class.java)
        if (Build.VERSION.SDK_INT >= 26) startForegroundService(intent) else startService(intent)
        startActivity(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME))
    }
}
