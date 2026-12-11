package dev.meleksarisoy.portfolio.media;

import static org.assertj.core.api.Assertions.assertThat;

import dev.meleksarisoy.portfolio.media.FileTypeDetector.Type;
import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.Test;

class FileTypeDetectorTest {

    /** Verilen baytların ardına 4 sıfır bayt ekler. */
    private static byte[] raw(int... values) {
        byte[] bytes = new byte[values.length + 4];
        for (int i = 0; i < values.length; i++) {
            bytes[i] = (byte) values[i];
        }
        return bytes;
    }

    @Test
    void detectsPng() {
        assertThat(FileTypeDetector.detect(raw(0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A))).contains(Type.PNG);
    }

    @Test
    void detectsJpeg() {
        assertThat(FileTypeDetector.detect(raw(0xFF, 0xD8, 0xFF, 0xE0))).contains(Type.JPEG);
    }

    @Test
    void detectsBothGifVersions() {
        assertThat(FileTypeDetector.detect(raw('G', 'I', 'F', '8', '7', 'a'))).contains(Type.GIF);
        assertThat(FileTypeDetector.detect(raw('G', 'I', 'F', '8', '9', 'a'))).contains(Type.GIF);
    }

    @Test
    void detectsWebp() {
        assertThat(FileTypeDetector.detect(raw('R', 'I', 'F', 'F', 0, 0, 0, 0, 'W', 'E', 'B', 'P'))).contains(Type.WEBP);
    }

    @Test
    void detectsPdf() {
        assertThat(FileTypeDetector.detect(raw('%', 'P', 'D', 'F', '-', '1'))).contains(Type.PDF);
        assertThat(Type.PDF.isImage()).isFalse();
        assertThat(Type.PNG.isImage()).isTrue();
    }

    @Test
    void rejectsEverythingElse() {
        assertThat(FileTypeDetector.detect(null)).isEmpty();
        assertThat(FileTypeDetector.detect(new byte[0])).isEmpty();
        assertThat(FileTypeDetector.detect(raw('M', 'Z'))).isEmpty(); // Windows çalıştırılabilir
        assertThat(FileTypeDetector.detect(raw('R', 'I', 'F', 'F', 0, 0, 0, 0, 'W', 'A', 'V', 'E'))).isEmpty();
        assertThat(FileTypeDetector.detect(raw(' ', '%', 'P', 'D', 'F', '-'))).isEmpty(); // baştaki boşluk
        for (String text : new String[] {
                "<svg xmlns=\"http://www.w3.org/2000/svg\"><script>alert(1)</script></svg>",
                "<html><script>alert(1)</script></html>",
                "just text"}) {
            assertThat(FileTypeDetector.detect(text.getBytes(StandardCharsets.UTF_8))).isEmpty();
        }
    }
}
