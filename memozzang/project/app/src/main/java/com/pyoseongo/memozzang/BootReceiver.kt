package com.pyoseongo.memozzang

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.provider.Settings

/**
 * 재부팅 후 메모를 다시 띄운다.
 *
 * 이 앱의 목적은 "중요한 메모를 **항상** 띄워 두고 잊지 않게" 하는 것인데,
 * 폰을 껐다 켜면 오버레이가 사라져 사용자가 직접 앱을 다시 열어야 했다.
 * 하필 잊기 쉬운 순간이다.
 *
 * **사용자가 켠 경우에만 동작한다** ([isOn]). 묻지도 않고 부팅 때 화면에 뭔가 띄우는 것은
 * 무례하고, 스스로 켠 적 없는 기능이 뜨면 사용자는 앱을 지운다.
 */
class BootReceiver : BroadcastReceiver() {

    companion object {
        private const val PREF = "settings"
        private const val KEY = "autostart"

        fun isOn(ctx: Context): Boolean =
            ctx.getSharedPreferences(PREF, Context.MODE_PRIVATE).getBoolean(KEY, false)

        fun setOn(ctx: Context, on: Boolean) {
            ctx.getSharedPreferences(PREF, Context.MODE_PRIVATE)
                .edit().putBoolean(KEY, on).apply()
        }
    }

    override fun onReceive(ctx: Context, intent: Intent) {
        if (intent.action != Intent.ACTION_BOOT_COMPLETED) return
        if (!isOn(ctx)) return
        // 권한이 그 사이 회수됐을 수 있다. 없으면 조용히 넘어간다 —
        // 부팅 직후에 권한 요청 화면을 띄우는 것은 사용자를 놀라게 할 뿐이다.
        if (!Settings.canDrawOverlays(ctx)) return

        // 안드로이드 12+ 는 백그라운드에서 포그라운드 서비스를 시작하는 것을 막지만,
        // '다른 앱 위에 표시' 권한을 가진 앱은 그 제한에서 면제된다.
        // 이 앱은 오버레이를 쓰기 위해 어차피 그 권한을 받아 둔 상태다.
        runCatching {
            ctx.startForegroundService(Intent(ctx, OverlayService::class.java))
        }
    }
}
