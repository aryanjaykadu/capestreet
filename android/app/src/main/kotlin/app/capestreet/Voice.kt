package app.capestreet

import android.app.Activity
import android.content.Intent
import android.os.Bundle
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.speech.tts.Voice
import org.json.JSONArray
import org.json.JSONObject

/** The phone's own ears and voice, for the page. See assets/voice.js. */
internal class PipVoice(private val a: Activity, private val run: (String) -> Unit) {
    private var ears: SpeechRecognizer? = null
    private var tts: TextToSpeech? = null
    private var ready = false
    private val waiting = ArrayDeque<JSONObject>()
    private fun js(what: String, vararg v: Any?) = a.runOnUiThread { run("window.capeVoice&&capeVoice.$what(${v.joinToString(",") { if (it is String) JSONObject.quote(it) else it.toString() }})") }

    /** Starting the voice takes a moment, so it happens as the app opens. */
    fun wake() {
        if (tts != null) return
        tts = TextToSpeech(a.applicationContext) { ok -> a.runOnUiThread {
            if (ok != TextToSpeech.SUCCESS) return@runOnUiThread
            ready = true
            tts?.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                override fun onStart(id: String) { js("said", id, "start") }
                override fun onDone(id: String) { js("said", id, "end") }
                override fun onRangeStart(id: String, start: Int, end: Int, frame: Int) { js("said", id, "word") }
                @Deprecated("Android still calls this one") override fun onError(id: String) { js("said", id, "error") }
                override fun onError(id: String, code: Int) { js("said", id, "error") }
            })
            voices(); while (waiting.isNotEmpty()) say(waiting.removeFirst())
        } }
    }
    fun voices() { if (!ready) return; val list = JSONArray(); runCatching { tts?.voices }.getOrNull()?.filter { it.locale.language in setOf("en", "hi") && !it.isNetworkConnectionRequired && TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED !in it.features }?.sortedByDescending(Voice::getQuality)?.forEach { list.put(JSONArray().put(it.name).put(it.locale.toLanguageTag())) }; js("voices", list) }

    fun say(v: JSONObject) {
        wake(); if (!ready) { waiting.add(v); return }
        val t = tts ?: return; val id = v.getString("id")
        runCatching { t.voices }.getOrNull()?.find { it.name == v.optString("voice") }?.let { t.voice = it } ?: run { t.language = java.util.Locale.forLanguageTag(v.optString("lang", "en-IN")) }
        t.setPitch(v.optDouble("pitch", 1.0).toFloat()); t.setSpeechRate(v.optDouble("rate", 1.0).toFloat())
        if (t.speak(v.getString("text"), TextToSpeech.QUEUE_ADD, null, id) != TextToSpeech.SUCCESS) js("said", id, "error")
    }
    fun hush() { waiting.clear(); tts?.stop() }

    fun listen(lang: String) {
        hush()
        if (!SpeechRecognizer.isRecognitionAvailable(a)) { js("failed", "service-not-allowed"); js("closed"); return }
        ears?.destroy()
        ears = SpeechRecognizer.createSpeechRecognizer(a).apply {
            setRecognitionListener(object : RecognitionListener {
                private fun words(b: Bundle?) = b?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull().orEmpty()
                override fun onPartialResults(b: Bundle?) { words(b).takeIf { it.isNotBlank() }?.let { js("heard", it, false) } }
                override fun onResults(b: Bundle?) { words(b).takeIf { it.isNotBlank() }?.let { js("heard", it, true) }; js("closed") }
                override fun onError(code: Int) {
                    val name = when (code) { SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS -> "not-allowed"; SpeechRecognizer.ERROR_NETWORK, SpeechRecognizer.ERROR_NETWORK_TIMEOUT, SpeechRecognizer.ERROR_SERVER -> "network"; SpeechRecognizer.ERROR_AUDIO -> "audio-capture"; else -> "no-speech" }
                    js("failed", name); js("closed")
                }
                override fun onReadyForSpeech(b: Bundle?) {} override fun onBeginningOfSpeech() {} override fun onRmsChanged(v: Float) {} override fun onBufferReceived(b: ByteArray?) {} override fun onEndOfSpeech() {} override fun onEvent(t: Int, b: Bundle?) {}
            })
            startListening(Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM).putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang).putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true))
        }
    }
    fun refused() { js("failed", "not-allowed"); js("closed") }
    fun stop() { ears?.stopListening() }
    fun close() { ears?.destroy(); ears = null; tts?.shutdown(); tts = null; ready = false }
}
