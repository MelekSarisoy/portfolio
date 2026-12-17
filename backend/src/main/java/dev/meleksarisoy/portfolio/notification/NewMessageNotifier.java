package dev.meleksarisoy.portfolio.notification;

import dev.meleksarisoy.portfolio.contact.ContactMessageReceived;
import dev.meleksarisoy.portfolio.ratelimit.SlidingWindowRateLimiter;
import jakarta.annotation.PreDestroy;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.AddressException;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import java.time.Clock;
import java.time.Duration;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/** Yeni iletişim mesajı kaydedilince site sahibine bildirim e-postası gönderir. Hiçbir zaman istek akışını bozmaz. */
@Component
public class NewMessageNotifier {

    static final int MAX_BODY_CHARS = 3000;

    private static final Logger log = LoggerFactory.getLogger(NewMessageNotifier.class);
    private static final DateTimeFormatter WHEN = DateTimeFormatter
            .ofPattern("d MMMM yyyy HH:mm", Locale.forLanguageTag("tr"))
            .withZone(ZoneId.of("Europe/Istanbul"));

    private final ObjectProvider<JavaMailSender> mailSender;
    private final boolean enabled;
    private final String username;
    private final String recipient;
    private final boolean includeBody;
    private final SlidingWindowRateLimiter hourlyCap;
    private final ThreadPoolExecutor executor = new ThreadPoolExecutor(
            1, 2, 30, TimeUnit.SECONDS, new ArrayBlockingQueue<>(50),
            runnable -> {
                Thread thread = new Thread(runnable, "mail-notifier");
                thread.setDaemon(true);
                return thread;
            },
            new ThreadPoolExecutor.AbortPolicy());

    public NewMessageNotifier(
            ObjectProvider<JavaMailSender> mailSender,
            Clock clock,
            @Value("${app.notifications.email.enabled:false}") boolean enabled,
            @Value("${app.notifications.email.to:}") String to,
            @Value("${app.notifications.email.include-body:false}") boolean includeBody,
            @Value("${app.notifications.email.max-per-hour:20}") int maxPerHour,
            @Value("${spring.mail.username:}") String username,
            @Value("${spring.mail.password:}") String password) {
        if (enabled && (isBlank(username) || isBlank(password))) {
            throw new IllegalStateException(
                    "E-posta bildirimi açık ama MAIL_USERNAME ya da MAIL_PASSWORD boş. "
                            + "Ayarları .env dosyasına yaz ya da NOTIFY_ENABLED=false yap.");
        }
        this.mailSender = mailSender;
        this.enabled = enabled;
        this.username = username;
        this.recipient = isBlank(to) ? username : to;
        this.includeBody = includeBody;
        this.hourlyCap = new SlidingWindowRateLimiter(Math.max(1, maxPerHour), Duration.ofHours(1), 1, clock);
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onMessageReceived(ContactMessageReceived event) {
        if (!enabled) {
            return;
        }
        if (!hourlyCap.tryAcquire("all").allowed()) {
            log.warn("Saatlik bildirim sınırı aşıldı, e-posta atlandı (mesaj kaydedildi)");
            return;
        }
        try {
            executor.execute(() -> sendSafely(event));
        } catch (RejectedExecutionException e) {
            log.warn("Bildirim kuyruğu dolu, e-posta atlandı (mesaj kaydedildi)");
        }
    }

    void sendSafely(ContactMessageReceived event) {
        try {
            send(event);
        } catch (MessagingException | RuntimeException e) {
            // İstisnanın mesajı loglanmaz: sunucu yanıtı ya da adres bilgisi içerebilir.
            log.warn("Bildirim e-postası gönderilemedi ({})", e.getClass().getSimpleName());
        }
    }

    void send(ContactMessageReceived event) throws MessagingException, MailException {
        JavaMailSender sender = mailSender.getIfAvailable();
        if (sender == null) {
            log.warn("E-posta göndericisi tanımlı değil, bildirim atlandı");
            return;
        }
        MimeMessage message = sender.createMimeMessage();
        MimeMessageHelper helper = new MimeMessageHelper(message, false, "UTF-8");
        helper.setFrom(username);
        helper.setTo(recipient);
        helper.setSubject("Portfolio: yeni iletişim mesajı (#" + event.id() + ")");
        replyAddress(event.email()).ifPresent(address -> {
            try {
                helper.setReplyTo(address);
            } catch (MessagingException e) {
                log.warn("Reply-To ayarlanamadı");
            }
        });
        helper.setText(body(event), false);
        sender.send(message);
    }

    private java.util.Optional<String> replyAddress(String email) {
        if (email == null || email.length() > 254 || !email.equals(singleLine(email, 254))) {
            return java.util.Optional.empty();
        }
        try {
            InternetAddress address = new InternetAddress(email, true);
            return java.util.Optional.of(address.getAddress());
        } catch (AddressException e) {
            return java.util.Optional.empty();
        }
    }

    String body(ContactMessageReceived event) {
        StringBuilder text = new StringBuilder();
        text.append("Sitenden yeni bir iletişim mesajı geldi.\n\n");
        text.append("Gönderen : ").append(singleLine(event.name(), 100)).append('\n');
        text.append("E-posta  : ").append(singleLine(event.email(), 254)).append('\n');
        text.append("Zaman    : ").append(WHEN.format(event.receivedAt())).append('\n');
        text.append("Numara   : #").append(event.id()).append("\n\n");
        if (includeBody) {
            text.append("Mesaj:\n").append(multiline(event.body(), MAX_BODY_CHARS)).append("\n\n");
        } else {
            text.append("Mesajın metni gizlilik nedeniyle e-postaya eklenmedi. Yönetim panelinden okuyabilirsin.\n\n");
        }
        return text.toString();
    }

    /** Tek satıra indirir: satır sonu ve diğer kontrol karakterleri boşluk olur. */
    static String singleLine(String value, int maxLength) {
        if (value == null) {
            return "";
        }
        String cleaned = value.replaceAll("\\p{Cntrl}+", " ").strip();
        return cleaned.length() > maxLength ? cleaned.substring(0, maxLength) + "…" : cleaned;
    }

    /** Satır sonlarını korur, diğer kontrol karakterlerini atar, uzunluğu sınırlar. */
    static String multiline(String value, int maxLength) {
        if (value == null) {
            return "";
        }
        String cleaned = value.replace("\r\n", "\n").replace('\r', '\n')
                .replaceAll("[\\p{Cntrl}&&[^\n\t]]", "").strip();
        return cleaned.length() > maxLength ? cleaned.substring(0, maxLength) + "\n… (devamı yönetim panelinde)" : cleaned;
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    @PreDestroy
    void shutdown() {
        executor.shutdownNow();
    }
}
