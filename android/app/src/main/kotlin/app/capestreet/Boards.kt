package app.capestreet

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.appwidget.AppWidgetProviderInfo
import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.Shader
import android.os.Build
import android.os.Bundle
import android.text.format.DateFormat
import android.util.SizeF
import android.view.View
import android.widget.RemoteViews
import org.json.JSONArray
import org.json.JSONObject
import java.util.Date
import kotlin.concurrent.thread
import kotlin.math.abs

/** One home screen widget. It's drawn again for each size the launcher may show it at. */
abstract class Board : AppWidgetProvider() {
    abstract fun draw(c: Context, w: Int, h: Int): RemoteViews

    fun paint(c: Context, m: AppWidgetManager, id: Int) {
        val o = m.getAppWidgetOptions(id)
        val sizes = if (Build.VERSION.SDK_INT >= 31) @Suppress("DEPRECATION") o.getParcelableArrayList<SizeF>(AppWidgetManager.OPTION_APPWIDGET_SIZES)?.distinct().orEmpty() else emptyList()
        m.updateAppWidget(id, if (Build.VERSION.SDK_INT >= 31 && sizes.isNotEmpty()) RemoteViews(sizes.take(8).associateWith { draw(c, it.width.toInt(), it.height.toInt()) }) else draw(c, o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 250), o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 160)))
    }
    override fun onUpdate(c: Context, m: AppWidgetManager, ids: IntArray) { ids.forEach { paint(c, m, it) } }
    override fun onAppWidgetOptionsChanged(c: Context, m: AppWidgetManager, id: Int, o: Bundle) = paint(c, m, id)
    override fun onEnabled(c: Context) { Refresh.plan(c); val wait = goAsync(); thread { runCatching { Refresh.all(c) }; wait.finish() } }
    override fun onDisabled(c: Context) = Refresh.plan(c)
}

internal object Boards {
    val ALL = listOf(MarketsWidget(), MoneyWidget(), TodayWidget(), QuizWidget(), WordWidget(), PipWidget())
    private fun ids(c: Context, b: Board) = AppWidgetManager.getInstance(c).getAppWidgetIds(ComponentName(c, b.javaClass))
    fun any(c: Context) = ALL.any { ids(c, it).isNotEmpty() }
    fun draw(c: Context, only: Class<out Board>? = null) { val m = AppWidgetManager.getInstance(c); for (b in ALL) if (only == null || b.javaClass == only) for (id in ids(c, b)) b.paint(c, m, id) }

