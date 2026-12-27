package io.github.goose812.live;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertThrows;
import static org.junit.Assert.assertTrue;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Test;

/** Rules.java must say the same as the app's own core.js. What that says lies in expected.json, made by expected.mjs. */
public class RulesTest {
    private final JSONObject expected = new JSONObject(new String(getClass().getResourceAsStream("/expected.json").readAllBytes(), StandardCharsets.UTF_8));

    public RulesTest() throws Exception { }

    private static List<String> list(JSONArray a) throws Exception { List<String> out = new ArrayList<>(); for (int i = 0; i < a.length(); i++) out.add(a.getString(i)); return out; }

    @Test public void aStrangeAnswerIsNeverNoAlerts() throws Exception {
        JSONArray bad = expected.getJSONArray("bad");
        assertTrue(bad.length() > 5);
        for (int i = 0; i < bad.length(); i++) { String x = bad.getString(i); assertThrows(x, Exception.class, () -> Rules.alerts(x)); }
    }

    @Test public void alertsAreReadTheSameWay() throws Exception {
        JSONArray cases = expected.getJSONArray("alerts"), counties = expected.getJSONArray("counties");
        assertEquals(new HashSet<>(list(counties)), Rules.COUNTIES);
        for (int i = 0; i < cases.length(); i++) {
            JSONArray want = cases.getJSONObject(i).getJSONArray("list");
            List<Rules.Alert> got = Rules.alerts(cases.getJSONObject(i).getString("raw"));
            assertEquals(want.length(), got.size());
            for (int k = 0; k < got.size(); k++) {
                JSONObject w = want.getJSONObject(k);
                Rules.Alert a = got.get(k);
                List<String> mine = new ArrayList<>();
                for (String c : list(counties)) if (a.concerns(c)) mine.add(c);
                assertEquals(w.getString("id"), a.id); assertEquals(w.getLong("sent"), a.sent); assertEquals(w.getString("area"), a.area); assertEquals(w.getString("sv"), a.sv); assertEquals(w.getString("en"), a.en);
                assertEquals(w.getBoolean("drill"), a.drill); assertEquals(w.getBoolean("updated"), a.updated); assertEquals(w.getBoolean("everywhere"), a.everywhere); assertEquals(list(w.getJSONArray("mine")), mine);
            }
        }
    }

    @Test public void tellsOnceAndAgainWhenItChangesOrEnds() throws Exception {
        List<Rules.Alert> list = Rules.alerts(expected.getJSONArray("alerts").getJSONObject(2).getString("raw"));
        Rules.News first = Rules.news(new HashMap<>(), list, "24");
        assertTrue(first.fresh.size() >= 3); assertTrue(first.changed.isEmpty()); assertTrue(first.over.isEmpty());
        for (Rules.Alert a : first.fresh) assertTrue(a.concerns("24"));
        Map<String, Long> told = new HashMap<>();
        for (Rules.Alert a : first.fresh) told.put(a.id, a.sent);
        Rules.News second = Rules.news(told, list, "24");
        assertTrue(second.fresh.isEmpty() && second.changed.isEmpty() && second.over.isEmpty());
        told.put("a", told.get("a") - 1); told.put("gone", 1L);
        Rules.News third = Rules.news(told, list, "24");
        assertEquals("a", third.changed.get(0).id); assertEquals(1, third.changed.size()); assertEquals(Collections.singletonList("gone"), third.over);
    }

    @Test public void theChanceOfNorthernLightsIsTheSame() throws Exception {
        JSONArray cases = expected.getJSONArray("aurora");
        HashSet<Integer> seen = new HashSet<>();
        for (int i = 0; i < cases.length(); i++) {
            JSONObject x = cases.getJSONObject(i), clouds = x.getJSONObject("clouds");
            Map<Long, Double> map = new HashMap<>();
            for (Iterator<String> k = clouds.keys(); k.hasNext(); ) { String t = k.next(); map.put(Long.parseLong(t), clouds.getDouble(t)); }
            int level = Rules.aurora(x.getString("kp"), map, x.getDouble("lat"), x.getDouble("lon"), x.getLong("now"));
            assertEquals("case " + i, x.getInt("level"), level);
            seen.add(level);
        }
        assertTrue("every level was tried: " + seen, seen.containsAll(java.util.Arrays.asList(-1, 0, 1, 2, 3)));
    }

    @Test public void weatherNowAndLater() throws Exception {
        String raw = expected.getString("weather");
        JSONObject d = new JSONObject(raw);
        long now = d.getJSONObject("current").getLong("time") * 1000;
        assertEquals(d.getJSONObject("current").getDouble("temperature_2m"), Rules.weather(raw, now + 60_000).temp, 0);
        long later = d.getJSONObject("hourly").getJSONArray("time").getLong(40) * 1000;
        assertEquals(d.getJSONObject("hourly").getJSONArray("temperature_2m").getDouble(40), Rules.weather(raw, later + 60_000).temp, 0);
        assertThrows(Exception.class, () -> Rules.weather(raw, now + 30L * 864_000_00));
        assertThrows(Exception.class, () -> Rules.weather("{}", now));
    }
}
