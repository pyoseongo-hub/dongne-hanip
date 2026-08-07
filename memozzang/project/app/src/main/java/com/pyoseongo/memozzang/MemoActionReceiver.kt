package com.pyoseongo.memozzang

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** 알림 메모의 '고정 해제' 버튼을 처리한다. */
class MemoActionReceiver : BroadcastReceiver() {

    companion object {
        const val ACTION_UNPIN = "com.pyoseongo.memozzang.UNPIN"
    }

    override fun onReceive(ctx: Context, intent: Intent) {
        if (intent.action == ACTION_UNPIN) MemoPin.setOn(ctx, false)
    }
}
