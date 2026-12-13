package com.mehmetatakankilic.taskmanagement.domain.task;

/**
 * Outcome status of a task submission snapshot.
 * Mirrors {@code task_submissions.status} CHECK constraint.
 */
public enum SubmissionStatus {
    PENDING_REVIEW,
    APPROVED,
    REVISION_REQUESTED,
    AUTO_COMPLETED
}
