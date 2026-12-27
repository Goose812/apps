package io.github.goose812.live;

import android.Manifest;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.hardware.GeomagneticField;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Build;
import android.provider.Settings;
import android.view.Surface;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import org.json.JSONException;

/** What the page can ask the phone for: notifications, the widget, and where the phone points. Used by docs/live/phone.js. */
@CapacitorPlugin(name = "Live", permissions = @Permission(alias = "notifications", strings = { Manifest.permission.POST_NOTIFICATIONS }))
public class LivePlugin extends Plugin implements SensorEventListener {
    private boolean looking;
    private long last;
    private int sure = 3;

    /** The place, the language and its words. The background check works from these. */
    @PluginMethod public void save(PluginCall call) {
        Context c = getContext();
        SharedPreferences s = Check.saved(c);
        JSObject p = call.getObject("place", null);
        SharedPreferences.Editor e = s.edit().putString("lang", call.getString("lang", "en")).putString("words", call.getObject("words", new JSObject()).toString());
        String county = p == null ? "" : p.getString("county", "");
        if (p == null) e.remove("lat").remove("lon").remove("place").remove("county");
        else {
            float lat = (float) p.optDouble("lat"), lon = (float) p.optDouble("lon");
            if (lat != s.getFloat("lat", 999) || lon != s.getFloat("lon", 999)) e.remove("weather").remove("weatherAt");
            e.putFloat("lat", lat).putFloat("lon", lon).putString("place", p.getString("name", "")).putString("county", county == null ? "" : county);
        }
        e.apply();
        Check.plan(c);
        if (Widget.any(c)) Widget.draw(c);
        now(c);
        call.resolve();
    }
    private static void now(Context c) { new Thread(() -> Check.run(c.getApplicationContext())).start(); }

    @PluginMethod public void status(PluginCall call) { call.resolve(status()); }
    private JSObject status() {
        Context c = getContext();
        SharedPreferences s = Check.saved(c);
        return new JSObject().put("notify", s.getBoolean("notify", false)).put("allowed", Tell.allowed(c)).put("at", s.getLong("alertsAt", 0)).put("failed", s.getBoolean("alertsFailed", false));
    }

    /** Switches the notifications on or off. Asks for the permission the first time. */
    @PluginMethod public void alerts(PluginCall call) {
        boolean on = call.getBoolean("on", false);
        if (on && Build.VERSION.SDK_INT >= 33 && getPermissionState("notifications") != PermissionState.GRANTED) requestPermissionForAlias("notifications", call, "answered");
        else set(call, on);
    }
    @PermissionCallback private void answered(PluginCall call) { set(call, getPermissionState("notifications") == PermissionState.GRANTED); }
    private void set(PluginCall call, boolean on) {
        SharedPreferences.Editor e = Check.saved(getContext()).edit().putBoolean("notify", on);
        if (!on) e.remove("told");
        e.apply();
        Check.plan(getContext());
        if (on) now(getContext());
        call.resolve(status());
    }
    @PluginMethod public void sample(PluginCall call) { Tell.sample(getContext()); call.resolve(status()); }
    @PluginMethod public void settings(PluginCall call) {
        getActivity().startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName()));
        call.resolve();
    }

    @PluginMethod public void widget(PluginCall call) {
        AppWidgetManager m = AppWidgetManager.getInstance(getContext());
        call.resolve(new JSObject().put("works", m.isRequestPinAppWidgetSupported() && m.requestPinAppWidget(new ComponentName(getContext(), Widget.class), null, null)));
    }

    /* ── Opened from the widget or a notification ─────────────── */

    @PluginMethod public void opened(PluginCall call) { call.resolve(new JSObject().put("to", take(getActivity().getIntent()))); }
    @Override protected void handleOnNewIntent(Intent i) { super.handleOnNewIntent(i); if (i.hasExtra("to")) notifyListeners("open", new JSObject().put("to", take(i))); }
    private static String take(Intent i) { String to = i == null ? null : i.getStringExtra("to"); if (i != null) i.removeExtra("to"); return to == null ? "" : to; }

    /* ── Where the phone points ───────────────────────────────── */

    private SensorManager sensors() { return getContext().getSystemService(SensorManager.class); }
    private boolean listen() { Sensor s = sensors().getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR); return s != null && sensors().registerListener(this, s, SensorManager.SENSOR_DELAY_GAME); }

    /** `turn` is how far the compass's north lies from true north at the place. */
    @PluginMethod public void look(PluginCall call) {
        looking = call.getBoolean("on", false);
        sensors().unregisterListener(this);
        boolean works = looking && listen();
        SharedPreferences s = Check.saved(getContext());
        call.resolve(new JSObject().put("works", works).put("turn", new GeomagneticField(s.getFloat("lat", 0), s.getFloat("lon", 0), 100, System.currentTimeMillis()).getDeclination()));
    }
    @Override protected void handleOnPause() { super.handleOnPause(); sensors().unregisterListener(this); }
    @Override protected void handleOnResume() { super.handleOnResume(); if (looking) listen(); }
    @Override public void onAccuracyChanged(Sensor s, int accuracy) { sure = accuracy; }
    @Override public void onSensorChanged(SensorEvent e) {
        if (e.timestamp - last < 40_000_000L) return;
        last = e.timestamp;
        float[] raw = new float[9], m = new float[9];
        SensorManager.getRotationMatrixFromVector(raw, e.values);
        @SuppressWarnings("deprecation") int turned = getActivity().getWindowManager().getDefaultDisplay().getRotation();
        int x = turned == Surface.ROTATION_90 ? SensorManager.AXIS_Y : turned == Surface.ROTATION_180 ? SensorManager.AXIS_MINUS_X : turned == Surface.ROTATION_270 ? SensorManager.AXIS_MINUS_Y : SensorManager.AXIS_X;
        int y = turned == Surface.ROTATION_90 ? SensorManager.AXIS_MINUS_X : turned == Surface.ROTATION_180 ? SensorManager.AXIS_MINUS_Y : turned == Surface.ROTATION_270 ? SensorManager.AXIS_X : SensorManager.AXIS_Y;
        SensorManager.remapCoordinateSystem(raw, x, y, m);
        JSArray list = new JSArray();
        try { for (float v : m) list.put((double) v); } catch (JSONException bad) { return; }
        notifyListeners("aim", new JSObject().put("m", list).put("sure", sure));
    }
}
