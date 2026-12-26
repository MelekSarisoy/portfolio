package dev.meleksarisoy.portfolio.settings;

import java.util.Arrays;
import java.util.Optional;

/** Yönetilebilen ayarların tek ve kapalı listesi. Listede olmayan anahtar yazılamaz. */
public enum SettingKey {
    SITE_TITLE("public.site_title", Kind.TEXT, 100, false),
    TAGLINE("public.tagline", Kind.TEXT, 200, false),
    SEO_DESCRIPTION("public.seo_description", Kind.TEXT, 300, false),
    ABOUT_MARKDOWN("public.about_markdown", Kind.TEXT, 20_000, true),
    GITHUB_URL("public.github_url", Kind.URL, 500, false),
    LINKEDIN_URL("public.linkedin_url", Kind.URL, 500, false),
    MEDIUM_URL("public.medium_url", Kind.URL, 500, false),
    PROFILE_IMAGE_URL("public.profile_image_url", Kind.MEDIA, 200, false);

    public enum Kind {
        TEXT,
        URL,
        MEDIA
    }

    private final String key;
    private final Kind kind;
    private final int maxLength;
    private final boolean multiline;

    SettingKey(String key, Kind kind, int maxLength, boolean multiline) {
        this.key = key;
        this.kind = kind;
        this.maxLength = maxLength;
        this.multiline = multiline;
    }

    public String key() { return key; }
    public Kind kind() { return kind; }
    public int maxLength() { return maxLength; }
    public boolean multiline() { return multiline; }

    public static Optional<SettingKey> fromKey(String key) {
        return Arrays.stream(values()).filter(k -> k.key.equals(key)).findFirst();
    }
}
