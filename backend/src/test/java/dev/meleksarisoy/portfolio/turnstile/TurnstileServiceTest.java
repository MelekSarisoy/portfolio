package dev.meleksarisoy.portfolio.turnstile;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class TurnstileServiceTest {

    private HttpServer server;
    private volatile String lastBody;
    private volatile int status = 200;
    private volatile String responseBody = "{\"success\":true}";
    private volatile long delayMillis = 0;

    @BeforeEach
    void startFakeCloudflare() throws IOException {
        server = HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0);
        server.createContext("/siteverify", exchange -> {
            lastBody = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
            if (delayMillis > 0) {
                try {
                    Thread.sleep(delayMillis);
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                }
            }
            byte[] bytes = responseBody.getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(status, bytes.length);
            try (OutputStream out = exchange.getResponseBody()) {
                out.write(bytes);
            } catch (IOException ignored) {
                // istemci zaman aşımıyla vazgeçmiş olabilir
            }
        });
        server.start();
    }

    @AfterEach
    void stopFakeCloudflare() {
        server.stop(0);
    }

    private String url() {
        return "http://127.0.0.1:" + server.getAddress().getPort() + "/siteverify";
    }

    private TurnstileService service(boolean enabled, String secret, int timeoutSeconds) {
        return new TurnstileService(enabled, secret, url(), timeoutSeconds);
    }

    @Test
    void aValidTokenIsAcceptedAndSentWithTheSecret() {
        assertThat(service(true, "test-secret", 5).verify("good-token")).isTrue();

        assertThat(lastBody).contains("\"secret\":\"test-secret\"").contains("\"response\":\"good-token\"");
    }

    @Test
    void aTokenCloudflareRejectsIsRefused() {
        responseBody = "{\"success\":false,\"error-codes\":[\"invalid-input-response\"]}";

        assertThat(service(true, "test-secret", 5).verify("bad-token")).isFalse();
    }

    @Test
    void aServerErrorIsRefused() {
        status = 500;
        responseBody = "{\"success\":true}"; // gövde "başarılı" dese bile 500 reddedilir

        assertThat(service(true, "test-secret", 5).verify("any-token")).isFalse();
    }

    @Test
    void aMalformedResponseIsRefused() {
        responseBody = "this is not json";

        assertThat(service(true, "test-secret", 5).verify("any-token")).isFalse();
    }

    @Test
    void anUnreachableServiceIsRefused() {
        TurnstileService unreachable =
                new TurnstileService(true, "test-secret", "http://127.0.0.1:1/siteverify", 2);

        assertThat(unreachable.verify("any-token")).isFalse();
    }

    @Test
    void aSlowServiceTimesOutAndIsRefused() {
        delayMillis = 3000;
        long start = System.nanoTime();

        boolean result = service(true, "test-secret", 1).verify("any-token");

        assertThat(result).isFalse();
        assertThat((System.nanoTime() - start) / 1_000_000).isLessThan(2500);
    }

    @Test
    void missingOrOversizedTokensNeverReachCloudflare() {
        TurnstileService service = service(true, "test-secret", 5);

        assertThat(service.verify(null)).isFalse();
        assertThat(service.verify("")).isFalse();
        assertThat(service.verify("   ")).isFalse();
        assertThat(service.verify("x".repeat(TurnstileService.MAX_TOKEN_LENGTH + 1))).isFalse();
        assertThat(lastBody).isNull();
    }

    @Test
    void whenDisabledEverythingPassesWithoutACall() {
        TurnstileService service = service(false, "", 5);

        assertThat(service.verify(null)).isTrue();
        assertThat(service.verify("whatever")).isTrue();
        assertThat(lastBody).isNull();
    }

    @Test
    void enabledWithoutASecretRefusesToStart() {
        assertThatThrownBy(() -> service(true, "  ", 5)).isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> service(true, null, 5)).isInstanceOf(IllegalStateException.class);
    }
}
