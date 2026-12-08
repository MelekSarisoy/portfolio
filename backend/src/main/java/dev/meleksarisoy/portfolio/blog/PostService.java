package dev.meleksarisoy.portfolio.blog;

import dev.meleksarisoy.portfolio.blog.BlogDtos.PostDetail;
import dev.meleksarisoy.portfolio.blog.BlogDtos.PostSummary;
import dev.meleksarisoy.portfolio.blog.BlogDtos.TagSummary;
import dev.meleksarisoy.portfolio.blog.BlogDtos.TagWithCount;
import dev.meleksarisoy.portfolio.common.PageResponse;
import dev.meleksarisoy.portfolio.common.ResourceNotFoundException;
import java.time.Clock;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PostService {

    static final int MAX_PAGE_SIZE = 50;

    private final PostRepository posts;
    private final TagRepository tags;
    private final Clock clock;

    public PostService(PostRepository posts, TagRepository tags, Clock clock) {
        this.posts = posts;
        this.tags = tags;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public PageResponse<PostSummary> listPublic(String tagSlug, int page, int size) {
        Instant now = clock.instant();
        Pageable pageable = PageRequest.of(
                Math.max(page, 0),
                Math.min(Math.max(size, 1), MAX_PAGE_SIZE),
                Sort.by(Sort.Direction.DESC, "publishedAt"));

        Page<Post> result = (tagSlug == null || tagSlug.isBlank())
                ? posts.findByStatusAndPublishedAtLessThanEqual(
                        PostStatus.PUBLISHED, now, pageable)
                : posts.findByStatusAndPublishedAtLessThanEqualAndTags_Slug(
                        PostStatus.PUBLISHED, now, tagSlug, pageable);

        return PageResponse.from(result.map(this::toSummary));
    }

    @Transactional(readOnly = true)
    public PostDetail getPublic(String slug) {
        return posts
                .findBySlugAndStatusAndPublishedAtLessThanEqual(
                        slug, PostStatus.PUBLISHED, clock.instant())
                .map(this::toDetail)
                .orElseThrow(() -> new ResourceNotFoundException("Post not found"));
    }

    @Transactional(readOnly = true)
    public List<TagWithCount> listPublicTags() {
        return tags.findPublicTags(PostStatus.PUBLISHED, clock.instant()).stream()
                .map(t -> new TagWithCount(t.getSlug(), t.getName(), t.getPostCount()))
                .toList();
    }

    private PostSummary toSummary(Post p) {
        return new PostSummary(
                p.getSlug(), p.getTitle(), p.getSummary(), p.getCoverImageUrl(),
                p.getPublishedAt(), p.getLanguage(), p.getReadingMinutes(), toTags(p));
    }

    private PostDetail toDetail(Post p) {
        return new PostDetail(
                p.getSlug(), p.getTitle(), p.getSummary(), p.getContentMarkdown(),
                p.getCoverImageUrl(), p.getPublishedAt(), p.getLanguage(),
                p.getReadingMinutes(), toTags(p));
    }

    private List<TagSummary> toTags(Post p) {
        return p.getTags().stream()
                .sorted(Comparator.comparing(Tag::getName))
                .map(t -> new TagSummary(t.getSlug(), t.getName()))
                .toList();
    }
}
