package dev.meleksarisoy.portfolio.notification;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.meleksarisoy.portfolio.contact.ContactMessageReceived;
import jakarta.mail.Message;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import java.time.Clock;
import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.support.StaticListableBeanFactory;
import org.springframework.mail.javamail.JavaMailSender;

class NewMessageNotifierTest {

    private static final Instant WHEN = Instant.parse("2026-12-16T10:00:00Z");

    private final CapturingSender sender = new CapturingSender();

    private NewMessageNotifier notifier(boolean includeBody, int maxPerHour) {
        StaticListableBeanFactory beans = new StaticListableBeanFactory();
        beans.addBean("mailSender", sender);
        return new NewMessageNotifier(
                beans.getBeanProvider(JavaMailSender.class), Clock.systemUTC(), true,
                "owner@example.com", includeBody, maxPerHour, "notify@example.com", "not-a-real-password");
    }

    private static ContactMessageReceived event(String name, String email, String body) {
        return new ContactMessageReceived(7L, name, email, body, WHEN);
    }

    private static String textOf(MimeMessage message) throws Exception {
        message.saveChanges();
        return (String) message.getContent();
    }

    @Test
    void theMessageTextIsLeftOutByDefault() throws Exception {
        notifier(false, 20).send(event("Ayşe", "ayse@example.com", "TOP-SECRET-METIN"));

        String text = textOf(sender.sent.get(0));
        assertThat(text).contains("Ayşe").contains("ayse@example.com").contains("#7").doesNotContain("TOP-SECRET-METIN");
    }

    @Test
    void theMessageTextIsIncludedWhenEnabled() throws Exception {
        notifier(true, 20).send(event("Ayşe", "ayse@example.com", "Merhaba,\nbu bir mesajdır."));

        assertThat(textOf(sender.sent.get(0))).contains("Merhaba,\nbu bir mesajdır.");
    }

    @Test
    void aVeryLongMessageIsTruncated() throws Exception {
        notifier(true, 20).send(event("Ayşe", "ayse@example.com", "a".repeat(5000)));

        String text = textOf(sender.sent.get(0));
        assertThat(text).contains("devamı yönetim panelinde");
        assertThat(text.length()).isLessThan(NewMessageNotifier.MAX_BODY_CHARS + 500);
    }

    @Test
    void headerInjectionAttemptsStayOutOfTheHeaders() throws Exception {
        notifier(true, 20).send(event(
                "Ali\r\nBcc: evil@example.com", "x@example.com\r\nBcc: evil@example.com", "Merhaba"));

        MimeMessage message = sender.sent.get(0);
        message.saveChanges();
        assertThat(message.getHeader("Bcc")).isNull();
        assertThat(message.getRecipients(Message.RecipientType.BCC)).isNull();
        assertThat(message.getHeader("Reply-To")).isNull(); // geçersiz adres: Reply-To hiç konmaz
        assertThat(message.getSubject()).doesNotContain("\n").doesNotContain("\r");
        assertThat(textOf(message)).doesNotContain("\r");
    }

    @Test
    void replyToPointsAtTheVisitor() throws Exception {
        notifier(false, 20).send(event("Ayşe", "visitor@example.com", "Merhaba"));

        assertThat(sender.sent.get(0).getHeader("Reply-To", null)).isEqualTo("visitor@example.com");
    }

    @Test
    void theRecipientAndSubjectAreFixed() throws Exception {
        notifier(false, 20).send(event("Ayşe", "ayse@example.com", "Merhaba"));

        MimeMessage message = sender.sent.get(0);
        assertThat(((InternetAddress) message.getRecipients(Message.RecipientType.TO)[0]).getAddress())
                .isEqualTo("owner@example.com");
        assertThat(((InternetAddress) message.getFrom()[0]).getAddress()).isEqualTo("notify@example.com");
        assertThat(message.getSubject()).isEqualTo("Portfolio: yeni iletişim mesajı (#7)");
    }

    @Test
    void theMailIsPlainTextOnly() throws Exception {
        notifier(true, 20).send(event("Ayşe", "ayse@example.com", "<b>kalın</b>"));

        MimeMessage message = sender.sent.get(0);
        message.saveChanges();
        assertThat(message.getContentType()).startsWith("text/plain");
        assertThat(textOf(message)).contains("<b>kalın</b>"); // olduğu gibi metin, işlenmez
    }

    @Test
    void enabledWithoutCredentialsRefusesToStart() {
        assertThatThrownBy(() -> new NewMessageNotifier(
                        null, Clock.systemUTC(), true, "", false, 20, "", ""))
                .isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> new NewMessageNotifier(
                        null, Clock.systemUTC(), true, "", false, 20, "a@gmail.com", " "))
                .isInstanceOf(IllegalStateException.class);
        assertThatCode(() -> new NewMessageNotifier(
                        null, Clock.systemUTC(), false, "", false, 20, "", ""))
                .doesNotThrowAnyException();
    }

    @Test
    void controlCharactersAreStripped() {
        assertThat(NewMessageNotifier.singleLine("a\r\nb\u0000c\td", 50)).isEqualTo("a b c d");
        assertThat(NewMessageNotifier.singleLine("x".repeat(20), 5)).isEqualTo("xxxxx…");
        assertThat(NewMessageNotifier.multiline("a\r\nb\u0000c\rd", 50)).isEqualTo("a\nbc\nd");
        assertThat(NewMessageNotifier.singleLine(null, 5)).isEmpty();
    }

    @Test
    void theHourlyCapLimitsHowManyEmailsAreSent() throws Exception {
        NewMessageNotifier notifier = notifier(false, 2);

        for (int i = 0; i < 4; i++) {
            notifier.onMessageReceived(event("Ayşe", "ayse@example.com", "Merhaba"));
        }

        long deadline = System.currentTimeMillis() + 5000;
        while (sender.sent.size() < 2 && System.currentTimeMillis() < deadline) {
            Thread.sleep(50);
        }
        Thread.sleep(300); // üçüncü ya da dördüncü e-postanın gitmediğinden emin olmak için
        assertThat(sender.sent).hasSize(2);
        notifier.shutdown();
    }
}
