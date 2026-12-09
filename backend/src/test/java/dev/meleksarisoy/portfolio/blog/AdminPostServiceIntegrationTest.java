package dev.meleksarisoy.portfolio.blog;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.meleksarisoy.portfolio.blog.AdminPostDtos.AdminPost;
import dev.meleksarisoy.portfolio.blog.AdminPostDtos.PostRequest;
import dev.meleksarisoy.portfolio.blog.BlogDtos.TagSummary;
import dev.meleksarisoy.portfolio.common.ResourceNotFoundException;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@SpringBootTest
@Transactional
class AdminPostServiceIntegrationTest {

    @Autowired AdminPostService admin;
    @Autowired PostService postService;
    @Autowired TagRepository tagRepository;

    @Test
    void createGeneratesASlugFromATurkishTitle() {
        AdminPost post = admin.create(request("T Admin Yazı Çalışması", PostStatus.DRAFT, null));

        assertThat(post.slug()).isEqualTo("t-admin-yazi-calismasi");
        assertThat(post.id()).isNotNull();
        assertThat(post.language()).isEqualTo("tr");
    }

    @Test
    void duplicateGeneratedSlugGetsASuffix() {
        AdminPost first = admin.create(request("T Aynı Başlık", PostStatus.DRAFT, null));
        AdminPost second = admin.create(request("T Aynı Başlık", PostStatus.DRAFT, null));

        assertThat(first.slug()).isEqualTo("t-ayni-baslik");
        assertThat(second.slug()).isEqualTo("t-ayni-baslik-2");
    }

    @Test
    void explicitDuplicateSlugIsRejected() {
        admin.create(withSlug("t-sabit-slug", "T Sabit Bir"));

        assertThatThrownBy(() -> admin.create(withSlug("t-sabit-slug", "T Sabit İki")))
                .satisfies(e -> assertStatus(e, 409));
    }

    @Test
    void draftIsHiddenPubliclyAndPublishedIsVisible() {
        AdminPost draft = admin.create(request("T Taslak Yazı", PostStatus.DRAFT, null));
        assertThat(draft.visibility()).isEqualTo("DRAFT");
        assertThat(draft.publishedAt()).isNull();
        assertThatThrownBy(() -> postService.getPublic(draft.slug()))
                .isInstanceOf(ResourceNotFoundException.class);

        AdminPost live = admin.update(draft.id(), request("T Taslak Yazı", PostStatus.PUBLISHED, null));

        assertThat(live.visibility()).isEqualTo("LIVE");
        assertThat(live.slug()).isEqualTo(draft.slug());
        assertThat(postService.getPublic(live.slug()).title()).isEqualTo("T Taslak Yazı");
    }

    @Test
    void scheduledPostIsHiddenUntilItsDate() {
        Instant future = Instant.now().plus(30, ChronoUnit.DAYS);

        AdminPost scheduled = admin.create(request("T Zamanlanmış Yazı", PostStatus.PUBLISHED, future));

        assertThat(scheduled.visibility()).isEqualTo("SCHEDULED");
        assertThatThrownBy(() -> postService.getPublic(scheduled.slug()))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void updateKeepsTheSlugWhenOmittedAndReplacesTags() {
        AdminPost created = admin.create(request("T Güncelleme", PostStatus.DRAFT, null, "T Etiket A"));

        AdminPost updated = admin.update(created.id(), request("T Güncelleme Yeni Başlık", PostStatus.DRAFT, null, "T Etiket B"));

        assertThat(updated.slug()).isEqualTo(created.slug());
        assertThat(updated.title()).isEqualTo("T Güncelleme Yeni Başlık");
        assertThat(updated.tags()).extracting(TagSummary::slug).containsExactly("t-etiket-b");
    }

    @Test
    void tagsAreDeduplicatedAndReused() {
        long before = tagRepository.count();

        AdminPost first = admin.create(request("T Etiket Bir", PostStatus.DRAFT, null, "T Dedupe Tag", "t-dedupe-tag"));
        assertThat(first.tags()).hasSize(1);
        assertThat(tagRepository.count()).isEqualTo(before + 1);

        admin.create(request("T Etiket İki", PostStatus.DRAFT, null, "T Dedupe Tag"));
        assertThat(tagRepository.count()).isEqualTo(before + 1);
    }

    @Test
    void invalidTagNameIsRejected() {
        assertThatThrownBy(() -> admin.create(request("T Geçersiz Etiket", PostStatus.DRAFT, null, "!!!")))
                .satisfies(e -> assertStatus(e, 400));
    }

    @Test
    void readingTimeFollowsTheWordCount() {
        AdminPost post = admin.create(new PostRequest(
                "T Uzun Yazı", null, "Özet", "kelime ".repeat(450), null, null,
                PostStatus.DRAFT, null, List.of()));

        assertThat(post.readingMinutes()).isEqualTo(3);
        assertThat(AdminPostService.readingMinutes("kısa")).isEqualTo(1);
    }

    @Test
    void deleteRemovesThePost() {
        AdminPost post = admin.create(request("T Silinecek", PostStatus.DRAFT, null));

        admin.delete(post.id());

        assertThatThrownBy(() -> admin.get(post.id())).isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void listCanFilterByStatus() {
        admin.create(request("T Liste Taslak", PostStatus.DRAFT, null));
        admin.create(request("T Liste Yayın", PostStatus.PUBLISHED, null));

        var drafts = admin.list(PostStatus.DRAFT, 0, 50);

        assertThat(drafts.items()).isNotEmpty().allMatch(p -> p.status() == PostStatus.DRAFT);
        assertThat(drafts.items()).extracting(AdminPost::title).contains("T Liste Taslak");
        assertThat(drafts.items()).extracting(AdminPost::title).doesNotContain("T Liste Yayın");
    }

    private static PostRequest request(String title, PostStatus status, Instant publishedAt, String... tags) {
        return new PostRequest(title, null, "Özet", "# İçerik", null, null, status, publishedAt, List.of(tags));
    }

    private static PostRequest withSlug(String slug, String title) {
        return new PostRequest(title, slug, "Özet", "# İçerik", null, null, PostStatus.DRAFT, null, List.of());
    }

    private static void assertStatus(Throwable error, int expected) {
        assertThat(error).isInstanceOf(ResponseStatusException.class);
        assertThat(((ResponseStatusException) error).getStatusCode().value()).isEqualTo(expected);
    }
}
