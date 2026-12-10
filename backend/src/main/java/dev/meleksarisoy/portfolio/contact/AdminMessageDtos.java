package dev.meleksarisoy.portfolio.contact;

import jakarta.validation.constraints.NotNull;
import java.time.Instant;

public final class AdminMessageDtos {

    private AdminMessageDtos() {
    }

    public record AdminMessage(
            Long id, String name, String email, String body, MessageStatus status, Instant createdAt) {
    }

    public record StatusRequest(@NotNull MessageStatus status) {
    }

    public record UnreadCount(long count) {
    }
}
