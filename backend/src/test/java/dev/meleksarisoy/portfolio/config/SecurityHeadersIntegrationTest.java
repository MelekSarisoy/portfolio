package dev.meleksarisoy.portfolio.config;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpResponse.BodyHandlers;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class SecurityHeadersIntegrationTest {

    private static final HttpClient HTTP = HttpClient.newHttpClient();

    @DynamicPropertySource
    static void swaggerOff(DynamicPropertyRegistry registry) {
        // .env içinde SPRINGDOC_ENABLED=true olsa bile bu testler yayındaki (kapalı) durumu sınar.
        registry.add("springdoc.swagger-ui.enabled", () -> "false");
        registry.add("springdoc.api-docs.enabled", () -> "false");
    }

    @Value("${local.server.port}")
    int port;

    @Test
    void successfulApiResponsesCarryAStrictCsp() {
        assertStrictHeaders(get("/api/public/posts"), 200);
    }

    @Test
    void errorResponsesCarryTheSameHeaders() {
        assertStrictHeaders(get("/api/public/posts/yok-boyle-bir-yazi"), 404);
    }

    @Test
    void unauthorizedResponsesCarryTheSameHeaders() {
        assertStrictHeaders(get("/api/admin/auth/me"), 401);
    }

    private static void assertStrictHeaders(HttpResponse<String> response, int expectedStatus) {
        assertThat(response.statusCode()).isEqualTo(expectedStatus);
        assertThat(response.headers().firstValue("Content-Security-Policy").orElse(""))
                .contains("default-src 'none'")
                .contains("frame-ancestors 'none'");
        assertThat(response.headers().firstValue("Referrer-Policy")).contains("no-referrer");
        assertThat(response.headers().firstValue("X-Content-Type-Options")).contains("nosniff");
    }

    private HttpResponse<String> get(String path) {
        HttpRequest request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path)).GET().build();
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
