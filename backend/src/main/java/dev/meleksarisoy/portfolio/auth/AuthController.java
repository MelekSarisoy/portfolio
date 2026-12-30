package dev.meleksarisoy.portfolio.auth;

import dev.meleksarisoy.portfolio.auth.AuthDtos.AdminInfo;
import dev.meleksarisoy.portfolio.auth.AuthDtos.CsrfResponse;
import dev.meleksarisoy.portfolio.auth.AuthDtos.LoginRequest;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import java.util.Locale;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.context.SecurityContextHolderStrategy;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/auth")
public class AuthController {

    private final SecurityContextHolderStrategy contextStrategy =
            SecurityContextHolder.getContextHolderStrategy();

    private final AuthenticationManager authenticationManager;
    private final SecurityContextRepository securityContextRepository;
    private final LoginAttemptService loginAttempts;
    private final TwoFactorService twoFactor;
    private final RecoveryCodeService recoveryCodes;

    public AuthController(
            AuthenticationManager authenticationManager,
            SecurityContextRepository securityContextRepository,
            LoginAttemptService loginAttempts,
            TwoFactorService twoFactor,
            RecoveryCodeService recoveryCodes) {
        this.authenticationManager = authenticationManager;
        this.securityContextRepository = securityContextRepository;
        this.loginAttempts = loginAttempts;
        this.twoFactor = twoFactor;
        this.recoveryCodes = recoveryCodes;
    }

    /** Frontend'in ilk önce çağırıp CSRF token'ı alması için. */
    @GetMapping("/csrf")
    public CsrfResponse csrf(CsrfToken token) {
        return new CsrfResponse(token.getHeaderName(), token.getToken());
    }

    @PostMapping("/login")
    public ResponseEntity<Object> login(
            @Valid @RequestBody LoginRequest body,
            HttpServletRequest request,
            HttpServletResponse response) {
        String email = body.email().strip().toLowerCase(Locale.ROOT);
        try {
            Authentication authentication = authenticationManager.authenticate(
                    UsernamePasswordAuthenticationToken.unauthenticated(email, body.password()));

            // Şifre doğru. 2FA açıksa kod da doğru ve kullanılmamış olmalı.
            if (!twoFactor.checkSecondFactor(authentication.getName(), body.code())
                    && !recoveryCodes.consume(authentication.getName(), body.code())) {
                loginAttempts.recordFailure(email);
                return unauthorized();
            }

            loginAttempts.recordSuccess(authentication.getName());

            // Oturum sabitleme saldırısına karşı: girişte oturum kimliğini yenile
            request.getSession(true);
            request.changeSessionId();

            SecurityContext context = contextStrategy.createEmptyContext();
            context.setAuthentication(authentication);
            contextStrategy.setContext(context);
            securityContextRepository.saveContext(context, request, response);

            return ResponseEntity.ok(adminInfo(authentication.getName()));
        } catch (BadCredentialsException ex) {
            // Yanlış şifre (ya da var olmayan e-posta): sayaç artar
            loginAttempts.recordFailure(email);
            return unauthorized();
        } catch (AuthenticationException ex) {
            // Kilitli hesap dahil diğer hatalar: sayaç artmaz, kilit uzamaz
            return unauthorized();
        }
    }

    @GetMapping("/me")
    public AdminInfo me(Authentication authentication) {
        return adminInfo(authentication.getName());
    }

    private AdminInfo adminInfo(String email) {
        return new AdminInfo(email, twoFactor.isEnabled(email));
    }

    /** Hangi sebeple reddedildiğini bilerek söylemiyoruz. */
    private static ResponseEntity<Object> unauthorized() {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(ProblemDetail.forStatusAndDetail(HttpStatus.UNAUTHORIZED, "Invalid credentials"));
    }
}
