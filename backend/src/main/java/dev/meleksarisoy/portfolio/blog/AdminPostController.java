package dev.meleksarisoy.portfolio.blog;

import dev.meleksarisoy.portfolio.blog.AdminPostDtos.AdminPost;
import dev.meleksarisoy.portfolio.blog.AdminPostDtos.PostRequest;
import dev.meleksarisoy.portfolio.common.PageResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/posts")
public class AdminPostController {

    private final AdminPostService service;

    public AdminPostController(AdminPostService service) {
        this.service = service;
    }

    @GetMapping
    public PageResponse<AdminPost> list(
            @RequestParam(required = false) PostStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return service.list(status, page, size);
    }

    @GetMapping("/{id}")
    public AdminPost get(@PathVariable Long id) {
        return service.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AdminPost create(@Valid @RequestBody PostRequest request) {
        return service.create(request);
    }

    @PutMapping("/{id}")
    public AdminPost update(@PathVariable Long id, @Valid @RequestBody PostRequest request) {
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
