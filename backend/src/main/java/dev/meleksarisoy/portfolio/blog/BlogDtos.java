package dev.meleksarisoy.portfolio.blog;

import java.time.Instant;
import java.util.List;

public final class BlogDtos {

    private BlogDtos() {
    }

    public record TagSummary(String slug, String name) {
    }

    public record TagWithCount(String slug, String name, long postCount) {
    }

    public record PostSummary(
            String slug,
            String title,
            String summary,
            String coverImageUrl,
            Instant publishedAt,
            String language,
            int readingMinutes,
            List<TagSummary> tags) {
    }

    public record PostDetail(
            String slug,
            String title,
            String summary,
            String contentMarkdown,
            String coverImageUrl,
            Instant publishedAt,
            String language,
            int readingMinutes,
            List<TagSummary> tags) {
    }
}
