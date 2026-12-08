package dev.meleksarisoy.portfolio.contact;

import static org.assertj.core.api.Assertions.assertThat;

import jakarta.validation.Validator;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@Transactional
class ContactServiceIntegrationTest {

    @Autowired ContactService contactService;
    @Autowired MessageRepository messageRepository;
    @Autowired Validator validator;

    @Test
    void validMessageIsStoredAsNewWithNormalizedFields() {
        contactService.submit(new ContactRequest(
                "  Test Kişi  ", "  T-Contact@Example.COM ", "  Merhaba, bu bir test mesajıdır.  "));

        assertThat(messageRepository.findAll())
                .filteredOn(m -> m.getEmail().equals("t-contact@example.com"))
                .singleElement()
                .satisfies(m -> {
                    assertThat(m.getName()).isEqualTo("Test Kişi");
                    assertThat(m.getBody()).isEqualTo("Merhaba, bu bir test mesajıdır.");
                    assertThat(m.getStatus()).isEqualTo(MessageStatus.NEW);
                });
    }

    @Test
    void invalidRequestIsRejectedByValidation() {
        var violations = validator.validate(new ContactRequest("", "not-an-email", "short"));

        assertThat(violations)
                .extracting(v -> v.getPropertyPath().toString())
                .containsExactlyInAnyOrder("name", "email", "message");
    }

    @Test
    void tooLongMessageIsRejected() {
        var violations = validator.validate(
                new ContactRequest("Ad", "a@b.co", "x".repeat(5001)));

        assertThat(violations).hasSize(1);
    }
}
