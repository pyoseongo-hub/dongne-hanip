package com.pyoseongo.memozzang

/**
 * 🗒️ **메모지의 색** — 모양은 [MemoShape] 가 **직접 그린다.**
 *
 * # 2026-08-16: 그림 파일을 버리고 **전부 새로 그리기**로 돌아왔다
 *
 * 사용자가 준 그림 12장을 따내 9조각으로 늘여 썼다. 그런데 폰에서 보니 —
 * *"테두리를 깔끔히 따든 새로 그리든 해야지. 내가 준 거 너무 그대로 쓰려고 하면 어떻게."*
 * *"세 가지가 아니라 전부 다."*
 *
 * ## 왜 따내기로는 안 되나 (다듬어 봤지만 안 됐다)
 *
 * 래스터 그림에서 **가장자리를 따면 자국이 남는다.** 중간값·흐림으로 매끈하게
 * 다듬고, 테두리를 새로 긋고, 부스러기를 걸러도 — **근본이 픽셀**이라
 * 말풍선 테가 톱니로 보이고 점선 카드 아랫변이 너덜너덜했다.
 * 게다가 메모지는 **글 길이를 따라 늘어나야 해서** 9조각으로 찢어 늘이면
 * 그 자국이 같이 늘어난다. 다듬을수록 원본의 종이 결까지 뭉개졌다.
 *
 * ## 그래서 그리기로 돌아왔다 — 잃는 것과 얻는 것
 *
 * · ❌ 잃는 것: 종이 결(texture). 그건 그림이라야 나온다
 * · ✅ 얻는 것: **어느 크기·어느 폭에서도 선이 깨끗하다.** 늘여도 자국이 안 생긴다
 * · ✅ 진하기 0 = 테두리만 이 **저절로** 된다 — 속을 안 칠하면 그만이다
 * · ✅ 앱이 400KB 가볍고, 저작권 이야기가 아예 사라진다
 *
 * ⚠️ **받은 그림은 버리지 않는다.** `art/메모지-원본-*.png` 에 그대로 있고,
 *    모양의 갈래를 거기서 골랐다 — 베낀 것이 아니라 **보고 다시 그린 것**이다.
 */
object Paper {

    /**
     * 🎨 메모지마다 정해 둔 종이 색.
     *
     * ## 2026-08-16 에 색을 한 번 갈아엎었다
     * 사용자: *"촌스러."* 맞는 지적이었고, 원인의 절반은 **모양이 아니라 색**이었다.
     * · 구름이 **주황**이었다 — 구름은 하늘색이거나 희다. 주황 구름은 2000년대 클립아트다
     * · 배너가 **선명한 빨강**(#9D1520)이었다 — 요즘 스티커는 이 채도를 안 쓴다
     * · 물결이 **국방색**(#CDCFAA)이었다
     * → 전부 **채도를 낮추고 밝기를 올린** 파스텔로 옮겼다. 요즘 스티커·다이어리
     *   꾸미기가 쓰는 색대다. 흰 글씨·검은 글씨 **둘 다** 얹힐 만큼 중간 밝기로 잡았다.
     *
     * ⚠️ **글자가 안 읽히면 안 된다.** 진하기 슬라이더가 낮으면 종이가 옅어지고,
     *    0 이면 아예 테두리만 남으므로 어떤 글자색과도 부딪히지 않는다.
     */
    fun colorOf(kind: Int): Int = when (kind) {
        Memo.SHAPE_MEMO -> 0xFFF7EEDC.toInt()      // 크림 — 메모지 묶음
        Memo.SHAPE_POSTIT -> 0xFFF6E9A8.toInt()    // 포스트잇 노랑 (탁하던 것을 살렸다)
        Memo.SHAPE_BUBBLE -> 0xFFF8F8FA.toInt()    // 흰 말풍선
        Memo.SHAPE_THOUGHT -> 0xFFFBE3DC.toInt()   // 블러시 생각풍선
        Memo.SHAPE_CLOUD -> 0xFFE9F1FB.toInt()     // ☁️ 하늘빛 구름 (주황이었다)
        Memo.SHAPE_TORN -> 0xFFFBEFC4.toInt()      // 찢은 노란 종이
        Memo.SHAPE_TAG -> 0xFFF4EBDC.toInt()       // 꼬리표
        Memo.SHAPE_PILL -> 0xFFE7D8F0.toInt()      // 라일락 알약
        Memo.SHAPE_WAVE -> 0xFFDDEFE4.toInt()      // 🌿 민트 물결 (국방색이었다)
        Memo.SHAPE_FRAME -> 0xFFF9F0DC.toInt()     // 금테 라벨
        Memo.SHAPE_DASH -> 0xFFF7F7F7.toInt()      // 점선 카드
        Memo.SHAPE_BANNER -> 0xFFE9808A.toInt()    // 🎀 코럴 로즈 (새빨갛던 것)
        Memo.SHAPE_HEART -> 0xFFF8CBD8.toInt()     // 💗 하트 — 여태 속이 비어 있었다
        Memo.SHAPE_TICKET -> 0xFFDCE8F7.toInt()    // 🎟 표
        else -> 0                                  // 선만 두르는 것들 (겹테·모서리·밑줄)
    }

