package com.pmsvgroup.nativeapp

import java.time.Instant
import java.time.ZoneId
import java.util.concurrent.TimeUnit

/** A daily delivery cycle is independent of network attempts and publication timing. */
internal object DailyNotificationPolicy {
    private val india = ZoneId.of("Asia/Kolkata")
    const val MAX_ATTEMPTS = 3
    private const val START_HOUR = 14
    private val recoveryDelay = TimeUnit.HOURS.toMillis(2)

    fun day(now: Long) = Instant.ofEpochMilli(now).atZone(india).toLocalDate().toString()
    fun readyAt(now: Long): Long = Instant.ofEpochMilli(now).atZone(india).toLocalDate()
        .atTime(START_HOUR, 0).atZone(india).toInstant().toEpochMilli()
    fun initialDelay(now: Long, delivered: Boolean): Long {
        val target = Instant.ofEpochMilli(now).atZone(india).toLocalDate()
            .plusDays(if (delivered) 1 else 0)
            .atTime(START_HOUR, 0).atZone(india).toInstant().toEpochMilli()
        return (target - now).coerceAtLeast(0L)
    }

    enum class Decision { WAIT, FETCH, COMPLETE }
    fun decide(now: Long, deliveredId: String?, attemptDay: String?, attempts: Int, lastAttempt: Long): Decision {
        val today = day(now)
        if (deliveredId == "pmsv-news-$today") return Decision.COMPLETE
        if (now < readyAt(now)) return Decision.WAIT
        if (attemptDay != today) return Decision.FETCH
        if (attempts >= MAX_ATTEMPTS) return Decision.COMPLETE
        if (lastAttempt > 0 && now - lastAttempt < recoveryDelay) return Decision.WAIT
        return Decision.FETCH
    }
}
