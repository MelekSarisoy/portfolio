package dev.meleksarisoy.portfolio.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.Base64;
import org.junit.jupiter.api.Test;

class SecretCipherTest {

    private static String key(int offset) {
        byte[] raw = new byte[32];
        for (int i = 0; i < raw.length; i++) {
            raw[i] = (byte) (i + offset);
        }
        return Base64.getEncoder().encodeToString(raw);
    }

    private final SecretCipher cipher = new SecretCipher(key(0));

    @Test
    void encryptThenDecryptReturnsOriginal() {
        byte[] secret = Totp.newSecret();

        assertThat(cipher.decrypt(cipher.encrypt(secret))).isEqualTo(secret);
    }

    @Test
    void sameInputEncryptsDifferentlyEachTime() {
        byte[] secret = Totp.newSecret();

        assertThat(cipher.encrypt(secret)).isNotEqualTo(cipher.encrypt(secret));
    }

    @Test
    void tamperedDataIsRejected() {
        byte[] raw = Base64.getDecoder().decode(cipher.encrypt(Totp.newSecret()));
        raw[raw.length - 1] ^= 1;
        String tampered = Base64.getEncoder().encodeToString(raw);

        assertThatThrownBy(() -> cipher.decrypt(tampered))
                .isInstanceOf(IllegalStateException.class);
    }

    @Test
    void wrongKeyCannotDecrypt() {
        String token = cipher.encrypt(Totp.newSecret());
        SecretCipher other = new SecretCipher(key(1));

        assertThatThrownBy(() -> other.decrypt(token))
                .isInstanceOf(IllegalStateException.class);
    }

    @Test
    void rejectsKeyOfWrongLength() {
        String shortKey = Base64.getEncoder().encodeToString(new byte[16]);

        assertThatThrownBy(() -> new SecretCipher(shortKey))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new SecretCipher("***not-base64***"))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void failsClearlyWhenNoKeyConfigured() {
        SecretCipher unconfigured = new SecretCipher("");

        assertThat(unconfigured.isConfigured()).isFalse();
        assertThatThrownBy(() -> unconfigured.encrypt(new byte[20]))
                .isInstanceOf(IllegalStateException.class);
    }
}
