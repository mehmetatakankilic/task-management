package com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project;

import com.mehmetatakankilic.taskmanagement.domain.project.ProjectMemberStatus;
import com.mehmetatakankilic.taskmanagement.domain.project.ProjectRole;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ProjectMemberRepository extends JpaRepository<ProjectMemberEntity, UUID> {

    Optional<ProjectMemberEntity> findByIdAndWorkspaceIdAndProjectId(
            UUID id,
            UUID workspaceId,
            UUID projectId
    );

    Optional<ProjectMemberEntity> findByProjectIdAndWorkspaceMemberIdAndStatus(
            UUID projectId,
            UUID workspaceMemberId,
            ProjectMemberStatus status
    );

    List<ProjectMemberEntity> findByWorkspaceMemberIdAndStatus(
            UUID workspaceMemberId,
            ProjectMemberStatus status
    );

    Page<ProjectMemberEntity> findByWorkspaceIdAndProjectIdAndStatus(
            UUID workspaceId,
            UUID projectId,
            ProjectMemberStatus status,
            Pageable pageable
    );

    long countByProjectIdAndRoleAndStatus(
            UUID projectId,
            ProjectRole role,
            ProjectMemberStatus status
    );
}
