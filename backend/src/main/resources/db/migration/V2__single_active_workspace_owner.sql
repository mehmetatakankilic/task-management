-- Flyway V2: Enforce at most one active OWNER per workspace at the database level.
-- Complements WorkspaceService.transferOwnership (which flushes demotion before promotion).

CREATE UNIQUE INDEX uq_workspace_single_owner
    ON workspace_members (workspace_id)
    WHERE role = 'OWNER' AND status = 'ACTIVE';
