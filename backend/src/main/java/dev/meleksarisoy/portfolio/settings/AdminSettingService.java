package dev.meleksarisoy.portfolio.settings;

import dev.meleksarisoy.portfolio.settings.AdminSettingDtos.SettingView;
import java.util.Arrays;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AdminSettingService {

    private static final Pattern HTTPS_URL = Pattern.compile("https://\\S+");
    private static final Pattern MEDIA_PATH =
            Pattern.compile("/api/public/media/[A-Za-z0-9-]{1,64}\\.(png|jpe?g|gif|webp)");

    private final SiteSettingRepository settings;

    public AdminSettingService(SiteSettingRepository settings) {
        this.settings = settings;
    }

    @Transactional(readOnly = true)
    public List<SettingView> list() {
        List<String> keys = Arrays.stream(SettingKey.values()).map(SettingKey::key).toList();
        Map<String, String> stored = new HashMap<>();
        settings.findAllById(keys).forEach(s -> stored.put(s.getSettingKey(), s.getSettingValue()));
        return Arrays.stream(SettingKey.values())
                .map(k -> new SettingView(
                        k.key(), k.kind().name(), k.maxLength(), k.multiline(), stored.get(k.key())))
                .toList();
    }

    @Transactional
    public List<SettingView> update(Map<String, String> values) {
        // Önce hepsini doğrula: biri hatalıysa hiçbir şey yazılmaz.
        Map<SettingKey, String> changes = new LinkedHashMap<>();
        for (Map.Entry<String, String> entry : values.entrySet()) {
            SettingKey key = SettingKey.fromKey(entry.getKey())
                    .orElseThrow(() -> badRequest("Unknown setting"));
            changes.put(key, normalize(key, entry.getValue()));
        }
        changes.forEach((key, value) -> {
            if (value == null) {
                settings.findById(key.key()).ifPresent(settings::delete);
            } else {
                settings.save(new SiteSetting(key.key(), value));
            }
        });
        return list();
    }

    /** Boşsa null döner (ayarı siler). Geçersizse 400 fırlatır. Değeri hata mesajına yazmaz. */
    private static String normalize(SettingKey key, String raw) {
        if (raw == null) {
            return null;
        }
        String value = raw.strip();
        if (value.isEmpty()) {
            return null;
        }
        if (value.length() > key.maxLength()) {
            throw badRequest("Value too long for " + key.key());
        }
        if (hasForbiddenControlCharacters(value, key.multiline())) {
            throw badRequest("Invalid characters in " + key.key());
        }
        if (key.kind() == SettingKey.Kind.URL && !HTTPS_URL.matcher(value).matches()) {
            throw badRequest(key.key() + " must be an https:// address");
        }
        if (key.kind() == SettingKey.Kind.MEDIA && !MEDIA_PATH.matcher(value).matches()) {
            throw badRequest(key.key() + " must be an uploaded image from this site");
        }
        return value;
    }

    private static boolean hasForbiddenControlCharacters(String value, boolean allowLineBreaks) {
        for (int i = 0; i < value.length(); i++) {
            char c = value.charAt(i);
            if (Character.isISOControl(c)) {
                boolean lineBreak = c == '\n' || c == '\r' || c == '\t';
                if (!(allowLineBreaks && lineBreak)) {
                    return true;
                }
            }
        }
        return false;
    }

    private static ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
