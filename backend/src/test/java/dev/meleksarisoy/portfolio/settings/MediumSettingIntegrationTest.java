package dev.meleksarisoy.portfolio.settings;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@SpringBootTest
@Transactional
class MediumSettingIntegrationTest {

    static final String KEY = "public.medium_url";

    @Autowired AdminSettingService admin;
    @Autowired SiteSettingService publicSettings;

    @Test
    void aMediumProfileAddressIsStoredTrimmedAndExposedPublicly() {
        admin.update(Map.of(KEY, "  https://medium.com/@melek_sarisoy  "));

        assertThat(publicSettings.getPublicSettings()).containsEntry(KEY, "https://medium.com/@melek_sarisoy");
    }

    @Test
    void onlyHttpsAddressesAreAccepted() {
        for (String value : List.of("http://medium.com/@x", "javascript:alert(1)", "medium.com/@x", "https://exa mple.com")) {
            assertThatThrownBy(() -> admin.update(Map.of(KEY, value)))
                    .as(value)
                    .isInstanceOfSatisfying(ResponseStatusException.class,
                            e -> assertThat(e.getStatusCode().value()).isEqualTo(400));
        }
    }

    @Test
    void aBlankValueRemovesIt() {
        admin.update(Map.of(KEY, "https://medium.com/@melek_sarisoy"));

        admin.update(Map.of(KEY, "   "));

        assertThat(publicSettings.getPublicSettings()).doesNotContainKey(KEY);
    }
}
