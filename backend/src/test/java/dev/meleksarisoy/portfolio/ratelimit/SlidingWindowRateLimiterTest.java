package dev.meleksarisoy.portfolio.ratelimit;

import static org.assertj.core.api.Assertions.assertThat;

import dev.meleksarisoy.portfolio.ratelimit.SlidingWindowRateLimiter.Decision;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;

class SlidingWindowRateLimiterTest {

    static final class MutableClock extends Clock {
        private Instant now = Instant.parse("2026-01-01T00:00:00Z");

        void advance(Duration duration) {
            now = now.plus(duration);
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return now;
        }
    }

    private final MutableClock clock = new MutableClock();

    private SlidingWindowRateLimiter limiter(int limit, int seconds, int maxKeys) {
        return new SlidingWindowRateLimiter(limit, Duration.ofSeconds(seconds), maxKeys, clock);
    }

    @Test
    void allowsUpToTheLimitThenBlocks() {
        SlidingWindowRateLimiter limiter = limiter(3, 60, 100);

        for (int i = 0; i < 3; i++) {
            assertThat(limiter.tryAcquire("a").allowed()).isTrue();
        }
        Decision blocked = limiter.tryAcquire("a");

        assertThat(blocked.allowed()).isFalse();
        assertThat(blocked.retryAfterSeconds()).isBetween(1L, 60L);
    }

    @Test
    void retryAfterPointsAtWhenTheOldestHitLeavesTheWindow() {
        SlidingWindowRateLimiter limiter = limiter(2, 60, 100);
        limiter.tryAcquire("a");
        clock.advance(Duration.ofSeconds(10));
        limiter.tryAcquire("a");
        clock.advance(Duration.ofSeconds(10));

        assertThat(limiter.tryAcquire("a").retryAfterSeconds()).isEqualTo(40);
    }

    @Test
    void theWindowSlides() {
        SlidingWindowRateLimiter limiter = limiter(2, 60, 100);
        limiter.tryAcquire("a");
        clock.advance(Duration.ofSeconds(30));
        limiter.tryAcquire("a");
        assertThat(limiter.tryAcquire("a").allowed()).isFalse();

        clock.advance(Duration.ofSeconds(31)); // ilk istek pencereden çıktı, ikincisi henüz değil

        assertThat(limiter.tryAcquire("a").allowed()).isTrue();
        assertThat(limiter.tryAcquire("a").allowed()).isFalse();
    }

    @Test
    void keysAreIndependent() {
        SlidingWindowRateLimiter limiter = limiter(1, 60, 100);

        assertThat(limiter.tryAcquire("a").allowed()).isTrue();
        assertThat(limiter.tryAcquire("a").allowed()).isFalse();
        assertThat(limiter.tryAcquire("b").allowed()).isTrue();
    }

    @Test
    void blockedAttemptsDoNotExtendTheBlock() {
        SlidingWindowRateLimiter limiter = limiter(1, 60, 100);
        limiter.tryAcquire("a");
        clock.advance(Duration.ofSeconds(30));
        for (int i = 0; i < 5; i++) {
            assertThat(limiter.tryAcquire("a").allowed()).isFalse();
        }

        clock.advance(Duration.ofSeconds(31));

        assertThat(limiter.tryAcquire("a").allowed()).isTrue();
    }

    @Test
    void aFullTableRejectsNewKeysUntilOldOnesExpire() {
        SlidingWindowRateLimiter limiter = limiter(1, 60, 2);
        assertThat(limiter.tryAcquire("a").allowed()).isTrue();
        assertThat(limiter.tryAcquire("b").allowed()).isTrue();

        assertThat(limiter.tryAcquire("c").allowed()).isFalse();

        clock.advance(Duration.ofSeconds(61));

        assertThat(limiter.tryAcquire("c").allowed()).isTrue();
    }
}
