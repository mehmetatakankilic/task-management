package com.mehmetatakankilic.taskmanagement.domain.invitation;

/**
 * Email delivery status of an invitation.
 * Mirrors {@code invitations.delivery_status} CHECK constraint.
 */
public enum InvitationDeliveryStatus {
    PENDING,
    SENT,
    FAILED
}
