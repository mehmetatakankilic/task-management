package com.mehmetatakankilic.taskmanagement.domain.invitation;

/**
 * Target scope of an invitation.
 * Mirrors {@code invitations.scope} CHECK constraint.
 */
public enum InvitationScope {
    WORKSPACE,
    PROJECT
}
