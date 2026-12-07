package com.sangutracker.app;

import android.content.Context;
import android.content.SharedPreferences;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Jembatan JS -> widget layar depan dan ringkasan malam. Nama JS: Capacitor.Plugins.SanguHome */
@CapacitorPlugin(name = "SanguHome")
public class HomePlugin extends Plugin {

    private SharedPreferences sp() {
        return getContext().getSharedPreferences(SanguWidget.PREFS, Context.MODE_PRIVATE);
    }

    /** Simpan teks terbaru untuk widget dan notifikasi malam. */
    @PluginMethod
    public void setSummary(PluginCall call) {
        SharedPreferences.Editor e = sp().edit();
        if (call.hasOption("pagu")) e.putString("pagu", call.getString("pagu", ""));
        if (call.hasOption("sub")) e.putString("sub", call.getString("sub", ""));
        if (call.hasOption("eveTitle")) e.putString("eveTitle", call.getString("eveTitle", ""));
        if (call.hasOption("eve")) e.putString("eve", call.getString("eve", ""));
        if (call.hasOption("day")) e.putString("day", call.getString("day", ""));
        e.apply();
        try {
            SanguWidget.refresh(getContext());
        } catch (Exception ignored) {
        }
        call.resolve();
    }

    @PluginMethod
    public void setEvening(PluginCall call) {
        boolean on = Boolean.TRUE.equals(call.getBoolean("on"));
        Integer h = call.getInt("hour", 21);
        Integer m = call.getInt("min", 0);
        sp().edit().putBoolean("eveOn", on)
                .putInt("eveHour", h == null ? 21 : h)
                .putInt("eveMin", m == null ? 0 : m).apply();
        if (on) EveningReceiver.schedule(getContext());
        else EveningReceiver.cancel(getContext());
        call.resolve();
    }

    @PluginMethod
    public void status(PluginCall call) {
        JSObject r = new JSObject();
        int n = 0;
        try {
            n = SanguWidget.count(getContext());
        } catch (Exception ignored) {
        }
        r.put("widgets", n);
        r.put("eveOn", sp().getBoolean("eveOn", false));
        call.resolve(r);
    }
}
