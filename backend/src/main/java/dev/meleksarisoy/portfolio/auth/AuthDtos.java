package dev.meleksarisoy.portfolio.auth;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class AuthDtos {

    private AuthDtos() {
    }

    public record LoginRequest(
            @NotBlank @Size(max = 254) String email,
            @NotBlank @Size(max = 200) String password,
            @Size(max = 10) String code) {
    }

    public record AdminInfo(String email, boolean twoFactorEnabled) {
    }

    public record CsrfResponse(String headerName, String token) {
    }

    public record CodeRequest(@NotBlank @Pattern(regexp = "\\d{6}") String code) {
    }

    public record TwoFactorSetupResponse(String secret, String otpauthUri) {
    }
}
