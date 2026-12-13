package com.mehmetatakankilic.taskmanagement.infrastructure.persistence.task;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface TaskProgressNoteRepository extends JpaRepository<TaskProgressNoteEntity, UUID> {

    Page<TaskProgressNoteEntity> findByWorkspaceIdAndProjectIdAndTaskIdOrderByCreatedAtAsc(
            UUID workspaceId,
            UUID projectId,
            UUID taskId,
            Pageable pageable
    );
}
