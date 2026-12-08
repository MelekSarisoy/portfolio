package dev.meleksarisoy.portfolio.project;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.meleksarisoy.portfolio.common.ResourceNotFoundException;
import dev.meleksarisoy.portfolio.project.ProjectDtos.ProjectSummary;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@Transactional
class ProjectServiceIntegrationTest {

    @Autowired ProjectService projectService;
    @Autowired ProjectRepository projectRepository;

    @BeforeEach
    void setUp() {
        save("t-shown", true, false, 2);
        save("t-first", true, true, 1);
        save("t-hidden", false, true, 0);
    }

    @Test
    void listShowsOnlyPublishedProjectsInSortOrder() {
        assertThat(projectService.listPublic(false))
                .extracting(ProjectSummary::slug)
                .filteredOn(slug -> slug.startsWith("t-"))
                .containsExactly("t-first", "t-shown");
    }

    @Test
    void featuredFilterReturnsOnlyFeaturedPublishedProjects() {
        assertThat(projectService.listPublic(true))
                .extracting(ProjectSummary::slug)
                .filteredOn(slug -> slug.startsWith("t-"))
                .containsExactly("t-first");
    }

    @Test
    void technologiesKeepTheirOrder() {
        assertThat(projectService.getPublic("t-first").technologies())
                .containsExactly("Java", "Docker");
    }

    @Test
    void unpublishedProjectIsNotFound() {
        assertThatThrownBy(() -> projectService.getPublic("t-hidden"))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    private void save(String slug, boolean published, boolean featured, int order) {
        Project project = new Project(slug, "Title " + slug, "Summary", "# Description");
        project.setPublished(published);
        project.setFeatured(featured);
        project.setSortOrder(order);
        project.addTechnology("Java");
        project.addTechnology("Docker");
        projectRepository.save(project);
    }
}
