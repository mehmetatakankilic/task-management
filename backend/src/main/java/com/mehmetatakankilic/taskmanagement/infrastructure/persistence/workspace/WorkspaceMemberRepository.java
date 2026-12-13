package com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace;

import com.mehmetatakankilic.taskmanagement.domain.workspace.WorkspaceMemberStatus;
import com.mehmetatakankilic.taskmanagement.domain.workspace.WorkspaceRole;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface WorkspaceMemberRepository extends JpaRepository<WorkspaceMemberEntity, UUID> {

    Optional<WorkspaceMemberEntity> findByWorkspaceIdAndUserIdAndStatus(
            UUID workspaceId,
            UUID userId,
            WorkspaceMemberStatus status
    );

    Optional<WorkspaceMemberEntity> findByIdAndWorkspaceId(UUID id, UUID workspaceId);

    List<WorkspaceMemberEntity> findByUserIdAndStatus(UUID userId, WorkspaceMemberStatus status);

    Page<WorkspaceMemberEntity> findByWorkspaceIdAndStatus(
            UUID workspaceId,
            WorkspaceMemberStatus status,
            Pageable pageable
    );

    long countByWorkspaceIdAndRoleAndStatus(
            UUID workspaceId,
            WorkspaceRole role,
            WorkspaceMemberStatus status
    );
}
