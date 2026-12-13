package com.mehmetatakankilic.taskmanagement.domain.invitation;

/**
 * Lifecycle status of an invitation.
 * Mirrors {@code invitations.status} CHECK constraint.
 */
public enum InvitationStatus {
    PENDING,
    ACCEPTED,
    EXPIRED,
    REVOKED
}
