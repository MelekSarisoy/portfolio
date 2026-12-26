package dev.meleksarisoy.portfolio.settings;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.meleksarisoy.portfolio.settings.AdminSettingDtos.SettingView;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@SpringBootTest
@Transactional
class ProfileImageSettingIntegrationTest {

    static final String KEY = "public.profile_image_url";
    static final String VALID = "/api/public/media/3f2c1d9e-1111-4222-8333-444455556666.png";

    @Autowired AdminSettingService admin;
    @Autowired SiteSettingService publicSettings;

    @Test
    void anUploadedImagePathIsStoredAndExposedPublicly() {
        admin.update(Map.of(KEY, "  " + VALID + "  "));

        assertThat(publicSettings.getPublicSettings()).containsEntry(KEY, VALID);
    }

    @Test
    void everyImageExtensionTheSiteServesIsAccepted() {
        for (String extension : List.of("png", "jpg", "jpeg", "gif", "webp")) {
            String path = "/api/public/media/abc-123." + extension;
            assertThatCode(() -> admin.update(Map.of(KEY, path))).as(path).doesNotThrowAnyException();
        }
    }

    @Test
    void anythingThatIsNotAnUploadedImageOfThisSiteIsRejected() {
        List<String> bad = List.of(
                "https://example.com/me.png",
                "http://example.com/me.png",
                "javascript:alert(1)",
                "data:image/png;base64,AAAA",
                "//evil.example/a.png",
                "/other/path/a.png",
                "/api/public/media/../../etc/passwd.png",
                "/api/public/media/sub/a.png",
                "/api/public/media/a.svg",
                "/api/public/media/a.png?x=1",
                "/api/public/media/a b.png",
                "/api/public/media/.png",
                "/api/public/media/" + "a".repeat(65) + ".png");

        for (String value : bad) {
            assertThatThrownBy(() -> admin.update(Map.of(KEY, value)))
                    .as(value)
                    .isInstanceOfSatisfying(ResponseStatusException.class,
                            e -> assertThat(e.getStatusCode().value()).isEqualTo(400));
        }
    }

    @Test
    void aBlankValueRemovesThePhoto() {
        admin.update(Map.of(KEY, VALID));

        admin.update(Map.of(KEY, "   "));

        assertThat(publicSettings.getPublicSettings()).doesNotContainKey(KEY);
    }

    @Test
    void theAdminListReportsTheMediaKind() {
        assertThat(admin.list())
                .filteredOn(view -> view.key().equals(KEY))
                .singleElement()
                .satisfies(view -> {
                    assertThat(view.kind()).isEqualTo("MEDIA");
                    assertThat(view.maxLength()).isEqualTo(200);
                    assertThat(view.multiline()).isFalse();
                });
    }
}