    /** Shows real content in the widget picker on Android 15 and later. */
    fun preview(c: Context) { if (Build.VERSION.SDK_INT < 35) return; val m = AppWidgetManager.getInstance(c); for (b in ALL) runCatching { m.setWidgetPreview(ComponentName(c, b.javaClass), AppWidgetProviderInfo.WIDGET_CATEGORY_HOME_SCREEN, b.draw(c, if (b is MoneyWidget || b is WordWidget) 170 else 330, if (b is PipWidget) 72 else if (b is QuizWidget) 260 else 170)) } }
    fun tap(c: Context, what: String, i: Int = 0): PendingIntent = PendingIntent.getBroadcast(c, what.hashCode() + i, Intent(c, Tap::class.java).setAction(what).putExtra("i", i), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
}

/** Taps that are answered on the widget itself, without opening the app. */
class Tap : BroadcastReceiver() {
    override fun onReceive(c: Context, e: Intent) {
        when (e.action) {
            "answer" -> { Desk.answer(c, e.getIntExtra("i", 0)); Boards.draw(c, QuizWidget::class.java) }
            "next" -> { Desk.next(c); Boards.draw(c, QuizWidget::class.java) }
            "refresh" -> { val wait = goAsync(); thread { runCatching { Refresh.all(c) }; wait.finish() } }
        }
    }
}

/** Small drawings for widgets. */
internal object Art {
    private fun dp(c: Context, n: Int) = (n * c.resources.displayMetrics.density).toInt().coerceAtLeast(1)
    fun line(c: Context, points: List<Double>, color: Int, w: Int, h: Int, fill: Boolean, base: Double? = null): Bitmap {
        val W = dp(c, w).coerceAtMost(640); val H = dp(c, h).coerceAtMost(240); // Android refuses a widget whose pictures add up to more than about one and a half screens.
         val out = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888); if (points.size < 2) return out
        val g = Canvas(out); val thick = dp(c, 2).toFloat(); val all = if (base != null) points + base else points; val lo = all.min(); val span = (all.max() - lo).takeIf { it > 0 } ?: 1.0; val pad = thick * 1.2f
        fun y(v: Double) = (H - pad - (v - lo) / span * (H - pad * 2)).toFloat()
        fun x(i: Int) = if (fill) i.toFloat() / (points.size - 1) * W else pad + i.toFloat() / (points.size - 1) * (W - pad * 2)
        val p = Path(); points.forEachIndexed { i, v -> if (i == 0) p.moveTo(x(0), y(v)) else p.lineTo(x(i), y(v)) }
        if (fill) g.drawPath(Path(p).apply { lineTo(W.toFloat(), H.toFloat()); lineTo(0f, H.toFloat()); close() }, Paint(Paint.ANTI_ALIAS_FLAG).apply { shader = LinearGradient(0f, 0f, 0f, H.toFloat(), color and 0x00FFFFFF or 0x55000000, color and 0x00FFFFFF, Shader.TileMode.CLAMP) })
        if (base != null) g.drawLine(0f, y(base), W.toFloat(), y(base), Paint(Paint.ANTI_ALIAS_FLAG).apply { this.color = color and 0x00FFFFFF or 0x55000000; strokeWidth = thick / 2; pathEffect = android.graphics.DashPathEffect(floatArrayOf(thick * 1.6f, thick * 1.6f), 0f) })
        g.drawPath(p, Paint(Paint.ANTI_ALIAS_FLAG).apply { this.color = color; style = Paint.Style.STROKE; strokeWidth = thick; strokeJoin = Paint.Join.ROUND; strokeCap = Paint.Cap.ROUND }); return out
    }
    fun bar(c: Context, part: Float, w: Int, on: Int, off: Int): Bitmap { val W = dp(c, w); val H = dp(c, 10); val out = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888); val g = Canvas(out); val r = H / 2f; val p = Paint(Paint.ANTI_ALIAS_FLAG); p.color = off; g.drawRoundRect(0f, 0f, W.toFloat(), H.toFloat(), r, r, p); if (part > 0) { p.color = on; g.drawRoundRect(0f, 0f, (W * part).coerceIn(H.toFloat(), W.toFloat()), H.toFloat(), r, r, p) }; return out }
    private var kept: Pair<Long, Bitmap>? = null
    /** The same picture is shared by every size, so it only counts once. */
    fun face(c: Context): Bitmap? { val f = Desk.face(c); if (!f.exists()) return null; kept?.takeIf { it.first == f.lastModified() }?.let { return it.second }; return BitmapFactory.decodeFile(f.path)?.also { kept = f.lastModified() to it } }
}

private fun views(c: Context, layout: Int) = RemoteViews(c.packageName, layout)
private fun spark(q: JSONObject): List<Double> = q.optJSONArray("spark")?.let { a -> (0 until a.length()).map(a::getDouble) }.orEmpty()
private fun clock(c: Context, at: Long): String = if (at == 0L) "" else DateFormat.getTimeFormat(c).format(Date(at))

class MarketsWidget : Board() {
    override fun draw(c: Context, w: Int, h: Int): RemoteViews {
        val v = views(c, R.layout.markets); val quotes = Desk.quotes(c); val fit = ((h - 54) / 44).coerceIn(1, 9)
        val rows = Desk.list(Desk.state(c).optJSONArray("watch")).mapNotNull { r -> quotes.optJSONObject(r.getString("s"))?.let { r to it } }.take(fit)
        v.setOnClickPendingIntent(R.id.root, Refresh.go(c, "trade")); v.setOnClickPendingIntent(R.id.refresh, Boards.tap(c, "refresh")); v.setTextViewText(R.id.time, clock(c, Desk.quotedAt(c)))
        v.removeAllViews(R.id.rows); v.setViewVisibility(R.id.empty, if (rows.isEmpty()) View.VISIBLE else View.GONE); v.setViewVisibility(R.id.rows, if (rows.isEmpty()) View.GONE else View.VISIBLE)
        for ((r, q) in rows) {
            val pct = q.getDouble("changePct"); val color = c.getColor(if (abs(pct) < 0.005) R.color.dim else if (pct > 0) R.color.up else R.color.down); val row = views(c, R.layout.row)
            row.setTextViewText(R.id.sym, r.getString("k")); row.setTextViewText(R.id.name, r.getString("n")); row.setTextViewText(R.id.price, Desk.price(q)); row.setTextViewText(R.id.change, Desk.percent(pct)); row.setTextColor(R.id.change, color)
            row.setViewVisibility(R.id.name, if (r.getString("k") == r.getString("n")) View.GONE else View.VISIBLE); if (w < 210) row.setViewVisibility(R.id.spark, View.GONE) else row.setImageViewBitmap(R.id.spark, Art.line(c, spark(q), color, 68, 28, false, q.optDouble("prevClose").takeIf { !it.isNaN() }))
            row.setContentDescription(R.id.row, "${r.getString("n")}, ${Desk.price(q)}, ${if (pct < 0) "down" else "up"} ${Desk.percent(pct).drop(1)} today"); row.setOnClickPendingIntent(R.id.row, Refresh.go(c, "stock=${r.getString("s")}")); v.addView(R.id.rows, row)
        }
        return v
    }
}

