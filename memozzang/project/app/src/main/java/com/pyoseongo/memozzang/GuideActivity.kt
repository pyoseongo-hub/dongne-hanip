package com.pyoseongo.memozzang

import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.view.Gravity
import android.view.View
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat

/**
 * 📖 설명서 (2026-08-11 사용자: "이미지 포함 쉽고 간단한 설명서 버튼 만들어,
 * 버튼 누르면 설명 볼 수 있게, 어플 UI 그대로 사용해서 알아보기 쉽게").
 *
 * 그림은 파일이 아니라 **앱의 실제 UI 조각을 코드로 그대로 그린다** —
 * 빨강/초록 모드 원, 메모 글씨, 삭제 단추가 앱에서 보는 것과 같은 모양이라
 * 스크린샷을 넣는 것보다 언어가 바뀌어도 안 깨지고, APK 도 안 커진다.
 * 색·둥근 정도는 MainActivity 의 카드 문법(#1B212C / 18dp)을 그대로 따른다.
 */
class GuideActivity : AppCompatActivity() {

    private fun dp(v: Int): Int = (v * resources.displayMetrics.density).toInt()

    private fun roundBg(color: Int, radius: Int, strokeColor: Int = 0): GradientDrawable =
        GradientDrawable().apply {
            cornerRadius = dp(radius).toFloat()
            setColor(color)
            if (strokeColor != 0) setStroke(dp(2), strokeColor)
        }

    private fun circle(color: Int, size: Int, ring: Int = 0): View =
        View(this).apply {
            background = GradientDrawable().apply {
                shape = GradientDrawable.OVAL
                setColor(color)
                if (ring != 0) setStroke(dp(3), ring)
            }
            layoutParams = LinearLayout.LayoutParams(dp(size), dp(size))
        }

    /** 통과 화면의 메모와 같은 차림: 노란 글씨 + 어두운 테두리 그림자. */
    private fun memoText(text: String, size: Float = 22f): TextView =
        TextView(this).apply {
            this.text = text
            textSize = size
            typeface = Typeface.DEFAULT_BOLD
            setTextColor(Color.parseColor("#FFEB3B"))
            setShadowLayer(6f, 0f, 0f, Color.BLACK)
        }

