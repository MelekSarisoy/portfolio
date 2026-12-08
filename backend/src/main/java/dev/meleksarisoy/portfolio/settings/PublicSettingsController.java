package dev.meleksarisoy.portfolio.settings;

import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/public")
public class PublicSettingsController {

    private final SiteSettingService service;

    public PublicSettingsController(SiteSettingService service) {
        this.service = service;
    }

    @GetMapping("/settings")
    public Map<String, String> settings() {
        return service.getPublicSettings();
    }
}
