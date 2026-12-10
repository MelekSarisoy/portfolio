package dev.meleksarisoy.portfolio.project;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;

public final class AdminProjectDtos {

    private AdminProjectDtos() {
    }

    public record ProjectRequest(
            @NotBlank @Size(max = 300) String title,
            @Size(max = 200) @Pattern(regexp = "[a-z0-9]+(-[a-z0-9]+)*") String slug,
            @NotBlank @Size(max = 1000) String summary,
            @NotBlank @Size(max = 100_000) String descriptionMarkdown,
            @Size(max = 500) @Pattern(regexp = "(https://\\S+|/[^/\\s]\\S*)") String coverImageUrl,
            @Size(max = 500) @Pattern(regexp = "https://\\S+") String githubUrl,
            @Size(max = 500) @Pattern(regexp = "https://\\S+") String demoUrl,
            boolean featured,
            @Min(0) @Max(10_000) int sortOrder,
            boolean published,
            @Size(max = 15) List<@NotBlank @Size(max = 50) String> technologies) {
    }

    public record AdminProject(
            Long id,
            String slug,
            String title,
            String summary,
            String descriptionMarkdown,
            String coverImageUrl,
            String githubUrl,
            String demoUrl,
            boolean featured,
            int sortOrder,
            boolean published,
            List<String> technologies,
            Instant createdAt,
            Instant updatedAt) {
    }
}
