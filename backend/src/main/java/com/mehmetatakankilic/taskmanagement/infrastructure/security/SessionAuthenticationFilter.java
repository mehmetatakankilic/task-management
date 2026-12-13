package com.mehmetatakankilic.taskmanagement.infrastructure.security;

import com.mehmetatakankilic.taskmanagement.application.auth.AuthenticatedUser;
import com.mehmetatakankilic.taskmanagement.domain.identity.UserStatus;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.identity.UserEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.identity.UserRepository;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.identity.UserSessionEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.identity.UserSessionRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

/**
 * Authenticates requests carrying an opaque {@code HttpOnly} session cookie by validating
 * its SHA-256 hash against active, non-expired {@code user_sessions} and {@code ACTIVE} users.
 */
@Component
public class SessionAuthenticationFilter extends OncePerRequestFilter {

    private final AuthCookieProperties cookieProperties;
    private final TokenHashingService tokenHashingService;
    private final UserSessionRepository userSessionRepository;
    private final UserRepository userRepository;
    private final Clock clock;

    public SessionAuthenticationFilter(
            AuthCookieProperties cookieProperties,
            TokenHashingService tokenHashingService,
            UserSessionRepository userSessionRepository,
            UserRepository userRepository,
            Clock clock
    ) {
        this.cookieProperties = cookieProperties;
        this.tokenHashingService = tokenHashingService;
        this.userSessionRepository = userSessionRepository;
        this.userRepository = userRepository;
        this.clock = clock;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        if (SecurityContextHolder.getContext().getAuthentication() == null) {
            extractSessionCookie(request).ifPresent(rawToken -> authenticate(rawToken, request));
        }
        filterChain.doFilter(request, response);
    }

    private void authenticate(String rawToken, HttpServletRequest request) {
        String tokenHash = tokenHashingService.sha256Hex(rawToken);
        Instant now = clock.instant();

        Optional<UserSessionEntity> sessionOpt = userSessionRepository.findByTokenHash(tokenHash);
        if (sessionOpt.isEmpty()) {
            return;
        }

        UserSessionEntity session = sessionOpt.get();
        if (session.getRevokedAt() != null || !session.getExpiresAt().isAfter(now)) {
            return;
        }

        Optional<UserEntity> userOpt = userRepository.findById(session.getUserId());
        if (userOpt.isEmpty() || userOpt.get().getStatus() != UserStatus.ACTIVE) {
            return;
        }

        UserEntity user = userOpt.get();
        AuthenticatedUser principal = new AuthenticatedUser(
                user.getId(),
                user.getEmail(),
                user.getFullName(),
                user.getPlatformRole(),
                session.getId(),
                session.getExpiresAt()
        );

        var authorities = List.of(new SimpleGrantedAuthority("ROLE_" + user.getPlatformRole().name()));
        var authentication = new UsernamePasswordAuthenticationToken(principal, null, authorities);
        authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
        SecurityContextHolder.getContext().setAuthentication(authentication);
    }

    private Optional<String> extractSessionCookie(HttpServletRequest request) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) {
            return Optional.empty();
        }
        String targetName = cookieProperties.getSessionCookieName();
        for (Cookie cookie : cookies) {
            if (targetName.equals(cookie.getName()) && cookie.getValue() != null && !cookie.getValue().isBlank()) {
                return Optional.of(cookie.getValue());
            }
        }
        return Optional.empty();
    }
}
