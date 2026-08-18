package com.pyoseongo.memozzang

import android.app.Activity
import android.content.Context
import android.os.Handler
import android.os.Looper
import android.util.Log
import com.android.billingclient.api.AcknowledgePurchaseParams
import com.android.billingclient.api.BillingClient
import com.android.billingclient.api.BillingClientStateListener
import com.android.billingclient.api.BillingFlowParams
import com.android.billingclient.api.BillingResult
import com.android.billingclient.api.PendingPurchasesParams
import com.android.billingclient.api.ProductDetails
import com.android.billingclient.api.Purchase
import com.android.billingclient.api.PurchasesUpdatedListener
import com.android.billingclient.api.QueryProductDetailsParams
import com.android.billingclient.api.QueryPurchasesParams

/**
 * 💳 **결제** — 플러스 묶음 하나를 파는 자리 (2026-08-16).
 *
 * 사용자: *"1번 진행하고"* (= 결제 붙이기). 그전까지 [Plus] 는 다 만들어져 있는데
 * **살 방법이 없어서** 한 개도 안 팔리는 상태였다.
 *
 * ## 이 파일이 하는 일은 하나뿐 — [Plus.setBought] 를 채운다
 *
 * 잠그고 여는 판단은 전부 [Plus.can] 이 한다. 여기는 **"샀는가"만 알아 와서 적는다.**
 * 그래서 결제가 통째로 죽어도 앱의 나머지는 한 줄도 안 바뀐다.
 *
 * ## 🚨 스토어에서 먼저 해야 하는 일 (코드로 못 하는 것)
 *
 * 이 코드가 맞아도 **아래를 안 하면 아무것도 안 뜬다** — 눌러도 조용하다:
 * 1. Play Console → 수익 창출 → 인앱 상품 → **상품 ID 를 [PRODUCT_ID] 와 똑같이** 만든다
 * 2. 값 **한국 1,000원 · 해외 $0.99**, 상태 **활성** (2026-08-17 사용자 결정)
 *    ⚠️ **자동 환산을 쓰지 말 것.** 기본가를 $1 로 넣고 맡기면 한국이 1,390원쯤으로
 *       떨어진다 — 싼 느낌이 나야 하는 값인데 어정쩡한 숫자가 되어 오히려 계산하게 만든다.
 *       **나라별로 따로 적는다**: 한국은 1,000, 미국은 0.99.
 * 3. 앱을 **트랙에 올린다**(내부 테스트라도). 올라간 적 없는 앱은 상품을 못 읽는다
 * 4. **라이선스 테스터**에 내 계정을 넣는다 (실제로 돈이 안 빠진다)
 *
 * ✅ **옆으로 설치한 APK 에서도 됐다** (2026-08-17에 확인. 그전에 여기 적어 뒀던
 *    *"안 된다"* 는 **틀린 말이었다** — 확인 안 하고 적었다).
 *    사용자가 직접 깐 시험판에서 결제 시트가 떴고 주문까지 끝났다.
 *    플레이가 보는 것은 **설치 출처가 아니라** ① 같은 패키지 이름의 앱이 트랙에
 *    올라가 있는가 ② 서명 열쇠가 같은가 ③ 라이선스 테스터인가 — 이 셋이다.
 *    셋 중 하나라도 안 맞으면 [State.NO_PRODUCT] 로 떨어지고,
 *    그때 화면은 "준비 중"이라고 사실대로 말한다.
 *
 * ## 정한 것들과 그 이유
 *
 * · **값을 손으로 안 적는다.** 화면에 뜨는 값은 플레이가 준 [priceText] 다.
 *   14개 언어를 쓰는 앱이 일본 손님에게 "1,000원"이라고 적으면 그건 거짓말이다.
 *   못 읽었을 때만 [Plus.PRICE_KRW] 로 물러난다.
 * · **한 번 산 것을 도로 뺏지 않는다.** 조회가 실패하거나(비행기 모드·플레이 점검)
 *   환불이 확인돼도 `false` 로 되돌리지 않는다. 잘못 잠그면 **돈 낸 사람이 못 쓰고**,
 *   그 손해가 값보다 훨씬 크다 — [Plus] 에 적힌 원칙과 같은 줄기다.
 * · **인터넷 권한을 안 넣는다.** 결제는 플레이 스토어 앱과 프로세스 사이 통신으로 오간다.
 *   이 앱이 인터넷을 안 쓰는 것은 자산이라 지킨다.
 *   ✅ **2026-08-17에 실제 결제로 확인했다** — 인터넷 권한 없이 결제가 끝까지 갔다.
 *      (그전에는 "확인해야 하는 항목"이라고만 적혀 있었다. 이제 확인된 사실이다)
 * · **아무 데서도 안 죽는다.** 플레이가 없는 폰·중국 롬·에뮬레이터에서도
 *   [State.UNAVAILABLE] 로 조용히 물러날 뿐 앱은 그대로 돈다.
 */
