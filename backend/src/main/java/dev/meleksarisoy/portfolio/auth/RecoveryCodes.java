package dev.meleksarisoy.portfolio.auth;

import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/** Yedek kodların üretimi, gösterimi ve yazılanın normalleştirilmesi. Saf mantık: veritabanı ya da anahtar gerektirmez. */
final class RecoveryCodes {

    /** Karışan karakterler (0, O, 1, I, L) yok: 31 karakter. */
    static final String ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
    static final int LENGTH = 10;
    static final int COUNT = 10;

    private RecoveryCodes() {
    }

    /** Birbirinden farklı COUNT kod üretir (ham biçim, tiresiz). */
    static List<String> generate(SecureRandom random) {
        Set<String> codes = new LinkedHashSet<>();
        while (codes.size() < COUNT) {
            StringBuilder code = new StringBuilder(LENGTH);
            for (int i = 0; i < LENGTH; i++) {
                code.append(ALPHABET.charAt(random.nextInt(ALPHABET.length())));
            }
            codes.add(code.toString());
        }
        return new ArrayList<>(codes);
    }

    /** Gösterim biçimi: XXXXX-XXXXX */
    static String display(String raw) {
        return raw.substring(0, LENGTH / 2) + "-" + raw.substring(LENGTH / 2);
    }

    /** Kullanıcının yazdığını ham biçime çevirir (büyük harf, tire ve boşluksuz). Geçerli bir kod değilse null. */
    static String normalize(String input) {
        if (input == null) {
            return null;
        }
        String cleaned = input.strip().replace("-", "").replace(" ", "").toUpperCase(Locale.ROOT);
        if (cleaned.length() != LENGTH) {
            return null;
        }
        for (int i = 0; i < cleaned.length(); i++) {
            if (ALPHABET.indexOf(cleaned.charAt(i)) < 0) {
                return null;
            }
        }
        return cleaned;
    }
}
