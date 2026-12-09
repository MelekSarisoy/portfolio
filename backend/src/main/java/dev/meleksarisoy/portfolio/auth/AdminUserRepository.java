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
}
