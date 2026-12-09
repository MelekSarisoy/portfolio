package dev.meleksarisoy.portfolio.auth;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class LoginAttemptService {

    static final int MAX_FAILED_ATTEMPTS = 5;
    static final Duration LOCK_DURATION = Duration.ofMinutes(15);

    private static final Logger log = LoggerFactory.getLogger(LoginAttemptService.class);

    private final AdminUserRepository admins;
    private final Clock clock;

    public LoginAttemptService(AdminUserRepository admins, Clock clock) {
        this.admins = admins;
        this.clock = clock;
    }

    @Transactional
    public void recordFailure(String email) {
        Instant now = clock.instant();
        if (admins.incrementFailedAttempts(email, now) == 0) {
            return; // böyle bir admin yok, sayacak bir şey de yok
        }
        admins.findByEmail(email).ifPresent(admin -> {
            if (admin.getFailedAttempts() >= MAX_FAILED_ATTEMPTS) {
                Instant until = now.plus(LOCK_DURATION);
                admins.lockUntil(email, until, now);
                log.warn("Admin hesabı çok fazla başarısız deneme nedeniyle {} tarihine kadar kilitlendi", until);
            }
        });
    }

    @Transactional
    public void recordSuccess(String email) {
        admins.resetAttempts(email, clock.instant());
    }
}
