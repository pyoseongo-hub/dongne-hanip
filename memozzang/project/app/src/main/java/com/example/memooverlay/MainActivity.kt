package com.example.memooverlay

import android.content.Intent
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

class MainActivity : AppCompatActivity() {

    private val langCodes = Lang.codes
    private val langNames = Lang.names

    private fun dp(v: Int): Int = (v * resources.displayMetrics.density).toInt()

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

        root.addView(TextView(this).apply {
            text = Lang.s(this@MainActivity, "desc_exit")
            textSize = 16f
            typeface = Typeface.DEFAULT_BOLD
            setTextColor(Color.parseColor("#C7CCD8"))
            gravity = Gravity.CENTER
            background = roundBg(Color.parseColor("#26303F"), 14)
            setPadding(dp(14), dp(10), dp(14), dp(10))
        }, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.WRAP_CONTENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply {
            gravity = Gravity.CENTER_HORIZONTAL
            topMargin = dp(10); bottomMargin = dp(26)
        })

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
                android.R.layout.simple_spinner_dropdown_item, langNames
            )
            setSelection(langCodes.indexOf(Lang.get(this@MainActivity)))
            onItemSelectedListener = object : android.widget.AdapterView.OnItemSelectedListener {
                override fun onItemSelected(
                    p: android.widget.AdapterView<*>?, v: android.view.View?, pos: Int, id: Long
                ) {
                    if (langCodes[pos] != Lang.get(this@MainActivity)) {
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

        root.addView(TextView(this).apply {
            text = Lang.s(this@MainActivity, "start")
            textSize = 19f
            typeface = Typeface.DEFAULT_BOLD
            setTextColor(Color.parseColor("#141414"))
            gravity = Gravity.CENTER
            background = roundBg(Color.parseColor("#FFCB4D"), 30)
            elevation = dp(4).toFloat()
            setPadding(0, dp(16), 0, dp(16))
            setOnClickListener { startOverlay() }
        }, LinearLayout.LayoutParams(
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

        setContentView(ScrollView(this).apply {
            addView(root)
            isFillViewport = true
            setBackgroundColor(Color.parseColor("#0A0D13"))
        })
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
