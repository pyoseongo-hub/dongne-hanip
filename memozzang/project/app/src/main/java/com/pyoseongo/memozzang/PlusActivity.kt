package com.pyoseongo.memozzang

import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat

/**
 * 📦 **묶음 한 장** — 프리미엄에 무엇이 들었는지 보여 주는 화면 (2026-08-15).
 *
 * 사용자 결정: *"판매는 전부 묶음이야. 사는 걸 망설이지 않게,
 * **사는 게 이익이다**라는 감정이 들게."*
 *
 * ## 이 화면이 지키는 것
 *
 * 1. **고를 것이 하나뿐이다.** 낱개 상품이 없다 — 살까 말까만 남는다.
 *    고민이 생기는 자리마다 안 사는 사람이 생긴다.
 * 2. **숫자를 손으로 안 적는다.** 전부 [Plus.bundle] 이 실제 목록에서 센다.
 *    글꼴을 빼면 여기 숫자도 저절로 줄어든다 — 이 화면은 절대 거짓말하지 않는다.
 * 3. **금지어를 안 쓴다.** 후원·기부·응원·커피 한 잔을 쓰지 않는다
 *    (한국에는 팁 문화가 없다 — [Plus] 의 파는 방식 규칙).
 * 4. **자물쇠를 안 그린다.** 자물쇠는 벽을 그리는 그림이다.
 *    여기 있는 것은 벽이 아니라 **목록**이다.
 * 5. **겁주지 않는다.** "곧 잠깁니다" 같은 말을 안 쓴다. 남은 날은 사실만 적는다.
 *
 * 🚨 **없는 말을 안 한다.** 남의 앱 값, 할인율, "원래 ○○원" 같은 것은 안 적는다.
 *    확인 못 한 숫자를 파는 화면에 적으면 그건 광고가 아니라 거짓말이다.
 */
class PlusActivity : AppCompatActivity() {

    private fun dp(v: Int): Int = (v * resources.displayMetrics.density).toInt()

    private fun roundBg(color: Int, radius: Int, strokeColor: Int = 0): GradientDrawable =
        GradientDrawable().apply {
            cornerRadius = dp(radius).toFloat()
            setColor(color)
            if (strokeColor != 0) setStroke(dp(2), strokeColor)
        }

