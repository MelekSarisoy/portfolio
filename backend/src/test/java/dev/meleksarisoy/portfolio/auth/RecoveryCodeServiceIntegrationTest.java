package dev.meleksarisoy.portfolio.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@SpringBootTest
@Transactional
class RecoveryCodeServiceIntegrationTest {

    static final String EMAIL = "t-recovery@example.com";
    static final String OTHER = "t-recovery-other@example.com";

    @DynamicPropertySource
    static void encryptionKey(DynamicPropertyRegistry registry) {
        byte[] raw = new byte[32];
        new SecureRandom().nextBytes(raw);
        registry.add("totp.encryption-key", () -> Base64.getEncoder().encodeToString(raw));
    }

    @Autowired RecoveryCodeService service;
    @Autowired RecoveryCodeRepository codes;
    @Autowired AdminUserRepository admins;
    @Autowired TwoFactorService twoFactor;
    @Autowired SecretCipher cipher;

    private void createAdmin(String email, boolean withTwoFactor) {
        admins.saveAndFlush(new AdminUser(email, "not-a-real-hash"));
        if (withTwoFactor) {
            var setup = twoFactor.beginSetup(email);
            byte[] secret = Totp.fromBase32(setup.secret());
            twoFactor.enable(email, Totp.code(secret, Totp.stepAt(Instant.now()), Totp.DIGITS));
        }
    }

    @Test
    void regeneratingReturnsTenDistinctCodesAndStoresOnlyKeyedDigests() {
        createAdmin(EMAIL, true);

        List<String> shown = service.regenerate(EMAIL);

        assertThat(shown).hasSize(10).doesNotHaveDuplicates()
                .allMatch(code -> code.matches("[A-HJKMNP-Z2-9]{5}-[A-HJKMNP-Z2-9]{5}"));
        assertThat(service.remaining(EMAIL)).isEqualTo(10);
        Set<String> stored = codes.findAll().stream().map(RecoveryCode::getCodeHash).collect(Collectors.toSet());
        for (String code : shown) {
            String raw = code.replace("-", "");
            assertThat(stored).doesNotContain(code).doesNotContain(raw)
                    .contains(cipher.digest(RecoveryCodeService.PURPOSE, raw));
        }
    }

    @Test
    void aCodeWorksExactlyOnce() {
        createAdmin(EMAIL, true);
        List<String> shown = service.regenerate(EMAIL);

        assertThat(service.consume(EMAIL, shown.get(0))).isTrue();
        assertThat(service.consume(EMAIL, shown.get(0))).isFalse();
        assertThat(service.remaining(EMAIL)).isEqualTo(9);
    }

    @Test
    void typedVariationsAreAccepted() {
        createAdmin(EMAIL, true);
        List<String> shown = service.regenerate(EMAIL);

        assertThat(service.consume(EMAIL, shown.get(0).toLowerCase(Locale.ROOT))).isTrue();
        assertThat(service.consume(EMAIL, shown.get(1).replace("-", " "))).isTrue();
        assertThat(service.consume(EMAIL, "  " + shown.get(2) + "  ")).isTrue();
        assertThat(service.remaining(EMAIL)).isEqualTo(7);
    }

    @Test
    void wrongOrMalformedCodesAreRejectedAndUseNothingUp() {
        createAdmin(EMAIL, true);
        List<String> shown = service.regenerate(EMAIL);

        for (String bad : new String[] {null, "", "123456", "AAAAA-AAAAA", "ABCDE-2345", shown.get(0) + "X", "ıııııııııı"}) {
            assertThat(service.consume(EMAIL, bad)).as(String.valueOf(bad)).isFalse();
        }
        assertThat(service.remaining(EMAIL)).isEqualTo(10);
    }

    @Test
    void regeneratingInvalidatesTheOldCodes() {
        createAdmin(EMAIL, true);
        List<String> older = service.regenerate(EMAIL);
        List<String> newer = service.regenerate(EMAIL);

        assertThat(service.consume(EMAIL, older.get(0))).isFalse();
        assertThat(service.consume(EMAIL, newer.get(0))).isTrue();
        assertThat(service.remaining(EMAIL)).isEqualTo(9);
    }

    @Test
    void aCodeBelongsToOneAdminOnly() {
        createAdmin(EMAIL, true);
        createAdmin(OTHER, true);
        List<String> shown = service.regenerate(EMAIL);

        assertThat(service.consume(OTHER, shown.get(0))).isFalse();
        assertThat(service.consume(EMAIL, shown.get(0))).isTrue();
    }

    @Test
    void codesNeedTwoFactorToBeTurnedOn() {
        createAdmin(EMAIL, false);

        assertThat(service.twoFactorEnabled(EMAIL)).isFalse();
        assertThatThrownBy(() -> service.regenerate(EMAIL))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode().value()).isEqualTo(409));
        assertThat(service.consume(EMAIL, "ABCDE-23456")).isFalse();
    }

    @Test
    void theKeyedDigestIsStableHexAndDependsOnPurposeAndValue() {
        String digest = cipher.digest("a", "x");

        assertThat(digest).matches("[0-9a-f]{64}");
        assertThat(cipher.digest("a", "x")).isEqualTo(digest);
        assertThat(cipher.digest("b", "x")).isNotEqualTo(digest);
        assertThat(cipher.digest("a", "y")).isNotEqualTo(digest);
    }
}
