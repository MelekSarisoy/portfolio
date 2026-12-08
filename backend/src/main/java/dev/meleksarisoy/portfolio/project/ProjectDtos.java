package dev.meleksarisoy.portfolio.project;

import java.util.List;

public final class ProjectDtos {

    private ProjectDtos() {
    }

    public record ProjectSummary(
            String slug,
            String title,
            String summary,
            String coverImageUrl,
            String githubUrl,
            String demoUrl,
            boolean featured,
            List<String> technologies) {
    }

    public record ProjectDetail(
            String slug,
            String title,
            String summary,
            String descriptionMarkdown,
            String coverImageUrl,
            String githubUrl,
            String demoUrl,
            boolean featured,
            List<String> technologies) {
    }
}
