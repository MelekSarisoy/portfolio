package dev.meleksarisoy.portfolio.auth;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class AuthDtos {

    private AuthDtos() {
    }

    public record LoginRequest(
            @NotBlank @Size(max = 254) String email,
            @NotBlank @Size(max = 200) String password) {
    }

    public record AdminInfo(String email) {
    }

    public record CsrfResponse(String headerName, String token) {
    }
}
