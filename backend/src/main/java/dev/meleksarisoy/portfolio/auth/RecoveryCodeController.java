package dev.meleksarisoy.portfolio.auth;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/admin/auth/recovery-codes")
public class RecoveryCodeController {

    public record StatusResponse(boolean twoFactorEnabled, int remaining) {
    }

    public record CodesResponse(List<String> codes) {
    }

    public record PasswordRequest(@NotBlank @Size(max = 200) String password) {
    }

    private final RecoveryCodeService codes;
    private final AuthenticationManager authenticationManager;
    private final LoginAttemptService loginAttempts;

    public RecoveryCodeController(
            RecoveryCodeService codes, AuthenticationManager authenticationManager, LoginAttemptService loginAttempts) {
        this.codes = codes;
        this.authenticationManager = authenticationManager;
        this.loginAttempts = loginAttempts;
    }

    @GetMapping
    public StatusResponse status(Authentication authentication) {
        String email = authentication.getName();
        return new StatusResponse(codes.twoFactorEnabled(email), codes.remaining(email));
    }

    /** Yeni kodlar üretir (eskileri geçersiz kılar). Giriş yapmış olsa bile mevcut şifreyi yeniden ister. */
    @PostMapping
    public CodesResponse generate(Authentication authentication, @Valid @RequestBody PasswordRequest body) {
        String email = authentication.getName();
        try {
            authenticationManager.authenticate(UsernamePasswordAuthenticationToken.unauthenticated(email, body.password()));
        } catch (LockedException e) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Too many attempts");
        } catch (AuthenticationException e) {
            loginAttempts.recordFailure(email);
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Incorrect password");
        }
        return new CodesResponse(codes.regenerate(email));
    }
}
