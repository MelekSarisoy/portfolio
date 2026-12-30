package dev.meleksarisoy.portfolio.auth;

import java.nio.ByteBuffer;
import java.security.GeneralSecurityException;
import java.security.SecureRandom;
import java.util.Base64;
import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import java.nio.charset.StandardCharsets;
import java.util.HexFormat;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/** AES-256-GCM ile şifreler. Çıktı: Base64(iv + şifreli veri + doğrulama etiketi). */
@Component
public class SecretCipher {

    private static final int IV_BYTES = 12;
    private static final int TAG_BITS = 128;

    private final SecretKeySpec key;
    private final SecureRandom random = new SecureRandom();

    public SecretCipher(@Value("${totp.encryption-key:}") String base64Key) {
        if (base64Key == null || base64Key.isBlank()) {
            this.key = null;
        } else {
            byte[] raw;
            try {
                raw = Base64.getDecoder().decode(base64Key.strip());
            } catch (IllegalArgumentException e) {
                throw new IllegalArgumentException("TOTP_ENCRYPTION_KEY geçerli Base64 değil");
            }
            if (raw.length != 32) {
                throw new IllegalArgumentException(
                        "TOTP_ENCRYPTION_KEY 32 bayt olmalı (openssl rand -base64 32)");
            }
            this.key = new SecretKeySpec(raw, "AES");
        }
    }

    public boolean isConfigured() {
        return key != null;
    }

    public String encrypt(byte[] plaintext) {
        requireKey();
        try {
            byte[] iv = new byte[IV_BYTES];
            random.nextBytes(iv);
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE, key, new GCMParameterSpec(TAG_BITS, iv));
            byte[] encrypted = cipher.doFinal(plaintext);
            byte[] all = ByteBuffer.allocate(iv.length + encrypted.length)
                    .put(iv).put(encrypted).array();
            return Base64.getEncoder().encodeToString(all);
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("Şifreleme başarısız", e);
        }
    }

    public byte[] decrypt(String token) {
        requireKey();
        byte[] all = Base64.getDecoder().decode(token);
        if (all.length <= IV_BYTES) {
            throw new IllegalArgumentException("Geçersiz şifreli veri");
        }
        try {
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(TAG_BITS, all, 0, IV_BYTES));
            return cipher.doFinal(all, IV_BYTES, all.length - IV_BYTES);
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("Şifre çözülemedi (anahtar yanlış ya da veri bozuk)", e);
        }
    }

    /**
     * Anahtardan türetilmiş, amaca özel bir anahtarla HMAC-SHA256 özeti (küçük harfli onaltılık).
     * Yedek kodlar gibi geri çözülmesi gerekmeyen sırlar için: veritabanı sızsa bile anahtar olmadan doğrulanamaz.
     */
    public String digest(String purpose, String value) {
        requireKey();
        byte[] purposeKey = hmac(key.getEncoded(), ("portfolio:" + purpose).getBytes(StandardCharsets.UTF_8));
        return HexFormat.of().formatHex(hmac(purposeKey, value.getBytes(StandardCharsets.UTF_8)));
    }

    private static byte[] hmac(byte[] keyBytes, byte[] data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(keyBytes, "HmacSHA256"));
            return mac.doFinal(data);
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("Özet hesaplanamadı", e);
        }
    }

    private void requireKey() {
        if (key == null) {
            throw new IllegalStateException("TOTP_ENCRYPTION_KEY ayarlanmamış");
        }
    }
}
