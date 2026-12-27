package io.github.goose812.live;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;

/** The notifications. An alert keeps its place: a change or its end replaces the first one. */
final class Tell {
    private static final String LOUD = "alerts", QUIET = "quiet";

    private static NotificationManager manager(Context c) {
        NotificationManager m = c.getSystemService(NotificationManager.class);
        m.createNotificationChannel(new NotificationChannel(LOUD, name(c, "channel", "Alerts"), NotificationManager.IMPORTANCE_HIGH));
        m.createNotificationChannel(new NotificationChannel(QUIET, name(c, "channelQuiet", "Other"), NotificationManager.IMPORTANCE_LOW));
        return m;
    }
    /** Android refuses a channel without a name, and the words come from the page a moment after the first start. */
    private static String name(Context c, String key, String other) { String s = Check.word(c, key); return s.isEmpty() ? other : s; }
    /** Can notifications be seen? They can be switched off for the whole app, or for alerts alone. */
    static boolean allowed(Context c) {
        NotificationManager m = c.getSystemService(NotificationManager.class);
        NotificationChannel loud = m.getNotificationChannel(LOUD);
        return m.areNotificationsEnabled() && (loud == null || loud.getImportance() != NotificationManager.IMPORTANCE_NONE);
    }

    /** Opens the app, straight on a page when `to` says one. */
    static PendingIntent open(Context c, String to) {
        Intent i = new Intent(c, MainActivity.class).setAction("open." + to).putExtra("to", to).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(c, 0, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }
    private static void show(Context c, String channel, String id, String title, String text, long when) {
        manager(c).notify(id, 1, new Notification.Builder(c, channel).setSmallIcon(R.drawable.ic_tell).setColor(0xFFE0262B).setContentTitle(title).setContentText(text).setStyle(new Notification.BigTextStyle().bigText(text))
            .setWhen(when).setShowWhen(true).setVisibility(Notification.VISIBILITY_PUBLIC).setContentIntent(open(c, "alerts")).setAutoCancel(true).build());
    }
    static void alert(Context c, Rules.Alert a) {
        String text = a.text(Check.saved(c).getString("lang", "en")), title = Check.word(c, a.drill ? "drill" : a.everywhere ? "alertHere" : "alertCounty");
        show(c, a.drill ? QUIET : LOUD, a.id, title, (a.area.isEmpty() ? "" : a.area + ". ") + (text.isEmpty() ? Check.word(c, "noText") : text), a.sent);
    }
    static void over(Context c, String id) { show(c, QUIET, id, Check.word(c, "over"), Check.word(c, "overText"), System.currentTimeMillis()); }
    static void sample(Context c) { show(c, LOUD, "sample", Check.word(c, "sample"), Check.word(c, "sampleText"), System.currentTimeMillis()); }

    private Tell() { }
}
