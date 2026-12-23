package app.capestreet

import android.app.Activity
import android.graphics.Color
import android.os.Bundle
import android.view.ViewGroup
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ScrollView
import kotlin.concurrent.thread

/** Test builds only. Shows every widget at several sizes, through the same path a home screen uses, so a broken one shows up before anybody installs it. */
class Gallery : Activity() {
    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        val d = resources.displayMetrics.density; val page = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding((16 * d).toInt(), (56 * d).toInt(), 0, (40 * d).toInt()); setBackgroundColor(Color.rgb(96, 110, 140)) }
        setContentView(ScrollView(this).apply { addView(page) })
        if (intent.getBooleanExtra("answered", false) && Desk.pick(this) < 0) Desk.answer(this, 0)
        thread {
            Refresh.all(applicationContext)
            runOnUiThread {
                val sizes = mapOf(TodayWidget() to listOf(340 to 150, 165 to 150), MarketsWidget() to listOf(340 to 210), MoneyWidget() to listOf(165 to 165), QuizWidget() to listOf(340 to 270), WordWidget() to listOf(165 to 165, 340 to 76), PipWidget() to listOf(340 to 72))
                for ((board, all) in sizes) for ((w, h) in all) { val box = FrameLayout(this); page.addView(box, LinearLayout.LayoutParams((w * d).toInt(), (h * d).toInt()).apply { bottomMargin = (12 * d).toInt() }); box.addView(board.draw(this, w, h).apply(this, box), ViewGroup.LayoutParams(-1, -1)) }
                android.util.Log.i("Cape", "gallery ready")
            }
        }
    }
}
