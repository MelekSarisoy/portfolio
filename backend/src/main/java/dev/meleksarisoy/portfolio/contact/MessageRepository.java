package dev.meleksarisoy.portfolio.contact;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MessageRepository extends JpaRepository<ContactMessage, Long> {

    Page<ContactMessage> findByStatus(MessageStatus status, Pageable pageable);

    long countByStatus(MessageStatus status);
}
