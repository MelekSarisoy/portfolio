package dev.meleksarisoy.portfolio.auth;

import java.time.Instant;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AdminUserRepository extends JpaRepository<AdminUser, Long> {

    Optional<AdminUser> findByEmail(String email);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            update AdminUser a
            set a.failedAttempts = a.failedAttempts + 1, a.updatedAt = :now
            where a.email = :email
            """)
    int incrementFailedAttempts(@Param("email") String email, @Param("now") Instant now);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            update AdminUser a
            set a.lockedUntil = :until, a.updatedAt = :now
            where a.email = :email
            """)
    int lockUntil(
            @Param("email") String email,
            @Param("until") Instant until,
            @Param("now") Instant now);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            update AdminUser a
            set a.failedAttempts = 0, a.lockedUntil = null, a.updatedAt = :now
            where a.email = :email
            """)
    int resetAttempts(@Param("email") String email, @Param("now") Instant now);

    /** Bekleyen kurulum sırrını yazar. 2FA zaten açıksa hiçbir şey yapmaz (0 döner). */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            update AdminUser a
            set a.totpSecret = :secret, a.totpLastStep = -1, a.updatedAt = :now
            where a.email = :email and a.totpEnabled = false
            """)
    int saveTotpSecret(
            @Param("email") String email,
            @Param("secret") String encryptedSecret,
            @Param("now") Instant now);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            update AdminUser a
            set a.totpEnabled = true, a.totpLastStep = :step, a.updatedAt = :now
            where a.email = :email and a.totpEnabled = false and a.totpSecret is not null
            """)
    int enableTotp(
            @Param("email") String email,
            @Param("step") long step,
            @Param("now") Instant now);

    /** Atomik: aynı kod iki istekte birden kabul edilemez. Sadece ilerletebilirse 1 döner. */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            update AdminUser a
            set a.totpLastStep = :step, a.updatedAt = :now
            where a.email = :email and a.totpLastStep < :step
            """)
    int advanceTotpStep(
            @Param("email") String email,
            @Param("step") long step,
            @Param("now") Instant now);
}
