package dev.meleksarisoy.portfolio.contact;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.meleksarisoy.portfolio.common.ResourceNotFoundException;
import dev.meleksarisoy.portfolio.contact.AdminMessageDtos.AdminMessage;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@Transactional
class AdminMessageServiceIntegrationTest {

    @Autowired AdminMessageService admin;
    @Autowired MessageRepository messages;

    @Test
    void newMessageIsStoredAsNewAndCountsAsUnread() {
        long before = admin.unreadCount().count();

        ContactMessage saved = save("t-inbox-1@example.com");

        assertThat(admin.get(saved.getId()).status()).isEqualTo(MessageStatus.NEW);
        assertThat(admin.unreadCount().count()).isEqualTo(before + 1);
    }

    @Test
    void markingAsReadChangesTheStatusAndTheUnreadCount() {
        long before = admin.unreadCount().count();
        ContactMessage saved = save("t-inbox-2@example.com");

        AdminMessage read = admin.updateStatus(saved.getId(), MessageStatus.READ);

        assertThat(read.status()).isEqualTo(MessageStatus.READ);
        assertThat(admin.unreadCount().count()).isEqualTo(before);
    }

    @Test
    void listCanFilterByStatus() {
        ContactMessage archived = save("t-inbox-archived@example.com");
        ContactMessage fresh = save("t-inbox-fresh@example.com");
        admin.updateStatus(archived.getId(), MessageStatus.ARCHIVED);

        var result = admin.list(MessageStatus.ARCHIVED, 0, 50);

        assertThat(result.items()).allMatch(m -> m.status() == MessageStatus.ARCHIVED);
        assertThat(result.items()).extracting(AdminMessage::email).contains("t-inbox-archived@example.com");
        assertThat(result.items()).extracting(AdminMessage::email).doesNotContain(fresh.getEmail());
    }

    @Test
    void deleteRemovesTheMessage() {
        ContactMessage saved = save("t-inbox-delete@example.com");

        admin.delete(saved.getId());

        assertThatThrownBy(() -> admin.get(saved.getId())).isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void unknownMessageIsNotFound() {
        assertThatThrownBy(() -> admin.get(-1L)).isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> admin.updateStatus(-1L, MessageStatus.READ))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    private ContactMessage save(String email) {
        return messages.saveAndFlush(new ContactMessage("T Ad", email, "Merhaba, bu bir test mesajıdır."));
    }
}
