package com.mehmetatakankilic.taskmanagement.infrastructure.persistence.invitation;

import com.mehmetatakankilic.taskmanagement.domain.invitation.InvitationScope;
import com.mehmetatakankilic.taskmanagement.domain.invitation.InvitationStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface InvitationRepository extends JpaRepository<InvitationEntity, UUID> {

    Optional<InvitationEntity> findByTokenHash(String tokenHash);

    Optional<InvitationEntity> findByIdAndWorkspaceId(UUID id, UUID workspaceId);

    Optional<InvitationEntity> findByIdAndWorkspaceIdAndProjectId(UUID id, UUID workspaceId, UUID projectId);

    Page<InvitationEntity> findByWorkspaceIdAndScope(
            UUID workspaceId,
            InvitationScope scope,
            Pageable pageable
    );

    Page<InvitationEntity> findByWorkspaceIdAndProjectIdAndScope(
            UUID workspaceId,
            UUID projectId,
            InvitationScope scope,
            Pageable pageable
    );

    boolean existsByWorkspaceIdAndEmailAndScopeAndStatus(
            UUID workspaceId,
            String email,
            InvitationScope scope,
            InvitationStatus status
    );

    boolean existsByProjectIdAndEmailAndScopeAndStatus(
            UUID projectId,
            String email,
            InvitationScope scope,
            InvitationStatus status
    );
}
