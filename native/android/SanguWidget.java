package com.sangutracker.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;

/** Widget layar depan: "Pagu hari ini". Isinya diisi app lewat HomePlugin.setSummary(). */
public class SanguWidget extends AppWidgetProvider {
    static final String PREFS = "sangu_home";

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        for (int id : ids) mgr.updateAppWidget(id, build(ctx));
    }

    static RemoteViews build(Context ctx) {
        SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.sangu_widget);
        v.setTextViewText(R.id.widget_title, "Pagu hari ini");
        v.setTextViewText(R.id.widget_value, sp.getString("pagu", "Rp —"));
        v.setTextViewText(R.id.widget_sub, sp.getString("sub", "Buka SanguTracker untuk memperbarui"));
        Intent launch = ctx.getPackageManager().getLaunchIntentForPackage(ctx.getPackageName());
        if (launch != null) {
            PendingIntent pi = PendingIntent.getActivity(ctx, 0, launch,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            v.setOnClickPendingIntent(R.id.widget_root, pi);
        }
        return v;
    }

    static int count(Context ctx) {
        AppWidgetManager m = AppWidgetManager.getInstance(ctx);
        return m.getAppWidgetIds(new ComponentName(ctx, SanguWidget.class)).length;
    }

    static void refresh(Context ctx) {
        AppWidgetManager m = AppWidgetManager.getInstance(ctx);
        int[] ids = m.getAppWidgetIds(new ComponentName(ctx, SanguWidget.class));
        for (int id : ids) m.updateAppWidget(id, build(ctx));
    }
}
