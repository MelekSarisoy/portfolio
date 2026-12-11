package dev.meleksarisoy.portfolio.media;

import java.nio.charset.StandardCharsets;
import java.util.Optional;

/** Dosya türünü uzantıya ya da istemcinin bildirdiği türe değil, ilk baytlarına bakarak belirler. */
public final class FileTypeDetector {

    public enum Type {
        PNG("image/png", "png", true),
        JPEG("image/jpeg", "jpg", true),
        GIF("image/gif", "gif", true),
        WEBP("image/webp", "webp", true),
        PDF("application/pdf", "pdf", false);

        private final String contentType;
        private final String extension;
        private final boolean image;

        Type(String contentType, String extension, boolean image) {
            this.contentType = contentType;
            this.extension = extension;
            this.image = image;
        }

        public String contentType() { return contentType; }
        public String extension() { return extension; }
        public boolean isImage() { return image; }
    }

    private FileTypeDetector() {
    }

    public static Optional<Type> detect(byte[] bytes) {
        if (bytes == null) {
            return Optional.empty();
        }
        if (startsWith(bytes, 0, 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A)) {
            return Optional.of(Type.PNG);
        }
        if (startsWith(bytes, 0, 0xFF, 0xD8, 0xFF)) {
            return Optional.of(Type.JPEG);
        }
        if (startsWith(bytes, 0, ascii("GIF87a")) || startsWith(bytes, 0, ascii("GIF89a"))) {
            return Optional.of(Type.GIF);
        }
        if (bytes.length >= 12 && startsWith(bytes, 0, ascii("RIFF")) && startsWith(bytes, 8, ascii("WEBP"))) {
            return Optional.of(Type.WEBP);
        }
        if (startsWith(bytes, 0, ascii("%PDF-"))) {
            return Optional.of(Type.PDF);
        }
        return Optional.empty();
    }

    private static int[] ascii(String text) {
        return text.chars().toArray();
    }

    private static boolean startsWith(byte[] bytes, int offset, int... expected) {
        if (bytes.length < offset + expected.length) {
            return false;
        }
        for (int i = 0; i < expected.length; i++) {
            if ((bytes[offset + i] & 0xff) != expected[i]) {
                return false;
            }
        }
        return true;
    }

    static byte[] asciiBytes(String text) {
        return text.getBytes(StandardCharsets.US_ASCII);
    }
}
