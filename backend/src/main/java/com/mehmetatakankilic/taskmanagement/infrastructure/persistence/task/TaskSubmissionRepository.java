package com.mehmetatakankilic.taskmanagement.infrastructure.persistence.task;

import com.mehmetatakankilic.taskmanagement.domain.task.SubmissionStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface TaskSubmissionRepository extends JpaRepository<TaskSubmissionEntity, UUID> {

    Optional<TaskSubmissionEntity> findByIdAndWorkspaceIdAndProjectIdAndTaskId(
            UUID id,
            UUID workspaceId,
            UUID projectId,
            UUID taskId
    );

    Optional<TaskSubmissionEntity> findByTaskIdAndStatus(UUID taskId, SubmissionStatus status);

    Page<TaskSubmissionEntity> findByWorkspaceIdAndProjectIdAndTaskIdOrderByAttemptNumberDesc(
            UUID workspaceId,
            UUID projectId,
            UUID taskId,
            Pageable pageable
    );

    Page<TaskSubmissionEntity> findByWorkspaceIdAndProjectIdAndStatusOrderBySubmittedAtAsc(
            UUID workspaceId,
            UUID projectId,
            SubmissionStatus status,
            Pageable pageable
    );

    int countByTaskId(UUID taskId);
}
