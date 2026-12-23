package app.capestreet

import android.app.Application
import android.app.NotificationChannel
import android.app.NotificationManager

class Cape : Application() {
    override fun onCreate() {
        super.onCreate()
        getSystemService(NotificationManager::class.java).createNotificationChannels(listOf(NotificationChannel("alerts", getString(R.string.c_alerts), NotificationManager.IMPORTANCE_HIGH), NotificationChannel("nudge", getString(R.string.c_nudge), NotificationManager.IMPORTANCE_DEFAULT)))
    }
}
