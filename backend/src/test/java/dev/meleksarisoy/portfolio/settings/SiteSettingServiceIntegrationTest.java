package dev.meleksarisoy.portfolio.settings;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@Transactional
class SiteSettingServiceIntegrationTest {

    @Autowired SiteSettingService service;
    @Autowired SiteSettingRepository repository;

    @Test
    void onlyPublicPrefixedSettingsAreExposed() {
        repository.save(new SiteSetting("public.t-key", "open"));
        repository.save(new SiteSetting("internal.t-key", "secret"));

        var result = service.getPublicSettings();

        assertThat(result).containsEntry("public.t-key", "open");
        assertThat(result).doesNotContainKey("internal.t-key");
    }
}
