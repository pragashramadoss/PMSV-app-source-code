package com.pmsvgroup.nativeapp

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.content.pm.PackageManager
import android.graphics.BitmapFactory
import android.graphics.Color
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.work.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.withContext
import java.util.concurrent.TimeUnit

data class NewsAlertResult(val posted: Boolean, val message: String)

/** Native notification subsystem v3. One scheduled worker, one successful digest per IST day. */
object Alerts {
    const val CHANNEL = "pmsv_daily_native"
    internal const val WORK = "pmsv-native-daily-v3"
    private const val LEGACY_WORK = "pmsv-native-daily-updates"
    private const val LEGACY_CATCH_UP = "pmsv-native-catch-up"
    private const val DAILY_ID = 100
    private const val PREVIEW_ID = 101
    internal fun prefs(context: Context): SharedPreferences =
        context.getSharedPreferences("pmsv-native-alerts", Context.MODE_PRIVATE)

    fun enabled(context: Context) = prefs(context).getBoolean("enabled", false)
    fun allowed(context: Context): Boolean {
        createChannel(context)
        val granted = Build.VERSION.SDK_INT < 33 ||
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED
        val channel = context.getSystemService(NotificationManager::class.java).getNotificationChannel(CHANNEL)
        return granted && NotificationManagerCompat.from(context).areNotificationsEnabled() &&
            channel?.importance != NotificationManager.IMPORTANCE_NONE
    }
    fun createChannel(context: Context) {
        context.getSystemService(NotificationManager::class.java).createNotificationChannel(
            NotificationChannel(CHANNEL, "PMSV daily updates", NotificationManager.IMPORTANCE_DEFAULT).apply {
                description = "Food safety and quality news from PMSV"
            })
    }
    @Synchronized
    fun setEnabled(context: Context, value: Boolean) {
        prefs(context).edit().putBoolean("enabled", value).commit()
        if (!value) NotificationManagerCompat.from(context).cancel(DAILY_ID)
        reconcile(context)
    }

    @Synchronized
    fun reconcile(context: Context) {
        val work = WorkManager.getInstance(context)
        // Retire the two previous scheduling paths. Preserve the user's opt-in,
        // delivered digest and Android channel, but ignore the old check marker.
        val saved = prefs(context)
        if (!saved.getBoolean("schedulerV3Migrated", false)) {
            work.cancelUniqueWork(LEGACY_WORK)
            work.cancelUniqueWork(LEGACY_CATCH_UP)
            // Mark migration only after both cancellation requests are queued.
            saved.edit().putBoolean("schedulerV3Migrated", true).commit()
        }
        if (!enabled(context) || !allowed(context)) {
            work.cancelUniqueWork(WORK)
            return
        }
        val now = System.currentTimeMillis()
        val delay = DailyNotificationPolicy.initialDelay(now, deliveredToday(context))
        val network = Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()
        val periodic = PeriodicWorkRequestBuilder<DailyNotificationWorker>(24, TimeUnit.HOURS)
            .setInitialDelay(delay, TimeUnit.MILLISECONDS)
            .setConstraints(network)
            .setBackoffCriteria(BackoffPolicy.LINEAR, 2, TimeUnit.HOURS)
            .build()
        // KEEP means app reopening never resets the schedule or creates another job.
        work.enqueueUniquePeriodicWork(WORK, ExistingPeriodicWorkPolicy.KEEP, periodic)
    }

    internal fun deliveredToday(context: Context) = last(context) == DigestCodec.dailyId(DigestCodec.today())
    fun last(context: Context) = prefs(context).getString("lastDigest", "").orEmpty()

    internal fun status(context: Context): String {
        val saved = prefs(context)
        val now = System.currentTimeMillis()
        val today = DailyNotificationPolicy.day(now)
        val lastDay = last(context).removePrefix("pmsv-news-")
        val lastLine = if (lastDay.isBlank()) "No daily notification recorded yet."
            else "Last daily notification posted: ${displayDate(lastDay)}."
        val detail = when {
            !enabled(context) -> "Daily alerts are turned off."
            !allowed(context) -> "Android is blocking notifications. Open notification settings."
            deliveredToday(context) -> "Today's digest was posted."
            saved.getString("v3AttemptDay", "") != today -> "Waiting for today's scheduled check (after 2 PM IST, when online)."
            else -> saved.getString("v3Outcome", "Checking today's headlines.").orEmpty()
        }
        return "$detail\n$lastLine"
    }

    private fun outcome(context: Context, message: String) {
        prefs(context).edit().putString("v3Outcome", message).commit()
    }