    /** 그림 한 줄을 담는 어두운 무대 — 실제 화면(어두운 배경) 위에서 보이던 그대로. */
    private fun stage(vararg views: View): LinearLayout =
        LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER
            background = roundBg(Color.parseColor("#10151E"), 14)
            setPadding(dp(16), dp(16), dp(16), dp(16))
            views.forEach { v ->
                addView(v)
                (v.layoutParams as? LinearLayout.LayoutParams)?.let {
                    it.leftMargin = if (childCount > 1) dp(14) else 0
                    v.layoutParams = it
                }
            }
        }

    private fun plainText(text: String, size: Float, color: String): TextView =
        TextView(this).apply {
            this.text = text; textSize = size; setTextColor(Color.parseColor(color))
        }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(24), dp(28), dp(24), dp(30))
        }

        root.addView(TextView(this).apply {
            text = "📖 " + Lang.s(this@GuideActivity, "guide_label")
            textSize = 28f
            typeface = Typeface.DEFAULT_BOLD
            setTextColor(Color.WHITE)
            setPadding(0, 0, 0, dp(4))
        })
        root.addView(plainText(Lang.s(this, "guide_hint"), 14f, "#9AA3B5").apply {
            setPadding(0, 0, 0, dp(18))
        })

        fun card(title: String, body: String, illustration: View?) {
            val c = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                background = roundBg(Color.parseColor("#1B212C"), 18, Color.parseColor("#262D3A"))
                setPadding(dp(18), dp(16), dp(18), dp(18))
            }
            c.addView(TextView(this).apply {
                text = title
                textSize = 17f
                typeface = Typeface.DEFAULT_BOLD
                setTextColor(Color.parseColor("#F2F4F8"))
            })
            illustration?.let { ill ->
                c.addView(ill, LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.MATCH_PARENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT
                ).apply { topMargin = dp(12) })
            }
            c.addView(plainText(body, 14.5f, "#C7CCD8").apply {
                setPadding(0, dp(12), 0, 0)
                setLineSpacing(dp(3).toFloat(), 1f)
            })
            root.addView(c, LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { bottomMargin = dp(12) })
        }

        // ① 모드 원 — 앱의 원과 같은 색(OverlayService RED/GREEN)
        card(
            Lang.s(this, "guide_modes_t"), Lang.s(this, "guide_modes_b"),
            stage(
                circle(Color.parseColor("#E53935"), 44),
                plainText("⇄", 22f, "#7C8598"),
                circle(Color.parseColor("#43A047"), 44)
            )
        )

        // ② 메모 만들기 — 편집 모드 아랫줄의 ➕ 단추 모양 그대로
        card(
            Lang.s(this, "guide_add_t"), Lang.s(this, "guide_add_b"),
            stage(
                circle(Color.parseColor("#E53935"), 30),
                plainText("→", 20f, "#7C8598"),
                TextView(this).apply {
                    text = "➕"
                    textSize = 22f
                    gravity = Gravity.CENTER
                    background = roundBg(Color.parseColor("#26303F"), 24)
                    setPadding(dp(22), dp(8), dp(22), dp(8))
                }
            )
        )

        // ③ 옮기기·고치기 — 실제 메모 차림(노란 글씨 + 테두리) + 끌기 손가락
        card(
            Lang.s(this, "guide_move_t"), Lang.s(this, "guide_move_b"),
            stage(
                plainText("👆", 24f, "#FFFFFF"),
                memoText(Lang.s(this, "first_memo")),
                plainText("↔", 22f, "#7C8598")
            )
        )

        // ④ 지우기 — 편집창의 '삭제' 단추와 같은 낱말·같은 붉은 톤
        card(
            Lang.s(this, "guide_delete_t"), Lang.s(this, "guide_delete_b"),
            stage(
                memoText(Lang.s(this, "new_memo_text"), 18f),
                plainText("→", 20f, "#7C8598"),
                TextView(this).apply {
                    text = Lang.s(this@GuideActivity, "delete")
                    textSize = 15f
                    typeface = Typeface.DEFAULT_BOLD
                    setTextColor(Color.parseColor("#FF6E62"))
                    background = roundBg(Color.TRANSPARENT, 22, Color.parseColor("#7A3030"))
                    setPadding(dp(18), dp(8), dp(18), dp(8))
                }
            )
        )

        // ⑤ 알람·확인 — 편집창의 노란 시각 알약 모양 그대로
        card(
            Lang.s(this, "guide_alarm_t"), Lang.s(this, "guide_alarm_b"),
            stage(
                TextView(this).apply {
                    text = "⏰ 08:00"
                    textSize = 18f
                    typeface = Typeface.DEFAULT_BOLD
                    setTextColor(Color.parseColor("#141414"))
                    background = roundBg(Color.parseColor("#FFCB4D"), 26)
                    setPadding(dp(18), dp(8), dp(18), dp(8))
                },
                memoText(Lang.s(this, "first_memo"), 18f)
            )
        )

        // ⑥ 끝내기 — 원을 길게 (겹 테두리로 '꾹'을 그린다)
        card(
            Lang.s(this, "guide_exit_t"), Lang.s(this, "guide_exit_b"),
            stage(
                plainText("👆", 24f, "#FFFFFF"),
                FrameLayout(this).apply {
                    addView(circle(Color.parseColor("#E53935"), 44, Color.parseColor("#66FFFFFF")))
                    layoutParams = LinearLayout.LayoutParams(dp(44), dp(44))
                },
                plainText("…", 26f, "#7C8598")
            )
        )

        // ⑦ 문제 해결 — 세로로 깨진 메모(✕) vs 바로잡힌 메모(✓)
        card(
            Lang.s(this, "guide_fix_t"), Lang.s(this, "guide_fix_b"),
            stage(
                memoText("M\nE\nM\nO", 15f),
                plainText("✕", 22f, "#FF6E62"),
                plainText("→", 20f, "#7C8598"),
                memoText("MEMO", 18f),
                plainText("✓", 22f, "#62D48C")
            )
        )

        /*
         * ⑧ **설정 앱 위에서는 메모가 안 보인다 — 고장이 아니다.**
         *
         * 2026-08-15 사용자가 폰에서 보고했다: *"메모가 설정 창에서만 안 보임."*
         * 우리 잘못이 아니라 **안드로이드가 일부러 가린 것**이다 — 안드로이드 12부터
         * 앱이 `setHideOverlayWindows(true)` 로 남의 오버레이를 통째로 숨길 수 있고,
         * 설정처럼 민감한 화면이 그것을 쓴다(탭재킹 방지). **우리가 못 고친다.**
         *
         * 못 고치는 것은 **미리 알려 주는 것**이 유일한 답이다. 안 적어 두면
         * 사용자는 앱이 고장 났다고 여기고, 그건 별점으로 돌아온다.
         * ⚠️ 이 자리에서 실마리는 **초록 원까지 같이 사라지는 것**이다 —
         *    메모만 없으면 그리기 문제지만, 창이 통째로 없으면 시스템이 가린 것이다.
         */
        card(
            Lang.s(this, "guide_settings_t"), Lang.s(this, "guide_settings_b"),
            stage(
                plainText("⚙️", 24f, "#FFFFFF"),
                plainText("→", 20f, "#7C8598"),
                memoText("MEMO", 16f).apply { alpha = 0.18f },
                plainText("👁", 20f, "#7C8598")
            )
        )

        val scroll = ScrollView(this).apply {
            addView(root)
            isFillViewport = true
            setBackgroundColor(Color.parseColor("#0A0D13"))
        }
        // MainActivity 와 같은 이유: edge-to-edge 에서 시스템 바에 안 가리게
        ViewCompat.setOnApplyWindowInsetsListener(scroll) { v, insets ->
            val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars())
            v.setPadding(0, bars.top, 0, bars.bottom)
            insets
        }
        setContentView(scroll)
    }
}
