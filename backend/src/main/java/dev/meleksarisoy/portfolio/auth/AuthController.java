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

    public AuthController(
            AuthenticationManager authenticationManager,
            SecurityContextRepository securityContextRepository) {
        this.authenticationManager = authenticationManager;
        this.securityContextRepository = securityContextRepository;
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
        try {
            Authentication authentication = authenticationManager.authenticate(
                    UsernamePasswordAuthenticationToken.unauthenticated(
                            body.email().strip().toLowerCase(Locale.ROOT), body.password()));

            // Oturum sabitleme saldırısına karşı: girişte oturum kimliğini yenile
            request.getSession(true);
            request.changeSessionId();

            SecurityContext context = contextStrategy.createEmptyContext();
            context.setAuthentication(authentication);
            contextStrategy.setContext(context);
            securityContextRepository.saveContext(context, request, response);

            return ResponseEntity.ok(new AdminInfo(authentication.getName()));
        } catch (AuthenticationException ex) {
            // E-posta mı şifre mi yanlış, bilerek söylemiyoruz
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(ProblemDetail.forStatusAndDetail(
                            HttpStatus.UNAUTHORIZED, "Invalid credentials"));
        }
    }

    @GetMapping("/me")
    public AdminInfo me(Authentication authentication) {
        return new AdminInfo(authentication.getName());
    }
}
