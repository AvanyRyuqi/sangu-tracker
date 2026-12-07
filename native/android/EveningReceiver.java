package com.sangutracker.app;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;

/**
 * Ringkasan malam. Dibangunkan oleh AlarmManager tiap hari pada jam pilihan, membaca teks
 * terakhir yang disimpan app (HomePlugin.setSummary), lalu menampilkannya sebagai notifikasi.
 * Setelah HP restart, jadwal dipasang lagi dari sini.
 */
public class EveningReceiver extends BroadcastReceiver {
    static final String CH = "sangu_daily";
    private static final int REQ = 4711;

    @Override
    public void onReceive(Context ctx, Intent intent) {
        try {
            SharedPreferences sp = ctx.getSharedPreferences(SanguWidget.PREFS, Context.MODE_PRIVATE);
            boolean boot = intent != null && Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction());
            if (!boot && sp.getBoolean("eveOn", false)) {
                String today = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
                if (today.equals(sp.getString("day", ""))) {
                    post(ctx, sp.getString("eveTitle", "Ringkasan hari ini"),
                            sp.getString("eve", "Buka SanguTracker untuk melihat ringkasan."));
                } else {
                    // app belum dibuka hari ini: angka tersimpan sudah lama, jadi kirim pengingat saja
                    post(ctx, "Belum ada catatan hari ini",
                            "Ketuk untuk mencatat pengeluaran hari ini.");
                }
            }
            if (sp.getBoolean("eveOn", false)) schedule(ctx);
        } catch (Exception ignored) {
        }
    }

    private static PendingIntent pending(Context ctx) {
        return PendingIntent.getBroadcast(ctx, REQ, new Intent(ctx, EveningReceiver.class),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static void schedule(Context ctx) {
        SharedPreferences sp = ctx.getSharedPreferences(SanguWidget.PREFS, Context.MODE_PRIVATE);
        Calendar c = Calendar.getInstance();
        c.set(Calendar.HOUR_OF_DAY, sp.getInt("eveHour", 21));
        c.set(Calendar.MINUTE, sp.getInt("eveMin", 0));
        c.set(Calendar.SECOND, 0);
        c.set(Calendar.MILLISECOND, 0);
        if (c.getTimeInMillis() <= System.currentTimeMillis() + 60000L) c.add(Calendar.DAY_OF_YEAR, 1);
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am != null) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, c.getTimeInMillis(), pending(ctx));
    }

    static void cancel(Context ctx) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am != null) am.cancel(pending(ctx));
    }

    private static void post(Context ctx, String title, String text) {
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        Notification.Builder b;
        if (Build.VERSION.SDK_INT >= 26) {
            nm.createNotificationChannel(new NotificationChannel(CH, "Ringkasan harian", NotificationManager.IMPORTANCE_DEFAULT));
            b = new Notification.Builder(ctx, CH);
        } else {
            b = new Notification.Builder(ctx);
        }
        b.setSmallIcon(ctx.getApplicationInfo().icon)
                .setContentTitle(title)
                .setContentText(text)
                .setStyle(new Notification.BigTextStyle().bigText(text))
                .setAutoCancel(true);
        Intent launch = ctx.getPackageManager().getLaunchIntentForPackage(ctx.getPackageName());
        if (launch != null) {
            b.setContentIntent(PendingIntent.getActivity(ctx, 0, launch,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        }
        nm.notify(1001, b.build());
    }
}
