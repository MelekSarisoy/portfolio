package dev.meleksarisoy.portfolio.contact;

import org.springframework.data.jpa.repository.JpaRepository;

public interface MessageRepository extends JpaRepository<ContactMessage, Long> {
}
