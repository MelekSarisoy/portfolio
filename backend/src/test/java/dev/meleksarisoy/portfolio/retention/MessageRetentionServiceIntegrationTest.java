package dev.meleksarisoy.portfolio.retention;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.meleksarisoy.portfolio.contact.ContactMessage;
import dev.meleksarisoy.portfolio.contact.MessageRepository;
import dev.meleksarisoy.portfolio.contact.MessageStatus;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@Transactional
class MessageRetentionServiceIntegrationTest {

    @Autowired MessageRetentionService retention;
    @Autowired MessageRepository messages;
    @PersistenceContext EntityManager em;

    @Test
    void messagesOlderThanTheRetentionPeriodAreDeleted() {
        ContactMessage old = save("t-retention-old@example.com");
        ContactMessage fresh = save("t-retention-fresh@example.com");
        backdate(old, 400);

        int deleted = retention.purgeExpired();

        assertThat(deleted).isGreaterThanOrEqualTo(1);
        assertThat(messages.findById(old.getId())).isEmpty();
        assertThat(messages.findById(fresh.getId())).isPresent();
    }

    @Test
    void aMessageInsideTheWindowIsKept() {
        ContactMessage almostExpired = save("t-retention-edge@example.com");
        backdate(almostExpired, 364);

        retention.purgeExpired();

        assertThat(messages.findById(almostExpired.getId())).isPresent();
    }

    @Test
    void theStatusDoesNotMatter() {
        ContactMessage archived = save("t-retention-archived@example.com");
        archived.setStatus(MessageStatus.ARCHIVED);
        messages.saveAndFlush(archived);
        backdate(archived, 500);

        retention.purgeExpired();

        assertThat(messages.findById(archived.getId())).isEmpty();
    }

    @Test
    void aRetentionPeriodThatIsTooShortRefusesToStart() {
        assertThatThrownBy(() -> new MessageRetentionService(null, Clock.systemUTC(), 0))
                .isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> new MessageRetentionService(null, Clock.systemUTC(), 29))
                .isInstanceOf(IllegalStateException.class);
    }

    private ContactMessage save(String email) {
        return messages.saveAndFlush(new ContactMessage("T Ad", email, "Bu bir saklama süresi deneme mesajıdır."));
    }

    /** created_at alanı yalnızca kayıt anında atanır; testte eskitmek için doğrudan SQL kullanılır. */
    private void backdate(ContactMessage message, int days) {
        em.flush();
        em.createNativeQuery("update message set created_at = :t where id = :id")
                .setParameter("t", Timestamp.from(Instant.now().minus(days, ChronoUnit.DAYS)))
                .setParameter("id", message.getId())
                .executeUpdate();
        em.clear();
    }
}
