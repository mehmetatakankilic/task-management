package com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface WorkspaceSettingsRepository extends JpaRepository<WorkspaceSettingsEntity, UUID> {
}
