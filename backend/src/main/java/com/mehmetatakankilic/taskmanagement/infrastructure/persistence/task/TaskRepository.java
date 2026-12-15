package com.mehmetatakankilic.taskmanagement.infrastructure.persistence.task;

import com.mehmetatakankilic.taskmanagement.domain.task.TaskStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface TaskRepository extends JpaRepository<TaskEntity, UUID> {

    Optional<TaskEntity> findByIdAndWorkspaceIdAndProjectId(UUID id, UUID workspaceId, UUID projectId);

    Page<TaskEntity> findByWorkspaceIdAndProjectIdOrderByTaskNumberAsc(
            UUID workspaceId,
            UUID projectId,
            Pageable pageable
    );

    Page<TaskEntity> findByWorkspaceIdAndProjectIdAndStatusOrderByTaskNumberAsc(
            UUID workspaceId,
            UUID projectId,
            TaskStatus status,
            Pageable pageable
    );

    Page<TaskEntity> findByAssigneeMemberIdIn(Collection<UUID> assigneeMemberIds, Pageable pageable);

    boolean existsByAssigneeMemberIdAndStatusIn(UUID assigneeMemberId, Collection<TaskStatus> statuses);

    List<TaskEntity> findByAssigneeMemberIdAndStatus(UUID assigneeMemberId, TaskStatus status);
}
