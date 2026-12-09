package dev.meleksarisoy.portfolio.auth;

import dev.meleksarisoy.portfolio.auth.AuthDtos.CodeRequest;
import dev.meleksarisoy.portfolio.auth.AuthDtos.TwoFactorSetupResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/auth/2fa")
public class TwoFactorController {

    private final TwoFactorService twoFactor;

    public TwoFactorController(TwoFactorService twoFactor) {
        this.twoFactor = twoFactor;
    }

    @PostMapping("/setup")
    public TwoFactorSetupResponse setup(Authentication authentication) {
        TwoFactorService.Setup setup = twoFactor.beginSetup(authentication.getName());
        return new TwoFactorSetupResponse(setup.secret(), setup.otpauthUri());
    }

    @PostMapping("/enable")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void enable(Authentication authentication, @Valid @RequestBody CodeRequest body) {
        twoFactor.enable(authentication.getName(), body.code());
    }
}
