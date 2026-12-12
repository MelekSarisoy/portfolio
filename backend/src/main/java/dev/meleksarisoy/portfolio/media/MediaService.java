package dev.meleksarisoy.portfolio.media;

import dev.meleksarisoy.portfolio.common.PageResponse;
import dev.meleksarisoy.portfolio.common.ResourceNotFoundException;
import dev.meleksarisoy.portfolio.media.MediaDtos.MediaView;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.UUID;
import java.util.regex.Pattern;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
public class MediaService {

    static final int MAX_BYTES = 5 * 1024 * 1024;
    static final int MAX_PAGE_SIZE = 50;

    private static final Pattern IMAGE_NAME = Pattern.compile(
            "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.(png|jpg|gif|webp)");

    public record StoredFile(String contentType, byte[] bytes) {
    }

    private final MediaRepository media;
    private final FileStorage storage;

    public MediaService(MediaRepository media, FileStorage storage) {
        this.media = media;
        this.storage = storage;
    }

    @Transactional(readOnly = true)
    public PageResponse<MediaView> list(MediaKind kind, int page, int size) {
        Pageable pageable = PageRequest.of(
                Math.max(page, 0),
                Math.min(Math.max(size, 1), MAX_PAGE_SIZE),
                Sort.by(Sort.Direction.DESC, "createdAt").and(Sort.by(Sort.Direction.DESC, "id")));
        Page<MediaFile> result = kind == null ? media.findAll(pageable) : media.findByKind(kind, pageable);
        return PageResponse.from(result.map(MediaService::toView));
    }

    @Transactional
    public MediaView uploadImage(MultipartFile file) {
        return upload(MediaKind.IMAGE, file);
    }

    @Transactional
    public MediaView uploadCv(MultipartFile file) {
        return upload(MediaKind.CV, file);
    }

    @Transactional
    public MediaView activateCv(Long id) {
        if (find(id).getKind() != MediaKind.CV) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only a CV can be activated");
        }
        media.deactivateAll(MediaKind.CV);
        MediaFile cv = find(id); // deactivateAll önbelleği temizledi, taze kayıt alınır
        cv.setActive(true);
        return toView(media.saveAndFlush(cv));
    }

    @Transactional
    public void delete(Long id) {
        MediaFile file = find(id);
        media.delete(file);
        media.flush();
        storage.delete(file.getStoredName());
    }

    @Transactional(readOnly = true)
    public StoredFile openImage(String name) {
        if (name == null || !IMAGE_NAME.matcher(name).matches()) {
            throw new ResourceNotFoundException("File not found");
        }
        MediaFile file = media.findByStoredNameAndKind(name, MediaKind.IMAGE)
                .orElseThrow(() -> new ResourceNotFoundException("File not found"));
        return read(file);
    }

    @Transactional(readOnly = true)
    public StoredFile openActiveCv() {
        MediaFile file = media.findFirstByKindAndActiveTrue(MediaKind.CV)
                .orElseThrow(() -> new ResourceNotFoundException("File not found"));
        return read(file);
    }

    @Transactional(readOnly = true)
    public boolean hasActiveCv() {
        return media.findFirstByKindAndActiveTrue(MediaKind.CV).isPresent();
    }

    // ---------- yardımcılar ----------

    private MediaView upload(MediaKind kind, MultipartFile file) {
        byte[] bytes = readBytes(file);
        FileTypeDetector.Type type = FileTypeDetector.detect(bytes)
                .filter(t -> kind == MediaKind.IMAGE ? t.isImage() : t == FileTypeDetector.Type.PDF)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNSUPPORTED_MEDIA_TYPE, "Unsupported file type"));

        String name = UUID.randomUUID() + "." + type.extension();
        storage.save(name, bytes);
        try {
            if (kind == MediaKind.CV) {
                media.deactivateAll(MediaKind.CV);
            }
            return toView(media.saveAndFlush(
                    new MediaFile(kind, name, type.contentType(), bytes.length, kind == MediaKind.CV)));
        } catch (RuntimeException e) {
            storage.delete(name);
            throw e;
        }
    }

    private static byte[] readBytes(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "File is empty");
        }
        try {
            byte[] bytes = file.getInputStream().readNBytes(MAX_BYTES + 1);
            if (bytes.length > MAX_BYTES) {
                throw new ResponseStatusException(HttpStatusCode.valueOf(413), "File too large");
            }
            return bytes;
        } catch (IOException e) {
            throw new UncheckedIOException("Yüklenen dosya okunamadı", e);
        }
    }

    private StoredFile read(MediaFile file) {
        byte[] bytes = storage.read(file.getStoredName())
                .orElseThrow(() -> new ResourceNotFoundException("File not found"));
        return new StoredFile(file.getContentType(), bytes);
    }

    private MediaFile find(Long id) {
        return media.findById(id).orElseThrow(() -> new ResourceNotFoundException("File not found"));
    }

    private static MediaView toView(MediaFile f) {
        String url = switch (f.getKind()) {
            case IMAGE -> "/api/public/media/" + f.getStoredName();
            case CV -> f.isActive() ? "/api/public/cv" : null;
        };
        return new MediaView(
                f.getId(), f.getKind(), url, f.getContentType(), f.getSizeBytes(), f.isActive(),
                f.getCreatedAt());
    }
}
