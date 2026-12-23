package app.capestreet

import android.app.NotificationManager
import android.app.PendingIntent
import android.app.job.JobInfo
import android.app.job.JobParameters
import android.app.job.JobScheduler
import android.app.job.JobService
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.time.LocalTime
import kotlin.concurrent.thread

/** Fetches prices every fifteen minutes, which is as often as Android lets an app that's closed. Opening the app or tapping refresh gets them at once. */
class Refresh : JobService() {
    override fun onStartJob(job: JobParameters): Boolean { thread { runCatching { all(this) }; jobFinished(job, false) }; return true }
    override fun onStopJob(job: JobParameters) = true

    companion object {
        private const val EVERY = 1
        private fun jobs(c: Context) = c.getSystemService(JobScheduler::class.java)

        /** Runs only while there's a widget, an alert or a reminder that needs it. */
        fun plan(c: Context) {
            val s = Desk.state(c)
            val need = Boards.any(c) || (s.optJSONArray("alerts")?.length() ?: 0) > 0 || s.optBoolean("remind")
            if (!need) return jobs(c).cancel(EVERY)
            if (jobs(c).getPendingJob(EVERY) == null) jobs(c).schedule(JobInfo.Builder(EVERY, ComponentName(c, Refresh::class.java)).setPeriodic(15 * 60_000L).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPersisted(true).build())
        }

        fun all(c: Context): Boolean {
            val ok = runCatching { prices(c) }.getOrDefault(false)
            if (ok) alerts(c)
            nudge(c); Boards.draw(c); return ok
        }

        private fun prices(c: Context): Boolean {
            val want = Desk.symbols(c); if (want.isEmpty()) return false
            val link = URL("${BuildConfig.HOME}/api/quotes?symbols=${URLEncoder.encode(want.sorted().joinToString(","), "UTF-8")}").openConnection() as HttpURLConnection
            link.connectTimeout = 9000; link.readTimeout = 12_000
            return try { if (link.responseCode != 200) false else { val list = JSONObject(link.inputStream.bufferedReader().use { it.readText() }).getJSONArray("quotes"); if (list.length() > 0) Desk.saveQuotes(c, list); list.length() > 0 } } finally { link.disconnect() }
        }

        private fun alerts(c: Context) {
            val quotes = Desk.quotes(c); val done = Desk.rang(c)
            for (a in Desk.list(Desk.state(c).optJSONArray("alerts"))) {
                val q = quotes.optJSONObject(a.getString("s")) ?: continue; val id = a.getString("id"); if (id in done) continue
                val p = q.getDouble("price"); val at = a.getDouble("at"); if (if (a.getBoolean("up")) p < at else p > at) continue
                Desk.ring(c, id); say(c, "alerts", id.hashCode(), "${a.getString("n")} is at ${Desk.price(q)}", "It ${if (a.getBoolean("up")) "rose" else "fell"} past the price you set.", "stock=${a.getString("s")}")
            }
        }

        /** Once an evening at most, only if it was switched on, and never when the goal is done. */
        private fun nudge(c: Context) {
            val s = Desk.state(c); if (!s.optBoolean("remind") || Desk.nudged(c) || LocalTime.now().hour !in 18..21) return
            val today = s.optString("day") == Desk.today(); if (today && s.optInt("xp") >= s.optInt("goal", 30)) return
            Desk.nudge(c); val n = s.optInt("streak"); say(c, "nudge", 7, if (n > 1) "Your $n day streak ends tonight" else "Two minutes for today's goal?", "One short lesson keeps it going.", "next")
        }

        private fun say(c: Context, channel: String, id: Int, title: String, text: String, at: String) {
            val m = c.getSystemService(NotificationManager::class.java); if (!m.areNotificationsEnabled()) return
            m.notify(id, android.app.Notification.Builder(c, channel).setSmallIcon(R.drawable.mono).setColor(c.getColor(R.color.accent)).setContentTitle(title).setContentText(text).setAutoCancel(true).setContentIntent(go(c, at)).build())
        }

        /** Opens the app at a place, such as "stock=TCS.NS". */
        fun go(c: Context, at: String): PendingIntent = PendingIntent.getActivity(c, at.hashCode(), Intent(Intent.ACTION_VIEW, Uri.parse("capestreet://$at"), c, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    }
}