    fun post(context: Context, title: String, body: String, id: Int = DAILY_ID): Boolean {
        if (!allowed(context)) return false
        val intent = Intent(context, MainActivity::class.java).putExtra("screen", "updates")
            .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
        val pending = PendingIntent.getActivity(context, id, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val notification = NotificationCompat.Builder(context, CHANNEL).setSmallIcon(R.drawable.ic_notification)
            .setLargeIcon(BitmapFactory.decodeResource(context.resources, R.drawable.pmsv_logo))
            .setColor(Color.rgb(49, 85, 217))
            .setContentTitle(title).setContentText(body).setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setContentIntent(pending).setAutoCancel(true).build()
        return try {
            NotificationManagerCompat.from(context).notify(id, notification)
            true
        } catch (_: SecurityException) { false }
    }

    @Synchronized
    internal fun deliverDaily(context: Context, digest: Digest?): Boolean {
        if (digest == null || !enabled(context) || digest.id == last(context)) return false
        if (!post(context, digest.title, digest.body)) return false
        return prefs(context).edit().putString("lastDigest", digest.id)
            .putString("v3Outcome", "Today's digest was posted.").commit()
    }

    // Serialize daily attempts and delivery; no separate foreground catch-up worker.
    // Network attempts are counted independently, never treated as delivery.
    private val running = java.util.concurrent.atomic.AtomicBoolean(false)
    internal fun runDaily(
        context: Context,
        now: Long = System.currentTimeMillis(),
        load: () -> Digest? = { PmsvRepository(context).digest() }
    ): ListenableWorker.Result {
        if (!running.compareAndSet(false, true)) return ListenableWorker.Result.retry()
        return try { runCycle(context, now, load) } finally { running.set(false) }
    }

    private fun runCycle(context: Context, now: Long, load: () -> Digest?): ListenableWorker.Result {
        if (!enabled(context) || !allowed(context)) return ListenableWorker.Result.success()
        val saved = prefs(context)
        val today = DailyNotificationPolicy.day(now)
        val day = saved.getString("v3AttemptDay", null)
        val attempts = if (day == today) saved.getInt("v3Attempts", 0) else 0
        val lastAttempt = saved.getLong("v3LastAttempt", 0L)
        when (DailyNotificationPolicy.decide(now, last(context), day, attempts, lastAttempt)) {
            DailyNotificationPolicy.Decision.COMPLETE -> return ListenableWorker.Result.success()
            DailyNotificationPolicy.Decision.WAIT -> return ListenableWorker.Result.retry()
            DailyNotificationPolicy.Decision.FETCH -> Unit
        }
        val count = attempts + 1
        if (!saved.edit().putString("v3AttemptDay", today).putInt("v3Attempts", count)
                .putLong("v3LastAttempt", now).putString("v3Outcome", "Checking today's headlines (attempt $count).").commit()) {
            return ListenableWorker.Result.retry()
        }
        fun recover(reason: String): ListenableWorker.Result {
            val again = count < DailyNotificationPolicy.MAX_ATTEMPTS
            outcome(context, reason + if (again) " Recovery check scheduled." else " Daily recovery limit reached.")
            return if (again) ListenableWorker.Result.retry() else ListenableWorker.Result.success()
        }
        val digest = try { load() } catch (_: Exception) {
            return recover("Could not contact or read the PMSV digest service.")
        }
        // Do not send stale or next-day data after a delayed network response.
        if (DigestCodec.today() != today) return ListenableWorker.Result.retry()
        if (digest == null || digest.date != today || digest.body.isBlank()) {
            return recover("No current-day headlines available.")
        }
        if (!enabled(context) || !allowed(context)) {
            outcome(context, "Android notifications were disabled before delivery.")
            return ListenableWorker.Result.success()
        }
        if (!deliverDaily(context, digest)) return recover("Could not post the digest.")
        return ListenableWorker.Result.success()
    }

    suspend fun previewLatest(context: Context, load: () -> NewsSnapshot = { PmsvRepository(context).latestNews() }): NewsAlertResult = withContext(Dispatchers.IO) {
        if (!allowed(context)) return@withContext NewsAlertResult(false,
            "Android has not allowed notifications. Open notification settings below.")
        val snapshot = load()
        val digest = DigestCodec.latestAvailable(snapshot.items) ?: return@withContext NewsAlertResult(false,
            if (snapshot.fromCache) "Could not load news. Connect to the internet and try again."
            else "No news headlines are available yet. Try again later.")
        currentCoroutineContext().ensureActive()
        if (!post(context, digest.title, digest.body, PREVIEW_ID)) return@withContext NewsAlertResult(false,
            "Android has not allowed notifications. Open notification settings below.")
        NewsAlertResult(true, if (snapshot.fromCache)
            "Saved headlines from ${displayDate(digest.date)} posted. Could not refresh; showing news already on this phone."
            else "Headlines from ${displayDate(digest.date)} posted. Tap the notification to open Updates.")
    }
}

class DailyNotificationWorker(context: Context, parameters: WorkerParameters) : Worker(context, parameters) {
    override fun doWork(): Result = Alerts.runDaily(applicationContext)
}

// A persisted pre-upgrade WorkManager request can still instantiate this class.
// Retire it without fetching, posting, or consuming the new daily cycle.
class DailyUpdatesWorker(context: Context, parameters: WorkerParameters) : Worker(context, parameters) {
    override fun doWork(): Result = Result.success()
}
