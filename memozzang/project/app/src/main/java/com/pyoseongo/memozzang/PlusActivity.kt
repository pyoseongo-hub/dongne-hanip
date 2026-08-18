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

    private fun toast(s: String) = Toast.makeText(this, s, Toast.LENGTH_LONG).show()

    private fun text(s: String, size: Float, color: String, bold: Boolean = false): TextView =
        TextView(this).apply {
            text = s
            textSize = size
            setTextColor(Color.parseColor(color))
            if (bold) typeface = Typeface.DEFAULT_BOLD
        }

    /**
     * 🔙 나갈 때 **오버레이 서비스에 알린다.**
     *
     * 편집창에서 이 화면을 열 때 편집창을 감춰 뒀다 (오버레이 창이 앱 화면보다 위라
     * 안 감추면 이 화면이 뒤에서 열려 안 보인다). 나가면 도로 보여 줘야 한다 —
     * 안 그러면 **적던 메모가 사라진 것처럼** 보인다.
     *
     * ⚠️ ✕·닫기·뒤로 가기 **어느 길로 나가도** 여기를 지나야 한다. 그래서 onDestroy 다.
     */
    override fun onDestroy() {
        super.onDestroy()
        /*
         * 💳 콜백을 거둔다. 안 거두면 [Billing] 이 **죽은 화면을 계속 붙들고**,
         *    결제 상태가 바뀔 때마다 사라진 뷰를 칠하려 든다.
         *    (2026-08-17 에 서비스도 [Billing.start] 를 부르게 되면서 눈에 띄었다)
         */
        Billing.stopWatching()
        if (OverlayService.isRunning) runCatching {
            startService(
                android.content.Intent(this, OverlayService::class.java)
                    .setAction(OverlayService.ACTION_PLUS_CLOSED)
            )
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(24), dp(28), dp(24), dp(30))
        }

        /*
         * 🚪 **나가는 길이 늘 보여야 한다** (2026-08-15 사용자:
         * *"이 화면 나가기·끄기가 없네. 결제 강요 같아."*).
         *
         * 맞는 지적이다. 뒤로 가기(제스처)가 있긴 하지만 **화면에 안 보이면 없는 것**이다.
         * 게다가 이 화면은 **파는 화면**이라, 나갈 길이 안 보이는 순간
         * "닫지 못하게 해 놨다"로 읽힌다 — 이 앱이 정한 파는 방식
         * (거부감을 만들지 않는다 · 한 번만 묻는다)과 정면으로 어긋난다.
         *
         * → 위에 ✕, 아래에 '닫기'. **두 군데** 둔다 — 화면이 길어서 아래까지 내려간
         *   사람이 나가려고 다시 위로 올라가야 하면 그것도 갇힌 느낌이다.
         */
        val titleRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = android.view.Gravity.CENTER_VERTICAL
        }
        titleRow.addView(
            text(Lang.s(this, "plus_title"), 28f, "#FFFFFF", bold = true),
            LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
        )
        titleRow.addView(text("✕", 22f, "#9AA3B5").apply {
            gravity = android.view.Gravity.CENTER
            // 손가락이 닿을 만큼 넉넉히 — 작은 ✕는 있으나 마나다
            setPadding(dp(16), dp(10), dp(6), dp(10))
            setOnClickListener { finish() }
        })
        root.addView(titleRow, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT
        ))

        /*
         * ── ① **세는 숫자** (2026-08-15 사용자: *"첫 사용 시 60일간 프리미엄 사용,
         *    숫자 카운팅. 후 무료 버전 전환."*)
         *
         * 겁주려는 것이 아니라 **사실을 보여 주는 것**이다 — 모른 채 지나갔다가
         * 어느 날 잠기면 그게 배신감이 된다. 끝나면 어떻게 되는지까지 미리 적는다.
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
                    32f, "#8CD9A6", bold = true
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
        ).apply { topMargin = dp(14); bottomMargin = dp(16) })

        /*
         * ── ② **무료와 프리미엄을 나란히** (2026-08-15 사용자가 시안 B 를 골랐다).
         *
         * 세로로 떨어뜨려 놓으면 **둘을 견주려고 화면을 오르내려야** 한다.
         * 나란히 놓으면 한눈에 견줘진다 — "사는 게 이익이다"를 말로 하지 않고
         * **길이로 보여 주는 것**이다.
         *
         * 🚫 설명 문장을 밑에 안 붙인다 (사용자: *"문구 빼. 어색한 한국어고
         *    이미 내용 다 보여."*). 표가 이미 말하고 있는 것을 글로 또 적으면
         *    **읽는 사람을 못 믿는 화면**이 된다.
         * 🚫 낱개 설명(무엇이 어떤 기능인지)도 여기 안 적는다 —
         *    그건 **앱을 쓰면서 금줄로 익힌다** (사용자: "사용하면서 숙지하게").
         */
        fun column(titleKey: String, titleColor: String, bg: String, line: String,
                   lines: List<String>): LinearLayout {
            val col = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                background = roundBg(Color.parseColor(bg), 18, Color.parseColor(line))
                setPadding(dp(16), dp(16), dp(14), dp(18))
            }
            col.addView(text(Lang.s(this, titleKey), 17f, titleColor, bold = true).apply {
                setPadding(0, 0, 0, dp(10))
            })
            lines.forEach { l ->
                col.addView(text("· $l", 13.5f, "#C7CCD8").apply {
                    setPadding(0, dp(5), 0, dp(5)); setLineSpacing(dp(2).toFloat(), 1f)
                })
            }
            return col
        }

        val cols = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        cols.addView(
            column("plus_free_t", "#F2F4F8", "#161B24", "#232B38",
                Plus.freeList().map { Lang.s(this, it) }),
            LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.MATCH_PARENT, 1f)
                .apply { marginEnd = dp(6) }
        )
        cols.addView(
            column("plus_prem_t", "#FFD54F", "#1B212C", "#FFD54F",
                Plus.bundle().map {
                    Lang.s(this, it.titleKey) + if (it.count > 0) " ${it.count}" else ""
                }),
            LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.MATCH_PARENT, 1f)
                .apply { marginStart = dp(6) }
        )
        root.addView(cols, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply { bottomMargin = dp(20) })

        // ── 값 — 목록을 다 보고 난 **뒤에** 말한다 ─────────────
        //    사용자 말대로다: "사용해 봐야 값어치를 알고 아낌없이 결제."
        //    무엇이 들었는지 다 본 다음에 값을 보면, 값이 비교 대상을 갖는다.
        val priceCard = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            background = roundBg(Color.parseColor("#2A2413"), 18, Color.parseColor("#7A6420"))
            setPadding(dp(20), dp(18), dp(20), dp(20))
        }
        /*
         * 💳 **값은 플레이가 말하게 한다** (2026-08-16 결제를 붙이며).
         *
         * 손으로 적으면 이 앱은 **14개 언어를 쓰는데 일본 손님에게도 "1,000원"** 이라고
         * 말한다. 그건 광고가 아니라 거짓말이다 (이 화면 5번 규칙).
         * 플레이가 값을 못 줄 때만(트랙에 안 올라간 빌드 등) 원화로 물러난다.
         */
        val priceView = text("", 30f, "#FFD54F", bold = true)
        // 단추와 그 아래 안내는 아래에서 만들어진다 — 값이 정해지면 함께 다시 칠한다.
        var paintBuy: (() -> Unit)? = null
        fun paintPrice() {
            // 플레이가 준 문구는 이미 통화 기호까지 붙어 있다("₩3,000"·"¥300") — 그대로 쓴다.
            priceView.text = Billing.priceText()
                ?: Lang.s(this, "plus_price").replace("%d", "%,d".format(Plus.PRICE_KRW))
            paintBuy?.invoke()
        }
        paintPrice()
        priceCard.addView(priceView)
        priceCard.addView(text(Lang.s(this, "plus_once"), 14.5f, "#E8DFC4").apply {
            setPadding(0, dp(8), 0, 0)
            setLineSpacing(dp(3).toFloat(), 1f)
        })
        root.addView(priceCard, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply { bottomMargin = dp(14) })

        /*
         * ── 살 자리 ──────────────────────────────────────────
         * 💳 2026-08-16 에 **진짜 결제로 바꿨다** (사용자: *"1번 진행하고"*).
         *
         * ⚠️ 지키는 것: **눌렀는데 아무 일도 안 나는 상태를 만들지 않는다.**
         *    플레이가 상품을 못 읽는 자리는 반드시 있다 —
         *    트랙에 안 올라간 빌드, 상품 등록 전, 플레이가 없는 폰.
         *    그때는 창을 띄우는 척하지 않고 **사실대로 말한다**([Billing.State] 참고).
         */
        val buyView = text("", 18f, "#141414", bold = true).apply {
            gravity = android.view.Gravity.CENTER
            background = roundBg(Color.parseColor("#FFD54F"), 26)
            setPadding(dp(20), dp(16), dp(20), dp(16))
            setOnClickListener {
                when {
                    // 이미 산 사람에게 또 팔지 않는다. 한 번 사면 끝인 상품이다.
                    Plus.bought(this@PlusActivity) ->
                        toast(Lang.s(this@PlusActivity, "plus_owned"))
                    Billing.buy(this@PlusActivity) -> Unit          // 창이 떴다. 결과는 콜백이 받는다
                    else -> toast(Lang.s(this@PlusActivity, "plus_not_yet"))
                }
            }
        }
        root.addView(buyView, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT
        ))

        /*
         * 🖱️ **누르면 어디로 가는지 단추 바로 아래에 적는다** (2026-08-17 사용자:
         *    *"결제도 정확히 어디인지 써서 어디를 터치하는지 알려줄 수 있게"*).
         *
         * 단추 이름만으로는 **누르면 무슨 일이 나는지** 알 수 없다. 값을 내는 자리라
         * 더 그렇다 — 모르면 안 누른다.
         *
         * ⚠️ **상태에 따라 말이 달라진다.** 못 사는 자리에 "결제창이 열립니다"라고
         *    적으면 거짓말이 된다. 살 수 있을 때만 그렇게 적고, 아직이면 왜인지 적는다.
         */
        val whereView = text("", 13f, "#9AA3B5").apply {
            gravity = android.view.Gravity.CENTER
            setPadding(0, dp(10), 0, 0)
            setLineSpacing(dp(2).toFloat(), 1f)
        }
        root.addView(whereView, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT
        ))
        paintBuy = {
            val price = priceView.text.toString()
            // 값을 **단추 위에** 얹는다 — 값이 위 카드에만 있으면 "이걸 누르면 얼마가
            // 빠지지?"를 다시 확인하러 올라가야 한다. 그 한 번이 안 사는 이유가 된다.
            buyView.text = Lang.s(this, "plus_buy") + if (price.isNotBlank()) "  ·  $price" else ""
            whereView.text = Lang.s(
                this,
                if (Billing.state == Billing.State.READY) "plus_buy_where" else "plus_buy_soon"
            )
        }
        paintBuy?.invoke()

        /*
         * 🔁 **이미 산 것 되살리기.** 기기를 바꾸거나 지웠다 다시 깐 사람의 길이다.
         *    이 버튼이 없으면 그 사람은 **또 사야 하나** 하고 멈춘다 — 그 자리에서
         *    별점이 떨어진다. 실제 되살리기는 [Billing.start] 가 자동으로도 하지만,
         *    **사람이 직접 누를 자리**가 눈에 보여야 안심한다.
         */
        root.addView(text(Lang.s(this, "plus_restore"), 14f, "#9AA3B5").apply {
            gravity = android.view.Gravity.CENTER
            setPadding(dp(20), dp(14), dp(20), 0)
            setOnClickListener {
                Billing.start(this@PlusActivity) {
                    paintPrice()
                    if (Plus.bought(this@PlusActivity)) toast(Lang.s(this@PlusActivity, "plus_thanks"))
                }
            }
        }, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT
        ))

        // 플레이에 물어본다. 답이 오면 값과 단추를 다시 칠한다 (콜백은 메인 스레드다).
        var wasBought = Plus.bought(this)
        Billing.start(this) {
            paintPrice()
            val nowBought = Plus.bought(this@PlusActivity)
            if (nowBought && !wasBought) {
                wasBought = true
                toast(Lang.s(this@PlusActivity, "plus_thanks"))
            }
        }
        root.addView(text(Lang.s(this, "plus_free_note"), 13f, "#7C8598").apply {
            setPadding(0, dp(14), 0, 0)
            setLineSpacing(dp(2).toFloat(), 1f)
        })

        // 🚪 아래쪽 나가는 길. ⚠️ **죄책감을 주는 문구를 쓰지 않는다** —
        //    "안 살래요" 같은 말은 안 산 사람을 나쁜 사람으로 만든다. 그냥 '닫기'다.
        root.addView(text(Lang.s(this, "close"), 16f, "#9AA3B5").apply {
            gravity = android.view.Gravity.CENTER
            background = roundBg(android.graphics.Color.TRANSPARENT, 26, Color.parseColor("#2C3442"))
            setPadding(dp(20), dp(15), dp(20), dp(15))
            setOnClickListener { finish() }
        }, LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply { topMargin = dp(18) })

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
