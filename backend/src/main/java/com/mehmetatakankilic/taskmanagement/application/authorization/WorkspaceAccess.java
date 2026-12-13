package com.mehmetatakankilic.taskmanagement.application.authorization;

import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceEntity;
import com.mehmetatakankilic.taskmanagement.infrastructure.persistence.workspace.WorkspaceMemberEntity;

/**
 * Verified active workspace membership context for the current actor.
 */
public record WorkspaceAccess(
        WorkspaceEntity workspace,
        WorkspaceMemberEntity member
) {
}
