package com.pyoseongo.memozzang

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** 알림에 달린 단추들을 처리한다. */
class MemoActionReceiver : BroadcastReceiver() {

    companion object {
        const val ACTION_UNPIN = "com.pyoseongo.memozzang.UNPIN"

        /**
         * 🆘 **비상 탈출구.**
         *
         * 오버레이가 어떤 이유로든 화면 터치를 막아 버리면 사용자는 갇힌다.
         * 앱을 열 수도, 원을 누를 수도 없을 수 있다 (2026-08-08 실제로 그런 일이 있었다).
         *
         * **알림창만은 언제나 열린다** — 시스템 UI 라 오버레이보다 위다.
         * 그래서 '실행 중' 알림에 **끄기 단추**를 달아 둔다.
         * 한 번 누르면 서비스가 내려가고 모든 창이 걷힌다.
         *
         * ⚠️ **이 단추를 없애지 말 것.** 사용자가 스스로 빠져나올 수 있는 마지막 길이다.
         */
        const val ACTION_STOP = "com.pyoseongo.memozzang.STOP"
    }

    override fun onReceive(ctx: Context, intent: Intent) {
        when (intent.action) {
            ACTION_UNPIN -> MemoPin.setOn(ctx, false)
            ACTION_STOP -> runCatching {
                ctx.stopService(Intent(ctx, OverlayService::class.java))
            }
        }
    }
}
