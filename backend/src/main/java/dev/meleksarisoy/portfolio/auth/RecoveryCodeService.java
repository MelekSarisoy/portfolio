package dev.meleksarisoy.portfolio.auth;

import java.security.SecureRandom;
import java.time.Clock;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class RecoveryCodeService {

    static final String PURPOSE = "recovery-code-v1";

    private static final Logger log = LoggerFactory.getLogger(RecoveryCodeService.class);

    private final AdminUserRepository admins;
    private final RecoveryCodeRepository codes;
    private final SecretCipher cipher;
    private final Clock clock;
    private final SecureRandom random = new SecureRandom();

    public RecoveryCodeService(AdminUserRepository admins, RecoveryCodeRepository codes, SecretCipher cipher, Clock clock) {
        this.admins = admins;
        this.codes = codes;
        this.cipher = cipher;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public boolean twoFactorEnabled(String email) {
        return admins.findByEmail(email).map(AdminUser::isTotpEnabled).orElse(false);
    }

    @Transactional(readOnly = true)
    public int remaining(String email) {
        return admins.findByEmail(email)
                .map(admin -> (int) codes.countByAdminUserIdAndUsedAtIsNull(admin.getId()))
                .orElse(0);
    }

    /** Eskileri siler, yenilerini üretir. Düz kodlar yalnızca bu çağrının sonucunda döner, hiçbir yerde saklanmaz. */
    @Transactional
    public List<String> regenerate(String email) {
        AdminUser admin = admins.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Admin not found"));
        if (!admin.isTotpEnabled()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Turn on two-factor authentication first");
        }
        List<String> raw = RecoveryCodes.generate(random);
        codes.deleteAllFor(admin.getId());
        for (String code : raw) {
            codes.save(new RecoveryCode(admin.getId(), cipher.digest(PURPOSE, code)));
        }
        return raw.stream().map(RecoveryCodes::display).toList();
    }

    /** Kod geçerli ve kullanılmamışsa harcar ve true döner. Her sorunda false (kapalı hata). */
    @Transactional
    public boolean consume(String email, String input) {
        String code = RecoveryCodes.normalize(input);
        if (code == null) {
            return false;
        }
        try {
            return admins.findByEmail(email)
                    .filter(AdminUser::isTotpEnabled)
                    .map(admin -> codes.consume(admin.getId(), cipher.digest(PURPOSE, code), clock.instant()) == 1)
                    .orElse(false);
        } catch (RuntimeException e) {
            log.warn("Yedek kod doğrulanamadı ({})", e.getClass().getSimpleName());
            return false;
        }
    }
}
