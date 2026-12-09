package dev.meleksarisoy.portfolio.auth;

import java.time.Clock;
import java.util.Locale;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class AdminUserDetailsService implements UserDetailsService {

    private final AdminUserRepository admins;
    private final Clock clock;

    public AdminUserDetailsService(AdminUserRepository admins, Clock clock) {
        this.admins = admins;
        this.clock = clock;
    }

    @Override
    public UserDetails loadUserByUsername(String username) {
        String email = username == null ? "" : username.strip().toLowerCase(Locale.ROOT);
        AdminUser admin = admins.findByEmail(email)
                .orElseThrow(() -> new UsernameNotFoundException("Admin not found"));
        boolean locked = admin.getLockedUntil() != null
                && admin.getLockedUntil().isAfter(clock.instant());
        return User.withUsername(admin.getEmail())
                .password(admin.getPasswordHash())
                .roles("ADMIN")
                .accountLocked(locked)
                .build();
    }
}
