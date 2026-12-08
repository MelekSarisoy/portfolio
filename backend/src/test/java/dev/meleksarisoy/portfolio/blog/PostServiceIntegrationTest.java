package dev.meleksarisoy.portfolio.blog;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.meleksarisoy.portfolio.blog.BlogDtos.PostSummary;
import dev.meleksarisoy.portfolio.common.ResourceNotFoundException;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@Transactional
class PostServiceIntegrationTest {

    @Autowired PostService postService;
    @Autowired PostRepository postRepository;
    @Autowired TagRepository tagRepository;

    @BeforeEach
    void setUp() {
        Tag tag = tagRepository.save(new Tag("test-tag", "Test Tag"));
        save("t-published", PostStatus.PUBLISHED, Instant.now().minus(1, ChronoUnit.DAYS), tag);
        save("t-draft", PostStatus.DRAFT, null, tag);
        save("t-future", PostStatus.PUBLISHED, Instant.now().plus(7, ChronoUnit.DAYS), tag);
    }

    @Test
    void listShowsOnlyPublishedPostsWhoseDateHasArrived() {
        var result = postService.listPublic("test-tag", 0, 50);

        assertThat(result.items()).extracting(PostSummary::slug)
                .containsExactly("t-published");
    }

    @Test
    void publishedPostCanBeFetchedBySlug() {
        assertThat(postService.getPublic("t-published").title()).isEqualTo("Title t-published");
    }

    @Test
    void draftAndFuturePostsAreNotFound() {
        assertThatThrownBy(() -> postService.getPublic("t-draft"))
                .isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> postService.getPublic("t-future"))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void tagCountsIgnoreHiddenPosts() {
        var tags = postService.listPublicTags();

        assertThat(tags).filteredOn(t -> t.slug().equals("test-tag"))
                .singleElement()
                .satisfies(t -> assertThat(t.postCount()).isEqualTo(1));
    }

    private void save(String slug, PostStatus status, Instant publishedAt, Tag tag) {
        Post post = new Post(slug, "Title " + slug, "Summary", "# Content");
        post.setStatus(status);
        post.setPublishedAt(publishedAt);
        post.addTag(tag);
        postRepository.save(post);
    }
}
