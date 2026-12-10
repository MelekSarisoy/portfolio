package dev.meleksarisoy.portfolio.project;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.meleksarisoy.portfolio.common.ResourceNotFoundException;
import dev.meleksarisoy.portfolio.project.AdminProjectDtos.AdminProject;
import dev.meleksarisoy.portfolio.project.AdminProjectDtos.ProjectRequest;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@SpringBootTest
@Transactional
class AdminProjectServiceIntegrationTest {

    @Autowired AdminProjectService admin;
    @Autowired ProjectService projectService;

    @Test
    void createGeneratesASlugFromATurkishTitle() {
        AdminProject project = admin.create(request("T Proje Çalışması", false, 0));

        assertThat(project.slug()).isEqualTo("t-proje-calismasi");
        assertThat(project.id()).isNotNull();
        assertThat(project.published()).isFalse();
    }

    @Test
    void duplicateGeneratedSlugGetsASuffix() {
        AdminProject first = admin.create(request("T Aynı Proje", false, 0));
        AdminProject second = admin.create(request("T Aynı Proje", false, 0));

        assertThat(first.slug()).isEqualTo("t-ayni-proje");
        assertThat(second.slug()).isEqualTo("t-ayni-proje-2");
    }

    @Test
    void explicitDuplicateSlugIsRejected() {
        admin.create(withSlug("t-sabit-proje", "T Sabit Bir"));

        assertThatThrownBy(() -> admin.create(withSlug("t-sabit-proje", "T Sabit İki")))
                .satisfies(e -> {
                    assertThat(e).isInstanceOf(ResponseStatusException.class);
                    assertThat(((ResponseStatusException) e).getStatusCode().value()).isEqualTo(409);
                });
    }

    @Test
    void unpublishedProjectStaysHiddenUntilPublished() {
        AdminProject draft = admin.create(request("T Gizli Proje", false, 0));
        assertThatThrownBy(() -> projectService.getPublic(draft.slug()))
                .isInstanceOf(ResourceNotFoundException.class);

        admin.update(draft.id(), request("T Gizli Proje", true, 0));

        assertThat(projectService.getPublic(draft.slug()).title()).isEqualTo("T Gizli Proje");
    }

    @Test
    void technologiesAreDeduplicatedKeepingTheirOrder() {
        AdminProject project = admin.create(new ProjectRequest(
                "T Teknoloji Proje", null, "Özet", "# Açıklama", null, null, null,
                false, 0, false, List.of("Java", "java", " Docker ", "Spring Boot")));

        assertThat(project.technologies()).containsExactly("Java", "Docker", "Spring Boot");
    }

    @Test
    void updateKeepsTheSlugWhenOmittedAndReplacesTechnologies() {
        AdminProject created = admin.create(request("T Güncellenecek", false, 0));

        AdminProject updated = admin.update(created.id(), new ProjectRequest(
                "T Güncellenmiş Başlık", null, "Yeni özet", "# Yeni", null,
                "https://github.com/example/repo", null, true, 5, false, List.of("Go")));

        assertThat(updated.slug()).isEqualTo(created.slug());
        assertThat(updated.title()).isEqualTo("T Güncellenmiş Başlık");
        assertThat(updated.technologies()).containsExactly("Go");
        assertThat(updated.githubUrl()).isEqualTo("https://github.com/example/repo");
        assertThat(updated.featured()).isTrue();
    }

    @Test
    void deleteRemovesTheProject() {
        AdminProject project = admin.create(request("T Silinecek Proje", false, 0));

        admin.delete(project.id());

        assertThatThrownBy(() -> admin.get(project.id())).isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void listIsOrderedBySortOrder() {
        admin.create(request("T Sıra Üç", false, 9_003));
        admin.create(request("T Sıra Bir", false, 9_001));
        admin.create(request("T Sıra İki", false, 9_002));

        assertThat(admin.list())
                .extracting(AdminProject::title)
                .filteredOn(title -> title.startsWith("T Sıra"))
                .containsExactly("T Sıra Bir", "T Sıra İki", "T Sıra Üç");
    }

    private static ProjectRequest request(String title, boolean published, int sortOrder) {
        return new ProjectRequest(
                title, null, "Özet", "# Açıklama", null, null, null,
                false, sortOrder, published, List.of("Java"));
    }

    private static ProjectRequest withSlug(String slug, String title) {
        return new ProjectRequest(
                title, slug, "Özet", "# Açıklama", null, null, null, false, 0, false, List.of());
    }
}
