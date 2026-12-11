package dev.meleksarisoy.portfolio.media;

import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface MediaRepository extends JpaRepository<MediaFile, Long> {

    Optional<MediaFile> findByStoredNameAndKind(String storedName, MediaKind kind);

    Optional<MediaFile> findFirstByKindAndActiveTrue(MediaKind kind);

    Page<MediaFile> findByKind(MediaKind kind, Pageable pageable);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("update MediaFile m set m.active = false where m.kind = :kind and m.active = true")
    int deactivateAll(@Param("kind") MediaKind kind);
}
