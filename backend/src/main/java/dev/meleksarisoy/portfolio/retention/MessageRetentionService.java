package dev.meleksarisoy.portfolio.retention;

import dev.meleksarisoy.portfolio.contact.MessageRepository;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class MessageRetentionService {

    static final int MIN_RETENTION_DAYS = 30;

    private static final Logger log = LoggerFactory.getLogger(MessageRetentionService.class);

    private final MessageRepository messages;
    private final Clock clock;
    private final int retentionDays;

    public MessageRetentionService(
            MessageRepository messages,
            Clock clock,
            @Value("${app.retention.messages-days:365}") int retentionDays) {
        if (retentionDays < MIN_RETENTION_DAYS) {
            throw new IllegalStateException(
                    "app.retention.messages-days en az " + MIN_RETENTION_DAYS
                            + " olmalı (yanlış bir ayar bütün mesajları silmesin).");
        }
        this.messages = messages;
        this.clock = clock;
        this.retentionDays = retentionDays;
    }

    @Transactional
    public int purgeExpired() {
        Instant cutoff = clock.instant().minus(Duration.ofDays(retentionDays));
        int deleted = messages.deleteOlderThan(cutoff);
        if (deleted > 0) {
            log.info("Saklama süresi dolan {} mesaj silindi", deleted);
        }
        return deleted;
    }
}
