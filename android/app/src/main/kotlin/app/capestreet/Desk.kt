package app.capestreet

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.text.NumberFormat
import java.time.LocalDate
import java.util.Locale
import kotlin.math.abs

/** What the widgets know. The page sends most of it, and prices are fetched here. */
internal object Desk {
    private fun box(c: Context) = c.getSharedPreferences("desk", Context.MODE_PRIVATE)
    private fun read(c: Context, key: String) = box(c).getString(key, null)?.let { runCatching { JSONObject(it) }.getOrNull() }
    @Volatile private var first: JSONObject? = null

    /** General questions and words, for people who add a widget before opening the app. */
    private fun starter(c: Context) = first ?: JSONObject(c.assets.open("starter.json").bufferedReader().use { it.readText() }).also { first = it }
    fun state(c: Context): JSONObject = read(c, "state") ?: starter(c)
    fun met(c: Context) = box(c).contains("state")
    fun save(c: Context, s: JSONObject) { val old = read(c, "state")?.optJSONArray("deck")?.toString(); box(c).edit().putString("state", s.toString()).apply { if (old != s.optJSONArray("deck")?.toString()) putInt("at", 0).putInt("pick", -1) }.commit() }

    fun quotes(c: Context): JSONObject = read(c, "quotes") ?: JSONObject()
    fun quotedAt(c: Context) = box(c).getLong("quotedAt", 0)
    fun saveQuotes(c: Context, list: JSONArray) { val all = quotes(c); for (i in 0 until list.length()) list.getJSONObject(i).let { all.put(it.getString("symbol"), it) }; box(c).edit().putString("quotes", all.toString()).putLong("quotedAt", System.currentTimeMillis()).commit() }

    /* The quick question */
    fun deck(c: Context): JSONArray = state(c).optJSONArray("deck")?.takeIf { it.length() > 0 } ?: starter(c).getJSONArray("deck")
    fun at(c: Context) = box(c).getInt("at", 0)
    fun pick(c: Context) = box(c).getInt("pick", -1)
    fun score(c: Context): Pair<Int, Int> = if (box(c).getString("scoreDay", "") == today()) box(c).getInt("right", 0) to box(c).getInt("asked", 0) else 0 to 0
    fun card(c: Context): JSONObject = deck(c).let { it.getJSONObject(at(c) % it.length()) }
    fun answer(c: Context, i: Int) {
        if (pick(c) >= 0) return
        val q = card(c); val ok = i == q.getInt("a"); val (r, n) = score(c)
        val log = JSONArray(box(c).getString("answers", "[]")).put(JSONObject().put("key", q.getString("key")).put("right", ok))
        box(c).edit().putInt("pick", i).putString("answers", log.toString()).putString("scoreDay", today()).putInt("right", r + if (ok) 1 else 0).putInt("asked", n + 1).commit()
    }
    fun next(c: Context) { box(c).edit().putInt("at", at(c) + 1).putInt("pick", -1).commit() }

    /** News for the page: answers given on the widget, and alerts that rang. It's cleared once the page has it. */
    fun news(c: Context): JSONObject? { val a = JSONArray(box(c).getString("answers", "[]")); val r = JSONArray(box(c).getString("rang", "[]")); return if (a.length() + r.length() == 0) null else JSONObject().put("answers", a).put("rang", r) }
    fun told(c: Context) { box(c).edit().remove("answers").remove("rang").apply() }
    fun rang(c: Context): Set<String> = JSONArray(box(c).getString("rang", "[]")).let { a -> (0 until a.length()).map(a::getString).toSet() }
    fun ring(c: Context, id: String) { box(c).edit().putString("rang", JSONArray(box(c).getString("rang", "[]")).put(id).toString()).commit() }
    fun nudged(c: Context) = box(c).getString("nudged", "") == today()
    fun nudge(c: Context) { box(c).edit().putString("nudged", today()).commit() }

    fun today(): String = LocalDate.now().toString()
    fun word(c: Context): JSONObject { val list = state(c).optJSONArray("ideas") ?: starter(c).getJSONArray("ideas"); val day = LocalDate.now().toEpochDay(); for (i in 0 until list.length()) list.getJSONObject(i).let { if (it.optLong("day", -1) == day) return it }; val all = starter(c).getJSONArray("ideas"); return all.getJSONObject(((day * 97) % all.length()).toInt()) }
    fun face(c: Context) = File(c.filesDir, "hero.png")

    fun list(a: JSONArray?): List<JSONObject> = if (a == null) emptyList() else (0 until a.length()).map(a::getJSONObject)
    /** Every price any widget or alert needs. */
    fun symbols(c: Context): List<String> { val s = state(c); return (list(s.optJSONArray("watch")) + list(s.optJSONObject("account")?.optJSONArray("pos")) + list(s.optJSONArray("alerts"))).map { it.getString("s") }.distinct().take(60) }

    private val SIGNS = mapOf("INR" to "₹", "USD" to "$", "EUR" to "€", "GBP" to "£", "JPY" to "¥", "KRW" to "₩", "HKD" to "HK$", "SGD" to "S$", "CNY" to "¥", "AUD" to "A$", "CAD" to "C$", "AED" to "AED ")
    fun money(n: Double, sign: String, digits: Int = 2): String = (if (n < 0) "−" else "") + sign + NumberFormat.getInstance(if (sign == "₹") Locale("en", "IN") else Locale.US).apply { minimumFractionDigits = digits; maximumFractionDigits = digits }.format(abs(n))
    fun price(q: JSONObject): String { val p = q.getDouble("price"); val cur = q.optString("currency", "USD"); val index = q.getString("symbol").startsWith("^"); val d = if (abs(p) >= 10_000) 0 else if (abs(p) < 1) 4 else 2; return if (index) money(p, "", if (p >= 10_000) 0 else 2) else if (cur == "GBp") money(p / 100, "£") else money(p, SIGNS[cur] ?: "$cur ", d) }
    fun percent(n: Double): String = (if (abs(n) < 0.005) "" else if (n < 0) "−" else "+") + String.format(Locale.US, "%.2f%%", abs(n))
}
