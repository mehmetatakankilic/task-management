package com.mehmetatakankilic.taskmanagement.application.authorization;

import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectMemberEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.project.ProjectSettingsEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceMemberEntity;

/**
 * Verified project access context.
 * {@code projectMember} is always non-null for private content operations, and may be null
 * only when a Workspace OWNER/ADMIN exercises explicit project membership/invitation management.
 */
public record ProjectAccess(
        WorkspaceEntity workspace,
        WorkspaceMemberEntity workspaceMember,
        ProjectEntity project,
        ProjectSettingsEntity settings,
        ProjectMemberEntity projectMember
) {
}
