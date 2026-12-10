package dev.meleksarisoy.portfolio.settings;

import dev.meleksarisoy.portfolio.settings.AdminSettingDtos.SettingView;
import dev.meleksarisoy.portfolio.settings.AdminSettingDtos.SettingsRequest;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/settings")
public class AdminSettingController {

    private final AdminSettingService service;

    public AdminSettingController(AdminSettingService service) {
        this.service = service;
    }

    @GetMapping
    public List<SettingView> list() {
        return service.list();
    }

    @PutMapping
    public List<SettingView> update(@Valid @RequestBody SettingsRequest request) {
        return service.update(request.values());
    }
}
