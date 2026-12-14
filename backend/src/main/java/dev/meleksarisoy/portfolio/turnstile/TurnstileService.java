package dev.meleksarisoy.portfolio.turnstile;

import java.net.URI;
import java.net.http.HttpClient;
import java.time.Duration;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

/** Cloudflare Turnstile token'ını sunucu tarafında doğrular. Her hatada reddeder (fail-closed). */
@Service
public class TurnstileService {

    static final int MAX_TOKEN_LENGTH = 2048;

    private static final Logger log = LoggerFactory.getLogger(TurnstileService.class);
    private static final ParameterizedTypeReference<Map<String, Object>> RESULT_TYPE =
            new ParameterizedTypeReference<>() {
            };

    private final boolean enabled;
    private final String secret;
    private final URI verifyUri;
    private final RestClient client;

    public TurnstileService(
            @Value("${app.turnstile.enabled:true}") boolean enabled,
            @Value("${app.turnstile.secret:}") String secret,
            @Value("${app.turnstile.verify-url:https://challenges.cloudflare.com/turnstile/v0/siteverify}")
                    String verifyUrl,
            @Value("${app.turnstile.timeout-seconds:5}") int timeoutSeconds) {
        if (enabled && (secret == null || secret.isBlank())) {
            throw new IllegalStateException(
                    "Bot doğrulaması açık ama TURNSTILE_SECRET boş. Gizli anahtarı .env dosyasına yaz "
                            + "ya da yalnızca yerel geliştirmede TURNSTILE_ENABLED=false yap.");
        }
        this.enabled = enabled;
        this.secret = secret;
        this.verifyUri = URI.create(verifyUrl);
        Duration timeout = Duration.ofSeconds(Math.max(1, timeoutSeconds));
        JdkClientHttpRequestFactory factory =
                new JdkClientHttpRequestFactory(HttpClient.newBuilder().connectTimeout(timeout).build());
        factory.setReadTimeout(timeout);
        this.client = RestClient.builder().requestFactory(factory).build();
    }

    public boolean verify(String token) {
        if (!enabled) {
            return true;
        }
        if (token == null || token.isBlank() || token.length() > MAX_TOKEN_LENGTH) {
            return false;
        }
        try {
            Map<String, Object> result = client.post()
                    .uri(verifyUri)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("secret", secret, "response", token))
                    .retrieve()
                    .body(RESULT_TYPE);
            boolean success = result != null && Boolean.TRUE.equals(result.get("success"));
            if (!success) {
                log.info("Bot doğrulaması reddedildi: {}", result == null ? "boş yanıt" : result.get("error-codes"));
            }
            return success;
        } catch (RuntimeException e) {
            // İstisnanın mesajı loglanmaz: istek ayrıntısı içerebilir.
            log.warn("Bot doğrulama servisine ulaşılamadı ({})", e.getClass().getSimpleName());
            return false;
        }
    }
}
