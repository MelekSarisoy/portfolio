package dev.meleksarisoy.portfolio.settings;

import java.util.Map;
import java.util.TreeMap;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SiteSettingService {

    static final String PUBLIC_PREFIX = "public.";

    private final SiteSettingRepository settings;

    public SiteSettingService(SiteSettingRepository settings) {
        this.settings = settings;
    }

    @Transactional(readOnly = true)
    public Map<String, String> getPublicSettings() {
        Map<String, String> result = new TreeMap<>();
        settings.findBySettingKeyStartingWith(PUBLIC_PREFIX)
                .forEach(s -> result.put(s.getSettingKey(), s.getSettingValue()));
        return result;
    }
}
