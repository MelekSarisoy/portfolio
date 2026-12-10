package dev.meleksarisoy.portfolio.contact;

import dev.meleksarisoy.portfolio.common.PageResponse;
import dev.meleksarisoy.portfolio.common.ResourceNotFoundException;
import dev.meleksarisoy.portfolio.contact.AdminMessageDtos.AdminMessage;
import dev.meleksarisoy.portfolio.contact.AdminMessageDtos.UnreadCount;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminMessageService {

    static final int MAX_PAGE_SIZE = 50;

    private final MessageRepository messages;

    public AdminMessageService(MessageRepository messages) {
        this.messages = messages;
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminMessage> list(MessageStatus status, int page, int size) {
        Pageable pageable = PageRequest.of(
                Math.max(page, 0),
                Math.min(Math.max(size, 1), MAX_PAGE_SIZE),
                Sort.by(Sort.Direction.DESC, "createdAt").and(Sort.by(Sort.Direction.DESC, "id")));
        Page<ContactMessage> result =
                status == null ? messages.findAll(pageable) : messages.findByStatus(status, pageable);
        return PageResponse.from(result.map(AdminMessageService::toDto));
    }

    @Transactional(readOnly = true)
    public AdminMessage get(Long id) {
        return toDto(find(id));
    }

    @Transactional
    public AdminMessage updateStatus(Long id, MessageStatus status) {
        ContactMessage message = find(id);
        message.setStatus(status);
        return toDto(message);
    }

    @Transactional
    public void delete(Long id) {
        messages.delete(find(id));
    }

    @Transactional(readOnly = true)
    public UnreadCount unreadCount() {
        return new UnreadCount(messages.countByStatus(MessageStatus.NEW));
    }

    private ContactMessage find(Long id) {
        return messages.findById(id).orElseThrow(() -> new ResourceNotFoundException("Message not found"));
    }

    private static AdminMessage toDto(ContactMessage m) {
        return new AdminMessage(
                m.getId(), m.getName(), m.getEmail(), m.getBody(), m.getStatus(), m.getCreatedAt());
    }
}
