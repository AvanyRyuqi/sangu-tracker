package com.sangutracker.app;

import android.app.Activity;
import android.app.KeyguardManager;
import android.content.Context;
import android.content.Intent;
import android.view.WindowManager;

import androidx.activity.result.ActivityResult;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Kunci app: memakai kunci layar HP (PIN / pola / sidik jari sesuai pengaturan HP) lewat
 * layar konfirmasi sistem, tanpa menyimpan apa pun. Juga bisa menyembunyikan isi app dari
 * tangkapan layar dan daftar aplikasi terakhir (FLAG_SECURE). Nama JS: Capacitor.Plugins.AppLock
 */
@CapacitorPlugin(name = "AppLock")
public class AppLockPlugin extends Plugin {

    private KeyguardManager km() {
        return (KeyguardManager) getContext().getSystemService(Context.KEYGUARD_SERVICE);
    }

    @PluginMethod
    public void isSecure(PluginCall call) {
        KeyguardManager k = km();
        JSObject r = new JSObject();
        r.put("secure", k != null && k.isDeviceSecure());
        call.resolve(r);
    }

    @SuppressWarnings("deprecation")
    @PluginMethod
    public void confirm(PluginCall call) {
        KeyguardManager k = km();
        if (k == null || !k.isDeviceSecure()) {
            call.reject("Kunci layar HP belum diatur");
            return;
        }
        Intent i = k.createConfirmDeviceCredentialIntent(
                call.getString("title", "SanguTracker"), call.getString("desc", "Buka kunci untuk melanjutkan"));
        if (i == null) {
            call.reject("Kunci layar tidak tersedia");
            return;
        }
        startActivityForResult(call, i, "confirmResult");
    }

    @ActivityCallback
    private void confirmResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        JSObject r = new JSObject();
        r.put("ok", result.getResultCode() == Activity.RESULT_OK);
        call.resolve(r);
    }

    @PluginMethod
    public void secure(final PluginCall call) {
        final boolean on = Boolean.TRUE.equals(call.getBoolean("on"));
        final Activity a = getActivity();
        if (a == null) {
            call.resolve();
            return;
        }
        a.runOnUiThread(new Runnable() {
            @Override
            public void run() {
                if (on) a.getWindow().setFlags(WindowManager.LayoutParams.FLAG_SECURE, WindowManager.LayoutParams.FLAG_SECURE);
                else a.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
                call.resolve();
            }
        });
    }
}
