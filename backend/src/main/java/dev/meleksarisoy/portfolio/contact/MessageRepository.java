package dev.meleksarisoy.portfolio.contact;

import java.time.Instant;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface MessageRepository extends JpaRepository<ContactMessage, Long> {

    Page<ContactMessage> findByStatus(MessageStatus status, Pageable pageable);

    long countByStatus(MessageStatus status);

    /** Verilen andan önce alınan tüm mesajları siler, kaç satır silindiğini döndürür. */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("delete from ContactMessage m where m.createdAt < :cutoff")
    int deleteOlderThan(@Param("cutoff") Instant cutoff);
}
