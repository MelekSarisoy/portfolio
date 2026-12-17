package dev.meleksarisoy.portfolio.contact;

import java.time.Instant;

/** Yeni bir iletişim mesajı veritabanına kaydedildiğinde yayınlanır. */
public record ContactMessageReceived(Long id, String name, String email, String body, Instant receivedAt) {
}
