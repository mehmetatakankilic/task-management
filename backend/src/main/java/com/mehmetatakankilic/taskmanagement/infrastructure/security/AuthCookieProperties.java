package com.mehmetatakankilic.taskmanagement.infrastructure.security;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;
import java.util.List;

/**
 * Security cookie, CORS allowlist, and session TTL settings configured via {@code app.security.*}.
 */
@ConfigurationProperties(prefix = "app.security")
public class AuthCookieProperties {

    private String sessionCookieName = "tm_session";
    private boolean secureCookie = false;
    private long sessionTtlHours = 12;
    private long emailVerifyTtlHours = 24;
    private long passwordResetTtlMinutes = 60;
    private List<String> allowedOrigins = List.of("http://localhost:4200");

    public String getSessionCookieName() {
        return sessionCookieName;
    }

    public void setSessionCookieName(String sessionCookieName) {
        this.sessionCookieName = sessionCookieName;
    }

    public boolean isSecureCookie() {
        return secureCookie;
    }

    public void setSecureCookie(boolean secureCookie) {
        this.secureCookie = secureCookie;
    }

    public long getSessionTtlHours() {
        return sessionTtlHours;
    }

    public void setSessionTtlHours(long sessionTtlHours) {
        this.sessionTtlHours = sessionTtlHours;
    }

    public Duration sessionTtl() {
        return Duration.ofHours(sessionTtlHours);
    }

    public long getEmailVerifyTtlHours() {
        return emailVerifyTtlHours;
    }

    public void setEmailVerifyTtlHours(long emailVerifyTtlHours) {
        this.emailVerifyTtlHours = emailVerifyTtlHours;
    }

    public Duration emailVerifyTtl() {
        return Duration.ofHours(emailVerifyTtlHours);
    }

    public long getPasswordResetTtlMinutes() {
        return passwordResetTtlMinutes;
    }

    public void setPasswordResetTtlMinutes(long passwordResetTtlMinutes) {
        this.passwordResetTtlMinutes = passwordResetTtlMinutes;
    }

    public Duration passwordResetTtl() {
        return Duration.ofMinutes(passwordResetTtlMinutes);
    }

    public List<String> getAllowedOrigins() {
        return allowedOrigins;
    }

    public void setAllowedOrigins(List<String> allowedOrigins) {
        this.allowedOrigins = allowedOrigins == null ? List.of() : List.copyOf(allowedOrigins);
    }
}
