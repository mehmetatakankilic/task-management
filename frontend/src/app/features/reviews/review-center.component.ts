import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  GitBranch,
  GitPullRequest,
  LucideAngularModule,
  RotateCcw,
} from 'lucide-angular';
import { ReviewApiService } from '../../core/api';
import { ReviewDecision, SubmissionStatus } from '../../core/models';
import { ApiSyncService } from '../../core/services/api-sync.service';
import { AuthService } from '../../core/services/auth.service';
import { PermissionService } from '../../core/services/permission.service';
import { WorkspaceStoreService } from '../../core/services/workspace-store.service';

@Component({
  selector: 'app-review-center',
  standalone: true,
  imports: [RouterLink, LucideAngularModule],
  templateUrl: './review-center.component.html',
  styleUrl: './review-center.component.scss',
})
export class ReviewCenterComponent {
  readonly store = inject(WorkspaceStoreService);
  readonly permissions = inject(PermissionService);
  private readonly auth = inject(AuthService);
  private readonly reviewApi = inject(ReviewApiService);
  private readonly apiSync = inject(ApiSyncService);

  readonly backIcon = ArrowLeft;
  readonly checkIcon = CheckCircle2;
  readonly undoIcon = RotateCcw;
  readonly branchIcon = GitBranch;
  readonly linkIcon = ExternalLink;
  readonly reviewIcon = GitPullRequest;
  readonly ReviewDecision = ReviewDecision;

  readonly wsId = computed(() => this.store.activeWorkspaceId());
  readonly scopedProject = computed(() => this.store.activeProject());

  readonly activeTab = signal<'PENDING' | 'HISTORY'>('PENDING');
  readonly notice = signal<string | null>(null);
  readonly noticeError = signal(false);
  private readonly feedbackMap = signal<Record<string, string>>({});

  readonly pendingItems = computed(() => {
    const pid = this.store.activeProjectId();
    const list = this.store.pendingReviewTasks().filter((t) => (pid ? t.projectId === pid : true));
    return list.map((task) => ({
      task,
      project: this.store.getProjectById(task.projectId),
      assignee: this.store.getUserById(task.assigneeId),
      submission: this.store
        .getTaskSubmissions(task.id)
        .find((s) => s.status === SubmissionStatus.PENDING_REVIEW),
    }));
  });

  readonly pastReviews = computed(() => {
    const pid = this.store.activeProjectId();
    const visibleProjectIds = new Set(this.store.contentAccessibleProjects().map((p) => p.id));
    return this.store.reviews().filter((rev) => {
      const t = this.store.getTaskById(rev.taskId);
      if (!t || !visibleProjectIds.has(t.projectId)) return false;
      return pid ? t.projectId === pid : true;
    });
  });

  getFeedback(taskId: string): string {
    return this.feedbackMap()[taskId] ?? '';
  }

  setFeedback(taskId: string, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.feedbackMap.update((map) => ({ ...map, [taskId]: value }));
  }

  approve(taskId: string): void {
    const task = this.store.getTaskById(taskId);
    const sub = this.store
      .getTaskSubmissions(taskId)
      .find((s) => s.status === SubmissionStatus.PENDING_REVIEW);
    if (this.auth.apiMode() && task && sub) {
      this.reviewApi
        .approve(task.workspaceId, task.projectId, task.id, sub.id, task.version, this.getFeedback(taskId) || null)
        .subscribe({
          next: () => {
            this.apiSync.syncProject(task.workspaceId, task.projectId).subscribe();
            this.showNotice('Görev onaylandı ve Tamamlandı durumuna alındı.', false);
          },
          error: (err) => this.showNotice(err?.message ?? 'Onaylanamadı.', true),
        });
      return;
    }
    const res = this.store.approveTask(taskId, this.getFeedback(taskId));
    this.showNotice(res.ok ? 'Görev onaylandı ve Tamamlandı durumuna alındı.' : res.error!, !res.ok);
  }

  requestRevision(taskId: string): void {
    const task = this.store.getTaskById(taskId);
    const sub = this.store
      .getTaskSubmissions(taskId)
      .find((s) => s.status === SubmissionStatus.PENDING_REVIEW);
    const feedback = this.getFeedback(taskId).trim();
    if (this.auth.apiMode() && task && sub) {
      if (!feedback) {
        this.showNotice('Revizyon açıklaması zorunludur.', true);
        return;
      }
      this.reviewApi
        .requestRevision(task.workspaceId, task.projectId, task.id, sub.id, task.version, feedback)
        .subscribe({
          next: () => {
            this.apiSync.syncProject(task.workspaceId, task.projectId).subscribe();
            this.showNotice('Revizyon talebi geliştiriciye iletildi.', false);
          },
          error: (err) => this.showNotice(err?.message ?? 'Revizyon gönderilemedi.', true),
        });
      return;
    }
    const res = this.store.requestRevision(taskId, feedback);
    this.showNotice(res.ok ? 'Revizyon talebi geliştiriciye iletildi.' : res.error!, !res.ok);
  }

  formatDate(iso: string): string {
    return new Date(iso).toLocaleString('tr-TR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  }

  private showNotice(msg: string, isError: boolean): void {
    this.notice.set(msg);
    this.noticeError.set(isError);
    setTimeout(() => this.notice.set(null), 4000);
  }
}
