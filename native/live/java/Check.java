package io.github.goose812.live;

import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.HashMap;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Looks for alerts now and then while the app is closed, and fetches what the widget shows. Android decides when: every 15 minutes at best, later when the phone rests.
 * It only runs when notifications are switched on or a widget is on the home screen. Everything it knows lies in the settings file "live".
 */
public class Check extends JobService {
    private static final int REGULAR = 1, NOW = 2;
    private static final long QUARTER = 15 * 60_000L;

    static SharedPreferences saved(Context c) { return c.getSharedPreferences("live", MODE_PRIVATE); }
    static String county(Context c) { return saved(c).getString("county", ""); }
    static boolean wanted(Context c) { return saved(c).getBoolean("notify", false) && !county(c).isEmpty(); }

    /** The app's words in the language that was chosen there. */
    static String word(Context c, String key) { try { return new JSONObject(saved(c).getString("words", "{}")).optString(key, ""); } catch (JSONException e) { return ""; } }

    /** Starts or stops the regular checks, whichever is right now. */
    static void plan(Context c) {
        JobScheduler jobs = c.getSystemService(JobScheduler.class);
        if (!saved(c).contains("lat") || !(wanted(c) || Widget.any(c))) { jobs.cancel(REGULAR); return; }
        if (jobs.getPendingJob(REGULAR) == null) jobs.schedule(new JobInfo.Builder(REGULAR, new ComponentName(c, Check.class)).setPeriodic(QUARTER).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPersisted(true).build());
    }
    static void soon(Context c) { c.getSystemService(JobScheduler.class).schedule(new JobInfo.Builder(NOW, new ComponentName(c, Check.class)).setMinimumLatency(0).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).build()); }

    @Override public boolean onStartJob(JobParameters job) {
        new Thread(() -> { try { run(getApplicationContext()); } finally { jobFinished(job, false); } }).start();
        return true;
    }
    @Override public boolean onStopJob(JobParameters job) { return false; }

    static synchronized void run(Context c) {
        SharedPreferences s = saved(c);
        boolean widget = Widget.any(c), notify = wanted(c);
        if (!s.contains("lat") || !(widget || notify)) return;
        if (!county(c).isEmpty()) alerts(c, notify);
        if (widget) {
            float lat = s.getFloat("lat", 0), lon = s.getFloat("lon", 0);
            fetch(c, "weather", 20, "https://api.open-meteo.com/v1/forecast?latitude=" + round(lat) + "&longitude=" + round(lon) + "&current=temperature_2m,weather_code&hourly=temperature_2m,weather_code,cloud_cover&timeformat=unixtime&timezone=auto&forecast_days=3");
            fetch(c, "activity", 60, "https://services.swpc.noaa.gov/products/noaa-planetary-k-index-forecast.json");
            Widget.draw(c);
        }
    }
    private static String round(float v) { return String.format(java.util.Locale.ROOT, "%.2f", v); }

    private static void alerts(Context c, boolean notify) {
        SharedPreferences s = saved(c);
        for (int i = 0; i < 3; i++) {
            try {
                String raw = get("https://vmaapi.sr.se/api/v3/alerts");
                List<Rules.Alert> list = Rules.alerts(raw);
                s.edit().putString("alerts", raw).putLong("alertsAt", System.currentTimeMillis()).putBoolean("alertsFailed", false).apply();
                if (notify) tell(c, list);
                return;
            } catch (IOException | JSONException | RuntimeException e) {
                s.edit().putBoolean("alertsFailed", true).apply();
                try { Thread.sleep(5000); } catch (InterruptedException stop) { return; }
            }
        }
    }
    private static void tell(Context c, List<Rules.Alert> list) throws JSONException {
        JSONObject before = new JSONObject(saved(c).getString("told", "{}")), after = new JSONObject();
        Map<String, Long> told = new HashMap<>();
        for (Iterator<String> i = before.keys(); i.hasNext(); ) { String k = i.next(); told.put(k, before.getLong(k)); }
        Rules.News news = Rules.news(told, list, county(c));
        for (Rules.Alert a : news.fresh) Tell.alert(c, a);
        for (Rules.Alert a : news.changed) Tell.alert(c, a);
        for (String id : news.over) Tell.over(c, id);
        for (Rules.Alert a : list) if (a.concerns(county(c))) after.put(a.id, a.sent);
        saved(c).edit().putString("told", after.toString()).apply();
    }

    /** Fetched again only when it is older than so many minutes. What was there before stays if the source can't be reached. */
    private static void fetch(Context c, String key, int minutes, String url) {
        SharedPreferences s = saved(c);
        long age = System.currentTimeMillis() - s.getLong(key + "At", 0);
        if (age >= 0 && age < minutes * 60_000L) return;
        try { s.edit().putString(key, get(url)).putLong(key + "At", System.currentTimeMillis()).apply(); } catch (IOException e) { /* next time */ }
    }

    private static String get(String url) throws IOException {
        HttpURLConnection h = (HttpURLConnection) new URL(url).openConnection();
        try {
            h.setConnectTimeout(5_000); // for each server: one of Sveriges Radio's only answers in Sweden
            h.setReadTimeout(20_000); h.setUseCaches(false);
            h.setRequestProperty("User-Agent", "LiveApp/0.3"); h.setRequestProperty("Accept", "application/json");
            if (h.getResponseCode() != 200) throw new IOException("answer " + h.getResponseCode());
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            try (InputStream in = h.getInputStream()) { byte[] part = new byte[16384]; for (int n; (n = in.read(part)) > 0; ) { out.write(part, 0, n); if (out.size() > 4_000_000) throw new IOException("too much"); } }
            return out.toString("UTF-8");
        } finally { h.disconnect(); }
    }
}
