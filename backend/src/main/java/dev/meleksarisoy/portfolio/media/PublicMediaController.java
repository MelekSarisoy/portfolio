package dev.meleksarisoy.portfolio.media;

import java.time.Duration;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/public")
public class PublicMediaController {

    /** Sunulan dosya hiçbir koşulda bir sayfa gibi çalıştırılamaz. */
    private static final String LOCKED_DOWN_CSP = "default-src 'none'; sandbox";

    private final MediaService service;

    public PublicMediaController(MediaService service) {
        this.service = service;
    }

    @GetMapping("/media/{name}")
    public ResponseEntity<byte[]> image(@PathVariable String name) {
        MediaService.StoredFile file = service.openImage(name);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(file.contentType()))
                .contentLength(file.bytes().length)
                .cacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable())
                .header("Content-Security-Policy", LOCKED_DOWN_CSP)
                .header("Content-Disposition", "inline")
                .body(file.bytes());
    }

    @GetMapping("/cv/status")
    public CvStatus cvStatus() {
        return new CvStatus(service.hasActiveCv());
    }

    @GetMapping("/cv")
    public ResponseEntity<byte[]> cv() {
        MediaService.StoredFile file = service.openActiveCv();
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .contentLength(file.bytes().length)
                .cacheControl(CacheControl.noCache())
                .header("Content-Security-Policy", LOCKED_DOWN_CSP)
                .header("Content-Disposition", "inline; filename=\"cv.pdf\"")
                .body(file.bytes());
    }
}
