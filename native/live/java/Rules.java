package io.github.goose812.live;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * What the answers mean, for the notifications and the widget. These are the same rules as in docs/live/core.js, written again
 * because that file can't run while the app is closed. RulesTest compares the two, so a change there must be made here too.
 * A strange answer always throws, so it can never pass for "no alerts".
 */
final class Rules {
    static final long HOUR = 3600_000L;
    static final Set<String> COUNTIES = new HashSet<>(Arrays.asList("01", "03", "04", "05", "06", "07", "08", "09", "10", "12", "13", "14", "17", "18", "19", "20", "21", "22", "23", "24", "25"));

    static final class Alert {
        String id, sv = "", en = "", area = "";
        long sent;
        boolean over, updated, drill, everywhere;
        final Set<String> counties = new HashSet<>();

        boolean concerns(String county) { return everywhere || counties.contains(county); }
        String text(String lang) { String a = lang.equals("sv") ? sv : en, b = lang.equals("sv") ? en : sv; return a.isEmpty() ? b : a; }
    }

    private static String str(JSONObject o, String key) { return o == null || o.isNull(key) ? "" : o.optString(key, ""); }

    private static String say(JSONArray info, String lang) {
        for (int i = 0; i < info.length(); i++) if (str(info.optJSONObject(i), "language").toLowerCase().startsWith(lang)) return str(info.optJSONObject(i), "description");
        return str(info.optJSONObject(0), "description");
    }

    /** The alerts in force. */
    static List<Alert> alerts(String json) throws JSONException {
        JSONArray all = new JSONObject(json).getJSONArray("alerts");
        Map<String, Alert> newest = new LinkedHashMap<>();
        for (int i = 0; i < all.length(); i++) {
            JSONObject a = all.getJSONObject(i);
            if (str(a, "identifier").isEmpty()) throw new JSONException("alert without an id");
            if (str(a, "status").equals("Test")) continue;
            Alert x = new Alert();
            x.id = str(a, "incidents").isEmpty() ? str(a, "identifier") : str(a, "incidents");
            try { x.sent = OffsetDateTime.parse(a.getString("sent")).toInstant().toEpochMilli(); } catch (java.time.DateTimeException e) { throw new JSONException("alert time"); }
            Alert old = newest.get(x.id);
            if (old != null && old.sent > x.sent) continue;
            JSONArray info = a.optJSONArray("info") == null ? new JSONArray() : a.optJSONArray("info");
            JSONObject first = info.optJSONObject(0);
            JSONArray areas = first == null || first.optJSONArray("area") == null ? new JSONArray() : first.optJSONArray("area");
            List<String> names = new ArrayList<>();
            boolean any = false;
            for (int k = 0; k < areas.length(); k++) {
                JSONObject area = areas.getJSONObject(k);
                if (!str(area, "areaDesc").isEmpty()) names.add(str(area, "areaDesc"));
                JSONArray codes = area.optJSONArray("geocode");
                for (int m = 0; codes != null && m < codes.length(); m++) {
                    String code = codes.getJSONObject(m).get("value").toString(), county = code.substring(0, Math.min(2, code.length()));
                    any = true;
                    x.counties.add(county);
                    if (!code.matches("\\d{2}(\\d{2})?") || !COUNTIES.contains(county)) x.everywhere = true;
                }
            }
            if (!any) x.everywhere = true;
            x.over = str(a, "msgType").equals("Cancel");
            x.updated = str(a, "msgType").equals("Update") || !str(a, "references").isEmpty();
            x.drill = str(a, "status").equals("Exercise");
            x.sv = say(info, "sv");
            x.en = say(info, "en");
            x.area = String.join(", ", names);
            newest.put(x.id, x);
        }
        List<Alert> out = new ArrayList<>();
        for (Alert x : newest.values()) if (!x.over) out.add(x);
        out.sort((a, b) -> a.drill != b.drill ? Boolean.compare(a.drill, b.drill) : Long.compare(b.sent, a.sent));
        return out;
    }

    /** What to tell: alerts for the county that are new, changed, or no longer in force. `told` is what has been told before, with the time each was sent. */
    static final class News {
        final List<Alert> fresh = new ArrayList<>(), changed = new ArrayList<>();
        final List<String> over = new ArrayList<>();
    }

    static News news(Map<String, Long> told, List<Alert> active, String county) {
        News out = new News();
        Set<String> mine = new HashSet<>();
        for (Alert a : active) {
            if (!a.concerns(county)) continue;
            mine.add(a.id);
            Long before = told.get(a.id);
            if (before == null) out.fresh.add(a); else if (a.sent > before) out.changed.add(a);
        }
        for (String id : told.keySet()) if (!mine.contains(id)) out.over.add(id);
        return out;
    }

    /* ── Weather ──────────────────────────────────────────────── */

    static final class Weather {
        double temp;
        int code;
        final Map<Long, Double> clouds = new HashMap<>();
    }

