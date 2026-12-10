package dev.meleksarisoy.portfolio.project;

import dev.meleksarisoy.portfolio.common.ResourceNotFoundException;
import dev.meleksarisoy.portfolio.common.Slugs;
import dev.meleksarisoy.portfolio.project.AdminProjectDtos.AdminProject;
import dev.meleksarisoy.portfolio.project.AdminProjectDtos.ProjectRequest;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AdminProjectService {

    static final int MAX_SLUG = 120;

    private final ProjectRepository projects;

    public AdminProjectService(ProjectRepository projects) {
        this.projects = projects;
    }

    @Transactional(readOnly = true)
    public List<AdminProject> list() {
        return projects.findAll(Sort.by(Sort.Order.asc("sortOrder"), Sort.Order.asc("id")))
                .stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public AdminProject get(Long id) {
        return toDto(find(id));
    }

    @Transactional
    public AdminProject create(ProjectRequest request) {
        Project project = new Project(
                resolveNewSlug(request),
                request.title().strip(),
                request.summary().strip(),
                request.descriptionMarkdown());
        apply(project, request);
        return toDto(save(project));
    }

    @Transactional
    public AdminProject update(Long id, ProjectRequest request) {
        Project project = find(id);
        String requestedSlug = request.slug();
        if (requestedSlug != null && !requestedSlug.equals(project.getSlug())) {
            if (projects.existsBySlugAndIdNot(requestedSlug, id)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Slug already in use");
            }
            project.setSlug(requestedSlug);
        }
        apply(project, request);
        return toDto(save(project));
    }

    @Transactional
    public void delete(Long id) {
        projects.delete(find(id));
    }

    // ---------- yardımcılar ----------

    private Project find(Long id) {
        return projects.findById(id).orElseThrow(() -> new ResourceNotFoundException("Project not found"));
    }

    private Project save(Project project) {
        try {
            return projects.saveAndFlush(project);
        } catch (DataIntegrityViolationException e) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Slug already in use");
        }
    }

    private String resolveNewSlug(ProjectRequest request) {
        if (request.slug() != null) {
            if (projects.existsBySlug(request.slug())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Slug already in use");
            }
            return request.slug();
        }
        String base = Slugs.slugify(request.title(), MAX_SLUG);
        if (base.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Title cannot be turned into a slug; provide one");
        }
        String candidate = base;
        for (int i = 2; projects.existsBySlug(candidate); i++) {
            candidate = base + "-" + i;
        }
        return candidate;
    }

    private void apply(Project project, ProjectRequest request) {
        project.setTitle(request.title().strip());
        project.setSummary(request.summary().strip());
        project.setDescriptionMarkdown(request.descriptionMarkdown());
        project.setCoverImageUrl(request.coverImageUrl());
        project.setGithubUrl(request.githubUrl());
        project.setDemoUrl(request.demoUrl());
        project.setFeatured(request.featured());
        project.setSortOrder(request.sortOrder());
        project.setPublished(request.published());
        project.replaceTechnologies(distinctTechnologies(request.technologies()));
    }

    /** Büyük/küçük harf farkını yok sayarak tekilleştirir, ilk yazımı ve sırayı korur. */
    private static List<String> distinctTechnologies(List<String> names) {
        Map<String, String> unique = new LinkedHashMap<>();
        if (names != null) {
            for (String raw : names) {
                String name = raw.strip();
                unique.putIfAbsent(name.toLowerCase(Locale.ROOT), name);
            }
        }
        return List.copyOf(unique.values());
    }

    private AdminProject toDto(Project p) {
        return new AdminProject(
                p.getId(), p.getSlug(), p.getTitle(), p.getSummary(), p.getDescriptionMarkdown(),
                p.getCoverImageUrl(), p.getGithubUrl(), p.getDemoUrl(), p.isFeatured(),
                p.getSortOrder(), p.isPublished(), List.copyOf(p.getTechnologies()),
                p.getCreatedAt(), p.getUpdatedAt());
    }
}