class MoneyWidget : Board() {
    override fun draw(c: Context, w: Int, h: Int): RemoteViews {
        val v = views(c, R.layout.money); val a = Desk.state(c).optJSONObject("account"); v.setOnClickPendingIntent(R.id.root, Refresh.go(c, "trade"))
        if (a == null) { v.setTextViewText(R.id.value, "Try a trade"); v.setTextViewText(R.id.change, "Real prices, no risk"); return v }
        val quotes = Desk.quotes(c); var total = a.getDouble("cash"); var day = 0.0
        for (p in Desk.list(a.optJSONArray("pos"))) { val q = quotes.optJSONObject(p.getString("s")); val rate = p.getDouble("rate"); val n = p.getDouble("q"); if (q != null && rate > 0) { total += n * q.getDouble("price") * rate; day += n * (q.getDouble("price") - q.getDouble("prevClose")) * rate } else total += n * p.getDouble("avg") }
        val sign = a.getString("sign"); val gain = total - a.getDouble("start"); val shown = if (day != 0.0) day else gain; val color = c.getColor(if (abs(shown) < 0.005) R.color.dim else if (shown > 0) R.color.up else R.color.down)
        v.setTextViewText(R.id.name, a.getString("name")); v.setTextViewText(R.id.value, Desk.money(total, sign, if (total >= 100_000) 0 else 2)); v.setTextViewText(R.id.change, (if (shown > 0) "+" else "") + Desk.money(shown, sign, if (abs(shown) >= 1000) 0 else 2) + if (day != 0.0) " today" else " so far"); v.setTextColor(R.id.change, color)
        val curve = a.optJSONArray("curve")?.let { x -> (0 until x.length()).map(x::getDouble) }.orEmpty() + total
        v.setImageViewBitmap(R.id.chart, Art.line(c, curve, c.getColor(if (gain < 0) R.color.down else R.color.up), w, (h - 90).coerceAtLeast(24), true)); return v
    }
}

class TodayWidget : Board() {
    override fun draw(c: Context, w: Int, h: Int): RemoteViews {
        val v = views(c, R.layout.today); val s = Desk.state(c); val today = s.optString("day") == Desk.today(); val xp = if (today) s.optInt("xp") else 0; val goal = s.optInt("goal", 30).coerceAtLeast(1); val n = s.optInt("streak"); val due = s.optInt("due"); val done = xp >= goal
        v.setTextViewText(R.id.streak, if (n > 0) "$n ${if (n == 1) "day" else "days"}" else "Day one")
        v.setTextViewText(R.id.line, if (!Desk.met(c)) "Start with one lesson" else if (done) (if (due > 0) "Goal done. $due to review" else "Goal done. See you tomorrow") else "${goal - xp} XP to today's goal")
        val inner = (w - 30 - if (w >= 230) 118 else 0).coerceIn(60, 420); v.setImageViewBitmap(R.id.bar, Art.bar(c, xp.toFloat() / goal, inner, c.getColor(R.color.sun_text), c.getColor(R.color.sun_tile)))
        v.setViewVisibility(R.id.hero, if (w >= 230) View.VISIBLE else View.GONE); Art.face(c)?.let { v.setImageViewBitmap(R.id.hero, it) }
        v.setTextViewText(R.id.play, if (done && due > 0) "Review" else "Play"); v.setViewVisibility(R.id.play, if (h >= 130) View.VISIBLE else View.GONE); val to = Refresh.go(c, if (done && due > 0) "review" else "next"); v.setOnClickPendingIntent(R.id.play, to); v.setOnClickPendingIntent(R.id.root, if (h >= 130) Refresh.go(c, "learn") else to); return v
    }
}

