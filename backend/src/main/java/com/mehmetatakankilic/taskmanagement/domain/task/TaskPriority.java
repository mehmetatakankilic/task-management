package com.mehmetatakankilic.taskmanagement.domain.task;

/**
 * Priority level of a task.
 * Mirrors {@code tasks.priority} CHECK constraint.
 */
public enum TaskPriority {
    LOW,
    MEDIUM,
    HIGH,
    CRITICAL
}
