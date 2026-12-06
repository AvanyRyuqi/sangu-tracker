package com.sangutracker.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.provider.Telephony;
import android.telephony.SmsMessage;

import java.util.regex.Pattern;

/**
 * Membaca SMS transaksi bank (hanya yang memuat "Rp" dan kata transaksi).
 * Masuk ke antrean yang sama dengan notifikasi. Tidak ada data dikirim keluar dari HP.
 */
public class SmsReceiver extends BroadcastReceiver {
    private static final Pattern KW = Pattern.compile(
            "(?i)(transaksi|trx|debit|debet|kredit|transfer|bayar|pembayaran|tarik|penarikan|diterima|masuk|berhasil|qris|mutasi|pembelian)");

    @Override
    public void onReceive(Context ctx, Intent intent) {
        try {
            if (intent == null || !"android.provider.Telephony.SMS_RECEIVED".equals(intent.getAction())) return;
            SharedPreferences sp = ctx.getSharedPreferences(SanguListenerService.PREFS, Context.MODE_PRIVATE);
            if (!sp.getBoolean(SanguListenerService.K_SMS, false)) return;

            SmsMessage[] msgs = Telephony.Sms.Intents.getMessagesFromIntent(intent);
            if (msgs == null || msgs.length == 0) return;
            String addr = msgs[0].getOriginatingAddress();
            if (addr == null) addr = "?";
            StringBuilder sb = new StringBuilder();
            for (SmsMessage m : msgs) {
                if (m != null && m.getMessageBody() != null) sb.append(m.getMessageBody());
            }
            String body = sb.toString();
            if (!SanguListenerService.MONEY.matcher(body).find()) return;
            if (!KW.matcher(body).find()) return;
            SanguListenerService.enqueue(sp, "sms:" + addr, "SMS " + addr, body);
        } catch (Exception ignored) {
            // jangan sampai receiver crash karena satu SMS aneh
        }
    }
}
