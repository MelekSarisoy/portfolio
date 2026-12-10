package dev.meleksarisoy.portfolio.settings;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.meleksarisoy.portfolio.settings.AdminSettingDtos.SettingView;
import java.util.Arrays;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@SpringBootTest
@Transactional
class AdminSettingServiceIntegrationTest {

    @Autowired AdminSettingService admin;
    @Autowired SiteSettingService publicSettings;

    @Test
    void listShowsEveryDefinedKey() {
        assertThat(admin.list())
                .extracting(SettingView::key)
                .containsExactlyInAnyOrderElementsOf(
                        Arrays.stream(SettingKey.values()).map(SettingKey::key).toList());
    }

    @Test
    void updateStoresTrimmedValuesAndExposesThemPublicly() {
        admin.update(Map.of(
                "public.linkedin_url", "https://www.linkedin.com/in/t-ornek",
                "public.seo_description", "  T Açıklama  "));

        assertThat(publicSettings.getPublicSettings())
                .containsEntry("public.linkedin_url", "https://www.linkedin.com/in/t-ornek")
                .containsEntry("public.seo_description", "T Açıklama");
    }

    @Test
    void blankOrNullValueRemovesTheSetting() {
        admin.update(Map.of("public.linkedin_url", "https://www.linkedin.com/in/t-ornek"));
        Map<String, String> nullValue = new HashMap<>();
        nullValue.put("public.linkedin_url", null);

        admin.update(nullValue);
        assertThat(publicSettings.getPublicSettings()).doesNotContainKey("public.linkedin_url");

        admin.update(Map.of("public.seo_description", "T geçici"));
        admin.update(Map.of("public.seo_description", "   "));
        assertThat(publicSettings.getPublicSettings()).doesNotContainKey("public.seo_description");
    }

    @Test
    void unknownAndInternalKeysAreRejected() {
        assertRejected(Map.of("internal.test_note", "x"));
        assertRejected(Map.of("public.bogus", "x"));
        assertRejected(Map.of("baska.anahtar", "x"));
    }

    @Test
    void invalidValuesAreRejected() {
        assertRejected(Map.of("public.github_url", "http://example.com"));
        assertRejected(Map.of("public.github_url", "javascript:alert(1)"));
        assertRejected(Map.of("public.github_url", "https://bosluk var.example"));
        assertRejected(Map.of("public.site_title", "a".repeat(101)));
        assertRejected(Map.of("public.site_title", "iki\nsatır"));
        assertRejected(Map.of("public.site_title", "gizli" + (char) 0 + "karakter"));
    }

    @Test
    void aRejectedRequestWritesNothingNotEvenItsValidParts() {
        String before = publicSettings.getPublicSettings().get("public.tagline");
        Map<String, String> mixed = new LinkedHashMap<>();
        mixed.put("public.tagline", "T Yeni Slogan");
        mixed.put("public.bogus", "x");

        assertRejected(mixed);

        assertThat(publicSettings.getPublicSettings().get("public.tagline")).isEqualTo(before);
    }

    @Test
    void lineBreaksAreAllowedOnlyWhereDeclared() {
        admin.update(Map.of("public.about_markdown", "# T Başlık\n\nİkinci satır"));

        assertThat(publicSettings.getPublicSettings().get("public.about_markdown")).contains("\n");
    }

    private void assertRejected(Map<String, String> values) {
        assertThatThrownBy(() -> admin.update(values)).satisfies(e -> {
            assertThat(e).isInstanceOf(ResponseStatusException.class);
            assertThat(((ResponseStatusException) e).getStatusCode().value()).isEqualTo(400);
        });
    }
}
