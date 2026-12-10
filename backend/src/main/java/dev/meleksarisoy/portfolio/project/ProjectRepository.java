package dev.meleksarisoy.portfolio.project;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProjectRepository extends JpaRepository<Project, Long> {

    List<Project> findByPublishedTrueOrderBySortOrderAscIdAsc();

    List<Project> findByPublishedTrueAndFeaturedTrueOrderBySortOrderAscIdAsc();

    Optional<Project> findBySlugAndPublishedTrue(String slug);

    // Yönetici tarafı
    boolean existsBySlug(String slug);

    boolean existsBySlugAndIdNot(String slug, Long id);
}
