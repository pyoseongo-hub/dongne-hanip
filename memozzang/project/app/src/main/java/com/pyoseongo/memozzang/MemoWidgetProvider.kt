package com.pyoseongo.memozzang

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews

/**
 * 홈 화면 위젯.
 *
 * **권한이 하나도 필요 없다.** 오버레이 권한을 주기 싫은 사용자도 메모짱을 쓸 수 있게
 * 하는 것이 이 기능의 목적이다. 심사 관점에서도 가장 깨끗한 진입로다.
 */
class MemoWidgetProvider : AppWidgetProvider() {

    override fun onUpdate(ctx: Context, mgr: AppWidgetManager, ids: IntArray) {
        val views = buildViews(ctx)
        ids.forEach { mgr.updateAppWidget(it, views) }
    }

    companion object {
        /** 메모가 바뀌었을 때 이미 놓여 있는 위젯을 전부 다시 그린다. */
        fun refresh(ctx: Context) {
            val mgr = AppWidgetManager.getInstance(ctx) ?: return
            val ids = runCatching {
                mgr.getAppWidgetIds(ComponentName(ctx, MemoWidgetProvider::class.java))
            }.getOrNull() ?: return
            if (ids.isEmpty()) return
            val views = buildViews(ctx)
            ids.forEach { mgr.updateAppWidget(it, views) }
        }

        private fun buildViews(ctx: Context): RemoteViews {
            val lines = MemoStore.textLines(ctx)
            return RemoteViews(ctx.packageName, R.layout.widget_memo).apply {
                setTextViewText(R.id.widget_title, Lang.s(ctx, "app_title"))
                setTextViewText(
                    R.id.widget_body,
                    if (lines.isEmpty()) Lang.s(ctx, "no_memo") else lines.joinToString("\n")
                )
                setOnClickPendingIntent(
                    R.id.widget_root,
                    PendingIntent.getActivity(
                        ctx, 0, Intent(ctx, MainActivity::class.java),
                        PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
                    )
                )
            }
        }
    }
}
