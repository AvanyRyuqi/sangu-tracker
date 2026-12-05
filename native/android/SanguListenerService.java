package com.sangutracker.app;

import android.app.Notification;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * Membaca notifikasi yang memuat nominal "Rp" dari app bank / e-wallet,
 * lalu menyimpannya ke antrean lokal (SharedPreferences).
 * Antrean diambil oleh JS lewat NotifCapturePlugin.drain().
 * Tidak ada data yang dikirim keluar dari HP.
 */
public class SanguListenerService extends NotificationListenerService {
    static final Object LOCK = new Object();
    static final String PREFS = "sangu_notif";
    static final String K_QUEUE = "queue";
    static final String K_ON = "on";
    static final String K_BROAD = "broad";
    static final String K_PKGS = "pkgs";
    static final String K_SMS = "sms";
    static final int MAX_QUEUE = 200;

    static final Pattern MONEY = Pattern.compile("(?i)(rp|idr)\\.?\\s*[0-9]");

    // Daftar yang sama dengan CAP_APPS di www/js/capture.js
    static final Set<String> DEFAULT_PKGS = new HashSet<>(Arrays.asList(
            "com.gojek.app", "com.gojek.gopay", "ovo.id", "id.dana", "com.shopee.id",
            "com.telkom.mwallet", "id.co.bri.brimo", "com.bca", "com.bca.mybca.omni.android",
            "com.bcadigital.blu", "id.bmri.livin", "src.com.bni", "id.bni.wondr",
            "com.jago.digitalBanking", "com.btpn.dc", "com.bsm.activity2", "id.co.seabank.android"
    ));

    // Dilewati pada mode luas (banyak promo / obrolan yang menyebut "Rp")
    static final Set<String> BLOCK = new HashSet<>(Arrays.asList(
            "com.whatsapp", "com.whatsapp.w4b", "org.telegram.messenger", "com.instagram.android",
            "com.facebook.katana", "com.facebook.orca", "com.zhiliaoapp.musically",
            "com.ss.android.ugc.trill", "com.google.android.youtube", "com.android.chrome",
            "com.google.android.gm", "com.twitter.android", "jp.naver.line.android",
            "com.tokopedia.tkpd", "com.lazada.android", "com.google.android.apps.messaging",
            "com.android.mms"
    ));

    private static String str(CharSequence c) {
        return c == null ? "" : c.toString();
    }

    private static Set<String> custom(SharedPreferences sp) {
        Set<String> s = new HashSet<>();
        String raw = sp.getString(K_PKGS, "");
        if (raw != null) {
            for (String p : raw.split("[,\\s]+")) {
                if (!p.isEmpty()) s.add(p);
            }
        }
        return s;
    }


    /** Tambah ke antrean lokal. Dipakai juga oleh SmsReceiver. */
    static void enqueue(SharedPreferences sp, String pkg, String title, String text) {
        try {
            long now = System.currentTimeMillis();
            String key = pkg + "|" + (title + " " + text).hashCode();
            synchronized (LOCK) {
                JSONArray q = new JSONArray(sp.getString(K_QUEUE, "[]"));
                // buang duplikat (app sering memperbarui notifikasi yang sama)
                for (int i = Math.max(0, q.length() - 20); i < q.length(); i++) {
                    JSONObject o = q.getJSONObject(i);
                    if (key.equals(o.optString("k")) && now - o.optLong("ts") < 120000L) return;
                }
                JSONObject o = new JSONObject();
                o.put("k", key);
                o.put("pkg", pkg);
                o.put("title", title);
                o.put("text", text);
                o.put("ts", now);
                q.put(o);

                JSONArray out = q;
                if (q.length() > MAX_QUEUE) {
                    out = new JSONArray();
                    for (int i = q.length() - MAX_QUEUE; i < q.length(); i++) out.put(q.get(i));
                }
                sp.edit().putString(K_QUEUE, out.toString()).apply();
            }
        } catch (Exception ignored) {
        }
    }

    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        try {
            SharedPreferences sp = getSharedPreferences(PREFS, MODE_PRIVATE);
            if (!sp.getBoolean(K_ON, false)) return;

            String pkg = sbn.getPackageName();
            if (pkg == null || pkg.equals(getPackageName())) return;

            Notification n = sbn.getNotification();
            if (n == null || n.extras == null) return;
            if ((n.flags & Notification.FLAG_GROUP_SUMMARY) != 0) return;

            Bundle ex = n.extras;
            String title = str(ex.getCharSequence(Notification.EXTRA_TITLE));
            CharSequence big = ex.getCharSequence(Notification.EXTRA_BIG_TEXT);
            String text = str(big != null ? big : ex.getCharSequence(Notification.EXTRA_TEXT));
            String all = title + " " + text;
            if (!MONEY.matcher(all).find()) return;

            boolean listed = DEFAULT_PKGS.contains(pkg) || custom(sp).contains(pkg);
            boolean broad = sp.getBoolean(K_BROAD, false) && !BLOCK.contains(pkg);
            if (!listed && !broad) return;

            enqueue(sp, pkg, title, text);
        } catch (Exception ignored) {
            // jangan sampai service crash karena satu notifikasi aneh
        }
    }
}
