package com.mehmetatakankilic.taskmanagement.infrastructure.security;

import com.mehmetatakankilic.taskmanagement.application.auth.AuthMailPort;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/**
 * Development adapter for {@link AuthMailPort}. Logs outgoing verification and reset flows
 * instead of sending real emails until an SMTP adapter is configured.
 */
@Component
public class LoggingAuthMailAdapter implements AuthMailPort {

    private static final Logger log = LoggerFactory.getLogger(LoggingAuthMailAdapter.class);

    @Override
    public void sendEmailVerification(String recipientEmail, String fullName, String rawToken) {
        log.info("[DEV-MAIL] Email verification requested for {} (token={})", recipientEmail, rawToken);
    }

    @Override
    public void sendPasswordReset(String recipientEmail, String fullName, String rawToken) {
        log.info("[DEV-MAIL] Password reset requested for {} (token={})", recipientEmail, rawToken);
    }
}