object Billing {

    /**
     * 🔑 **Play Console 의 상품 ID 와 글자 하나까지 같아야 한다.**
     * 다르면 조용히 아무것도 안 뜬다 — 오류도 안 난다. 바꿀 일이 생기면 양쪽을 같이 바꾼다.
     */
    const val PRODUCT_ID = "memozzang_plus"

    /** 지금 결제가 어디까지 됐나. 화면이 무슨 말을 할지 이걸로 정한다. */
    enum class State {
        /** 아직 시작 안 함 */
        IDLE,
        /** 플레이에 물어보는 중 */
        CONNECTING,
        /** 살 수 있다 */
        READY,
        /**
         * 플레이는 붙었는데 상품이 없다.
         * 트랙에 한 번도 안 올라간 앱 · 상품 등록 전 · 서명 열쇠가 다른 빌드일 때다.
         * (**설치 출처는 상관없다** — 맨 위 설명 참고)
         */
        NO_PRODUCT,
        /** 플레이 자체가 없다 (에뮬레이터·중국 롬) */
        UNAVAILABLE
    }

    @Volatile
    var state: State = State.IDLE
        private set

    private var client: BillingClient? = null
    private var details: ProductDetails? = null
    private var appCtx: Context? = null
    private var onChange: (() -> Unit)? = null
    private val main = Handler(Looper.getMainLooper())

    /** 플레이가 알려 준 값 문구("₩1,000"·"$0.99"). 못 읽었으면 null. */
    fun priceText(): String? {
        val d = details ?: return null
        return d.oneTimePurchaseOfferDetails?.formattedPrice
            ?: d.oneTimePurchaseOfferDetailsList?.firstOrNull()?.formattedPrice
    }

    private fun announce() {
        val f = onChange ?: return
        main.post { runCatching { f() } }
    }

    private fun ok(r: BillingResult) = r.responseCode == BillingClient.BillingResponseCode.OK

    /**
     * 결제 준비를 시작한다. 화면이 열릴 때마다 불러도 된다 — 이미 됐으면 바로 알린다.
     *
     * @param onChanged 상태가 바뀔 때마다 **메인 스레드에서** 불린다. 화면을 다시 그리면 된다.
     */
    fun start(ctx: Context, onChanged: (() -> Unit)? = null) {
        appCtx = ctx.applicationContext
        /*
         * ⚠️ **null 로 부르면 살아 있는 콜백을 지우지 않는다** (2026-08-17).
         *
         * 서비스가 켜질 때 되살리기용으로 `start(this)` 를 콜백 없이 부른다.
         * 예전처럼 무조건 덮으면, **파는 화면이 열려 있는 동안 서비스가 다시 뜨는**
         * 순간 그 화면의 콜백이 지워져 **값과 단추가 영영 안 칠해진다.**
         * 화면 쪽은 늘 콜백을 넘기므로, 넘어온 것이 있을 때만 바꾸면 둘 다 산다.
         */
        if (onChanged != null) onChange = onChanged
        when (state) {
            State.READY, State.NO_PRODUCT, State.UNAVAILABLE -> {
                // 이미 한 번 답을 받았다. 그래도 산 기록은 다시 훑는다 —
                // 다른 기기에서 샀거나, 지웠다 깐 사람을 여기서 되살린다.
                if (state != State.UNAVAILABLE) queryPurchases()
                announce()
                return
            }
            State.CONNECTING -> return
            State.IDLE -> {}
        }
        state = State.CONNECTING
        val c = runCatching {
            BillingClient.newBuilder(appCtx!!)
                .setListener(updates)
                .enablePendingPurchases(
                    PendingPurchasesParams.newBuilder().enableOneTimeProducts().build()
                )
                .build()
        }.getOrElse {
            Log.w("memozzang", "BILLING 만들기 실패", it)
            state = State.UNAVAILABLE
            announce()
            return
        }
        client = c
        runCatching {
            c.startConnection(object : BillingClientStateListener {
                override fun onBillingSetupFinished(r: BillingResult) {
                    if (!ok(r)) {
                        Log.i("memozzang", "BILLING 연결 실패 code=${r.responseCode}")
                        state = State.UNAVAILABLE
                        announce()
                        return
                    }
                    queryPurchases()
                    queryProduct()
                }

                // 끊기면 IDLE 로 되돌린다 — 다음에 화면을 열 때 다시 붙는다.
                // 여기서 곧바로 다시 붙지 않는 까닭: 플레이가 점검 중이면 무한히 두드리게 된다.
                override fun onBillingServiceDisconnected() {
                    state = State.IDLE
                }
            })
        }.onFailure {
            Log.w("memozzang", "BILLING 연결 시도 실패", it)
            state = State.UNAVAILABLE
            announce()
        }
    }

