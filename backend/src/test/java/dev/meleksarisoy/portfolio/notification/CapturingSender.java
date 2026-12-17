package dev.meleksarisoy.portfolio.notification;

import jakarta.mail.internet.MimeMessage;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import org.springframework.mail.MailSendException;
import org.springframework.mail.javamail.JavaMailSenderImpl;

/** Gerçek sunucuya bağlanmaz, gönderilen iletileri toplar. */
class CapturingSender extends JavaMailSenderImpl {

    final List<MimeMessage> sent = new CopyOnWriteArrayList<>();
    volatile boolean failing;

    @Override
    public void send(MimeMessage message) {
        if (failing) {
            throw new MailSendException("simulated failure");
        }
        sent.add(message);
    }
}
