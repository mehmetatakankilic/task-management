package com.mehmetatakankilic.taskmanagement.domain.task;

/**
 * Type of task; determines whether software delivery metadata (branch/MR) applies.
 * Mirrors {@code tasks.task_type} CHECK constraint.
 */
public enum TaskType {
    SOFTWARE,
    GENERAL
}
