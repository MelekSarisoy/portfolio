package dev.meleksarisoy.portfolio.common;

import java.text.Normalizer;
import java.util.Locale;
import java.util.regex.Pattern;

public final class Slugs {

    private static final Pattern NON_ALNUM = Pattern.compile("[^a-z0-9]+");
    private static final Pattern EDGE_DASHES = Pattern.compile("^-+|-+$");

    private Slugs() {
    }

    /** "Çalışma Notları!" -> "calisma-notlari". Üretilemezse boş string döner. */
    public static String slugify(String input, int maxLength) {
        if (input == null) {
            return "";
        }
        StringBuilder turkishFolded = new StringBuilder();
        for (char c : input.toCharArray()) {
            switch (c) {
                case 'ç', 'Ç' -> turkishFolded.append('c');
                case 'ğ', 'Ğ' -> turkishFolded.append('g');
                case 'ı', 'İ', 'I' -> turkishFolded.append('i');
                case 'ö', 'Ö' -> turkishFolded.append('o');
                case 'ş', 'Ş' -> turkishFolded.append('s');
                case 'ü', 'Ü' -> turkishFolded.append('u');
                default -> turkishFolded.append(c);
            }
        }
        String ascii = Normalizer.normalize(turkishFolded, Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "")
                .toLowerCase(Locale.ROOT);
        String slug = EDGE_DASHES.matcher(NON_ALNUM.matcher(ascii).replaceAll("-")).replaceAll("");
        if (slug.length() > maxLength) {
            slug = EDGE_DASHES.matcher(slug.substring(0, maxLength)).replaceAll("");
        }
        return slug;
    }
}
