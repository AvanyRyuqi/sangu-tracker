package com.sangutracker.app;

import android.Manifest;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.service.notification.NotificationListenerService;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PermissionState;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

/** Jembatan JS <-> SanguListenerService. Nama di JS: Capacitor.Plugins.NotifCapture */
@CapacitorPlugin(
        name = "NotifCapture",
        permissions = {@Permission(strings = {Manifest.permission.RECEIVE_SMS}, alias = "sms")}
)
public class NotifCapturePlugin extends Plugin {

    private SharedPreferences sp() {
        return getContext().getSharedPreferences(SanguListenerService.PREFS, Context.MODE_PRIVATE);
    }

    private boolean listenerEnabled() {
        String flat = Settings.Secure.getString(getContext().getContentResolver(), "enabled_notification_listeners");
        return flat != null && flat.contains(getContext().getPackageName());
    }

    @PluginMethod
    public void status(PluginCall call) {
        boolean en = listenerEnabled();
        if (en && Build.VERSION.SDK_INT >= 24) {
            try {
                NotificationListenerService.requestRebind(
                        new ComponentName(getContext(), SanguListenerService.class));
            } catch (Exception ignored) {
            }
        }
        SharedPreferences p = sp();
        JSObject r = new JSObject();
        r.put("enabled", en);
        r.put("on", p.getBoolean(SanguListenerService.K_ON, false));
        r.put("broad", p.getBoolean(SanguListenerService.K_BROAD, false));
        r.put("pkgs", p.getString(SanguListenerService.K_PKGS, ""));
        r.put("sms", p.getBoolean(SanguListenerService.K_SMS, false));
        r.put("smsPerm", getPermissionState("sms") == PermissionState.GRANTED);
        call.resolve(r);
    }

    @PluginMethod
    public void configure(PluginCall call) {
        SharedPreferences.Editor e = sp().edit();
        if (call.hasOption("on")) {
            e.putBoolean(SanguListenerService.K_ON, Boolean.TRUE.equals(call.getBoolean("on")));
        }
        if (call.hasOption("broad")) {
            e.putBoolean(SanguListenerService.K_BROAD, Boolean.TRUE.equals(call.getBoolean("broad")));
        }
        if (call.hasOption("sms")) {
            e.putBoolean(SanguListenerService.K_SMS, Boolean.TRUE.equals(call.getBoolean("sms")));
        }
        if (call.hasOption("pkgs")) {
            e.putString(SanguListenerService.K_PKGS, call.getString("pkgs", ""));
        }
        e.apply();
        call.resolve();
    }

    @PluginMethod
    public void drain(PluginCall call) {
        String s;
        synchronized (SanguListenerService.LOCK) {
            SharedPreferences p = sp();
            s = p.getString(SanguListenerService.K_QUEUE, "[]");
            p.edit().putString(SanguListenerService.K_QUEUE, "[]").apply();
        }
        JSObject r = new JSObject();
        try {
            r.put("items", new JSArray(s));
        } catch (Exception e) {
            r.put("items", new JSArray());
        }
        call.resolve(r);
    }


    @PluginMethod
    public void requestSms(PluginCall call) {
        if (getPermissionState("sms") == PermissionState.GRANTED) {
            resolveSms(call);
            return;
        }
        requestPermissionForAlias("sms", call, "smsCallback");
    }

    @PermissionCallback
    private void smsCallback(PluginCall call) {
        resolveSms(call);
    }

    private void resolveSms(PluginCall call) {
        JSObject r = new JSObject();
        r.put("smsPerm", getPermissionState("sms") == PermissionState.GRANTED);
        call.resolve(r);
    }

    @PluginMethod
    public void openSettings(PluginCall call) {
        Intent i = new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(i);
        call.resolve();
    }

    @PluginMethod
    public void openAppInfo(PluginCall call) {
        Intent i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                Uri.fromParts("package", getContext().getPackageName(), null));
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(i);
        call.resolve();
    }
}
