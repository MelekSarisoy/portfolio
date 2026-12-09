package dev.meleksarisoy.portfolio.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Instant;
import java.util.Base64;
import java.util.HashSet;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@SpringBootTest
@Transactional
class TwoFactorServiceIntegrationTest {

    static final String EMAIL = "t-2fa@example.com";

    @DynamicPropertySource
    static void testEncryptionKey(DynamicPropertyRegistry registry) {
        byte[] raw = new byte[32];
        for (int i = 0; i < raw.length; i++) {
            raw[i] = (byte) i;
        }
        registry.add("totp.encryption-key", () -> Base64.getEncoder().encodeToString(raw));
    }

    @Autowired TwoFactorService twoFactor;
    @Autowired AdminUserRepository admins;
    @Autowired SecretCipher cipher;

    @BeforeEach
    void setUp() {
        admins.deleteAll();
        admins.save(new AdminUser(EMAIL, "not-a-real-hash"));
    }

    @Test
    void setupStoresAnEncryptedSecretAndReturnsAnAuthenticatorUri() {
        TwoFactorService.Setup setup = twoFactor.beginSetup(EMAIL);

        String stored = admins.findByEmail(EMAIL).orElseThrow().getTotpSecret();
        assertThat(stored).isNotBlank().doesNotContain(setup.secret());
        assertThat(cipher.decrypt(stored)).isEqualTo(Totp.fromBase32(setup.secret()));
        assertThat(setup.otpauthUri())
                .startsWith("otpauth://totp/")
                .contains("secret=" + setup.secret())
                .contains("issuer=");
        assertThat(twoFactor.isEnabled(EMAIL)).isFalse();
    }

    @Test
    void validCodeEnablesTwoFactor() {
        TwoFactorService.Setup setup = twoFactor.beginSetup(EMAIL);

        twoFactor.enable(EMAIL, validCode(Totp.fromBase32(setup.secret())));

        assertThat(twoFactor.isEnabled(EMAIL)).isTrue();
    }

    @Test
    void wrongCodeIsRejectedAndTwoFactorStaysOff() {
        TwoFactorService.Setup setup = twoFactor.beginSetup(EMAIL);
        String wrong = neverValid(Totp.fromBase32(setup.secret()));

        assertThatThrownBy(() -> twoFactor.enable(EMAIL, wrong)).satisfies(e -> assertStatus(e, 400));
        assertThat(twoFactor.isEnabled(EMAIL)).isFalse();
    }

    @Test
    void enableWithoutSetupIsRejected() {
        assertThatThrownBy(() -> twoFactor.enable(EMAIL, "123456")).satisfies(e -> assertStatus(e, 400));
    }

    @Test
    void setupIsRejectedOnceTwoFactorIsEnabled() {
        TwoFactorService.Setup setup = twoFactor.beginSetup(EMAIL);
        twoFactor.enable(EMAIL, validCode(Totp.fromBase32(setup.secret())));

        assertThatThrownBy(() -> twoFactor.beginSetup(EMAIL)).satisfies(e -> assertStatus(e, 409));
    }

    @Test
    void noSecondFactorIsRequiredUntilItIsEnabled() {
        assertThat(twoFactor.checkSecondFactor(EMAIL, null)).isTrue();
        assertThat(twoFactor.checkSecondFactor(EMAIL, "000000")).isTrue();

        twoFactor.beginSetup(EMAIL); // kurulum başladı ama henüz etkin değil

        assertThat(twoFactor.checkSecondFactor(EMAIL, null)).isTrue();
    }

    @Test
    void aCodeWorksOnceAndItsReplayIsRejected() {
        TwoFactorService.Setup setup = twoFactor.beginSetup(EMAIL);
        byte[] secret = Totp.fromBase32(setup.secret());
        String firstCode = validCode(secret);
        twoFactor.enable(EMAIL, firstCode); // bu dilim artık kullanıldı

        assertThat(twoFactor.checkSecondFactor(EMAIL, firstCode)).isFalse();

        String nextCode = Totp.code(secret, Totp.stepAt(Instant.now()) + 1, Totp.DIGITS);
        assertThat(twoFactor.checkSecondFactor(EMAIL, nextCode)).isTrue();
        assertThat(twoFactor.checkSecondFactor(EMAIL, nextCode)).isFalse();
    }

    @Test
    void wrongOrMissingCodeIsRejectedOnceEnabled() {
        TwoFactorService.Setup setup = twoFactor.beginSetup(EMAIL);
        byte[] secret = Totp.fromBase32(setup.secret());
        twoFactor.enable(EMAIL, validCode(secret));

        assertThat(twoFactor.checkSecondFactor(EMAIL, null)).isFalse();
        assertThat(twoFactor.checkSecondFactor(EMAIL, "")).isFalse();
        assertThat(twoFactor.checkSecondFactor(EMAIL, "abcdef")).isFalse();
        assertThat(twoFactor.checkSecondFactor(EMAIL, neverValid(secret))).isFalse();
    }

    private static String validCode(byte[] secret) {
        return Totp.code(secret, Totp.stepAt(Instant.now()), Totp.DIGITS);
    }

    /** Pencere içindeki hiçbir geçerli koda denk gelmeyen bir kod bulur (rastgele eşleşmeyi önler). */
    private static String neverValid(byte[] secret) {
        long current = Totp.stepAt(Instant.now());
        Set<String> valid = new HashSet<>();
        for (long step = current - 3; step <= current + 3; step++) {
            valid.add(Totp.code(secret, step, Totp.DIGITS));
        }
        for (int i = 0; ; i++) {
            String candidate = String.format("%06d", i);
            if (!valid.contains(candidate)) {
                return candidate;
            }
        }
    }

    private static void assertStatus(Throwable error, int expected) {
        assertThat(error).isInstanceOf(ResponseStatusException.class);
        assertThat(((ResponseStatusException) error).getStatusCode().value()).isEqualTo(expected);
    }
}
