package dev.meleksarisoy.portfolio.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@Transactional
class AdminBootstrapServiceIntegrationTest {

    @Autowired AdminBootstrapService service;
    @Autowired AdminUserRepository admins;
    @Autowired PasswordEncoder passwordEncoder;

    @BeforeEach
    void clearAdmins() {
        admins.deleteAll();
    }

    @Test
    void createsAdminWithHashedPasswordAndNormalizedEmail() {
        boolean created = service.createIfNoneExists("  Test.Admin@Example.COM ", "correct-horse-battery");

        assertThat(created).isTrue();
        AdminUser admin = admins.findByEmail("test.admin@example.com").orElseThrow();
        assertThat(admin.getPasswordHash()).isNotEqualTo("correct-horse-battery");
        assertThat(admin.getPasswordHash()).startsWith("$2");
        assertThat(passwordEncoder.matches("correct-horse-battery", admin.getPasswordHash())).isTrue();
        assertThat(passwordEncoder.matches("wrong-password-here", admin.getPasswordHash())).isFalse();
    }

    @Test
    void doesNotCreateASecondAdmin() {
        assertThat(service.createIfNoneExists("first@example.com", "correct-horse-battery")).isTrue();
        assertThat(service.createIfNoneExists("second@example.com", "another-long-password")).isFalse();

        assertThat(admins.count()).isEqualTo(1);
    }

    @Test
    void rejectsShortPassword() {
        assertThatThrownBy(() -> service.createIfNoneExists("a@example.com", "short"))
                .isInstanceOf(IllegalArgumentException.class);

        assertThat(admins.count()).isZero();
    }

    @Test
    void rejectsInvalidEmail() {
        assertThatThrownBy(() -> service.createIfNoneExists("no-at-sign", "correct-horse-battery"))
                .isInstanceOf(IllegalArgumentException.class);

        assertThat(admins.count()).isZero();
    }
}
