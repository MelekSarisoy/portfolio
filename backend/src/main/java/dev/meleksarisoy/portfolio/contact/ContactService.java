package dev.meleksarisoy.portfolio.contact;

import java.util.Locale;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ContactService {

    private final MessageRepository messages;

    public ContactService(MessageRepository messages) {
        this.messages = messages;
    }

    @Transactional
    public void submit(ContactRequest request) {
        messages.save(new ContactMessage(
                request.name().strip(),
                request.email().strip().toLowerCase(Locale.ROOT),
                request.message().strip()));
    }
}
