package dev.meleksarisoy.portfolio.auth;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

@Component
class AdminBootstrapRunner implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrapRunner.class);

    private final AdminBootstrapService service;
    private final String email;
    private final String password;

    AdminBootstrapRunner(
            AdminBootstrapService service,
            @Value("${app.admin.bootstrap-email:}") String email,
            @Value("${app.admin.bootstrap-password:}") String password) {
        this.service = service;
        this.email = email;
        this.password = password;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (email.isBlank() || password.isBlank()) {
            return;
        }
        if (service.createIfNoneExists(email, password)) {
            log.info("Admin kullanıcısı oluşturuldu: {}", email);
        } else {
            log.info("Admin zaten mevcut, başlangıç değişkenleri yok sayıldı.");
        }
    }
}