class QuizWidget : Board() {
    override fun draw(c: Context, w: Int, h: Int): RemoteViews {
        val v = views(c, R.layout.quiz); val q = Desk.card(c); val pick = Desk.pick(c); val a = q.getInt("a"); val opts: JSONArray = q.getJSONArray("opts"); val (right, asked) = Desk.score(c)
        v.setTextViewText(R.id.skill, q.getString("skill")); v.setTextViewText(R.id.score, if (asked > 0) "$right of $asked today" else ""); v.setTextViewText(R.id.q, q.getString("q")); v.removeAllViews(R.id.opts)
        v.setViewVisibility(R.id.why, if (pick >= 0) View.VISIBLE else View.GONE); v.setTextViewText(R.id.why, (if (pick == a) "Right. " else "Not quite. ") + q.getString("why"))
        // Once it's answered, only the right one and the picked one stay, which leaves room to say why.
        val shown = (0 until opts.length()).filter { pick < 0 || it == a || it == pick }
        fun option(i: Int, layout: Int): RemoteViews { val o = views(c, layout); o.setTextViewText(R.id.opt, opts.getString(i)); if (pick >= 0) { o.setInt(R.id.opt, "setBackgroundResource", if (i == a) R.drawable.b_yes else R.drawable.b_no); o.setContentDescription(R.id.opt, "${opts.getString(i)}, ${if (i == a) "right" else "wrong"}") } else o.setOnClickPendingIntent(R.id.opt, Boards.tap(c, "answer", i)); return o }
        // Short answers sit two to a row, so the question always has room.
        val short = w >= 240 && shown.size % 2 == 0 && shown.all { opts.getString(it).length <= if (w >= 300) 17 else 12 }
        if (short) for (two in shown.chunked(2)) { val row = views(c, R.layout.pair); row.removeAllViews(R.id.pair); two.forEach { row.addView(R.id.pair, option(it, R.layout.half)) }; v.addView(R.id.opts, row) } else for (i in shown) v.addView(R.id.opts, option(i, R.layout.opt))
        if (pick >= 0) { val o = views(c, R.layout.next); o.setOnClickPendingIntent(R.id.go, Boards.tap(c, "next")); v.addView(R.id.opts, o) }
        return v
    }
}

class WordWidget : Board() {
    override fun draw(c: Context, w: Int, h: Int): RemoteViews { val v = views(c, R.layout.word); val x = Desk.word(c); v.setTextViewText(R.id.term, x.getString("term")); v.setTextViewText(R.id.meaning, x.getString("meaning")); v.setTextViewText(R.id.skill, x.optString("skill").ifEmpty { c.getString(R.string.w_word) }); v.setViewVisibility(R.id.skill, if (h >= 100) View.VISIBLE else View.GONE); v.setInt(R.id.meaning, "setMaxLines", if (h < 100) (if (w >= 280) 1 else 2) else if (h < 180) 4 else 7)
        // The shortest size is one row high, so the space round the words shrinks to let them fit.
        if (h < 100) { val d = c.resources.displayMetrics.density; v.setViewPadding(R.id.root, (18 * d).toInt(), (6 * d).toInt(), (18 * d).toInt(), (6 * d).toInt()); v.setTextViewTextSize(R.id.term, android.util.TypedValue.COMPLEX_UNIT_SP, 17f); v.setTextViewTextSize(R.id.meaning, android.util.TypedValue.COMPLEX_UNIT_SP, 13f) }
        v.setOnClickPendingIntent(R.id.root, Refresh.go(c, "learn")); return v }
}

class PipWidget : Board() {
    override fun draw(c: Context, w: Int, h: Int): RemoteViews { val v = views(c, R.layout.pip); v.setOnClickPendingIntent(R.id.ask, Refresh.go(c, "ask")); v.setOnClickPendingIntent(R.id.ranked, Refresh.go(c, "ranked")); v.setOnClickPendingIntent(R.id.trade, Refresh.go(c, "trade")); v.setViewVisibility(R.id.trade, if (w < 200) View.GONE else View.VISIBLE); return v }
}