    /**
     * 테두리 색.
     *
     * 🚨 **여태 여기가 제일 촌스러웠다.** 거의 모든 모양이 `#3A3A3A` — 거무튀튀한
     * 한 가지 선이었다. 파스텔 종이에 검은 테를 두르면 **1990년대 클립아트**가 된다.
     * → 이제 **종이 색과 같은 계열의 진한 색**을 준다. 분홍 종이엔 자두색,
     *   하늘색 종이엔 남색. 이러면 테가 '가둔 선'이 아니라 **그림자처럼** 읽힌다.
     */
    fun rimOf(kind: Int): Int = when (kind) {
        Memo.SHAPE_MEMO -> 0xFFB89B70.toInt()
        Memo.SHAPE_POSTIT -> 0xFFC9A94A.toInt()
        Memo.SHAPE_BUBBLE -> 0xFF7C8394.toInt()
        Memo.SHAPE_THOUGHT -> 0xFFCF8F86.toInt()
        Memo.SHAPE_CLOUD -> 0xFF8FA9C6.toInt()
        Memo.SHAPE_TORN -> 0xFFC8A85A.toInt()
        Memo.SHAPE_TAG -> 0xFFA98E6C.toInt()
        Memo.SHAPE_PILL -> 0xFF9A78B0.toInt()
        Memo.SHAPE_WAVE -> 0xFF7BA893.toInt()
        Memo.SHAPE_FRAME -> 0xFFC9A24B.toInt()     // 금테 — 이름 그대로
        Memo.SHAPE_DASH -> 0xFF9A9A9A.toInt()
        Memo.SHAPE_BANNER -> 0xFFFFF0DC.toInt()    // 코럴 위의 크림 선
        Memo.SHAPE_HEART -> 0xFFD98BA6.toInt()
        Memo.SHAPE_TICKET -> 0xFF8AA6C7.toInt()
        // 💕 모서리 하트 — 이 색으로 **하트 속까지 채운다**(MemoShape.solid).
        //    회색 하트는 하트로 안 보인다. 밝은 화면·어두운 화면 둘 다에서 보이는 진분홍.
        Memo.SHAPE_CORNER -> 0xFFE8788F.toInt()
        // 선만 두르는 것들은 종이가 없다 → 어떤 화면 위에도 보이게 **중간 회색**
        else -> 0xFF6E6E76.toInt()
    }

    /** ❌ 이제 그림을 안 쓴다 — 늘 null 이다. [MemoShape] 가 전부 그린다. */
    fun nameOf(kind: Int): String? = null
}
