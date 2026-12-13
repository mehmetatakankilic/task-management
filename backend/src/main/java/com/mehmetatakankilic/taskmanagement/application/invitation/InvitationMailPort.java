package com.mehmetatakankilic.taskmanagement.application.invitation;

import com.mehmetatakankilic.taskmanagement.domain.invitation.InvitationScope;

/**
 * Outbound port for delivering workspace and project invitation emails.
 */
public interface InvitationMailPort {

    /**
     * @return {@code true} if the delivery succeeded, {@code false} if delivery failed.
     */
    boolean sendInvitation(String recipientEmail, InvitationScope scope, String rawToken);
}
