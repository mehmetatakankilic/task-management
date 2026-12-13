package com.mehmetatakankilic.taskmanagement.domain.task;

/**
 * Human review decision for a task submission.
 * Mirrors {@code task_reviews.decision} CHECK constraint.
 */
public enum ReviewDecision {
    APPROVED,
    REVISION_REQUESTED
}
