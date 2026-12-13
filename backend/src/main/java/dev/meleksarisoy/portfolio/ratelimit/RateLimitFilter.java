package dev.meleksarisoy.portfolio.ratelimit;

import dev.meleksarisoy.portfolio.ratelimit.SlidingWindowRateLimiter.Decision;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.util.Collections;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/** İletişim formu ve admin girişi için hız sınırı. Spring Security'den ÖNCE çalışır. */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 10)
public class RateLimitFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(RateLimitFilter.class);

    static final String CONTACT_PATH = "/api/public/contact";
    static final String LOGIN_PATH = "/api/admin/auth/login";
    private static final int MAX_TRACKED_CLIENTS = 50_000;
    private static final Decision ALLOWED = new Decision(true, 0);

    private final boolean enabled;
    private final boolean trustForwardedFor;
    private final SlidingWindowRateLimiter contactPerClient;
    private final SlidingWindowRateLimiter contactGlobal;
    private final SlidingWindowRateLimiter loginPerClient;

    public RateLimitFilter(
            Clock clock,
            @Value("${app.rate-limit.enabled:true}") boolean enabled,
            @Value("${app.rate-limit.trust-forwarded-for:false}") boolean trustForwardedFor,
            @Value("${app.rate-limit.contact-per-ip:5}") int contactPerIp,
            @Value("${app.rate-limit.contact-window-minutes:60}") int contactWindowMinutes,
            @Value("${app.rate-limit.contact-global:50}") int contactGlobal,
            @Value("${app.rate-limit.login-per-ip:10}") int loginPerIp,
            @Value("${app.rate-limit.login-window-minutes:15}") int loginWindowMinutes) {
        this.enabled = enabled;
        this.trustForwardedFor = trustForwardedFor;
        Duration contactWindow = Duration.ofMinutes(contactWindowMinutes);
        this.contactPerClient = new SlidingWindowRateLimiter(contactPerIp, contactWindow, MAX_TRACKED_CLIENTS, clock);
        this.contactGlobal = new SlidingWindowRateLimiter(contactGlobal, contactWindow, 1, clock);
        this.loginPerClient = new SlidingWindowRateLimiter(
                loginPerIp, Duration.ofMinutes(loginWindowMinutes), MAX_TRACKED_CLIENTS, clock);
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        if (enabled && "POST".equalsIgnoreCase(request.getMethod())) {
            Decision decision = decide(request);
            if (!decision.allowed()) {
                reject(request.getServletPath(), response, decision.retryAfterSeconds());
                return;
            }
        }
        chain.doFilter(request, response);
    }

    private Decision decide(HttpServletRequest request) {
        // Kodu çözülmüş yol: "/api/public/%63ontact" gibi biçimlerle atlatılamaz.
        String path = request.getServletPath();
        if (CONTACT_PATH.equals(path)) {
            Decision perClient = contactPerClient.tryAcquire(clientIp(request));
            return perClient.allowed() ? contactGlobal.tryAcquire("all") : perClient;
        }
        if (LOGIN_PATH.equals(path)) {
            return loginPerClient.tryAcquire(clientIp(request));
        }
        return ALLOWED;
    }

    private String clientIp(HttpServletRequest request) {
        String forwarded = trustForwardedFor
                ? String.join(",", Collections.list(request.getHeaders("X-Forwarded-For")))
                : null;
        return ClientIp.resolve(request.getRemoteAddr(), forwarded, trustForwardedFor);
    }

    private static void reject(String path, HttpServletResponse response, long retryAfterSeconds) throws IOException {
        log.warn("Hız sınırı aşıldı: {}", path); // adres bilinçli olarak loglanmıyor
        response.setStatus(429);
        response.setHeader("Retry-After", String.valueOf(retryAfterSeconds));
        response.setContentType("application/problem+json");
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.getWriter().write(
                "{\"type\":\"about:blank\",\"title\":\"Too Many Requests\",\"status\":429,"
                        + "\"detail\":\"Too many requests. Please try again later.\"}");
    }
}
