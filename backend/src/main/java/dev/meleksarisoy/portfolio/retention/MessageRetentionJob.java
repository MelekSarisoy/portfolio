package dev.meleksarisoy.portfolio.retention;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
class MessageRetentionJob {

    private static final Logger log = LoggerFactory.getLogger(MessageRetentionJob.class);

    private final MessageRetentionService service;

    MessageRetentionJob(MessageRetentionService service) {
        this.service = service;
    }

    @Scheduled(cron = "${app.retention.cron:0 30 3 * * *}")
    void run() {
        try {
            service.purgeExpired();
        } catch (RuntimeException e) {
            // İşin bir kez başarısız olması uygulamayı durdurmaz, ertesi gece yeniden denenir.
            log.error("Mesaj temizleme işi başarısız oldu ({})", e.getClass().getSimpleName());
        }
    }
}
