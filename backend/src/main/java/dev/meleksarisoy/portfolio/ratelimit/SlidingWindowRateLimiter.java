package dev.meleksarisoy.portfolio.ratelimit;

import java.time.Clock;
import java.time.Duration;
import java.util.ArrayDeque;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

/** Anahtar başına, kayan zaman penceresinde en fazla {@code limit} isteğe izin verir. */
public final class SlidingWindowRateLimiter {

    public record Decision(boolean allowed, long retryAfterSeconds) {
    }

    private static final int CLEANUP_EVERY_CALLS = 500;

    private final int limit;
    private final long windowMillis;
    private final int maxKeys;
    private final Clock clock;
    private final ConcurrentHashMap<String, ArrayDeque<Long>> hits = new ConcurrentHashMap<>();
    private final AtomicInteger calls = new AtomicInteger();

    public SlidingWindowRateLimiter(int limit, Duration window, int maxKeys, Clock clock) {
        if (limit < 1 || maxKeys < 1 || window.isZero() || window.isNegative()) {
            throw new IllegalArgumentException("Geçersiz hız sınırı ayarı");
        }
        this.limit = limit;
        this.windowMillis = window.toMillis();
        this.maxKeys = maxKeys;
        this.clock = clock;
    }

    public Decision tryAcquire(String key) {
        long now = clock.millis();
        if (calls.incrementAndGet() % CLEANUP_EVERY_CALLS == 0) {
            cleanup(now);
        }

        ArrayDeque<Long> window = hits.get(key);
        if (window == null) {
            if (hits.size() >= maxKeys) {
                cleanup(now);
                if (hits.size() >= maxKeys) {
                    // Bellek koruması: tablo doluyken yeni anahtarlar reddedilir.
                    return new Decision(false, Math.max(1, windowMillis / 1000));
                }
            }
            window = hits.computeIfAbsent(key, k -> new ArrayDeque<>());
        }

        synchronized (window) {
            long cutoff = now - windowMillis;
            while (!window.isEmpty() && window.peekFirst() <= cutoff) {
                window.pollFirst();
            }
            if (window.size() >= limit) {
                long waitMillis = window.peekFirst() + windowMillis - now;
                return new Decision(false, Math.max(1, (waitMillis + 999) / 1000));
            }
            window.addLast(now);
            return new Decision(true, 0);
        }
    }

    private void cleanup(long now) {
        long cutoff = now - windowMillis;
        hits.entrySet().removeIf(entry -> {
            synchronized (entry.getValue()) {
                Long newest = entry.getValue().peekLast();
                return newest == null || newest <= cutoff;
            }
        });
    }
}
