package dev.meleksarisoy.portfolio.blog;

import java.time.Instant;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PostRepository extends JpaRepository<Post, Long> {

    Page<Post> findByStatusAndPublishedAtLessThanEqual(
            PostStatus status, Instant now, Pageable pageable);

    Page<Post> findByStatusAndPublishedAtLessThanEqualAndTags_Slug(
            PostStatus status, Instant now, String tagSlug, Pageable pageable);

    Optional<Post> findBySlugAndStatusAndPublishedAtLessThanEqual(
            String slug, PostStatus status, Instant now);

    // Yönetici tarafı
    Page<Post> findByStatus(PostStatus status, Pageable pageable);

    boolean existsBySlug(String slug);

    boolean existsBySlugAndIdNot(String slug, Long id);
}
