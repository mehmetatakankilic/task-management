package com.mehmetatakankilic.taskmanagement.domain.task;

/**
 * Workflow state of a task.
 * Mirrors {@code tasks.status} CHECK constraint.
 */
public enum TaskStatus {
    TODO,
    IN_PROGRESS,
    IN_REVIEW,
    DONE
}
