package com.mehmetatakankilic.taskmanagement.infrastructure.persistence.audit;

import com.mehmetatakankilic.taskmanagement.domain.audit.AuditScope;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface ActivityLogRepository extends JpaRepository<ActivityLogEntity, UUID> {

    Page<ActivityLogEntity> findByScopeOrderByOccurredAtDesc(AuditScope scope, Pageable pageable);

    Page<ActivityLogEntity> findByScopeAndWorkspaceIdOrderByOccurredAtDesc(
            AuditScope scope,
            UUID workspaceId,
            Pageable pageable
    );

    Page<ActivityLogEntity> findByScopeAndWorkspaceIdAndProjectIdOrderByOccurredAtDesc(
            AuditScope scope,
            UUID workspaceId,
            UUID projectId,
            Pageable pageable
    );
}