    /** The weather now. The measured value counts for an hour, after that the forecast for the hour. */
    static Weather weather(String json, long now) throws JSONException {
        JSONObject d = new JSONObject(json), h = d.getJSONObject("hourly"), current = d.getJSONObject("current");
        JSONArray time = h.getJSONArray("time"), temp = h.getJSONArray("temperature_2m"), code = h.getJSONArray("weather_code"), cloud = h.getJSONArray("cloud_cover");
        Weather w = new Weather();
        boolean found = false;
        if (now - current.getLong("time") * 1000 < HOUR) { w.temp = current.getDouble("temperature_2m"); w.code = current.getInt("weather_code"); found = true; }
        for (int i = 0; i < time.length(); i++) {
            long t = time.getLong(i) * 1000;
            if (!cloud.isNull(i)) w.clouds.put(t, cloud.getDouble(i));
            if (!found && t <= now && now < t + HOUR) { w.temp = temp.getDouble(i); w.code = code.getInt(i); found = true; }
        }
        if (!found) throw new JSONException("weather is too old");
        return w;
    }

    /* ── Northern lights ──────────────────────────────────────── */

    static double sunHeight(long t, double lat, double lon) {
        double d = t / 864e5 - 10957.5, g = Math.toRadians(357.529 + 0.98560028 * d), q = 280.459 + 0.98564736 * d;
        double l = Math.toRadians(q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)), e = Math.toRadians(23.439);
        double dec = Math.asin(Math.sin(e) * Math.sin(l)), ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l));
        double hour = Math.toRadians((18.697374558 + 24.06570982441908 * d) * 15 + lon) - ra, f = Math.toRadians(lat);
        return Math.toDegrees(Math.asin(Math.sin(f) * Math.sin(dec) + Math.cos(f) * Math.cos(dec) * Math.cos(hour)));
    }

    static double magneticLatitude(double lat, double lon) {
        double f = Math.toRadians(lat), p = Math.toRadians(80.8), m = Math.toDegrees(Math.asin(Math.sin(f) * Math.sin(p) + Math.cos(f) * Math.cos(p) * Math.cos(Math.toRadians(lon + 72.8))));
        return lon > -15 && lon < 45 && m > 40 ? m - Math.max(0, 1.7 - Math.max(0, m - 58) * 0.1) : m;
    }

    private static int reach(double kp, double lat, double lon) {
        double m = Math.abs(magneticLatitude(lat, lon)) - (66.5 - 2.05 * kp);
        return m >= 2.5 ? 3 : m >= -1.2 ? 2 : m >= -3.5 ? 1 : 0;
    }

    static final int LIGHT = -1, UNKNOWN = -2;

    /** The chance tonight: 0 very unlikely to 3 good, LIGHT when it never gets dark, UNKNOWN without a forecast. */
    static int aurora(String kpJson, Map<Long, Double> clouds, double lat, double lon, long now) throws JSONException {
        JSONArray list = new JSONArray(kpJson);
        TreeMap<Long, Double> kps = new TreeMap<>();
        for (int i = 0; i < list.length(); i++) kps.put(OffsetDateTime.parse(list.getJSONObject(i).getString("time_tag").replace(' ', 'T') + "Z").toInstant().toEpochMilli(), Double.parseDouble(list.getJSONObject(i).get("kp").toString()));
        long start = now / HOUR * HOUR;
        List<Long> night = new ArrayList<>();
        for (int i = 0; i < 48; i++) {
            long t = start + i * HOUR;
            if (sunHeight(t + HOUR / 2, lat, lon) < -8) { night.add(t); if (night.size() >= 24) break; } else if (night.size() > 1) break; else night.clear();
        }
        if (night.isEmpty() || night.get(0) > now + 24 * HOUR) return LIGHT;
        int[] levels = new int[night.size()];
        int top = UNKNOWN;
        for (int i = 0; i < levels.length; i++) {
            long t = night.get(i);
            Map.Entry<Long, Double> kp = kps.floorEntry(t);
            Double cloud = clouds.get(t);
            int cap = cloud == null ? 3 : cloud >= 90 ? 0 : cloud >= 70 ? 1 : cloud >= 40 ? 2 : 3;
            levels[i] = kp == null || t - kp.getKey() >= 6.5 * HOUR ? UNKNOWN : Math.min(reach(kp.getValue(), lat, lon), cap);
            top = Math.max(top, levels[i]);
        }
        // A chance counts when it lasts two hours. A single good hour is a small chance.
        while (top > 1 && levels.length > 1 && longest(levels, top) < 2) top--;
        return top;
    }

    private static int longest(int[] levels, int level) {
        int best = 0, run = 0;
        for (int x : levels) { run = x >= level ? run + 1 : 0; best = Math.max(best, run); }
        return best;
    }

    private Rules() { }
}
