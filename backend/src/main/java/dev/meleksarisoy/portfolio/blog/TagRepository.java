package dev.meleksarisoy.portfolio.blog;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TagRepository extends JpaRepository<Tag, Long> {

    Optional<Tag> findBySlug(String slug);

    interface TagCount {
        String getSlug();
        String getName();
        long getPostCount();
    }

    @Query("""
            select t.slug as slug, t.name as name, count(p) as postCount
            from Post p join p.tags t
            where p.status = :status and p.publishedAt <= :now
            group by t.slug, t.name
            order by t.name
            """)
    List<TagCount> findPublicTags(@Param("status") PostStatus status, @Param("now") Instant now);
}
