package dev.meleksarisoy.portfolio.media;

import java.time.Instant;

public final class MediaDtos {

    private MediaDtos() {
    }

    /** url: görsellerde herkese açık adres, yalnızca aktif CV'de /api/public/cv, diğerlerinde null. */
    public record MediaView(
            Long id, MediaKind kind, String url, String contentType, long sizeBytes, boolean active,
            Instant createdAt) {
    }
}
