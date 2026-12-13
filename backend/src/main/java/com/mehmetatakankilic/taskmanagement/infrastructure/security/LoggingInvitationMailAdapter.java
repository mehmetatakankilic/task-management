package com.mehmetatakankilic.taskmanagement.infrastructure.security;

import com.mehmetatakankilic.taskmanagement.application.invitation.InvitationMailPort;
import com.mehmetatakankilic.taskmanagement.domain.invitation.InvitationScope;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/**
 * Development adapter for {@link InvitationMailPort}. Logs outgoing invitations to console.
 */
@Component
public class LoggingInvitationMailAdapter implements InvitationMailPort {

    private static final Logger log = LoggerFactory.getLogger(LoggingInvitationMailAdapter.class);

    @Override
    public boolean sendInvitation(String recipientEmail, InvitationScope scope, String rawToken) {
        log.info("[DEV-MAIL] {} invitation sent to {} (token={})", scope, recipientEmail, rawToken);
        return true;
    }
}
