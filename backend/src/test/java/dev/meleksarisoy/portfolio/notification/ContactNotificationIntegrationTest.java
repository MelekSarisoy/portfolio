package dev.meleksarisoy.portfolio.notification;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;

import dev.meleksarisoy.portfolio.contact.ContactRequest;
import dev.meleksarisoy.portfolio.contact.ContactService;
import dev.meleksarisoy.portfolio.contact.MessageRepository;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

/** Gerçek uygulama bağlamında: kayıt tamamlanınca bildirim gider, e-posta hatası kaydı bozmaz. */
@SpringBootTest
class ContactNotificationIntegrationTest {

    static final String EMAIL = "t-notify@example.com";

    @TestConfiguration
    static class FakeMail {
        @Bean
        CapturingSender mailSender() {
            return new CapturingSender();
        }
    }

    @DynamicPropertySource
    static void notificationProperties(DynamicPropertyRegistry registry) {
        registry.add("app.notifications.email.enabled", () -> "true");
        registry.add("app.notifications.email.include-body", () -> "true");
        registry.add("app.notifications.email.to", () -> "owner@example.com");
        registry.add("app.notifications.email.max-per-hour", () -> "1000");
        registry.add("spring.mail.username", () -> "notify@example.com");
        registry.add("spring.mail.password", () -> "not-a-real-password");
    }

    @Autowired ContactService contactService;
    @Autowired MessageRepository messages;
    @Autowired CapturingSender sender;

    @AfterEach
    void cleanUp() {
        sender.failing = false;
        sender.sent.clear();
        messages.findAll().stream().filter(m -> EMAIL.equals(m.getEmail())).forEach(messages::delete);
    }

    @Test
    void aSavedMessageTriggersOneNotificationAfterTheCommit() throws Exception {
        contactService.submit(new ContactRequest("T Bildirim", EMAIL, "Bildirim deneme mesajıdır, silinecek."));

        MimeMessage mail = awaitOneMail();
        mail.saveChanges();
        Long id = messages.findAll().stream().filter(m -> EMAIL.equals(m.getEmail())).findFirst().orElseThrow().getId();
        assertThat(mail.getSubject()).isEqualTo("Portfolio: yeni iletişim mesajı (#" + id + ")");
        assertThat((String) mail.getContent()).contains("Bildirim deneme mesajıdır");
    }

    @Test
    void aFailingMailServerNeverBreaksTheSubmission() throws Exception {
        sender.failing = true;

        assertThatCode(() -> contactService.submit(
                new ContactRequest("T Bildirim", EMAIL, "E-posta bozuk olsa da bu kaydedilmeli.")))
                .doesNotThrowAnyException();

        Thread.sleep(500);
        assertThat(messages.findAll().stream().filter(m -> EMAIL.equals(m.getEmail())).count()).isEqualTo(1);
        assertThat(sender.sent).isEmpty();
    }

    private MimeMessage awaitOneMail() throws InterruptedException {
        long deadline = System.currentTimeMillis() + 5000;
        while (sender.sent.isEmpty() && System.currentTimeMillis() < deadline) {
            Thread.sleep(50);
        }
        assertThat(sender.sent).hasSize(1);
        return sender.sent.get(0);
    }
}
