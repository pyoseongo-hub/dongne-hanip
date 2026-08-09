package com.pyoseongo.memozzang

import android.content.Context
import android.graphics.Typeface
import android.os.Handler
import android.os.Looper
import androidx.core.provider.FontRequest
import androidx.core.provider.FontsContractCompat

/**
 * 🎨 **예쁜 한글 글꼴 — 앱 용량을 1바이트도 안 늘리고 가져온다.**
 *
 * ## 왜 이렇게 했나 (2026-08-09)
 *
 * 사용자: *"글꼴 유료로 예쁜 거 열 가지 사면 얼마나 하나. 디자인이 무조건 좋아야 해."*
 *
 * 알아보니 **사면 안 되는 구조**였다:
 * · 산돌구름 개인용 **월 39,900원**, 윤디자인 윤콜렉션 **월 28,600원** — 게다가 **구독**이다
 * · 그런데 **앱 임베딩은 그 구독에 안 들어간다.** 별도 계약이고 값은 문의해야 안다
 * · 우리 계획의 전제는 **매달 나가는 돈 0원**이다. 월 3만 원이면
 *   3,000원짜리를 **매달 열몇 개** 팔아야 글꼴값만 겨우 맞는다. 앞뒤가 안 맞는다
 *
 * 그래서 **구글 폰트 + 안드로이드 '다운로더블 폰트'** 로 간다:
 * · 전부 **OFL** — 상업 이용·임베딩 자유, **0원**
 * · 글꼴 파일이 **앱에 안 들어간다.** 구글 플레이 서비스가 들고 있다가 빌려 준다
 *   → 나눔펜 하나가 3MB 다. 열 개면 30MB 인데 **그게 0MB 가 된다**
 * · 우리 앱은 **INTERNET 권한이 여전히 없다.** 받아 오는 건 플레이 서비스다
 *   → "수집 없음 · 인터넷 권한 없음"이 그대로 유지된다
 *
 * ## 대가 (숨기지 말 것)
 * · 처음 한 번은 **폰이 인터넷에 닿아야** 글꼴이 온다. 그 뒤로는 껐다 켜도 그대로다
 * · **구글 플레이 서비스가 없는 폰**에서는 안 온다 → 시스템 글꼴로 되돌린다
 * · 오는 데 시간이 걸린다 → **오면 그때 다시 그린다** ([onReady])
 *
 * ## 확인한 것
 * · 후보 36개를 구글 폰트 API 로 하나씩 조회해 **35개가 실제로 있는 것을 확인**했다
 *   (Sunflower 만 한국어 subset 이 없어 뺐다)
 * · 인증서(`res/values/font_certs.xml`)는 **안드로이드 공식 예제 두 곳에서 받아 대조**했다.
 *   두 파일이 바이트까지 같았다
 */
object Fonts {

    /** 글꼴 하나. [key] 는 저장되는 값이라 **절대 바꾸지 말 것** (바꾸면 남의 글꼴이 된다). */
    data class Face(
        val key: String,
        /** 구글 폰트 이름. 없으면 시스템 글꼴을 쓴다는 뜻 */
        val google: String?,
        /** 시스템 글꼴 이름 (구글 폰트가 안 올 때 대신) */
        val fallback: String,
        /** 화면에 보여 줄 이름 */
        val label: String,
        /** 플러스 전용인가 */
        val plus: Boolean
    )