    /**
     * 화면이 닫힐 때 콜백을 거둔다.
     *
     * 안 거두면 이 `object` 가 **죽은 화면을 계속 붙들고**(메모리 누수),
     * 결제 상태가 바뀔 때마다 사라진 뷰를 칠하려 든다.
     * ⚠️ 붙어 있는 연결([client])은 **안 끊는다.** 서비스가 켜질 때 부른 되살리기가
     *    아직 돌고 있을 수 있고, 다시 붙는 값이 끊는 값보다 크다.
     */
    fun stopWatching() {
        onChange = null
    }

    /** 결제창이 끝나면 플레이가 여기로 알려 준다. 취소도 여기로 온다(그때는 아무 일도 안 한다). */
    private val updates = PurchasesUpdatedListener { r, list ->
        val ctx = appCtx
        if (ok(r) && list != null && ctx != null) list.forEach { grant(ctx, it) }
        else Log.i("memozzang", "BILLING 결제 결과 code=${r.responseCode}")
        announce()
    }

    private fun queryProduct() {
        val c = client ?: return
        val params = QueryProductDetailsParams.newBuilder()
            .setProductList(
                listOf(
                    QueryProductDetailsParams.Product.newBuilder()
                        .setProductId(PRODUCT_ID)
                        .setProductType(BillingClient.ProductType.INAPP)
                        .build()
                )
            )
            .build()
        runCatching {
            c.queryProductDetailsAsync(params) { r, result ->
                details = if (ok(r)) result.productDetailsList.firstOrNull() else null
                state = if (details != null) State.READY else State.NO_PRODUCT
                Log.i("memozzang", "BILLING 상품 조회 code=${r.responseCode} state=$state")
                announce()
            }
        }.onFailure {
            state = State.NO_PRODUCT
            announce()
        }
    }

    /**
     * 이미 산 기록을 훑어 [Plus] 에 적는다. 지웠다 깐 사람·기기를 바꾼 사람이 여기서 되살아난다.
     *
     * ⚠️ **없다고 해서 지우지 않는다** (맨 위 설명 참고). 여기서 하는 일은 켜는 것뿐이다.
     */
    private fun queryPurchases() {
        val c = client ?: return
        val ctx = appCtx ?: return
        val params = QueryPurchasesParams.newBuilder()
            .setProductType(BillingClient.ProductType.INAPP)
            .build()
        runCatching {
            c.queryPurchasesAsync(params) { r, list ->
                if (ok(r)) list.forEach { grant(ctx, it) }
                announce()
            }
        }
    }

    /**
     * 산 것 하나를 받아 적는다.
     *
     * ⚠️ **확인(acknowledge) 을 빠뜨리면 3일 뒤에 자동 환불된다.** 플레이 규칙이다.
     *    산 사람 돈이 돌아가고 우리는 판 적이 없어지는, 조용하고 나쁜 실패다.
     */
    private fun grant(ctx: Context, p: Purchase) {
        if (p.purchaseState != Purchase.PurchaseState.PURCHASED) return
        if (!p.products.contains(PRODUCT_ID)) return
        Plus.setBought(ctx, true)
        if (p.isAcknowledged) return
        val params = AcknowledgePurchaseParams.newBuilder()
            .setPurchaseToken(p.purchaseToken)
            .build()
        runCatching {
            client?.acknowledgePurchase(params) { r ->
                Log.i("memozzang", "BILLING 확인 code=${r.responseCode}")
            }
        }
    }

    /**
     * 결제창을 띄운다.
     *
     * @return 창이 떴으면 true. false 면 화면이 "준비 중"이라고 말해야 한다 —
     *         **눌렀는데 아무 일도 안 나는 것이 가장 나쁘다.**
     */
    fun buy(activity: Activity): Boolean {
        val c = client ?: return false
        val pd = details ?: return false
        val one = BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(pd)
        // 한 번 사는 상품에 여러 제안이 걸려 있으면 표(offerToken)가 필요하다.
        // 제안이 하나뿐인 보통 상품은 목록이 null 이라 그냥 넘어간다 — 둘 다 되게 둔다.
        pd.oneTimePurchaseOfferDetailsList?.firstOrNull()?.offerToken?.let { one.setOfferToken(it) }
        val params = BillingFlowParams.newBuilder()
            .setProductDetailsParamsList(listOf(one.build()))
            .build()
        val r = runCatching { c.launchBillingFlow(activity, params) }.getOrNull()
        Log.i("memozzang", "BILLING 결제창 code=${r?.responseCode}")
        return r != null && ok(r)
    }
}
