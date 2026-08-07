package com.pyoseongo.memozzang

import android.app.PendingIntent
import android.content.Intent
import android.os.Build
import android.provider.Settings
import android.service.quicksettings.Tile
import android.service.quicksettings.TileService

/**
 * 퀵 설정 타일 — 알림창을 내려 메모를 켜고 끈다.
 *
 * 지금은 메모를 켜려면 앱을 열고 버튼을 눌러야 한다. 하루에 몇 번씩 껐다 켜는 기능인데
 * 그때마다 앱을 여는 건 번거롭다. 타일을 한 번 등록해 두면 알림창에서 바로 된다.
 */
class MemoTileService : TileService() {

    override fun onStartListening() {
        super.onStartListening()
        syncTile()
    }

    override fun onClick() {
        super.onClick()

        if (OverlayService.isRunning) {
            stopService(Intent(this, OverlayService::class.java))
            syncTile(force = false)
            return
        }

        if (!Settings.canDrawOverlays(this)) {
            // 권한이 없으면 켤 수가 없다. 앱을 열어 권한부터 받게 한다.
            openApp()
            return
        }

        startForegroundService(Intent(this, OverlayService::class.java))
        syncTile(force = true)
    }

    private fun openApp() {
        val intent = Intent(this, MainActivity::class.java)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        if (Build.VERSION.SDK_INT >= 34) {
            // API 34부터 Intent 를 받는 옛 함수는 예외를 던진다. PendingIntent 만 받는다.
            startActivityAndCollapse(
                PendingIntent.getActivity(
                    this, 0, intent,
                    PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
                )
            )
        } else {
            @Suppress("DEPRECATION")
            startActivityAndCollapse(intent)
        }
    }

    /**
     * 타일 상태를 서비스 상태에 맞춘다.
     *
     * [force] 는 방금 시작/정지를 시킨 직후에 쓴다 — 서비스가 실제로 뜨기 전에
     * [OverlayService.isRunning] 을 읽으면 아직 옛 값이라 타일이 한 박자 늦게 바뀐다.
     */
    private fun syncTile(force: Boolean? = null) {
        val t = qsTile ?: return
        val on = force ?: OverlayService.isRunning
        t.state = if (on) Tile.STATE_ACTIVE else Tile.STATE_INACTIVE
        t.label = Lang.s(this, "app_title")
        t.updateTile()
    }
}
