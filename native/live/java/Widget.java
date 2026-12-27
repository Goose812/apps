package io.github.goose812.live;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.view.View;
import android.widget.RemoteViews;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import org.json.JSONException;

/** The home screen widget: the weather, the chance of northern lights, and any alert. The line about alerts always says when they were looked for, as a widget can't tell by itself that it has grown old. */
public class Widget extends AppWidgetProvider {
    static boolean any(Context c) { return AppWidgetManager.getInstance(c).getAppWidgetIds(new ComponentName(c, Widget.class)).length > 0; }

    @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { draw(c); Check.plan(c); Check.soon(c); }
    @Override public void onDisabled(Context c) { Check.plan(c); }
    /** The app was updated, which can stop the regular checks. */
    @Override public void onReceive(Context c, Intent i) { if (Intent.ACTION_MY_PACKAGE_REPLACED.equals(i.getAction())) Check.plan(c); else super.onReceive(c, i); }

    private static String time(Context c, long at) {
        ZonedDateTime t = Instant.ofEpochMilli(at).atZone(ZoneId.systemDefault());
        return t.format(DateTimeFormatter.ofPattern(t.toLocalDate().equals(LocalDate.now()) ? "HH:mm" : "EEE HH:mm", Locale.forLanguageTag(Check.saved(c).getString("lang", "en"))));
    }

    static void draw(Context c) {
        SharedPreferences s = Check.saved(c);
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget);
        v.setOnClickPendingIntent(R.id.all, Tell.open(c, ""));
        boolean ready = s.contains("lat");
        v.setViewVisibility(R.id.empty, ready ? View.GONE : View.VISIBLE);
        v.setViewVisibility(R.id.full, ready ? View.VISIBLE : View.GONE);
        if (ready) {
            long now = System.currentTimeMillis();
            float lat = s.getFloat("lat", 0), lon = s.getFloat("lon", 0);
            Rules.Weather w = null;
            try { w = Rules.weather(s.getString("weather", ""), now); } catch (JSONException | RuntimeException e) { /* nothing yet, or too old */ }
            v.setTextViewText(R.id.place, s.getString("place", ""));
            v.setTextViewText(R.id.temp, w == null ? "–" : (Math.round(w.temp) + "°").replace('-', '−'));
            v.setTextViewText(R.id.sky, w == null ? Check.word(c, "noWeather") : Check.word(c, "sky" + w.code));
            String chance = "unknownChance";
            try {
                int level = now - s.getLong("activityAt", 0) > 12 * Rules.HOUR ? Rules.UNKNOWN : Rules.aurora(s.getString("activity", ""), w == null ? new HashMap<>() : w.clouds, lat, lon, now);
                chance = level == Rules.LIGHT ? "tooLight" : level == Rules.UNKNOWN ? "unknownChance" : "chance" + level;
            } catch (JSONException | RuntimeException e) { /* no forecast */ }
            v.setTextViewText(R.id.aurora, Check.word(c, lat < 0 ? "southern" : "aurora") + ": " + lower(Check.word(c, chance)));
            alerts(c, s, v);
        }
        AppWidgetManager.getInstance(c).updateAppWidget(new ComponentName(c, Widget.class), v);
    }
    private static String lower(String s) { return s.isEmpty() ? s : s.substring(0, 1).toLowerCase(Locale.ROOT) + s.substring(1); }

    private static void alerts(Context c, SharedPreferences s, RemoteViews v) {
        String county = Check.county(c), text;
        boolean real = false;
        long at = s.getLong("alertsAt", 0);
        v.setViewVisibility(R.id.alert, county.isEmpty() ? View.GONE : View.VISIBLE);
        v.setOnClickPendingIntent(R.id.alert, Tell.open(c, "alerts"));
        if (county.isEmpty()) return;
        try {
            List<Rules.Alert> list = Rules.alerts(s.getString("alerts", ""));
            boolean everywhere = false, mine = false, other = false;
            for (Rules.Alert a : list) { if (a.drill) continue; if (a.everywhere) everywhere = true; else if (a.concerns(county)) mine = true; else other = true; }
            real = everywhere || mine;
            text = Check.word(c, everywhere ? "alertHere" : mine ? "alertCounty" : other ? "alertOther" : "noAlerts") + ", " + time(c, at);
            if (s.getBoolean("alertsFailed", false) && !real) text = Check.word(c, "cantCheck") + ". " + Check.word(c, "last") + " " + time(c, at);
        } catch (JSONException | RuntimeException e) { text = Check.word(c, s.getBoolean("alertsFailed", false) ? "cantCheck" : "checking"); }
        v.setTextViewText(R.id.alert, text);
        v.setTextColor(R.id.alert, c.getColor(real ? R.color.w_alarm : R.color.w_muted));
    }
}
