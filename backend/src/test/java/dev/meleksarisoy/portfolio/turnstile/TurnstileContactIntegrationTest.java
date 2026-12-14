package dev.meleksarisoy.portfolio.turnstile;

import static org.assertj.core.api.Assertions.assertThat;

import com.sun.net.httpserver.HttpServer;
import dev.meleksarisoy.portfolio.contact.MessageRepository;
import java.io.IOException;
import java.io.OutputStream;
import java.io.UncheckedIOException;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpRequest.BodyPublishers;
import java.net.http.HttpResponse;
import java.net.http.HttpResponse.BodyHandlers;
import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

/**
 * İletişim ucunu gerçek HTTP ile, açık Turnstile doğrulamasıyla sınar. Cloudflare yerine sahte bir sunucu
 * kullanılır: yalnızca "good-token" kabul edilir.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class TurnstileContactIntegrationTest {

    static final String EMAIL = "t-turnstile@example.com";
    static final String VALID_BODY = "{\"name\":\"T Bot\",\"email\":\"" + EMAIL
            + "\",\"message\":\"Bu bir deneme mesajıdır, silinecek.\"}";
    static final HttpServer FAKE_CLOUDFLARE = startFakeCloudflare();
    private static final HttpClient HTTP = HttpClient.newHttpClient();

    private static HttpServer startFakeCloudflare() {
        try {
            HttpServer fake = HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0);
            fake.createContext("/siteverify", exchange -> {
                String body = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
                String reply = body.contains("\"response\":\"good-token\"")
                        ? "{\"success\":true}"
                        : "{\"success\":false,\"error-codes\":[\"invalid-input-response\"]}";
                byte[] bytes = reply.getBytes(StandardCharsets.UTF_8);
                exchange.getResponseHeaders().add("Content-Type", "application/json");
                exchange.sendResponseHeaders(200, bytes.length);
                try (OutputStream out = exchange.getResponseBody()) {
                    out.write(bytes);
                }
            });
            fake.start();
            return fake;
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    @DynamicPropertySource
    static void turnstileProperties(DynamicPropertyRegistry registry) {
        registry.add("app.turnstile.enabled", () -> "true");
        registry.add("app.turnstile.secret", () -> "test-secret");
        registry.add("app.turnstile.verify-url",
                () -> "http://127.0.0.1:" + FAKE_CLOUDFLARE.getAddress().getPort() + "/siteverify");
        registry.add("app.rate-limit.contact-per-ip", () -> "1000");
        registry.add("app.rate-limit.contact-global", () -> "100000");
    }

    @AfterAll
    static void stopFakeCloudflare() {
        FAKE_CLOUDFLARE.stop(0);
    }

    @Value("${local.server.port}")
    int port;

    @Autowired MessageRepository messages;

    @AfterEach
    void cleanUp() {
        messages.findAll().stream().filter(m -> EMAIL.equals(m.getEmail())).forEach(messages::delete);
    }

    @Test
    void aMissingTokenIsRejectedAndNothingIsStored() {
        HttpResponse<String> response = post(VALID_BODY, null);

        assertThat(response.statusCode()).isEqualTo(400);
        assertThat(response.body()).contains("Bot verification failed");
        assertThat(storedCount()).isZero();
    }

    @Test
    void aWrongTokenIsRejectedAndNothingIsStored() {
        HttpResponse<String> response = post(VALID_BODY, "bad-token");

        assertThat(response.statusCode()).isEqualTo(400);
        assertThat(response.body()).contains("Bot verification failed");
        assertThat(storedCount()).isZero();
    }

    @Test
    void aGoodTokenLetsTheMessageThrough() {
        HttpResponse<String> response = post(VALID_BODY, "good-token");

        assertThat(response.statusCode()).isEqualTo(201);
        assertThat(storedCount()).isEqualTo(1);
    }

    @Test
    void formValidationRunsBeforeTheTokenIsChecked() {
        HttpResponse<String> response = post("{}", "good-token");

        assertThat(response.statusCode()).isEqualTo(400);
        assertThat(response.body()).contains("Validation failed").doesNotContain("Bot verification failed");
    }

    @Test
    void readEndpointsNeedNoToken() {
        HttpResponse<String> response = send(HttpRequest.newBuilder(
                URI.create("http://localhost:" + port + "/api/public/posts")).GET().build());

        assertThat(response.statusCode()).isEqualTo(200);
    }

    private long storedCount() {
        return messages.findAll().stream().filter(m -> EMAIL.equals(m.getEmail())).count();
    }

    private HttpResponse<String> post(String body, String token) {
        HttpRequest.Builder builder = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/public/contact"))
                .header("Content-Type", "application/json")
                .POST(BodyPublishers.ofString(body));
        if (token != null) {
            builder.header("X-Turnstile-Token", token);
        }
        return send(builder.build());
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
