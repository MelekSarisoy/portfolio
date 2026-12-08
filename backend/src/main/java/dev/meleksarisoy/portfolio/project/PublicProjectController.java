package dev.meleksarisoy.portfolio.project;

import dev.meleksarisoy.portfolio.project.ProjectDtos.ProjectDetail;
import dev.meleksarisoy.portfolio.project.ProjectDtos.ProjectSummary;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/public/projects")
public class PublicProjectController {

    private final ProjectService projectService;

    public PublicProjectController(ProjectService projectService) {
        this.projectService = projectService;
    }

    @GetMapping
    public List<ProjectSummary> projects(@RequestParam(defaultValue = "false") boolean featured) {
        return projectService.listPublic(featured);
    }

    @GetMapping("/{slug}")
    public ProjectDetail project(@PathVariable String slug) {
        return projectService.getPublic(slug);
    }
}
