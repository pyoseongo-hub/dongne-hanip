package com.pyoseongo.memozzang

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.graphics.drawable.Icon

/**
 * 알림 메모 — 사실상의 잠금화면 메모.
 *
 * 오버레이 창(`TYPE_APPLICATION_OVERLAY`)은 잠금화면보다 **아래**에 그려진다.
 * 그래서 폰을 잠그면 오버레이 메모는 보이지 않는다. 안드로이드 8부터 그렇다.
 * 반면 알림은 잠금화면에 그대로 뜬다 — 메모를 알림으로도 띄우면 그 자리가 채워진다.
 *
 * 덤으로, 이건 **'다른 앱 위에 표시' 권한이 없어도 쓸 수 있다.**
 * 오버레이 권한을 꺼리는 사용자도 메모짱을 쓸 수 있게 하는 것이 이 기능의 진짜 목적이다.
 */
object MemoPin {
    private const val NOTI_ID = 2
    private const val CHANNEL = "memo_pin"
    private const val PREF = "settings"
    private const val KEY = "pin_notif"

    fun isOn(ctx: Context): Boolean =
        ctx.getSharedPreferences(PREF, Context.MODE_PRIVATE).getBoolean(KEY, false)

    fun setOn(ctx: Context, on: Boolean) {
        ctx.getSharedPreferences(PREF, Context.MODE_PRIVATE)
            .edit().putBoolean(KEY, on).apply()
        if (on) show(ctx) else nm(ctx).cancel(NOTI_ID)
    }

    /** 켜져 있을 때만 다시 그린다. 꺼져 있으면 아무 일도 하지 않는다. */
    fun refresh(ctx: Context) {
        if (isOn(ctx)) show(ctx)
    }

    private fun nm(ctx: Context) =
        ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

    private fun show(ctx: Context) {
        val lines = MemoStore.textLines(ctx)
        val empty = Lang.s(ctx, "no_memo")
        val expanded = if (lines.isEmpty()) empty else lines.joinToString("\n")
        val collapsed = if (lines.isEmpty()) empty else lines.joinToString("  ·  ")

        val ch = NotificationChannel(
            CHANNEL, Lang.s(ctx, "pin_channel"), NotificationManager.IMPORTANCE_LOW
        ).apply {
            description = Lang.s(ctx, "pin_channel_desc")
            setShowBadge(false)
            enableVibration(false)
            setSound(null, null)
        }
        nm(ctx).createNotificationChannel(ch)

        val open = PendingIntent.getActivity(
            ctx, 0, Intent(ctx, MainActivity::class.java),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )
        val unpin = PendingIntent.getBroadcast(
            ctx, 1,
            Intent(ctx, MemoActionReceiver::class.java).setAction(MemoActionReceiver.ACTION_UNPIN),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )

        val n = Notification.Builder(ctx, CHANNEL)
            .setSmallIcon(R.drawable.ic_tile_memo)
            .setContentTitle(Lang.s(ctx, "app_title"))
            .setContentText(collapsed)
            .setStyle(Notification.BigTextStyle().bigText(expanded))
            // 잠금화면에서 내용까지 보여야 메모 구실을 한다
            .setVisibility(Notification.VISIBILITY_PUBLIC)
            // 쓸어서 실수로 없애지 않도록
            .setOngoing(true)
            .setShowWhen(false)
            .setContentIntent(open)
            .addAction(
                Notification.Action.Builder(
                    Icon.createWithResource(ctx, R.drawable.ic_tile_memo),
                    Lang.s(ctx, "unpin"), unpin
                ).build()
            )
            .build()

        // 알림 권한(API 33+)이 없으면 시스템이 조용히 무시한다. 권한 요청은 MainActivity 몫.
        nm(ctx).notify(NOTI_ID, n)
    }
}
