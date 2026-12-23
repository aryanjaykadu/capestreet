package app.capestreet

import android.annotation.SuppressLint
import android.content.Context
import android.os.Build
import android.os.VibrationAttributes
import android.os.VibrationEffect
import android.os.VibrationEffect.Composition
import android.os.Vibrator
import android.os.VibratorManager
import androidx.annotation.RequiresApi
import org.json.JSONArray
import kotlin.math.roundToInt

/** Plays a feel: a list of touches, each with a moment, a strength and a sharpness.
 *  Phones with a good motor get real clicks, ticks and thuds. Others get the same timing with varying strength, and the simplest get on and off. */
internal class Buzz(c: Context) {
    private val motor: Vibrator = if (Build.VERSION.SDK_INT >= 31) c.getSystemService(VibratorManager::class.java).defaultVibrator else @Suppress("DEPRECATION") c.getSystemService(Vibrator::class.java)
    private val kinds = intArrayOf(CLICK, TICK, LOW, THUD, UP, SLOW, DOWN)
    private val rich = Build.VERSION.SDK_INT >= 31 && motor.areAllPrimitivesSupported(*kinds)
    private val lengths: Map<Int, Int> = if (rich && Build.VERSION.SDK_INT >= 31) kinds.zip(motor.getPrimitiveDurations(*kinds).toTypedArray()).toMap() else emptyMap()
    val way get() = if (rich) "primitives" else if (motor.hasAmplitudeControl()) "strength" else if (motor.hasVibrator()) "on and off" else "none"

    private class T(val at: Int, val k: Float, val s: Float, val ms: Int, val to: Float)

    fun play(list: JSONArray, power: Double) {
        if (!motor.hasVibrator()) return
        val t = (0 until list.length()).map { list.getJSONObject(it) }.map { T(it.getInt("at"), (it.getDouble("k") * (0.4 + 0.6 * power)).toFloat().coerceIn(0f, 1f), it.optDouble("s", 0.7).toFloat(), it.optInt("ms"), (it.optDouble("to", 0.0) * (0.4 + 0.6 * power)).toFloat().coerceIn(0f, 1f)) }.filter { it.k > 0.02f || it.to > 0.02f }.sortedBy { it.at }
        if (t.isEmpty()) return
        val e = if (rich && Build.VERSION.SDK_INT >= 31) compose(t) else wave(t)
        motor.cancel(); if (Build.VERSION.SDK_INT >= 33) motor.vibrate(e, VibrationAttributes.createForUsage(VibrationAttributes.USAGE_MEDIA)) else motor.vibrate(e)
    }

    @RequiresApi(31)
    @SuppressLint("WrongConstant") // Every value comes from the list of real primitives at the bottom.
    private fun compose(t: List<T>): VibrationEffect {
        val out = VibrationEffect.startComposition(); var now = 0
        for (x in t) {
            val kind = if (x.ms > 0) (if (x.to > x.k) (if (x.ms > 260) SLOW else UP) else if (x.k > 0.7f) THUD else DOWN) else if (x.s < 0.35f) (if (x.k > 0.5f) THUD else LOW) else if (x.k < 0.42f && x.s >= 0.7f) TICK else CLICK
            // Touches that would land inside the one before are dropped, so the timing never drifts away from the sound.
            if (x.at < now - 14) continue
            out.addPrimitive(kind, maxOf(x.k, x.to).coerceIn(0.05f, 1f), (x.at - now).coerceAtLeast(0)); now = maxOf(now, x.at) + (lengths[kind] ?: 20)
        }
        return out.compose()
    }

    private fun wave(t: List<T>): VibrationEffect {
        val step = 10; val end = t.maxOf { it.at + if (it.ms > 0) it.ms else 24 }; val line = FloatArray(end / step + 2)
        for (x in t) { val n = if (x.ms > 0) x.ms / step else if (x.s < 0.4f) 3 else 2; for (i in 0 until n) { val at = x.at / step + i; if (at < line.size) line[at] = maxOf(line[at], if (x.ms > 0) x.k + (x.to - x.k) * i / n else x.k) } }
        return VibrationEffect.createWaveform(LongArray(line.size) { step.toLong() }, IntArray(line.size) { (line[it] * 255).roundToInt().coerceIn(0, 255) }, -1)
    }

    @SuppressLint("InlinedApi") // Only used on phones that have them.
    private companion object { const val CLICK = Composition.PRIMITIVE_CLICK; const val TICK = Composition.PRIMITIVE_TICK; const val LOW = Composition.PRIMITIVE_LOW_TICK; const val THUD = Composition.PRIMITIVE_THUD; const val UP = Composition.PRIMITIVE_QUICK_RISE; const val SLOW = Composition.PRIMITIVE_SLOW_RISE; const val DOWN = Composition.PRIMITIVE_QUICK_FALL }
}
