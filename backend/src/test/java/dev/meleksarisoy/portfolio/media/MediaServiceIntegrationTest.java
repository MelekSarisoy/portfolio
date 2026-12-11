package dev.meleksarisoy.portfolio.media;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.meleksarisoy.portfolio.common.ResourceNotFoundException;
import dev.meleksarisoy.portfolio.media.MediaDtos.MediaView;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@SpringBootTest
@Transactional
class MediaServiceIntegrationTest {

    static final Path STORAGE_DIR = createStorageDir();

    private static Path createStorageDir() {
        try {
            return Files.createTempDirectory("portfolio-media-test");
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
    void imageIsStoredUnderAGeneratedName() {
        MediaView view = service.uploadImage(file("pic.png", "image/png", png(10)));

        assertThat(view.kind()).isEqualTo(MediaKind.IMAGE);
        assertThat(view.url()).matches("/api/public/media/[0-9a-f-]{36}\\.png");
        assertThat(view.contentType()).isEqualTo("image/png");
        assertThat(view.sizeBytes()).isEqualTo(18);
        assertThat(service.openImage(nameOf(view)).bytes()).isEqualTo(png(10));
    }

    @Test
    void theClientsFileNameIsNeverUsed() {
        MediaView view = service.uploadImage(file("../../evil.php", "image/png", png(5)));

        String name = nameOf(view);
        assertThat(name).matches("[0-9a-f-]{36}\\.png");
        assertThat(Files.exists(STORAGE_DIR.resolve(name))).isTrue();
        assertThat(Files.notExists(STORAGE_DIR.getParent().resolve("evil.php"))).isTrue();
    }

    @Test
    void theContentDecidesNotTheExtensionOrTheDeclaredType() {
        MockMultipartFile disguised = file("pic.png", "image/png", "<script>alert(1)</script>".getBytes(StandardCharsets.UTF_8));

        assertThatThrownBy(() -> service.uploadImage(disguised)).satisfies(e -> assertStatus(e, 415));
    }

    @Test
    void aFileOfTheWrongKindIsRejected() {
        assertThatThrownBy(() -> service.uploadImage(file("cv.pdf", "image/png", pdf(1))))
                .satisfies(e -> assertStatus(e, 415));
        assertThatThrownBy(() -> service.uploadCv(file("x.pdf", "application/pdf", png(1))))
                .satisfies(e -> assertStatus(e, 415));
    }

    @Test
    void anEmptyFileIsRejected() {
        assertThatThrownBy(() -> service.uploadImage(file("a.png", "image/png", new byte[0])))
                .satisfies(e -> assertStatus(e, 400));
    }

    @Test
    void anOversizedFileIsRejected() {
        byte[] tooBig = new byte[MediaService.MAX_BYTES + 1];
        System.arraycopy(png(0), 0, tooBig, 0, 8);

        assertThatThrownBy(() -> service.uploadImage(file("big.png", "image/png", tooBig)))
                .satisfies(e -> assertStatus(e, 413));
    }

    @Test
    void aNewCvBecomesActiveAndTheOldOneIsKept() {
        MediaView first = service.uploadCv(file("cv.pdf", "application/pdf", pdf(1)));
        MediaView second = service.uploadCv(file("cv.pdf", "application/pdf", pdf(2)));

        assertThat(first.url()).isEqualTo("/api/public/cv");
        assertThat(media.findById(first.id()).orElseThrow().isActive()).isFalse();
        assertThat(media.findById(second.id()).orElseThrow().isActive()).isTrue();
        assertThat(service.openActiveCv().bytes()).isEqualTo(pdf(2));
        assertThat(Files.exists(STORAGE_DIR.resolve(media.findById(first.id()).orElseThrow().getStoredName())))
                .isTrue();
    }

    @Test
    void anOlderCvCanBeActivatedAgain() {
        MediaView first = service.uploadCv(file("cv.pdf", "application/pdf", pdf(1)));
        MediaView second = service.uploadCv(file("cv.pdf", "application/pdf", pdf(2)));

        MediaView restored = service.activateCv(first.id());

        assertThat(restored.active()).isTrue();
        assertThat(media.findById(second.id()).orElseThrow().isActive()).isFalse();
        assertThat(service.openActiveCv().bytes()).isEqualTo(pdf(1));
    }

    @Test
    void anImageCannotBeActivatedAsACv() {
        MediaView image = service.uploadImage(file("pic.png", "image/png", png(3)));

        assertThatThrownBy(() -> service.activateCv(image.id())).satisfies(e -> assertStatus(e, 400));
    }

    @Test
    void deleteRemovesTheRecordAndTheFile() {
        MediaView view = service.uploadImage(file("pic.png", "image/png", png(4)));
        String name = nameOf(view);

        service.delete(view.id());

        assertThat(media.findById(view.id())).isEmpty();
        assertThat(Files.exists(STORAGE_DIR.resolve(name))).isFalse();
        assertThatThrownBy(() -> service.openImage(name)).isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void onlyRegisteredWellFormedNamesAreServed() {
        MediaView view = service.uploadImage(file("pic.png", "image/png", png(6)));
        String name = nameOf(view);

        for (String bad : new String[] {
                "../x.png", "..%2Fx.png", "not-a-uuid.png", name.replace(".png", ".php"),
                "00000000-0000-0000-0000-000000000000.png", null}) {
            assertThatThrownBy(() -> service.openImage(bad)).isInstanceOf(ResourceNotFoundException.class);
        }
        assertThat(service.openImage(name).contentType()).isEqualTo("image/png");
    }

    // ---------- yardımcılar ----------

    private static MockMultipartFile file(String originalName, String declaredType, byte[] content) {
        return new MockMultipartFile("file", originalName, declaredType, content);
    }

    private static byte[] png(int extra) {
        byte[] bytes = new byte[8 + extra];
        Arrays.fill(bytes, (byte) 1);
        System.arraycopy(new byte[] {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A}, 0, bytes, 0, 8);
        return bytes;
    }

    private static byte[] pdf(int seed) {
        return ("%PDF-1.4\n% deneme " + seed + "\n%%EOF\n").getBytes(StandardCharsets.US_ASCII);
    }

    private static String nameOf(MediaView view) {
        return view.url().substring(view.url().lastIndexOf('/') + 1);
    }

    private static void assertStatus(Throwable error, int expected) {
        assertThat(error).isInstanceOf(ResponseStatusException.class);
        assertThat(((ResponseStatusException) error).getStatusCode().value()).isEqualTo(expected);
    }
}
