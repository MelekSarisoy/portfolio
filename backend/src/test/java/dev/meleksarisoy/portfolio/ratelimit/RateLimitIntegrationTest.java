package dev.meleksarisoy.portfolio.ratelimit;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpRequest.BodyPublishers;
import java.net.http.HttpResponse;
import java.net.http.HttpResponse.BodyHandlers;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

/**
 * Gerçek HTTP istekleriyle sınar. Geçersiz gövde ("{}") gönderdiğimiz için veritabanına hiçbir şey yazılmaz.
 * Her test kendi sahte istemci adresini kullanır, testler birbirini etkilemez.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class RateLimitIntegrationTest {

    static final String CONTACT = "/api/public/contact";
    static final String LOGIN = "/api/admin/auth/login";

    private static final HttpClient HTTP = HttpClient.newHttpClient();
    private static final AtomicInteger NEXT_CLIENT = new AtomicInteger(1);

    @DynamicPropertySource
    static void limits(DynamicPropertyRegistry registry) {
        registry.add("app.rate-limit.trust-forwarded-for", () -> "true");
        registry.add("app.rate-limit.contact-per-ip", () -> "3");
        registry.add("app.rate-limit.contact-global", () -> "1000");
        registry.add("app.rate-limit.login-per-ip", () -> "4");
    }

    @Value("${local.server.port}")
    int port;

    private static String newClient() {
        return "198.51.100." + NEXT_CLIENT.getAndIncrement();
    }

    @Test
    void contactIsLimitedPerClientWithAHelpfulResponse() {
        String client = newClient();
        for (int i = 0; i < 3; i++) {
            assertThat(post(CONTACT, client).statusCode()).isEqualTo(400);
        }

        HttpResponse<String> blocked = post(CONTACT, client);

        assertThat(blocked.statusCode()).isEqualTo(429);
        assertThat(blocked.headers().firstValue("Retry-After"))
                .hasValueSatisfying(value -> assertThat(Long.parseLong(value)).isPositive());
        assertThat(blocked.headers().firstValue("Content-Type").orElse("")).contains("application/problem+json");
        assertThat(blocked.body()).contains("Too many requests");
    }

    @Test
    void otherClientsAreNotAffected() {
        String noisy = newClient();
        for (int i = 0; i < 4; i++) {
            post(CONTACT, noisy);
        }
        assertThat(post(CONTACT, noisy).statusCode()).isEqualTo(429);

        assertThat(post(CONTACT, newClient()).statusCode()).isEqualTo(400);
    }

    @Test
    void spoofedLeadingForwardedEntriesDoNotHelp() {
        String real = newClient();
        for (int i = 1; i <= 3; i++) {
            assertThat(post(CONTACT, "10.0.0." + i + ", " + real).statusCode()).isEqualTo(400);
        }

        assertThat(post(CONTACT, "10.0.0.99, " + real).statusCode()).isEqualTo(429);
    }

    @Test
    void anEncodedPathCannotDodgeTheLimit() {
        String client = newClient();
        for (int i = 0; i < 3; i++) {
            assertThat(post("/api/public/%63ontact", client).statusCode()).isNotEqualTo(429);
        }

        // Kodlu istekler sayılmadıysa bu istek 400 dönerdi.
        assertThat(post(CONTACT, client).statusCode()).isEqualTo(429);
    }

    @Test
    void loginIsLimitedPerClient() {
        String client = newClient();
        for (int i = 0; i < 4; i++) {
            assertThat(post(LOGIN, client).statusCode()).isNotEqualTo(429);
        }

        assertThat(post(LOGIN, client).statusCode()).isEqualTo(429);
    }

    @Test
    void readEndpointsAreNotLimited() {
        String client = newClient();
        for (int i = 0; i < 15; i++) {
            assertThat(get("/api/public/posts", client).statusCode()).isEqualTo(200);
        }
    }

    private HttpResponse<String> post(String path, String forwardedFor) {
        return send(HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
                .header("Content-Type", "application/json")
                .header("X-Forwarded-For", forwardedFor)
                .POST(BodyPublishers.ofString("{}"))
                .build());
    }

    private HttpResponse<String> get(String path, String forwardedFor) {
        return send(HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
                .header("X-Forwarded-For", forwardedFor)
                .GET()
                .build());
    }

    private static HttpResponse<String> send(HttpRequest request) {
        try {
            return HTTP.send(request, BodyHandlers.ofString());
        } catch (IOException e) {
            throw new IllegalStateException(e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException(e);
        }
    }
}
