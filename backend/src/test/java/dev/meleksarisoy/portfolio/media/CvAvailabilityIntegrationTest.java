package dev.meleksarisoy.portfolio.media;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@Transactional
class CvAvailabilityIntegrationTest {

    static final Path STORAGE_DIR = createStorageDir();

    private static Path createStorageDir() {
        try {
            return Files.createTempDirectory("portfolio-cv-status-test");
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    @DynamicPropertySource
    static void storageProperties(DynamicPropertyRegistry registry) {
        registry.add("app.storage.local-dir", () -> STORAGE_DIR.toString());
    }

    @Autowired MediaService service;
    @Autowired MediaRepository media;

    @Test
    void noActiveCvMeansNotAvailable() {
        media.deactivateAll(MediaKind.CV); // gerçek veritabanında CV olsa bile, işlem geri alınır

        assertThat(service.hasActiveCv()).isFalse();
    }

    @Test
    void anUploadedCvMakesItAvailable() {
        media.deactivateAll(MediaKind.CV);

        service.uploadCv(new MockMultipartFile(
                "file", "cv.pdf", "application/pdf", "%PDF-1.4\n%%EOF\n".getBytes(StandardCharsets.US_ASCII)));

        assertThat(service.hasActiveCv()).isTrue();
    }
}
