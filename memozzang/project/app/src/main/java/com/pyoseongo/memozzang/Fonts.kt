package com.pyoseongo.memozzang

import android.content.Context
import android.graphics.Typeface
import android.os.Handler
import android.os.HandlerThread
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
 *   한 번 1,000원짜리를 **매달 수십 개** 팔아야 글꼴값만 겨우 맞는다. 앞뒤가 안 맞는다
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
        /** 대체 글꼴의 굵기·기울임. 같은 글꼴이라도 이걸로 갈라 보이게 한다 */
        val fallbackStyle: Int = Typeface.NORMAL,
        /** 화면에 보여 줄 이름 */
        val label: String,
        /** 플러스 전용인가 */
        val plus: Boolean,
        /**
         * 어느 갈래인가 — **26개를 한 줄에 늘어놓으면 아무도 끝까지 안 민다**
         * (2026-08-13 폰트를 프리미엄으로 올리며). 갈래로 묶어야 고를 수 있다.
         */
        val group: Group = Group.PLAIN
    )

    /** 글꼴 갈래. 순서가 화면에 나오는 순서다 — 무난한 것부터 개성 있는 것으로 간다. */
    enum class Group { PLAIN, HAND, BOLD, QUIRKY }

    /**
     * 무료 하나 + 플러스 열 개. (사용자 결정: *"무료 글꼴 한 가지, 유료 꾸미기 가능하게"*)
     *
     * 겹치지 않게 골랐다 — 손글씨 둘, 귀여운 것 둘, 굵은 것 둘, 차분한 것 둘, 개성 둘.
     * ⚠️ **크기·테두리·색은 무료다.** 그건 꾸미기가 아니라 **읽히느냐**의 문제다.
     */
    // ⚠️ 대체 글꼴을 **서로 다르게** 둔다 (2026-08-10 사용자: "글꼴도 안 보이는데").
    //    다운로드가 안 되는 폰에서 대체가 전부 비슷하면 — 삼성엔 casual 도
    //    sans-serif-black 도 없다 — 글꼴 단추가 "아무 일도 안 하는 단추"가 된다.
    //    기울임·굵기·명조를 섞어 최소한 서로 갈라 보이게 한다.
    val faces = listOf(
        Face("sans-serif", null, "sans-serif", Typeface.NORMAL, "기본", false, Group.PLAIN),

        // ── 차분한 것 ──────────────────────────────────────────────
        Face("nanum", "Nanum Gothic", "sans-serif-medium", Typeface.BOLD, "나눔고딕", true, Group.PLAIN),
        // ── 2026-08-15에 열 개를 더 넣었다 (사용자: "사용 가능한 예쁜 폰트 추가할 거 서치").
        //    전부 `tools/글꼴-license-검사.mjs` 로 **OFL + 한국어 담김**을 확인한 것이다.
        //    ⚠️ 목록에 있다고 오는 게 아니다 — 가상 폰의 TEST_FONTS 가 진짜 오는지 본다.
        Face("gowundodum", "Gowun Dodum", "sans-serif-light", Typeface.NORMAL, "고운돋움", true, Group.PLAIN),
        Face("gowunbatang", "Gowun Batang", "serif", Typeface.NORMAL, "고운바탕", true, Group.PLAIN),
        Face("hahmlet", "Hahmlet", "serif", Typeface.BOLD, "함렛", true, Group.PLAIN),
        Face("gothica1", "Gothic A1", "sans-serif", Typeface.NORMAL, "고딕 A1", true, Group.PLAIN),
        Face("songmyung", "Song Myung", "serif", Typeface.NORMAL, "송명", true, Group.PLAIN),
        Face("myeongjo", "Nanum Myeongjo", "serif-monospace", Typeface.NORMAL, "나눔명조", true, Group.PLAIN),

        // ── 손글씨 ────────────────────────────────────────────────
        // 진짜 손글씨. 예전에 "손글씨"라고 해 놓고 시스템 casual 을 썼는데
        // 삼성 폰에는 그 글꼴이 없어 그냥 기본 글씨가 나왔다 (2026-08-08 사용자 지적:
        // "이게 손글씨인데 전혀 손글씨가 아닌데"). 이제 진짜다.
        Face("pen", "Nanum Pen Script", "casual", Typeface.ITALIC, "손글씨 펜", true, Group.HAND),
        Face("brush", "Nanum Brush Script", "serif", Typeface.ITALIC, "붓글씨", true, Group.HAND),
        Face("gaegu", "Gaegu", "casual", Typeface.NORMAL, "개구", true, Group.HAND),
        Face("gamja", "Gamja Flower", "monospace", Typeface.NORMAL, "감자꽃", true, Group.HAND),
        Face("poorstory", "Poor Story", "casual", Typeface.BOLD, "푸어스토리", true, Group.HAND),
        Face("singleday", "Single Day", "cursive", Typeface.NORMAL, "싱글데이", true, Group.HAND),
        Face("himelody", "Hi Melody", "cursive", Typeface.BOLD, "하이멜로디", true, Group.HAND),
        Face("dokdo", "East Sea Dokdo", "serif", Typeface.BOLD_ITALIC, "동해독도", true, Group.HAND),
        Face("dongle", "Dongle", "casual", Typeface.BOLD, "동글", true, Group.HAND),
        Face("cutefont", "Cute Font", "cursive", Typeface.ITALIC, "귀여운체", true, Group.HAND),

        // ── 굵고 큰 것 (멀리서도 보인다) ────────────────────────────
        Face("jua", "Jua", "sans-serif", Typeface.BOLD, "주아", true, Group.BOLD),
        Face("dohyeon", "Do Hyeon", "sans-serif-condensed", Typeface.BOLD, "도현", true, Group.BOLD),
        Face("blackhan", "Black Han Sans", "sans-serif-black", Typeface.BOLD, "검은고딕", true, Group.BOLD),
        Face("yeonsung", "Yeon Sung", "sans-serif-medium", Typeface.NORMAL, "연성", true, Group.BOLD),
        Face("bagel", "Bagel Fat One", "sans-serif-black", Typeface.NORMAL, "베이글", true, Group.BOLD),
        Face("gasoek", "Gasoek One", "sans-serif-condensed", Typeface.NORMAL, "가석", true, Group.BOLD),

        // ── 개성 ─────────────────────────────────────────────────
        Face("kirang", "Kirang Haerang", "serif", Typeface.BOLD, "키랑해랑", true, Group.QUIRKY),
        Face("gugi", "Gugi", "monospace", Typeface.BOLD, "구기", true, Group.QUIRKY),
        Face("stylish", "Stylish", "sans-serif-light", Typeface.BOLD, "스타일리시", true, Group.QUIRKY),
        Face("coding", "Nanum Gothic Coding", "monospace", Typeface.NORMAL, "코딩체", true, Group.QUIRKY),
        Face("moirai", "Moirai One", "serif", Typeface.NORMAL, "모이라이", true, Group.QUIRKY),
        Face("diphylleia", "Diphylleia", "serif-monospace", Typeface.NORMAL, "디필레이아", true, Group.QUIRKY),
        Face("grandiflora", "Grandiflora One", "serif", Typeface.ITALIC, "그란디플로라", true, Group.QUIRKY)
    )

    /**
     * ## 🚫 일부러 뺀 글꼴 — **다시 넣기 전에 반드시 읽을 것**
     *
     * · **Sunflower** — 2026-08-09 조사에서 후보 36개를 구글 폰트 API 로 하나씩 조회했는데
     *   **그것만 한국어 subset 이 없었다.** 목록에 보인다고 다시 넣지 말 것.
     *
     * · **고운돋움 · 고운바탕 · 함렛 · 플렉스(IBM Plex Sans KR) · 베이글 · 동글**
     *   — 2026-08-13 가상 폰(안드로이드 14)에서 **실제로 받아 보니 여섯이 다 안 왔다**
     *   (`가상폰-캡처/글꼴-확인.txt`). 나머지 20개는 전부 왔다.
     *
     *   🚨 **고운돋움은 2026-08-09부터 목록에 있던 것이다.** 즉 **넉 달 가까이 아무도
     *   모르게 시스템 글꼴로 대체되고 있었다.** 이름이 틀린 게 아니라 **화면이 조용해서**
     *   아무도 몰랐다 — 이게 "글꼴도 안 보이는데"(2026-08-10)의 진짜 정체일 수 있다.
     *
     *   ⚠️ **왜 안 오는지는 아직 모른다.** 여섯 다 구글 폰트에 **있는** 이름이고,
     *   공통점은 **비교적 최근(2020년 이후)에 추가된 글꼴**이라는 것이다 →
     *   가상 폰의 플레이 서비스가 든 글꼴 목록이 오래된 것일 수 있다.
     *   **실제 폰에서는 올지도 모른다.**
     *
     *   → 그래서 **일단 뺐다.** 안 오는 글꼴을 프리미엄이라고 파는 것이 가장 나쁘다.
     *     실제 폰에서 오는 것이 확인되면 그때 다시 넣는다.
     */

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

    /**
     * 글꼴을 받아 오는 전용 스레드.
     *
     * 🐞 처음엔 메인 스레드 핸들러를 넘겼다 (2026-08-10 "글꼴도 안 보이는데"의 유력 원인).
     * requestFont 의 handler 는 **받아 오는 일을 할** 스레드다 — 안드로이드 문서도
     * 작업 스레드를 만들어 넘기는 예제를 보여 준다. 메인에 넘기면 기기에 따라
     * 제공자 조회가 조용히 실패하거나 화면을 얼릴 수 있다. 콜백은 어차피 메인으로 온다.
     */
    private val fetchThread by lazy { HandlerThread("memozzang-fonts").apply { start() } }
    private val handler by lazy { Handler(fetchThread.looper) }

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

        return system(face.fallback, face.fallbackStyle)
    }

    /**
     * 이 글꼴이 **진짜로 와 있는가.**
     *
     * 🐞 2026-08-10 "글꼴도 안 보이는데" 사고의 뿌리가 여기다. 안 온 글꼴은 조용히
     * 시스템 글꼴로 대체되는데, 화면에는 아무 말도 없어서 사용자는 **"눌러도 안 바뀐다"**
     * 고 느낀다. 고장인지 기다리는 중인지 알 수가 없다.
     * → 고르는 화면이 이걸 물어보고 **"받는 중"이라고 적어 준다.**
     *
     * · 구글 글꼴이 아닌 것(기본)은 늘 준비돼 있다
     * · 받아 둔 것은 [cache] 에 있다
     */
    fun isReady(key: String): Boolean {
        val face = find(key)
        return face.google == null || cache.containsKey(face.key)
    }

    /** 지금 받아 오는 중인가. 안 받아졌는데 이것도 아니면 **실패한 것**이다. */
    fun isLoading(key: String): Boolean = loading.contains(find(key).key)

    /** 시스템 글꼴. 그 폰에 없으면 기본 글꼴에 **스타일만이라도** 입혀 갈라 보이게 한다. */
    private fun system(family: String, style: Int): Typeface =
        runCatching { Typeface.create(family, style) }.getOrNull()
            ?: Typeface.create(Typeface.DEFAULT, style)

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