    /**
     * 무료 하나 + 플러스 열 개. (사용자 결정: *"무료 글꼴 한 가지, 유료 꾸미기 가능하게"*)
     *
     * 겹치지 않게 골랐다 — 손글씨 둘, 귀여운 것 둘, 굵은 것 둘, 차분한 것 둘, 개성 둘.
     * ⚠️ **크기·테두리·색은 무료다.** 그건 꾸미기가 아니라 **읽히느냐**의 문제다.
     */
    val faces = listOf(
        Face("sans-serif", null, "sans-serif", "기본", false),

        // 진짜 손글씨. 예전에 "손글씨"라고 해 놓고 시스템 casual 을 썼는데
        // 삼성 폰에는 그 글꼴이 없어 그냥 기본 글씨가 나왔다 (2026-08-08 사용자 지적:
        // "이게 손글씨인데 전혀 손글씨가 아닌데"). 이제 진짜다.
        Face("pen", "Nanum Pen Script", "casual", "손글씨 펜", true),
        Face("brush", "Nanum Brush Script", "casual", "붓글씨", true),
        Face("gaegu", "Gaegu", "casual", "개구", true),
        Face("gamja", "Gamja Flower", "casual", "감자꽃", true),
        Face("jua", "Jua", "sans-serif-black", "주아", true),
        Face("dohyeon", "Do Hyeon", "sans-serif-black", "도현", true),
        Face("blackhan", "Black Han Sans", "sans-serif-black", "검은고딕", true),
        Face("songmyung", "Song Myung", "serif", "송명", true),
        Face("gowun", "Gowun Dodum", "sans-serif", "고운돋움", true),
        Face("kirang", "Kirang Haerang", "serif", "키랑해랑", true)
    )

    /**
     * 옛 키 → 새 키. **이미 저장된 메모를 지키려고 둔다.**
     * 이게 없으면 손글씨로 써 둔 메모가 어느 날 갑자기 기본 글씨로 바뀐다.
     */
    private val legacy = mapOf(
        "casual" to "pen",        // 가짜 손글씨 → 진짜 손글씨
        "black" to "dohyeon",     // 굵은 고딕
        "serif" to "songmyung",   // 명조
        "condensed" to "sans-serif",
        "monospace" to "sans-serif"
    )

    fun find(key: String): Face =
        faces.find { it.key == key }
            ?: faces.find { it.key == legacy[key] }
            ?: faces[0]

    /** 이미 받아 둔 글꼴. 서비스가 살아 있는 동안 다시 안 받는다. */
    private val cache = mutableMapOf<String, Typeface>()

    /** 지금 받아 오는 중인 것. 같은 글꼴을 두 번 요청하지 않게 막는다. */
    private val loading = mutableSetOf<String>()

    private val handler = Handler(Looper.getMainLooper())

    /**
     * 글꼴을 지금 당장 돌려준다.
     *
     * 아직 안 왔으면 **시스템 글꼴로 대신 그려 두고**, 도착하면 [onReady] 를 부른다.
     * 기다리게 하지 않는 것이 중요하다 — 메모는 바로 보여야 한다.
     */
    fun get(ctx: Context, key: String, onReady: () -> Unit): Typeface {
        val face = find(key)
        // ⚠️ 열쇠는 face.key 다. 넘어온 key 는 옛 이름일 수 있어 그대로 쓰면
        //    같은 글꼴을 두 번 받아 오게 된다.
        cache[face.key]?.let { return it }

        val google = face.google
        if (google != null && loading.add(face.key)) request(ctx, face.key, google, onReady)

        return system(face.fallback)
    }

    /** 시스템 글꼴. 그 폰에 없으면 [Typeface.DEFAULT] 가 조용히 돌아온다. */
    private fun system(family: String): Typeface =
        runCatching { Typeface.create(family, Typeface.NORMAL) }.getOrNull() ?: Typeface.DEFAULT

    private fun request(ctx: Context, key: String, google: String, onReady: () -> Unit) {
        val req = FontRequest(
            "com.google.android.gms.fonts",
            "com.google.android.gms",
            google,
            R.array.com_google_android_gms_fonts_certs
        )
        val cb = object : FontsContractCompat.FontRequestCallback() {
            override fun onTypefaceRetrieved(tf: Typeface) {
                cache[key] = tf
                loading.remove(key)
                onReady()
            }

            override fun onTypefaceRequestFailed(reason: Int) {
                // 플레이 서비스가 없거나 인터넷이 안 될 때 여기로 온다.
                // 조용히 시스템 글꼴로 남는다 — 화면이 깨지지는 않는다.
                loading.remove(key)
            }
        }
        runCatching {
            FontsContractCompat.requestFont(ctx.applicationContext, req, cb, handler)
        }.onFailure { loading.remove(key) }
    }
}
