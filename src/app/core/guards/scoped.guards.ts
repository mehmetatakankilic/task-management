import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { WorkspaceStoreService } from '../services/workspace-store.service';
import { WorkspaceRole } from '../models';

export const platformGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const store = inject(WorkspaceStoreService);
  const router = inject(Router);

  if (!auth.isAuthenticated()) {
    return router.createUrlTree(['/login']);
  }
  if (auth.isPlatformAdmin()) {
    store.setActiveProject(null);
    return true;
  }
  return router.createUrlTree(['/workspaces', store.getDefaultWorkspaceId(), 'dashboard']);
};

export const workspaceGuard: CanActivateFn = (route: ActivatedRouteSnapshot) => {
  const auth = inject(AuthService);
  const store = inject(WorkspaceStoreService);
  const router = inject(Router);

  if (!auth.isAuthenticated()) {
    return router.createUrlTree(['/login']);
  }

  const workspaceId = route.paramMap.get('workspaceId');
  if (!workspaceId || !store.getWorkspaceById(workspaceId)) {
    return router.createUrlTree(['/workspaces', store.getDefaultWorkspaceId(), 'dashboard']);
  }

  if (store.getWorkspaceRole(workspaceId) === null) {
    return router.createUrlTree(['/workspaces', store.getDefaultWorkspaceId(), 'dashboard']);
  }

  store.setActiveWorkspace(workspaceId);
  if (!route.paramMap.get('projectId')) {
    store.setActiveProject(null);
  }
  return true;
};

/**
 * AD-01: Proje içeriğine (overview, board, tasks, reviews, settings) yalnızca aktif proje üyeleri erişebilir.
 * Workspace OWNER/ADMIN yalnızca üye yönetimi (/members) rotasına metadata seviyesinde girebilir.
 */
export const projectGuard: CanActivateFn = (route: ActivatedRouteSnapshot) => {
  const auth = inject(AuthService);
  const store = inject(WorkspaceStoreService);
  const router = inject(Router);

  if (!auth.isAuthenticated()) {
    return router.createUrlTree(['/login']);
  }

  const workspaceId = route.paramMap.get('workspaceId') ?? store.getDefaultWorkspaceId();
  const projectId = route.paramMap.get('projectId');
  const project = projectId ? store.getProjectById(projectId) : undefined;

  if (!project || project.workspaceId !== workspaceId) {
    return router.createUrlTree(['/workspaces', workspaceId, 'projects']);
  }

  const isProjectMember = store.isProjectContentAccessible(project.id);
  const wsRole = store.getWorkspaceRole(workspaceId);
  const isWsAdmin = wsRole === WorkspaceRole.OWNER || wsRole === WorkspaceRole.ADMIN;

  if (!isProjectMember && !isWsAdmin) {
    return router.createUrlTree(['/workspaces', workspaceId, 'projects']);
  }

  store.setActiveWorkspace(workspaceId);
  store.setActiveProject(project.id);
  return true;
};
