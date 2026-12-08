package dev.meleksarisoy.portfolio.project;

import dev.meleksarisoy.portfolio.common.ResourceNotFoundException;
import dev.meleksarisoy.portfolio.project.ProjectDtos.ProjectDetail;
import dev.meleksarisoy.portfolio.project.ProjectDtos.ProjectSummary;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProjectService {

    private final ProjectRepository projects;

    public ProjectService(ProjectRepository projects) {
        this.projects = projects;
    }

    @Transactional(readOnly = true)
    public List<ProjectSummary> listPublic(boolean featuredOnly) {
        List<Project> result = featuredOnly
                ? projects.findByPublishedTrueAndFeaturedTrueOrderBySortOrderAscIdAsc()
                : projects.findByPublishedTrueOrderBySortOrderAscIdAsc();
        return result.stream().map(this::toSummary).toList();
    }

    @Transactional(readOnly = true)
    public ProjectDetail getPublic(String slug) {
        return projects.findBySlugAndPublishedTrue(slug)
                .map(this::toDetail)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found"));
    }

    private ProjectSummary toSummary(Project p) {
        return new ProjectSummary(
                p.getSlug(), p.getTitle(), p.getSummary(), p.getCoverImageUrl(),
                p.getGithubUrl(), p.getDemoUrl(), p.isFeatured(),
                List.copyOf(p.getTechnologies()));
    }

    private ProjectDetail toDetail(Project p) {
        return new ProjectDetail(
                p.getSlug(), p.getTitle(), p.getSummary(), p.getDescriptionMarkdown(),
                p.getCoverImageUrl(), p.getGithubUrl(), p.getDemoUrl(), p.isFeatured(),
                List.copyOf(p.getTechnologies()));
    }
}
