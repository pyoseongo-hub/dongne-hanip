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
 * 그래서 폰을 잠그면 오버레이 메모는 보이지 않는다. 반면 알림은 잠금화면에 그대로 뜬다.
 * (화면을 *끄고* 본다는 뜻이 아니다 — 화면은 켜져 있고 **잠긴** 상태에서 보는 자리다.)
 *
 * 덤으로, 이건 **'다른 앱 위에 표시' 권한이 없어도 쓸 수 있다.**
 *
 * ## 알림은 언제나 하나만 뜬다
 *
 * 오버레이를 켜면 안드로이드 규칙상 **"실행 중" 알림을 반드시 띄워야 한다.**
 * 여기에 알림 메모까지 따로 띄우면 메모짱 알림이 **두 개**가 되어 알림창을 차지한다
 * (리뷰에서 흔한 불만이다). 그래서 이렇게 나눈다:
 *
 * | 오버레이 | 알림 메모 | 실제로 뜨는 알림 |
 * |---|---|---|
 * | 꺼짐 | 켜짐 | 여기서 띄우는 것 하나 ([NOTI_ID]) |
 * | 켜짐 | 켜짐 | **서비스의 '실행 중' 알림 하나** — 거기에 메모를 실어 보낸다 |
 * | 켜짐 | 꺼짐 | 서비스의 '실행 중' 알림 하나 (메모 없이) |
 *
 * 합치는 자리가 [OverlayService.buildNotification] 이고, 실을 내용을 만드는 곳이 [decorate] 다.
 */
object MemoPin {
    private const val NOTI_ID = 2

    /** 메모를 실어 보내는 알림 채널. 잠금화면에 보이려면 MIN 보다는 높아야 한다. */
    const val CHANNEL = "memo_pin"

    private const val PREF = "settings"
    private const val KEY = "pin_notif"

    fun isOn(ctx: Context): Boolean =
        ctx.getSharedPreferences(PREF, Context.MODE_PRIVATE).getBoolean(KEY, false)

    fun setOn(ctx: Context, on: Boolean) {
        ctx.getSharedPreferences(PREF, Context.MODE_PRIVATE)
            .edit().putBoolean(KEY, on).apply()
        refresh(ctx)
    }

    /**
     * 지금 상태에 맞게 알림을 다시 그린다.
     *
     * **알림이 둘로 늘어나지 않게 막는 곳이 여기다.**
     * 오버레이가 떠 있으면 이쪽 알림은 지우고, 서비스에게 자기 알림을 다시 그리라고 넘긴다.
     */
    fun refresh(ctx: Context) {
        if (OverlayService.isRunning) {
            nm(ctx).cancel(NOTI_ID)                      // 둘이 되지 않도록
            OverlayService.refreshNotification?.invoke() // 서비스 알림에 메모를 싣는다
            return
        }
        if (isOn(ctx)) show(ctx) else nm(ctx).cancel(NOTI_ID)
    }

    private fun nm(ctx: Context) =
        ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

    /** 채널을 만들어 둔다. 이미 있으면 아무 일도 하지 않는다. */
    fun ensureChannel(ctx: Context) {
        val ch = NotificationChannel(
            CHANNEL, Lang.s(ctx, "pin_channel"), NotificationManager.IMPORTANCE_LOW
        ).apply {
            description = Lang.s(ctx, "pin_channel_desc")
            setShowBadge(false)
            enableVibration(false)
            setSound(null, null)
        }
        nm(ctx).createNotificationChannel(ch)
    }

    /**
     * 알림에 **메모 내용을 실어 준다.**
     *
     * 여기 한 곳에서만 만든다 — 서비스의 '실행 중' 알림과 이쪽 알림이 서로 다른 코드로
     * 그려지면 합쳤을 때 모양이 어긋난다.
     */
    fun decorate(ctx: Context, b: Notification.Builder): Notification.Builder {
        val lines = MemoStore.textLines(ctx)
        val empty = Lang.s(ctx, "no_memo")
        val expanded = if (lines.isEmpty()) empty else lines.joinToString("\n")
        val collapsed = if (lines.isEmpty()) empty else lines.joinToString("  ·  ")

        val open = PendingIntent.getActivity(
            ctx, 0, Intent(ctx, MainActivity::class.java),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )
        val unpin = PendingIntent.getBroadcast(
            ctx, 1,
            Intent(ctx, MemoActionReceiver::class.java).setAction(MemoActionReceiver.ACTION_UNPIN),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )

        return b
            .setContentTitle(Lang.s(ctx, "app_title"))
            .setContentText(collapsed)
            .setStyle(Notification.BigTextStyle().bigText(expanded))
            // 잠금화면에서 내용까지 보여야 메모 구실을 한다
            .setVisibility(Notification.VISIBILITY_PUBLIC)
            .setContentIntent(open)
            .addAction(
                Notification.Action.Builder(
                    Icon.createWithResource(ctx, R.drawable.ic_tile_memo),
                    Lang.s(ctx, "unpin"), unpin
                ).build()
            )
    }

    /** 오버레이가 꺼져 있을 때만 쓰는 단독 알림. */
    private fun show(ctx: Context) {
        ensureChannel(ctx)
        val b = Notification.Builder(ctx, CHANNEL)
            .setSmallIcon(R.drawable.ic_tile_memo)
            .setOngoing(true)      // 쓸어서 실수로 없애지 않도록
            .setShowWhen(false)
        // 알림 권한(API 33+)이 없으면 시스템이 조용히 무시한다. 권한 요청은 MainActivity 몫.
        nm(ctx).notify(NOTI_ID, decorate(ctx, b).build())
    }
}
