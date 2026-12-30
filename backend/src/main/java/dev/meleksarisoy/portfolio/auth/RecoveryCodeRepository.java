package dev.meleksarisoy.portfolio.auth;

import java.time.Instant;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RecoveryCodeRepository extends JpaRepository<RecoveryCode, Long> {

    long countByAdminUserIdAndUsedAtIsNull(Long adminUserId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("delete from RecoveryCode r where r.adminUserId = :adminUserId")
    int deleteAllFor(@Param("adminUserId") Long adminUserId);

    /** Atomik: aynı kod iki istekte birden harcanamaz. Yalnızca kullanılmamış kodu harcayabilirse 1 döner. */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("update RecoveryCode r set r.usedAt = :now"
            + " where r.adminUserId = :adminUserId and r.codeHash = :hash and r.usedAt is null")
    int consume(@Param("adminUserId") Long adminUserId, @Param("hash") String hash, @Param("now") Instant now);
}
