package dev.meleksarisoy.portfolio.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.OptionalLong;
import org.junit.jupiter.api.Test;

class TotpTest {

    // RFC 6238, Ek B: SHA-1 için örnek sır
    private static final byte[] RFC_SECRET =
            "12345678901234567890".getBytes(StandardCharsets.US_ASCII);

    private static final Instant NOW = Instant.ofEpochSecond(1_700_000_000L);

    @Test
    void rfc6238VectorsMatch() {
        assertThat(Totp.code(RFC_SECRET, 59L / 30, 8)).isEqualTo("94287082");
        assertThat(Totp.code(RFC_SECRET, 1_111_111_109L / 30, 8)).isEqualTo("07081804");
        assertThat(Totp.code(RFC_SECRET, 1_111_111_111L / 30, 8)).isEqualTo("14050471");
        assertThat(Totp.code(RFC_SECRET, 1_234_567_890L / 30, 8)).isEqualTo("89005924");
        assertThat(Totp.code(RFC_SECRET, 2_000_000_000L / 30, 8)).isEqualTo("69279037");
        assertThat(Totp.code(RFC_SECRET, 20_000_000_000L / 30, 8)).isEqualTo("65353130");
    }

    @Test
    void base32MatchesRfc4648Vector() {
        assertThat(Totp.toBase32("foobar".getBytes(StandardCharsets.US_ASCII)))
                .isEqualTo("MZXW6YTBOI");
        assertThat(new String(Totp.fromBase32("MZXW6YTBOI======"), StandardCharsets.US_ASCII))
                .isEqualTo("foobar");
    }

    @Test
    void base32RoundTrips() {
        byte[] secret = Totp.newSecret();

        assertThat(Totp.fromBase32(Totp.toBase32(secret))).isEqualTo(secret);
        assertThat(Totp.fromBase32(Totp.toBase32(secret).toLowerCase())).isEqualTo(secret);
    }

    @Test
    void base32RejectsInvalidCharacters() {
        assertThatThrownBy(() -> Totp.fromBase32("ABC!DEF"))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void newSecretIsTwentyRandomBytes() {
        byte[] first = Totp.newSecret();
        byte[] second = Totp.newSecret();

        assertThat(first).hasSize(20);
        assertThat(first).isNotEqualTo(second);
    }

    @Test
    void acceptsCodeForCurrentStep() {
        long step = Totp.stepAt(NOW);
        String code = Totp.code(RFC_SECRET, step, Totp.DIGITS);

        assertThat(Totp.verify(RFC_SECRET, code, NOW, -1)).isEqualTo(OptionalLong.of(step));
    }

    @Test
    void acceptsAdjacentSteps() {
        long step = Totp.stepAt(NOW);

        assertThat(Totp.verify(RFC_SECRET, Totp.code(RFC_SECRET, step - 1, Totp.DIGITS), NOW, -1))
                .isEqualTo(OptionalLong.of(step - 1));
        assertThat(Totp.verify(RFC_SECRET, Totp.code(RFC_SECRET, step + 1, Totp.DIGITS), NOW, -1))
                .isEqualTo(OptionalLong.of(step + 1));
    }

    @Test
    void rejectsCodesOutsideTheWindow() {
        long step = Totp.stepAt(NOW);

        assertThat(Totp.verify(RFC_SECRET, Totp.code(RFC_SECRET, step - 2, Totp.DIGITS), NOW, -1))
                .isEmpty();
        assertThat(Totp.verify(RFC_SECRET, Totp.code(RFC_SECRET, step + 2, Totp.DIGITS), NOW, -1))
                .isEmpty();
    }

    @Test
    void rejectsReplayOfAlreadyUsedStep() {
        long step = Totp.stepAt(NOW);
        String code = Totp.code(RFC_SECRET, step, Totp.DIGITS);

        assertThat(Totp.verify(RFC_SECRET, code, NOW, step)).isEmpty();
        assertThat(Totp.verify(RFC_SECRET, Totp.code(RFC_SECRET, step - 1, Totp.DIGITS), NOW, step))
                .isEmpty();
    }

    @Test
    void rejectsMalformedInput() {
        for (String bad : new String[] {null, "", "12345", "1234567", "abcdef", " 12345", "12 456"}) {
            assertThat(Totp.verify(RFC_SECRET, bad, NOW, -1)).isEmpty();
        }
    }
}
