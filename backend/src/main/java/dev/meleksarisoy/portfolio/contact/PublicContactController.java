package dev.meleksarisoy.portfolio.contact;

import dev.meleksarisoy.portfolio.turnstile.TurnstileService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/public")
public class PublicContactController {

    private final ContactService contactService;
    private final TurnstileService turnstile;

    public PublicContactController(ContactService contactService, TurnstileService turnstile) {
        this.contactService = contactService;
        this.turnstile = turnstile;
    }

    @PostMapping("/contact")
    @ResponseStatus(HttpStatus.CREATED)
    public void submit(
            @Valid @RequestBody ContactRequest request,
            @RequestHeader(value = "X-Turnstile-Token", required = false) String turnstileToken) {
        // Alan doğrulaması @Valid ile zaten yapıldı. Cloudflare'e yalnızca geçerli formlar için sorarız.
        if (!turnstile.verify(turnstileToken)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Bot verification failed");
        }
        contactService.submit(request);
    }
}
