package com.pmsvgroup.nativeapp

import java.time.Instant
import java.util.concurrent.TimeUnit
import org.junit.Assert.*
import org.junit.Test

class DailyNotificationPolicyTest {
    private fun time(s: String) = Instant.parse(s).toEpochMilli()
    private val early = time("2026-12-09T07:00:00Z")
    private val due = time("2026-12-09T08:30:00Z")
    private val recovery = time("2026-12-09T10:30:00Z")
    private val day = "2026-12-09"

    @Test fun waitsUntilAfterContentCollection() {
        assertEquals(TimeUnit.MINUTES.toMillis(90), DailyNotificationPolicy.initialDelay(early, false))
        assertEquals(0L, DailyNotificationPolicy.initialDelay(due, false))
        assertEquals(TimeUnit.DAYS.toMillis(1), DailyNotificationPolicy.initialDelay(due, true))
        assertEquals(DailyNotificationPolicy.Decision.WAIT, DailyNotificationPolicy.decide(early, "", null, 0, 0))
    }
    @Test fun failedOrEmptyRequestIsNotDelivery() {
        assertEquals(DailyNotificationPolicy.Decision.FETCH, DailyNotificationPolicy.decide(due, "", null, 0, 0))
        assertEquals(DailyNotificationPolicy.Decision.WAIT, DailyNotificationPolicy.decide(due + 1000, "", day, 1, due))
        assertEquals(DailyNotificationPolicy.Decision.FETCH, DailyNotificationPolicy.decide(recovery, "", day, 1, due))
    }
    @Test fun postedDigestStopsFurtherRequests() {
        assertEquals(DailyNotificationPolicy.Decision.COMPLETE,
            DailyNotificationPolicy.decide(recovery, "pmsv-news-$day", day, 1, due))
    }
    @Test fun recoveryHasABoundedDailyLimitAndResetsNextDay() {
        assertEquals(DailyNotificationPolicy.Decision.COMPLETE,
            DailyNotificationPolicy.decide(recovery, "", day, 3, due))
        val next = time("2026-12-10T08:30:00Z")
        assertEquals(DailyNotificationPolicy.Decision.FETCH,
            DailyNotificationPolicy.decide(next, "pmsv-news-$day", day, 3, recovery))
        assertEquals("2026-12-10", DailyNotificationPolicy.day(time("2026-12-09T18:30:00Z")))
    }
}
