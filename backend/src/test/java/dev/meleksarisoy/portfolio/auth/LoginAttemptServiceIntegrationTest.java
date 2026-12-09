package dev.meleksarisoy.portfolio.auth;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@Transactional
class LoginAttemptServiceIntegrationTest {

    static final String EMAIL = "t-lock@example.com";

    @Autowired LoginAttemptService attempts;
    @Autowired AdminUserDetailsService userDetailsService;
    @Autowired AdminUserRepository admins;

    @BeforeEach
    void setUp() {
        admins.deleteAll();
        admins.save(new AdminUser(EMAIL, "not-a-real-hash"));
    }

    @Test
    void accountStaysOpenBelowTheLimit() {
        for (int i = 0; i < LoginAttemptService.MAX_FAILED_ATTEMPTS - 1; i++) {
            attempts.recordFailure(EMAIL);
        }

        assertThat(details().isAccountNonLocked()).isTrue();
        assertThat(admins.findByEmail(EMAIL).orElseThrow().getFailedAttempts())
                .isEqualTo(LoginAttemptService.MAX_FAILED_ATTEMPTS - 1);
    }

    @Test
    void accountLocksAfterTooManyFailures() {
        for (int i = 0; i < LoginAttemptService.MAX_FAILED_ATTEMPTS; i++) {
            attempts.recordFailure(EMAIL);
        }

        assertThat(details().isAccountNonLocked()).isFalse();
        assertThat(admins.findByEmail(EMAIL).orElseThrow().getLockedUntil())
                .isAfter(Instant.now().plus(10, ChronoUnit.MINUTES));
    }

    @Test
    void successfulLoginResetsTheCounter() {
        attempts.recordFailure(EMAIL);
        attempts.recordFailure(EMAIL);

        attempts.recordSuccess(EMAIL);

        AdminUser admin = admins.findByEmail(EMAIL).orElseThrow();
        assertThat(admin.getFailedAttempts()).isZero();
        assertThat(admin.getLockedUntil()).isNull();
    }

    @Test
    void lockExpiresOnceTheTimeHasPassed() {
        admins.lockUntil(EMAIL, Instant.now().minus(1, ChronoUnit.MINUTES), Instant.now());

        assertThat(details().isAccountNonLocked()).isTrue();
    }

    @Test
    void unknownEmailIsIgnoredWithoutError() {
        attempts.recordFailure("nobody@example.com");

        assertThat(admins.count()).isEqualTo(1);
    }

    private UserDetails details() {
        return userDetailsService.loadUserByUsername(EMAIL);
    }
}
