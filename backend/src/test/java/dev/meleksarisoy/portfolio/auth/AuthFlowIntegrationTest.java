package dev.meleksarisoy.portfolio.auth;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.net.CookieManager;
import java.net.CookiePolicy;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpRequest.BodyPublishers;
import java.net.http.HttpResponse;
import java.net.http.HttpResponse.BodyHandlers;
import java.time.Instant;
import java.util.Base64;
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

/**
 * Giriş akışını gerçek HTTP istekleriyle sınar: CSRF, oturum, kilit ve 2FA.
 * Yalnızca kendi oluşturduğu sahte hesaba dokunur, gerçek admin'e dokunmaz.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class AuthFlowIntegrationTest {

    static final String EMAIL = "t-flow@example.com";
    static final String PASSWORD = "correct-horse-battery-staple";
    static final String WRONG_CODE = "000000";

    private static final Pattern TOKEN = Pattern.compile("\"token\"\\s*:\\s*\"([^\"]+)\"");

    @DynamicPropertySource
    static void testEncryptionKey(DynamicPropertyRegistry registry) {
        byte[] raw = new byte[32];
        for (int i = 0; i < raw.length; i++) {
            raw[i] = (byte) (i + 7);
        }
        registry.add("totp.encryption-key", () -> Base64.getEncoder().encodeToString(raw));
        registry.add("app.rate-limit.login-per-ip", () -> "100000");
    }

    @Value("${local.server.port}")
    int port;

    @Autowired AdminUserRepository admins;
    @Autowired PasswordEncoder passwordEncoder;
    @Autowired TwoFactorService twoFactor;

    @BeforeEach
    void setUp() {
        removeTestAdmin();
        admins.save(new AdminUser(EMAIL, passwordEncoder.encode(PASSWORD)));
    }

    @AfterEach
    void tearDown() {
        removeTestAdmin();
    }

    private void removeTestAdmin() {
        admins.findByEmail(EMAIL).ifPresent(admins::delete);
    }

    // ---------- CSRF ----------

    @Test
    void loginWithoutCsrfHeaderIsRejected() {
        Client client = new Client();

        assertThat(client.login(PASSWORD, null, false).statusCode()).isIn(401, 403);
        assertThat(client.get("/api/admin/auth/me").statusCode()).isEqualTo(401);
    }

    @Test
    void loginWithBogusCsrfHeaderIsRejected() {
        Client client = new Client();
        client.csrf = "not-the-real-token";

        assertThat(client.login(PASSWORD, null, true).statusCode()).isIn(401, 403);
        assertThat(client.get("/api/admin/auth/me").statusCode()).isEqualTo(401);
    }

    @Test
    void logoutWithoutCsrfHeaderIsRejected() {
        Client client = new Client();
        assertThat(client.login(PASSWORD, null, true).statusCode()).isEqualTo(200);

        assertThat(client.post("/api/admin/auth/logout", null, false).statusCode()).isEqualTo(403);
        assertThat(client.get("/api/admin/auth/me").statusCode()).isEqualTo(200);
    }

    // ---------- Giriş, oturum ----------

    @Test
    void successfulLoginCreatesASession() {
        Client client = new Client();

        HttpResponse<String> login = client.login(PASSWORD, null, true);

        assertThat(login.statusCode()).isEqualTo(200);
        assertThat(login.body()).contains(EMAIL).doesNotContain(PASSWORD);
        HttpResponse<String> me = client.get("/api/admin/auth/me");
        assertThat(me.statusCode()).isEqualTo(200);
        assertThat(me.body()).contains(EMAIL).contains("\"twoFactorEnabled\":false");
    }

    @Test
    void wrongPasswordGivesAGenericError() {
        Client client = new Client();

        HttpResponse<String> wrongPassword = client.login("wrong-password-123456", null, true);
        HttpResponse<String> unknownEmail = client.loginAs("nobody@example.com", PASSWORD, null);

        assertThat(wrongPassword.statusCode()).isEqualTo(401);
        assertThat(unknownEmail.statusCode()).isEqualTo(401);
        assertThat(wrongPassword.body()).contains("Invalid credentials");
        assertThat(unknownEmail.body()).isEqualTo(wrongPassword.body());
    }

    @Test
    void adminEndpointsRequireALogin() {
        Client client = new Client();

        assertThat(client.get("/api/admin/anything").statusCode()).isEqualTo(401);
        assertThat(client.get("/api/admin/auth/me").statusCode()).isEqualTo(401);
        assertThat(client.post("/api/admin/auth/2fa/setup", null, true).statusCode()).isEqualTo(401);
    }

    @Test
    void logoutEndsTheSession() {
        Client client = new Client();
        client.login(PASSWORD, null, true);
        assertThat(client.get("/api/admin/auth/me").statusCode()).isEqualTo(200);

        assertThat(client.post("/api/admin/auth/logout", null, true).statusCode()).isEqualTo(200);

        assertThat(client.get("/api/admin/auth/me").statusCode()).isEqualTo(401);
    }

    @Test
    void publicEndpointsStayOpenWithoutALogin() {
        Client client = new Client();

        assertThat(client.get("/api/public/posts").statusCode()).isEqualTo(200);
        assertThat(client.get("/api/public/projects").statusCode()).isEqualTo(200);
        // Geçersiz gövde: 400 gelmesi, isteğin yetki/CSRF engeline takılmadığını kanıtlar
        assertThat(client.post("/api/public/contact", "{}", false).statusCode()).isEqualTo(400);
    }

    // ---------- Kilit ----------

    @Test
    void accountLocksAfterFiveWrongPasswords() {
        Client client = new Client();

        for (int i = 0; i < LoginAttemptService.MAX_FAILED_ATTEMPTS; i++) {
            assertThat(client.login("wrong-password-" + i + "-xx", null, true).statusCode())
                    .isEqualTo(401);
        }

        assertThat(admins.findByEmail(EMAIL).orElseThrow().getLockedUntil()).isNotNull();
        // Kilitliyken doğru şifre de reddedilir
        HttpResponse<String> locked = client.login(PASSWORD, null, true);
        assertThat(locked.statusCode()).isEqualTo(401);
        assertThat(locked.body()).contains("Invalid credentials");
        assertThat(client.get("/api/admin/auth/me").statusCode()).isEqualTo(401);
    }

    @Test
    void successfulLoginResetsTheFailureCounter() {
        Client client = new Client();
        client.login("wrong-password-1-xx", null, true);
        client.login("wrong-password-2-xx", null, true);
        assertThat(admins.findByEmail(EMAIL).orElseThrow().getFailedAttempts()).isEqualTo(2);

        assertThat(client.login(PASSWORD, null, true).statusCode()).isEqualTo(200);

        assertThat(admins.findByEmail(EMAIL).orElseThrow().getFailedAttempts()).isZero();
    }

    // ---------- 2FA ----------

    @Test
    void twoFactorLoginNeedsAFreshValidCode() {
        byte[] secret = enableTwoFactor();
        long step = Totp.stepAt(Instant.now());
        String usedCode = Totp.code(secret, step, Totp.DIGITS); // kurulumda kullanıldı
        String nextCode = Totp.code(secret, step + 1, Totp.DIGITS);

        Client noCode = new Client();
        assertThat(noCode.login(PASSWORD, null, true).statusCode()).isEqualTo(401);
        assertThat(noCode.get("/api/admin/auth/me").statusCode()).isEqualTo(401);

        Client wrongCode = new Client();
        assertThat(wrongCode.login(PASSWORD, WRONG_CODE, true).statusCode()).isEqualTo(401);

        Client replay = new Client();
        assertThat(replay.login(PASSWORD, usedCode, true).statusCode()).isEqualTo(401);

        Client valid = new Client();
        assertThat(valid.login(PASSWORD, nextCode, true).statusCode()).isEqualTo(200);
        assertThat(valid.get("/api/admin/auth/me").body()).contains("\"twoFactorEnabled\":true");

        Client replayOfNext = new Client();
        assertThat(replayOfNext.login(PASSWORD, nextCode, true).statusCode()).isEqualTo(401);
    }

    @Test
    void validCodeWithWrongPasswordIsRejected() {
        byte[] secret = enableTwoFactor();
        String nextCode = Totp.code(secret, Totp.stepAt(Instant.now()) + 1, Totp.DIGITS);

        Client client = new Client();

        assertThat(client.login("wrong-password-123456", nextCode, true).statusCode()).isEqualTo(401);
    }

    @Test
    void wrongSecondFactorCodesCountTowardsTheLock() {
        enableTwoFactor();
        Client client = new Client();

        for (int i = 0; i < LoginAttemptService.MAX_FAILED_ATTEMPTS; i++) {
            assertThat(client.login(PASSWORD, WRONG_CODE, true).statusCode()).isEqualTo(401);
        }

        assertThat(admins.findByEmail(EMAIL).orElseThrow().getLockedUntil()).isNotNull();
    }

    private byte[] enableTwoFactor() {
        TwoFactorService.Setup setup = twoFactor.beginSetup(EMAIL);
        byte[] secret = Totp.fromBase32(setup.secret());
        twoFactor.enable(EMAIL, Totp.code(secret, Totp.stepAt(Instant.now()), Totp.DIGITS));
        return secret;
    }

    // ---------- Tarayıcı gibi davranan küçük istemci ----------

    private final class Client {

        final CookieManager cookies = new CookieManager(null, CookiePolicy.ACCEPT_ALL);
        final HttpClient http = HttpClient.newBuilder().cookieHandler(cookies).build();
        String csrf;

        Client() {
            Matcher matcher = TOKEN.matcher(get("/api/admin/auth/csrf").body());
            assertThat(matcher.find()).as("csrf token").isTrue();
            this.csrf = matcher.group(1);
        }

        HttpResponse<String> login(String password, String code, boolean withCsrf) {
            return post("/api/admin/auth/login", loginJson(EMAIL, password, code), withCsrf);
        }

        HttpResponse<String> loginAs(String email, String password, String code) {
            return post("/api/admin/auth/login", loginJson(email, password, code), true);
        }

        HttpResponse<String> get(String path) {
            return send("GET", path, null, false);
        }

        HttpResponse<String> post(String path, String json, boolean withCsrf) {
            return send("POST", path, json, withCsrf);
        }

        private HttpResponse<String> send(String method, String path, String json, boolean withCsrf) {
            HttpRequest.Builder builder =
                    HttpRequest.newBuilder(URI.create("http://localhost:" + port + path));
            if (json != null) {
                builder.header("Content-Type", "application/json");
            }
            if (withCsrf) {
                builder.header("X-XSRF-TOKEN", csrf);
            }
            builder.method(method, json == null ? BodyPublishers.noBody() : BodyPublishers.ofString(json));
            try {
                return http.send(builder.build(), BodyHandlers.ofString());
            } catch (IOException e) {
                throw new IllegalStateException(e);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw new IllegalStateException(e);
            }
        }
    }

    private static String loginJson(String email, String password, String code) {
        String codePart = code == null ? "" : ",\"code\":\"" + code + "\"";
        return "{\"email\":\"" + email + "\",\"password\":\"" + password + "\"" + codePart + "}";
    }
}
