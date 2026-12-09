package dev.meleksarisoy.portfolio.blog;

import dev.meleksarisoy.portfolio.blog.AdminPostDtos.AdminPost;
import dev.meleksarisoy.portfolio.blog.AdminPostDtos.PostRequest;
import dev.meleksarisoy.portfolio.blog.BlogDtos.TagSummary;
import dev.meleksarisoy.portfolio.common.PageResponse;
import dev.meleksarisoy.portfolio.common.ResourceNotFoundException;
import dev.meleksarisoy.portfolio.common.Slugs;
import java.time.Clock;
import java.time.Instant;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AdminPostService {

    static final int MAX_PAGE_SIZE = 50;
    static final int WORDS_PER_MINUTE = 200;
    static final int MAX_POST_SLUG = 120;
    static final int MAX_TAG_SLUG = 100;

    private final PostRepository posts;
    private final TagRepository tags;
    private final Clock clock;

    public AdminPostService(PostRepository posts, TagRepository tags, Clock clock) {
        this.posts = posts;
        this.tags = tags;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminPost> list(PostStatus status, int page, int size) {
        Pageable pageable = PageRequest.of(
                Math.max(page, 0),
                Math.min(Math.max(size, 1), MAX_PAGE_SIZE),
                Sort.by(Sort.Direction.DESC, "createdAt").and(Sort.by(Sort.Direction.DESC, "id")));
        Page<Post> result = status == null ? posts.findAll(pageable) : posts.findByStatus(status, pageable);
        return PageResponse.from(result.map(this::toDto));
    }

    @Transactional(readOnly = true)
    public AdminPost get(Long id) {
        return toDto(find(id));
    }

    @Transactional
    public AdminPost create(PostRequest request) {
        Post post = new Post(
                resolveNewSlug(request),
                request.title().strip(),
                request.summary().strip(),
                request.contentMarkdown());
        apply(post, request, null);
        return toDto(save(post));
    }

    @Transactional
    public AdminPost update(Long id, PostRequest request) {
        Post post = find(id);
        String requestedSlug = request.slug();
        if (requestedSlug != null && !requestedSlug.equals(post.getSlug())) {
            if (posts.existsBySlugAndIdNot(requestedSlug, id)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Slug already in use");
            }
            post.setSlug(requestedSlug);
        }
        apply(post, request, post.getPublishedAt());
        return toDto(save(post));
    }

    @Transactional
    public void delete(Long id) {
        posts.delete(find(id));
    }

    // ---------- yardımcılar ----------

    private Post find(Long id) {
        return posts.findById(id).orElseThrow(() -> new ResourceNotFoundException("Post not found"));
    }

    private Post save(Post post) {
        try {
            return posts.saveAndFlush(post);
        } catch (DataIntegrityViolationException e) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Slug already in use");
        }
    }

    private String resolveNewSlug(PostRequest request) {
        if (request.slug() != null) {
            if (posts.existsBySlug(request.slug())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Slug already in use");
            }
            return request.slug();
        }
        String base = Slugs.slugify(request.title(), MAX_POST_SLUG);
        if (base.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Title cannot be turned into a slug; provide one");
        }
        String candidate = base;
        for (int i = 2; posts.existsBySlug(candidate); i++) {
            candidate = base + "-" + i;
        }
        return candidate;
    }

    private void apply(Post post, PostRequest request, Instant existingPublishedAt) {
        post.setTitle(request.title().strip());
        post.setSummary(request.summary().strip());
        post.setContentMarkdown(request.contentMarkdown());
        post.setCoverImageUrl(request.coverImageUrl());
        post.setLanguage(request.language() == null ? "tr" : request.language());
        post.setReadingMinutes(readingMinutes(request.contentMarkdown()));
        post.setStatus(request.status());
        post.setPublishedAt(resolvePublishedAt(request, existingPublishedAt));
        post.replaceTags(resolveTags(request.tags()));
    }

    private Instant resolvePublishedAt(PostRequest request, Instant existing) {
        if (request.status() == PostStatus.DRAFT) {
            return null;
        }
        if (request.publishedAt() != null) {
            return request.publishedAt();
        }
        return existing != null ? existing : clock.instant();
    }

    static int readingMinutes(String content) {
        String trimmed = content.strip();
        int words = trimmed.isEmpty() ? 0 : trimmed.split("\\s+").length;
        return Math.max(1, (int) Math.ceil(words / (double) WORDS_PER_MINUTE));
    }

    private Set<Tag> resolveTags(List<String> names) {
        Map<String, Tag> resolved = new LinkedHashMap<>();
        if (names != null) {
            for (String raw : names) {
                String name = raw.strip();
                String slug = Slugs.slugify(name, MAX_TAG_SLUG);
                if (slug.isEmpty()) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid tag name");
                }
                if (!resolved.containsKey(slug)) {
                    resolved.put(slug, tags.findBySlug(slug).orElseGet(() -> tags.save(new Tag(slug, name))));
                }
            }
        }
        return new LinkedHashSet<>(resolved.values());
    }

    private AdminPost toDto(Post p) {
        return new AdminPost(
                p.getId(), p.getSlug(), p.getTitle(), p.getSummary(), p.getContentMarkdown(),
                p.getCoverImageUrl(), p.getStatus(), visibility(p), p.getPublishedAt(),
                p.getLanguage(), p.getReadingMinutes(), toTags(p), p.getCreatedAt(), p.getUpdatedAt());
    }

    private String visibility(Post p) {
        if (p.getStatus() == PostStatus.DRAFT) {
            return "DRAFT";
        }
        return p.getPublishedAt().isAfter(clock.instant()) ? "SCHEDULED" : "LIVE";
    }

    private List<TagSummary> toTags(Post p) {
        return p.getTags().stream()
                .sorted(Comparator.comparing(Tag::getName))
                .map(t -> new TagSummary(t.getSlug(), t.getName()))
                .toList();
    }
}