    private fun text(s: String, size: Float, color: String, bold: Boolean = false): TextView =
        TextView(this).apply {
            text = s
            textSize = size
            setTextColor(Color.parseColor(color))
            if (bold) typeface = Typeface.DEFAULT_BOLD
        }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(24), dp(28), dp(24), dp(30))
        }

        root.addView(text(Lang.s(this, "plus_title"), 28f, "#FFFFFF", bold = true))
        root.addView(text(Lang.s(this, "plus_sub"), 14.5f, "#9AA3B5").apply {
            setPadding(0, dp(6), 0, dp(18))
            setLineSpacing(dp(3).toFloat(), 1f)
        })

        /*
         * ── 맨 위는 **값이 아니라 "60일 무료"** 다 (2026-08-15 사용자가 정리해 준 말).
         *
         * > *"60일 무료. 프리미엄 기능은 60일간 무료로 쓸 수 있습니다.
         * >  기본 기능도 광고 없이 평생 무료. **사용해 봐야 값어치를 알고 아낌없이 결제.**"*
         *
         * 값을 먼저 들이밀면 **써 보기도 전에** 값어치를 재게 된다 — 그 판단은 반드시
         * 진다. 아직 아무것도 안 써 봤으니 값어치가 0으로 보인다.
         * 순서를 뒤집는다: **먼저 60일 무료 → 무엇이 들었나 → 그러고 나서 값.**
         */
        val freeCard = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            background = roundBg(Color.parseColor("#13251A"), 18, Color.parseColor("#2E6B45"))
            setPadding(dp(20), dp(18), dp(20), dp(20))
        }
        freeCard.addView(text(
            Lang.s(this, "plus_60_title").replace("%d", Plus.TRIAL_DAYS.toString()),
            30f, "#8CD9A6", bold = true
        ))
        freeCard.addView(text(
            Lang.s(this, "plus_60_body").replace("%d", Plus.TRIAL_DAYS.toString()),
            14.5f, "#CFE3D6"
        ).apply {
            setPadding(0, dp(8), 0, 0)
            setLineSpacing(dp(3).toFloat(), 1f)
        })
        freeCard.addView(text(Lang.s(this, "plus_forever"), 14.5f, "#FFE082", bold = true).apply {
            setPadding(0, dp(12), 0, 0)
            setLineSpacing(dp(3).toFloat(), 1f)
        })
        root.addView(freeCard, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply { bottomMargin = dp(14) })

        // ── 지금 상태 (체험 중이면 남은 날) ─────────────────────
        val state = when {
            Plus.bought(this) -> Lang.s(this, "plus_owned")
            Plus.inTrial(this) ->
                Lang.s(this, "plus_trial_left").replace("%d", Plus.daysLeft(this).toString())
            else -> Lang.s(this, "plus_trial_over")
        }
        root.addView(text(state, 15f, "#8CD9A6", bold = true).apply {
            background = roundBg(Color.parseColor("#14251B"), 14)
            setPadding(dp(16), dp(12), dp(16), dp(12))
        }, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply { bottomMargin = dp(18) })

        // ── 묶음 목록 ────────────────────────────────────────
        root.addView(text(
            Lang.s(this, "plus_all_in").replace("%d", Plus.bundleCount().toString()),
            17f, "#F2F4F8", bold = true
        ).apply { setPadding(0, 0, 0, dp(10)) })

        Plus.bundle().forEach { item ->
            val c = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                background = roundBg(Color.parseColor("#1B212C"), 16, Color.parseColor("#262D3A"))
                setPadding(dp(18), dp(14), dp(18), dp(15))
            }
            val head = Lang.s(this, item.titleKey) +
                    if (item.count > 0) "  ${item.count}" else ""
            c.addView(text(head, 16.5f, "#FFE082", bold = true))
            c.addView(text(Lang.s(this, item.bodyKey), 14f, "#C7CCD8").apply {
                setPadding(0, dp(6), 0, 0)
                setLineSpacing(dp(2).toFloat(), 1f)
            })
            root.addView(c, LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { bottomMargin = dp(10) })
        }

        // ── 약속 세 줄 — 망설이는 이유를 하나씩 없앤다 ──────────
        // 사람이 결제를 망설이는 이유는 값이 아니라 **모르는 것**이다:
        // 또 받나 · 매달 나가나 · 인터넷으로 뭘 보내나. 셋 다 여기서 답한다.
        val promise = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            background = roundBg(Color.parseColor("#141A24"), 16, Color.parseColor("#22303F"))
            setPadding(dp(18), dp(16), dp(18), dp(16))
        }
        promise.addView(text(Lang.s(this, "plus_promise_t"), 16f, "#F2F4F8", bold = true))
        listOf("plus_promise_1", "plus_promise_2", "plus_promise_3").forEach { k ->
            promise.addView(text("· " + Lang.s(this, k), 14f, "#B9C0CE").apply {
                setPadding(0, dp(8), 0, 0)
                setLineSpacing(dp(2).toFloat(), 1f)
            })
        }
        root.addView(promise, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply { topMargin = dp(8); bottomMargin = dp(16) })

        // ── 값 — 목록을 다 보고 난 **뒤에** 말한다 ─────────────
        //    사용자 말대로다: "사용해 봐야 값어치를 알고 아낌없이 결제."
        //    무엇이 들었는지 다 본 다음에 값을 보면, 값이 비교 대상을 갖는다.
        val priceCard = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            background = roundBg(Color.parseColor("#2A2413"), 18, Color.parseColor("#7A6420"))
            setPadding(dp(20), dp(18), dp(20), dp(20))
        }
        priceCard.addView(text(
            Lang.s(this, "plus_price").replace("%d", "%,d".format(Plus.PRICE_KRW)),
            30f, "#FFD54F", bold = true
        ))
        priceCard.addView(text(Lang.s(this, "plus_once"), 14.5f, "#E8DFC4").apply {
            setPadding(0, dp(8), 0, 0)
            setLineSpacing(dp(3).toFloat(), 1f)
        })
        root.addView(priceCard, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply { bottomMargin = dp(14) })

        // ── 살 자리 ──────────────────────────────────────────
        // ⚠️ 결제는 **아직 없다**. 있는 척하지 않는다 — 눌렀는데 아무 일도 안 나는 것이
        //    가장 나쁘다. 지금은 "체험 중이라 살 필요가 없다"고 사실대로 말한다.
        //    결제를 붙이는 날 이 한 곳만 고치면 된다 (Plus.setBought 로 이어진다).
        root.addView(text(Lang.s(this, "plus_buy"), 18f, "#141414", bold = true).apply {
            gravity = android.view.Gravity.CENTER
            background = roundBg(Color.parseColor("#FFD54F"), 26)
            setPadding(dp(20), dp(16), dp(20), dp(16))
            setOnClickListener {
                Toast.makeText(
                    this@PlusActivity, Lang.s(this@PlusActivity, "plus_not_yet"),
                    Toast.LENGTH_LONG
                ).show()
            }
        }, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT
        ))
        root.addView(text(Lang.s(this, "plus_free_note"), 13f, "#7C8598").apply {
            setPadding(0, dp(14), 0, 0)
            setLineSpacing(dp(2).toFloat(), 1f)
        })

        val scroll = ScrollView(this).apply {
            addView(root)
            isFillViewport = true
            setBackgroundColor(Color.parseColor("#0A0D13"))
        }
        ViewCompat.setOnApplyWindowInsetsListener(scroll) { v, insets ->
            val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars())
            v.setPadding(0, bars.top, 0, bars.bottom)
            insets
        }
        setContentView(scroll)
    }
}
