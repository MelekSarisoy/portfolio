package dev.meleksarisoy.portfolio.contact;

import dev.meleksarisoy.portfolio.common.PageResponse;
import dev.meleksarisoy.portfolio.contact.AdminMessageDtos.AdminMessage;
import dev.meleksarisoy.portfolio.contact.AdminMessageDtos.StatusRequest;
import dev.meleksarisoy.portfolio.contact.AdminMessageDtos.UnreadCount;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/messages")
public class AdminMessageController {

    private final AdminMessageService service;

    public AdminMessageController(AdminMessageService service) {
        this.service = service;
    }

    @GetMapping
    public PageResponse<AdminMessage> list(
            @RequestParam(required = false) MessageStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return service.list(status, page, size);
    }

    @GetMapping("/unread-count")
    public UnreadCount unreadCount() {
        return service.unreadCount();
    }

    @GetMapping("/{id}")
    public AdminMessage get(@PathVariable Long id) {
        return service.get(id);
    }

    @PutMapping("/{id}/status")
    public AdminMessage updateStatus(@PathVariable Long id, @Valid @RequestBody StatusRequest request) {
        return service.updateStatus(id, request.status());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
