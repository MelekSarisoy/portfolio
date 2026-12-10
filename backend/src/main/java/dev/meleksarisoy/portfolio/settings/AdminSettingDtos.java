package dev.meleksarisoy.portfolio.settings;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.Map;

public final class AdminSettingDtos {

    private AdminSettingDtos() {
    }

    public record SettingView(String key, String kind, int maxLength, boolean multiline, String value) {
    }

    /** Boş ya da null değer, o ayarı siler. */
    public record SettingsRequest(
            @NotNull @Size(min = 1, max = 20)
            Map<@NotBlank @Size(max = 100) String, @Size(max = 20_000) String> values) {
    }
}
