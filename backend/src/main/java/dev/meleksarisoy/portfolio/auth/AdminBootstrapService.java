package dev.meleksarisoy.portfolio.auth;

import java.nio.charset.StandardCharsets;
import java.util.Locale;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminBootstrapService {

    static final int MIN_PASSWORD_LENGTH = 12;
    static final int MAX_PASSWORD_BYTES = 72; // BCrypt sınırı

    private final AdminUserRepository admins;
    private final PasswordEncoder passwordEncoder;

    public AdminBootstrapService(AdminUserRepository admins, PasswordEncoder passwordEncoder) {
        this.admins = admins;
        this.passwordEncoder = passwordEncoder;
    }

    /** Hiç admin yoksa oluşturur. Oluşturduysa true, zaten varsa false döner. */
    @Transactional
    public boolean createIfNoneExists(String email, String rawPassword) {
        if (admins.count() > 0) {
            return false;
        }
        String normalizedEmail = normalizeEmail(email);
        validatePassword(rawPassword);
        admins.save(new AdminUser(normalizedEmail, passwordEncoder.encode(rawPassword)));
        return true;
    }

    private static String normalizeEmail(String email) {
        if (email == null || email.isBlank() || email.length() > 254 || !email.contains("@")) {
            throw new IllegalArgumentException("Admin e-posta adresi geçersiz");
        }
        return email.strip().toLowerCase(Locale.ROOT);
    }

    private static void validatePassword(String password) {
        if (password == null || password.length() < MIN_PASSWORD_LENGTH) {
            throw new IllegalArgumentException(
                    "Admin şifresi en az " + MIN_PASSWORD_LENGTH + " karakter olmalı");
        }
        if (password.getBytes(StandardCharsets.UTF_8).length > MAX_PASSWORD_BYTES) {
            throw new IllegalArgumentException(
                    "Admin şifresi en fazla " + MAX_PASSWORD_BYTES + " bayt olabilir");
        }
    }
}
