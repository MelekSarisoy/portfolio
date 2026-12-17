package dev.meleksarisoy.portfolio.contact;

import java.util.Locale;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ContactService {

    private final MessageRepository messages;
    private final ApplicationEventPublisher events;

    public ContactService(MessageRepository messages, ApplicationEventPublisher events) {
        this.messages = messages;
        this.events = events;
    }

    @Transactional
    public void submit(ContactRequest request) {
        ContactMessage saved = messages.save(new ContactMessage(
                request.name().strip(),
                request.email().strip().toLowerCase(Locale.ROOT),
                request.message().strip()));
        // Dinleyiciler kayıt işlemi TAMAMLANDIKTAN sonra çalışır (bkz. NewMessageNotifier).
        events.publishEvent(new ContactMessageReceived(
                saved.getId(), saved.getName(), saved.getEmail(), saved.getBody(), saved.getCreatedAt()));
    }
}
