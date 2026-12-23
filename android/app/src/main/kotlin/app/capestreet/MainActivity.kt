package app.capestreet

import android.Manifest.permission.POST_NOTIFICATIONS
import android.Manifest.permission.RECORD_AUDIO
import android.annotation.SuppressLint
import android.content.ClipData
import android.content.Intent
import android.content.pm.PackageManager.PERMISSION_GRANTED
import android.content.res.Configuration
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.SystemClock
import android.util.Base64
import android.util.Log
import android.view.Gravity
import android.view.View
import android.view.ViewTreeObserver
import android.webkit.PermissionRequest
import android.webkit.RenderProcessGoneDetail
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts.RequestPermission
import androidx.activity.result.contract.ActivityResultContracts.StartActivityForResult
import androidx.core.content.FileProvider
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import org.json.JSONObject
import java.io.File
import kotlin.concurrent.thread

/** One screen with the game in it. The page draws everything. This gives it what a web page can't have: real vibration, the screen's top speed, a voice, alerts and home screen widgets. */
class MainActivity : ComponentActivity() {
    private lateinit var web: WebView
    private lateinit var box: FrameLayout
    private lateinit var buzz: Buzz
    private lateinit var voice: PipVoice
    private var home = BuildConfig.HOME
    private var ready = false
    private var offline: View? = null
    private var pick: ValueCallback<Array<Uri>>? = null
    private var lang = "en-IN"
    private val files = registerForActivityResult(StartActivityForResult()) { r -> pick?.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(r.resultCode, r.data)); pick = null }
    private val mic = registerForActivityResult(RequestPermission()) { ok -> if (ok) voice.listen(lang) else voice.refused() }
    private val bell = registerForActivityResult(RequestPermission()) { }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(saved: Bundle?) {
        super.onCreate(saved)
        WindowCompat.setDecorFitsSystemWindows(window, false)
        if (Build.VERSION.SDK_INT >= 29) window.isNavigationBarContrastEnforced = false
        if (BuildConfig.DEBUG) { intent.getStringExtra("url")?.let { home = it }; WebView.setWebContentsDebuggingEnabled(true) }
        buzz = Buzz(this); voice = PipVoice(this) { web.evaluateJavascript(it, null) }
        web = WebView(this).apply {
            setBackgroundColor(getColor(R.color.brand)); overScrollMode = View.OVER_SCROLL_NEVER; isVerticalScrollBarEnabled = false; isHapticFeedbackEnabled = false; setOnLongClickListener { true }
            settings.apply { javaScriptEnabled = true; domStorageEnabled = true; mediaPlaybackRequiresUserGesture = false; setSupportZoom(false); setSupportMultipleWindows(false); userAgentString = "$userAgentString CapeStreet/${BuildConfig.VERSION_NAME}" }
            webViewClient = Pages(); webChromeClient = Chrome()
        }
        val origin = Uri.parse(home).let { "${it.scheme}://${it.authority}" }
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) WebViewCompat.addWebMessageListener(web, "capeShell", setOf(origin)) { _, m, _, top, _ -> if (top) m.data?.let(::hear) }
        if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) WebViewCompat.addDocumentStartJavaScript(web, assets.open("voice.js").bufferedReader().use { it.readText() }, setOf(origin))
        box = FrameLayout(this).apply { setBackgroundColor(getColor(R.color.brand)); addView(web, -1, -1) }; setContentView(box)
        // The page keeps clear of the notch by itself. The keyboard is the one thing it has to be told about.
        ViewCompat.setOnApplyWindowInsetsListener(box) { v, i -> val keys = i.getInsets(WindowInsetsCompat.Type.ime()).bottom; v.setPadding(0, 0, 0, keys); if (keys > 0) WindowInsetsCompat.Builder(i).setInsets(WindowInsetsCompat.Type.systemBars(), i.getInsets(WindowInsetsCompat.Type.systemBars()).let { b -> androidx.core.graphics.Insets.of(b.left, b.top, b.right, 0) }).build() else i }
        val since = SystemClock.uptimeMillis()
        box.viewTreeObserver.addOnPreDrawListener(object : ViewTreeObserver.OnPreDrawListener { override fun onPreDraw(): Boolean { if (!ready && SystemClock.uptimeMillis() - since < 4000) return false; box.viewTreeObserver.removeOnPreDrawListener(this); return true } })
        box.postDelayed({ box.invalidate() }, 4050)
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) { override fun handleOnBackPressed() { web.evaluateJavascript("!!(window.cape&&cape.back())") { if (it != "true") moveTaskToBack(true) } } })
        runCatching { getSystemService(ConnectivityManager::class.java).registerDefaultNetworkCallback(signal) }
        fullSpeed(); web.loadUrl("$home/${place(intent)}"); box.postDelayed({ voice.wake() }, 2500)
    }

    /** Asks for the fastest rate this screen has at its current size, so 90, 120 and 144 Hz phones all run flat out. */
    private fun fullSpeed() {
        val screen = if (Build.VERSION.SDK_INT >= 30) display else @Suppress("DEPRECATION") windowManager.defaultDisplay
        val now = screen?.mode ?: return
        val best = screen.supportedModes.filter { it.physicalWidth == now.physicalWidth && it.physicalHeight == now.physicalHeight }.maxByOrNull { it.refreshRate } ?: now
        window.attributes = window.attributes.apply { preferredDisplayModeId = best.modeId; preferredRefreshRate = best.refreshRate }
        if (Build.VERSION.SDK_INT >= 35) web.requestedFrameRate = View.REQUESTED_FRAME_RATE_CATEGORY_HIGH
        Log.i("Cape", "screen ${best.refreshRate} Hz, vibration: ${buzz.way}")
    }

    /** Turns capestreet://stock=TCS.NS into #stock=TCS.NS. Anything with other characters is ignored. */
    private fun place(i: Intent?): String { val at = i?.data?.takeIf { it.scheme == "capestreet" }?.schemeSpecificPart?.removePrefix("//")?.let(Uri::decode) ?: return ""; return if (Regex("[A-Za-z0-9^.&=-]{1,40}").matches(at)) "#$at" else "" }
    override fun onNewIntent(i: Intent) { super.onNewIntent(i); setIntent(i); place(i).takeIf { it.isNotEmpty() }?.let { web.evaluateJavascript("window.cape?cape.follow(${JSONObject.quote(it.drop(1))}):(location.hash=${JSONObject.quote(it.drop(1))})", null) } }

    private fun hear(raw: String) = runCatching {
        val m = JSONObject(raw); val v = m.optJSONObject("value")
        when (m.getString("kind")) {
            "haptic" -> v?.let { buzz.play(it.getJSONArray("touches"), it.optDouble("power", 0.8)) }
            "state" -> { if (!ready) { ready = true; box.invalidate() }; offline?.let(box::removeView); offline = null; bars(v?.optBoolean("dark") == true) }
            "desk" -> v?.let { s -> val first = !Desk.met(this); Desk.save(this, s); Refresh.plan(this); ask(s); thread { if (first || System.currentTimeMillis() - Desk.quotedAt(this) > 60_000) Refresh.all(applicationContext) else Boards.draw(applicationContext); if (first) Boards.preview(applicationContext) } }
            "hero" -> { val png = Base64.decode(m.getString("value"), Base64.DEFAULT); if (png.size < 600_000) { Desk.face(this).writeBytes(png); Boards.draw(applicationContext, TodayWidget::class.java) } }
            "back" -> Desk.news(this)?.let { news -> web.evaluateJavascript("window.cape?cape.desk($news):false") { if (it == "true") Desk.told(this) } }
            "file" -> v?.let(::share)
            "say" -> v?.let(voice::say)
            "hush" -> voice.hush()
            "listen" -> { lang = v?.optString("lang", "en-IN") ?: "en-IN"; if (checkSelfPermission(RECORD_AUDIO) == PERMISSION_GRANTED) voice.listen(lang) else mic.launch(RECORD_AUDIO) }
            "listen-stop" -> voice.stop()
        }
    }.onFailure { Log.w("Cape", "message ignored", it) }.let { }

    /** Notifications are asked for once, and only after someone sets an alert or a reminder. */
    private fun ask(s: JSONObject) { val p = getPreferences(MODE_PRIVATE); if (Build.VERSION.SDK_INT >= 33 && ((s.optJSONArray("alerts")?.length() ?: 0) > 0 || s.optBoolean("remind")) && checkSelfPermission(POST_NOTIFICATIONS) != PERMISSION_GRANTED && !p.getBoolean("asked", false)) { p.edit().putBoolean("asked", true).apply(); bell.launch(POST_NOTIFICATIONS) } }
    private fun bars(dark: Boolean) = WindowCompat.getInsetsController(window, box).run { isAppearanceLightStatusBars = !dark; isAppearanceLightNavigationBars = !dark }

    private fun share(v: JSONObject) {
        val name = v.getString("name").replace(Regex("[^A-Za-z0-9._-]"), "-").takeLast(60); val out = File(cacheDir, "out").apply { mkdirs() }.resolve(name); out.writeBytes(Base64.decode(v.getString("data"), Base64.DEFAULT))
        val uri = FileProvider.getUriForFile(this, "app.capestreet.files", out)
        startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).setType(v.optString("type", "application/octet-stream")).putExtra(Intent.EXTRA_STREAM, uri).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION).apply { clipData = ClipData.newRawUri(name, uri) }, null))
    }

    private fun again() { offline?.let(box::removeView); offline = null; web.loadUrl(home) }
    /** Opens the game the moment the phone is back online, without anybody having to tap. */
    private val signal = object : ConnectivityManager.NetworkCallback() { override fun onCapabilitiesChanged(n: Network, c: NetworkCapabilities) { if (c.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED)) runOnUiThread { if (offline != null) again() } } }
    private fun noNet() {
        if (offline != null) return; ready = true; bars(false)
        val pad = (28 * resources.displayMetrics.density).toInt()
        offline = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER; setPadding(pad, pad, pad, pad); setBackgroundColor(getColor(R.color.brand))
            addView(ImageView(context).apply { setImageResource(R.drawable.icon_round); importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO }, LinearLayout.LayoutParams(pad * 4, pad * 4).apply { bottomMargin = pad })
            addView(TextView(context).apply { text = "You're offline"; textSize = 26f; typeface = android.graphics.Typeface.create("sans-serif-black", android.graphics.Typeface.NORMAL); setTextColor(getColor(R.color.ink)); gravity = Gravity.CENTER })
            addView(TextView(context).apply { text = "Cape Street needs the internet the first time. It will open by itself as soon as you're connected."; textSize = 16f; setTextColor(getColor(R.color.ink)); gravity = Gravity.CENTER; setPadding(0, pad / 3, 0, pad) })
            addView(TextView(context).apply { text = "Try again"; textSize = 17f; typeface = android.graphics.Typeface.create("sans-serif-black", android.graphics.Typeface.NORMAL); setTextColor(android.graphics.Color.WHITE); setBackgroundResource(R.drawable.b_ink); setPadding(pad * 3 / 2, pad / 2, pad * 3 / 2, pad / 2); isClickable = true; isFocusable = true; setOnClickListener { again() } }, LinearLayout.LayoutParams(-2, -2))
        }.also { box.addView(it, -1, -1) }
        box.invalidate()
    }

    private inner class Pages : WebViewClient() {
        override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest): Boolean { if (r.url.authority == Uri.parse(home).authority) return false; if (r.url.scheme in setOf("https", "http", "mailto")) runCatching { startActivity(Intent(Intent.ACTION_VIEW, r.url)) }; return true }
        override fun onReceivedError(v: WebView, r: WebResourceRequest, e: WebResourceError) { if (r.isForMainFrame) noNet() }
        override fun onPageFinished(v: WebView, url: String) { voice.voices() }
        override fun onRenderProcessGone(v: WebView, d: RenderProcessGoneDetail): Boolean { box.removeView(v); v.destroy(); recreate(); return true }
    }
    private inner class Chrome : WebChromeClient() {
        override fun onShowFileChooser(v: WebView, done: ValueCallback<Array<Uri>>, p: FileChooserParams): Boolean { pick?.onReceiveValue(null); pick = done; return runCatching { files.launch(p.createIntent()); true }.getOrElse { pick = null; false } }
        /** Only the microphone, only for our own page, and only when the person has already said yes. */
        override fun onPermissionRequest(r: PermissionRequest) { if (r.origin.authority == Uri.parse(home).authority && r.resources.all { it == PermissionRequest.RESOURCE_AUDIO_CAPTURE } && checkSelfPermission(RECORD_AUDIO) == PERMISSION_GRANTED) r.grant(r.resources) else r.deny() }
    }

    override fun onConfigurationChanged(n: Configuration) { super.onConfigurationChanged(n); fullSpeed() }
    override fun onStop() { voice.hush(); web.onPause(); super.onStop() }
    override fun onStart() { super.onStart(); web.onResume() }
    override fun onDestroy() { runCatching { getSystemService(ConnectivityManager::class.java).unregisterNetworkCallback(signal) }; voice.close(); web.destroy(); super.onDestroy() }
}
