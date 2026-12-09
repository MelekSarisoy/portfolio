package dev.meleksarisoy.portfolio.blog;

import dev.meleksarisoy.portfolio.blog.BlogDtos.TagSummary;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;

public final class AdminPostDtos {

    private AdminPostDtos() {
    }

    public record PostRequest(
            @NotBlank @Size(max = 300) String title,
            @Size(max = 200) @Pattern(regexp = "[a-z0-9]+(-[a-z0-9]+)*") String slug,
            @NotBlank @Size(max = 1000) String summary,
            @NotBlank @Size(max = 200_000) String contentMarkdown,
            @Size(max = 500) @Pattern(regexp = "(https://\\S+|/[^/\\s]\\S*)") String coverImageUrl,
            @Pattern(regexp = "[a-z]{2}") String language,
            @NotNull PostStatus status,
            Instant publishedAt,
            @Size(max = 10) List<@NotBlank @Size(max = 50) String> tags) {
    }

    public record AdminPost(
            Long id,
            String slug,
            String title,
            String summary,
            String contentMarkdown,
            String coverImageUrl,
            PostStatus status,
            String visibility,
            Instant publishedAt,
            String language,
            int readingMinutes,
            List<TagSummary> tags,
            Instant createdAt,
            Instant updatedAt) {
    }
}
