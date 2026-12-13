package com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface ProjectSettingsRepository extends JpaRepository<ProjectSettingsEntity, UUID> {

    Optional<ProjectSettingsEntity> findByProjectIdAndWorkspaceId(UUID projectId, UUID workspaceId);
}
