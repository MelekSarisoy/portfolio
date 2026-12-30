package dev.meleksarisoy.portfolio.auth;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.net.CookieManager;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpRequest.BodyPublishers;
import java.net.http.HttpResponse;
import java.net.http.HttpResponse.BodyHandlers;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

/** Gerçek HTTP ile: oturum açma, şifre doğrulama, yedek kodla giriş, tek kullanım, kilit. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class RecoveryCodeFlowIntegrationTest {

    static final String EMAIL = "t-recovery-flow@example.com";
    static final String PASSWORD = "correct-horse-battery-1";
    static final String WRONG_PASSWORD = "wrong-password-123456";
    static final String URL = "/api/admin/auth/recovery-codes";
    private static final Pattern TOKEN = Pattern.compile("\"token\"\\s*:\\s*\"([^\"]+)\"");
    private static final Pattern CODE = Pattern.compile("[A-Z2-9]{5}-[A-Z2-9]{5}");

    @DynamicPropertySource
    static void properties(DynamicPropertyRegistry registry) {
        byte[] raw = new byte[32];
        new SecureRandom().nextBytes(raw);
        registry.add("totp.encryption-key", () -> Base64.getEncoder().encodeToString(raw));
        registry.add("app.rate-limit.login-per-ip", () -> "100000");
    }

    @Value("${local.server.port}")
    int port;

    @Autowired AdminUserRepository admins;
    @Autowired PasswordEncoder encoder;
    @Autowired TwoFactorService twoFactor;

    private byte[] secret;

    @BeforeEach
    void createAdmin() {
        removeAdmin();
        admins.saveAndFlush(new AdminUser(EMAIL, encoder.encode(PASSWORD)));
    }

    @AfterEach
    void removeAdmin() {
        admins.findByEmail(EMAIL).ifPresent(admins::delete);
        admins.flush();
    }

    private void enableTwoFactor() {
        var setup = twoFactor.beginSetup(EMAIL);
        secret = Totp.fromBase32(setup.secret());
        twoFactor.enable(EMAIL, Totp.code(secret, Totp.stepAt(Instant.now()), Totp.DIGITS));
    }

    private String nextTotp() {
        return Totp.code(secret, Totp.stepAt(Instant.now()) + 1, Totp.DIGITS);
    }

    private Client signInWithTwoFactor() {
        enableTwoFactor();
        Client client = new Client();
        assertThat(client.login(PASSWORD, nextTotp()).statusCode()).isEqualTo(200);
        return client;
    }

    private static List<String> codesIn(String body) {
        List<String> codes = new ArrayList<>();
        Matcher matcher = CODE.matcher(body);
        while (matcher.find()) {
            codes.add(matcher.group());
        }
        return codes;
    }

    private static String passwordJson(String password) {
        return "{\"password\":\"" + password + "\"}";
    }

    @Test
    void theEndpointsNeedALogin() {
        Client anonymous = new Client();

        assertThat(anonymous.get(URL).statusCode()).isEqualTo(401);
        assertThat(anonymous.post(URL, passwordJson(PASSWORD)).statusCode()).isEqualTo(401);
    }

    @Test
    void generatingNeedsTheCurrentPassword() {
        Client admin = signInWithTwoFactor();

        HttpResponse<String> wrong = admin.post(URL, passwordJson(WRONG_PASSWORD));
        HttpResponse<String> right = admin.post(URL, passwordJson(PASSWORD));

        assertThat(wrong.statusCode()).isEqualTo(400);
        assertThat(wrong.body()).contains("Incorrect password");
        assertThat(right.statusCode()).isEqualTo(200);
        assertThat(codesIn(right.body())).hasSize(10).doesNotHaveDuplicates();
    }

    @Test
    void aRecoveryCodeSignsInExactlyOnce() {
        Client admin = signInWithTwoFactor();
        List<String> codes = codesIn(admin.post(URL, passwordJson(PASSWORD)).body());

        Client viaCode = new Client();
        assertThat(viaCode.login(PASSWORD, codes.get(0)).statusCode()).isEqualTo(200);
        assertThat(viaCode.get("/api/admin/auth/me").statusCode()).isEqualTo(200);

        assertThat(new Client().login(PASSWORD, codes.get(0)).statusCode()).isEqualTo(401);
        assertThat(new Client().login(PASSWORD, codes.get(1).toLowerCase(Locale.ROOT)).statusCode()).isEqualTo(200);
    }

    @Test
    void aWrongPasswordDoesNotUseUpTheRecoveryCode() {
        Client admin = signInWithTwoFactor();
        List<String> codes = codesIn(admin.post(URL, passwordJson(PASSWORD)).body());

        assertThat(new Client().login(WRONG_PASSWORD, codes.get(0)).statusCode()).isEqualTo(401);
        assertThat(new Client().login(PASSWORD, codes.get(0)).statusCode()).isEqualTo(200);
    }

    @Test
    void wrongRecoveryCodesLockTheAccountEvenForCorrectCredentials() {
        enableTwoFactor();
        for (int i = 0; i < 6; i++) {
            assertThat(new Client().login(PASSWORD, "ZZZZZ-22222").statusCode()).isEqualTo(401);
        }

        assertThat(new Client().login(PASSWORD, nextTotp()).statusCode()).isEqualTo(401);
    }

    @Test
    void theStatusShowsHowManyCodesAreLeft() {
        Client admin = signInWithTwoFactor();
        assertThat(admin.get(URL).body()).contains("\"twoFactorEnabled\":true").contains("\"remaining\":0");

        List<String> codes = codesIn(admin.post(URL, passwordJson(PASSWORD)).body());
        assertThat(admin.get(URL).body()).contains("\"remaining\":10");

        assertThat(new Client().login(PASSWORD, codes.get(0)).statusCode()).isEqualTo(200);
        assertThat(admin.get(URL).body()).contains("\"remaining\":9");
    }

    @Test
    void generatingNeedsTwoFactorToBeTurnedOn() {
        Client client = new Client();
        assertThat(client.login(PASSWORD, null).statusCode()).isEqualTo(200);

        HttpResponse<String> response = client.post(URL, passwordJson(PASSWORD));

        assertThat(response.statusCode()).isEqualTo(409);
        assertThat(client.get(URL).body()).contains("\"twoFactorEnabled\":false");
    }

    @Test
    void newCodesInvalidateTheOldOnes() {
        Client admin = signInWithTwoFactor();
        List<String> older = codesIn(admin.post(URL, passwordJson(PASSWORD)).body());
        List<String> newer = codesIn(admin.post(URL, passwordJson(PASSWORD)).body());

        assertThat(new Client().login(PASSWORD, older.get(0)).statusCode()).isEqualTo(401);
        assertThat(new Client().login(PASSWORD, newer.get(0)).statusCode()).isEqualTo(200);
    }

    private final class Client {
        private final HttpClient http = HttpClient.newBuilder().cookieHandler(new CookieManager()).build();

        HttpResponse<String> get(String path) {
            return send(HttpRequest.newBuilder(URI.create(base() + path)).GET().build());
        }

        HttpResponse<String> post(String path, String json) {
            return send(HttpRequest.newBuilder(URI.create(base() + path))
                    .header("Content-Type", "application/json")
                    .header("X-XSRF-TOKEN", freshToken())
                    .POST(BodyPublishers.ofString(json))
                    .build());
        }

        HttpResponse<String> login(String password, String code) {
            String json = "{\"email\":\"" + EMAIL + "\",\"password\":\"" + password + "\""
                    + (code == null ? "" : ",\"code\":\"" + code + "\"") + "}";
            return post("/api/admin/auth/login", json);
        }

        // Giriş sonrası CSRF anahtarı yenilenir: her yazma isteğinden önce güncelini alırız.
        private String freshToken() {
            Matcher matcher = TOKEN.matcher(get("/api/admin/auth/csrf").body());
            assertThat(matcher.find()).isTrue();
            return matcher.group(1);
        }

        private String base() {
            return "http://localhost:" + port;
        }

        private HttpResponse<String> send(HttpRequest request) {
            try {
                return http.send(request, BodyHandlers.ofString());
            } catch (IOException e) {
                throw new IllegalStateException(e);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw new IllegalStateException(e);
            }
        }
    }
}
