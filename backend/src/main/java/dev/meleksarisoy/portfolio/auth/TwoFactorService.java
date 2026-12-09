package dev.meleksarisoy.portfolio.auth;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.util.Optional;
import java.util.OptionalLong;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class TwoFactorService {

    static final String ISSUER = "Portfolio Admin";

    private static final Logger log = LoggerFactory.getLogger(TwoFactorService.class);

    public record Setup(String secret, String otpauthUri) {
    }

    private final AdminUserRepository admins;
    private final SecretCipher cipher;
    private final Clock clock;

    public TwoFactorService(AdminUserRepository admins, SecretCipher cipher, Clock clock) {
        this.admins = admins;
        this.cipher = cipher;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public boolean isEnabled(String email) {
        return admins.findByEmail(email).map(AdminUser::isTotpEnabled).orElse(false);
    }

    /** Yeni bir sır üretir ve şifreli olarak "bekleyen" durumda saklar. Henüz etkin değildir. */
    @Transactional
    public Setup beginSetup(String email) {
        if (!cipher.isConfigured()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE, "Two-factor authentication is not configured");
        }
        byte[] secret = Totp.newSecret();
        if (admins.saveTotpSecret(email, cipher.encrypt(secret), clock.instant()) == 0) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Two-factor authentication is already enabled");
        }
        String base32 = Totp.toBase32(secret);
        return new Setup(base32, otpauthUri(email, base32));
    }

    /** Telefondaki ilk kodu doğrularsa 2FA'yı etkinleştirir. */
    @Transactional
    public void enable(String email, String code) {
        AdminUser admin = admins.findByEmail(email).orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Admin not found"));
        if (admin.isTotpEnabled()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Two-factor authentication is already enabled");
        }
        if (admin.getTotpSecret() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Start the setup first");
        }
        byte[] secret = cipher.decrypt(admin.getTotpSecret());
        OptionalLong step = Totp.verify(secret, code, clock.instant(), -1);
        if (step.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid code");
        }
        if (admins.enableTotp(email, step.getAsLong(), clock.instant()) == 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Could not enable two-factor");
        }
    }

    /**
     * Girişte ikinci adım. 2FA kapalıysa true döner.
     * Açıkken kod geçerli ve daha önce kullanılmamışsa true, aksi halde false döner.
     * Hata durumunda her zaman false döner (güvenli tarafta kal).
     */
    @Transactional
    public boolean checkSecondFactor(String email, String code) {
        Optional<AdminUser> found = admins.findByEmail(email);
        if (found.isEmpty() || !found.get().isTotpEnabled()) {
            return true;
        }
        if (code == null || code.isBlank()) {
            return false;
        }
        AdminUser admin = found.get();
        byte[] secret;
        try {
            secret = cipher.decrypt(admin.getTotpSecret());
        } catch (RuntimeException e) {
            log.error("2FA sırrı çözülemedi: şifreleme anahtarı eksik ya da yanlış olabilir");
            return false;
        }
        OptionalLong step = Totp.verify(secret, code.strip(), clock.instant(), admin.getTotpLastStep());
        return step.isPresent()
                && admins.advanceTotpStep(email, step.getAsLong(), clock.instant()) == 1;
    }

    static String otpauthUri(String email, String base32Secret) {
        return "otpauth://totp/" + encode(ISSUER) + ":" + encode(email)
                + "?secret=" + base32Secret
                + "&issuer=" + encode(ISSUER)
                + "&algorithm=SHA1&digits=" + Totp.DIGITS
                + "&period=" + Totp.PERIOD_SECONDS;
    }

    private static String encode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8).replace("+", "%20");
    }
}
