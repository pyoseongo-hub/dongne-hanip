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
         * ── ① **세는 숫자** — 첫 사용부터 며칠째인지 (2026-08-15 사용자:
         *    *"첫 사용 시 60일간 프리미엄 버전 사용, 숫자 카운팅. 후 무료 버전 전환."*)
         *
         * 남은 날을 **크게** 적는다. 겁주려는 것이 아니라 **사실을 보여 주는 것**이다 —
         * 모른 채 지나갔다가 어느 날 잠기면 그게 배신감이 된다.
         * 그래서 밑에 **끝나면 어떻게 되는지**까지 미리 적어 둔다. 놀랄 일이 없어야 한다.
         */
        val head = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            background = roundBg(Color.parseColor("#13251A"), 18, Color.parseColor("#2E6B45"))
            setPadding(dp(20), dp(18), dp(20), dp(20))
        }
        when {
            Plus.bought(this) -> {
                head.addView(text(Lang.s(this, "plus_owned"), 22f, "#8CD9A6", bold = true))
                head.addView(text(Lang.s(this, "plus_owned_b"), 14.5f, "#CFE3D6").apply {
                    setPadding(0, dp(8), 0, 0); setLineSpacing(dp(3).toFloat(), 1f)
                })
            }
            Plus.inTrial(this) -> {
                head.addView(text(
                    Lang.s(this, "plus_days_left").replace("%d", Plus.daysLeft(this).toString()),
                    34f, "#8CD9A6", bold = true
                ))
                head.addView(text(
                    Lang.s(this, "plus_days_of")
                        .replace("%1", (Plus.daysUsed(this) + 1).toString())
                        .replace("%2", Plus.TRIAL_DAYS.toString()),
                    14f, "#8FA79A"
                ).apply { setPadding(0, dp(4), 0, 0) })
                head.addView(text(Lang.s(this, "plus_after"), 14.5f, "#CFE3D6").apply {
                    setPadding(0, dp(12), 0, 0); setLineSpacing(dp(3).toFloat(), 1f)
                })
            }
            else -> {
                head.addView(text(Lang.s(this, "plus_now_free"), 22f, "#8CD9A6", bold = true))
                head.addView(text(Lang.s(this, "plus_after"), 14.5f, "#CFE3D6").apply {
                    setPadding(0, dp(8), 0, 0); setLineSpacing(dp(3).toFloat(), 1f)
                })
            }
        }
        root.addView(head, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply { bottomMargin = dp(18) })

        /*
         * ── ② **무료 버전이 먼저다** (사용자: "카드 위 무료 버전, 아래 프리미엄 버전").
         *
         * 순서가 곧 뜻이다. **"이건 계속 무료입니다"를 먼저** 보여 주고 나서 파는 것을 말한다.
         * 파는 것부터 보이면 벽부터 보인다.
         */
        root.addView(text(Lang.s(this, "plus_free_t"), 19f, "#F2F4F8", bold = true))
        root.addView(text(Lang.s(this, "plus_free_sub"), 13.5f, "#9AA3B5").apply {
            setPadding(0, dp(4), 0, dp(10))
        })
        val freeCard = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            background = roundBg(Color.parseColor("#161B24"), 16, Color.parseColor("#232B38"))
            setPadding(dp(18), dp(14), dp(18), dp(15))
        }
        Plus.freeList().forEach { k ->
            freeCard.addView(text("· " + Lang.s(this, k), 14.5f, "#C7CCD8").apply {
                setPadding(0, dp(6), 0, dp(6)); setLineSpacing(dp(2).toFloat(), 1f)
            })
        }
        root.addView(freeCard, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply { bottomMargin = dp(22) })

        // ── ③ 프리미엄 버전 ────────────────────────────────────
        root.addView(text(Lang.s(this, "plus_prem_t"), 19f, "#FFD54F", bold = true))
        root.addView(text(
            Lang.s(this, "plus_all_in").replace("%d", Plus.bundleCount().toString()),
            13.5f, "#9AA3B5"
        ).apply { setPadding(0, dp(4), 0, dp(10)) })

        Plus.bundle().forEach { item ->
            val c = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                background = roundBg(Color.parseColor("#1B212C"), 16, Color.parseColor("#262D3A"))
                setPadding(dp(18), dp(14), dp(18), dp(15))
            }
            val title = Lang.s(this, item.titleKey) +
                    if (item.count > 0) "  ${item.count}" else ""
            c.addView(text(title, 16.5f, "#FFE082", bold = true))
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
