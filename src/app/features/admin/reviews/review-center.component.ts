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
import { ReviewDecision, SubmissionStatus } from '../../../core/models';
import { PermissionService } from '../../../core/services/permission.service';
import { WorkspaceStoreService } from '../../../core/services/workspace-store.service';

@Component({
  selector: 'app-review-center',
  standalone: true,
  imports: [RouterLink, LucideAngularModule],
  template: `
    <div class="reviews-page">
      @if (scopedProject(); as proj) {
        <a
          class="back-link"
          [routerLink]="['/workspaces', wsId(), 'projects', proj.id, 'overview']"
        >
          <lucide-icon [img]="backIcon" [size]="15"></lucide-icon>
          <span>{{ proj.name }} Özetine Dön</span>
        </a>
      }

      <div class="toolbar">
        <div class="tabs">
          <button
            type="button"
            class="tab-btn"
            [class.active]="activeTab() === 'PENDING'"
            (click)="activeTab.set('PENDING')"
          >
            İnceleme Bekleyenler ({{ pendingItems().length }})
          </button>
          <button
            type="button"
            class="tab-btn"
            [class.active]="activeTab() === 'HISTORY'"
            (click)="activeTab.set('HISTORY')"
          >
            Geçmiş Kararlar ({{ pastReviews().length }})
          </button>
        </div>
      </div>

      @if (notice()) {
        <div class="notice-banner" [class.error]="noticeError()">{{ notice() }}</div>
      }

      @if (activeTab() === 'PENDING') {
        <div class="review-cards">
          @for (item of pendingItems(); track item.task.id) {
            <article class="card review-card">
              <div class="card-head">
                <div class="head-left">
                  <span class="code-pill">{{ item.task.taskKey }}</span>
                  @if (item.submission) {
                    <span class="attempt-pill">Deneme #{{ item.submission.attemptNumber }}</span>
                  }
                  <a
                    class="task-link"
                    [routerLink]="['/workspaces', wsId(), 'projects', item.task.projectId, 'tasks', item.task.id]"
                  >
                    {{ item.task.title }}
                  </a>
                </div>
                <span class="badge badge-review">Onay Bekliyor</span>
              </div>

              <div class="submitter-row">
                <span>Teslim Eden: <strong>{{ item.assignee?.fullName ?? '—' }}</strong></span>
                @if (item.submission?.sourceBranch || item.task.sourceBranch) {
                  <span class="branch-chip">
                    <lucide-icon [img]="branchIcon" [size]="12"></lucide-icon>
                    {{ item.submission?.sourceBranch ?? item.task.sourceBranch }}
                  </span>
                }
                @if (item.submission?.mergeRequestUrl || item.task.mergeRequestUrl) {
                  <a
                    class="mr-link"
                    [href]="item.submission?.mergeRequestUrl ?? item.task.mergeRequestUrl"
                    target="_blank"
                    rel="noopener"
                  >
                    <lucide-icon [img]="linkIcon" [size]="12"></lucide-icon>
                    MR / PR Aç
                  </a>
                }
              </div>

              @if (item.submission?.submissionNote) {
                <p class="summary-box">{{ item.submission?.submissionNote }}</p>
              }

              @if (permissions.canDecideTaskReview(item.task.id)) {
                <div class="decision-bar">
                  <input
                    type="text"
                    class="feedback-input"
                    placeholder="Onay notu veya revizyon açıklaması (revizyon için zorunlu)..."
                    [value]="getFeedback(item.task.id)"
                    (input)="setFeedback(item.task.id, $event)"
                  />
                  <div class="decision-actions">
                    <button
                      type="button"
                      class="btn btn-danger-outline"
                      (click)="requestRevision(item.task.id)"
                    >
                      <lucide-icon [img]="undoIcon" [size]="14"></lucide-icon>
                      <span>Revizyon İste</span>
                    </button>
                    <button type="button" class="btn btn-primary" (click)="approve(item.task.id)">
                      <lucide-icon [img]="checkIcon" [size]="14"></lucide-icon>
                      <span>Onayla</span>
                    </button>
                  </div>
                </div>
              } @else {
                <p class="self-warn">Kendi tesliminizi onaylayamazsınız (ST-05).</p>
              }
            </article>
          } @empty {
            <div class="card empty-card">
              <lucide-icon [img]="reviewIcon" [size]="28"></lucide-icon>
              <p>Şu anda inceleme bekleyen görev bulunmuyor.</p>
            </div>
          }
        </div>
      } @else {
        <div class="card history-card">
          @for (rev of pastReviews(); track rev.id) {
            @let task = store.getTaskById(rev.taskId);
            @let reviewer = store.getUserById(rev.reviewerId);
            <div class="history-row">
              <div class="history-top">
                <a
                  class="task-link"
                  [routerLink]="['/workspaces', wsId(), 'projects', task?.projectId ?? '', 'tasks', rev.taskId]"
                >
                  {{ task?.taskKey }} — {{ task?.title }}
                </a>
                <span
                  class="badge"
                  [class.badge-done]="rev.decision === ReviewDecision.APPROVED"
                  [class.badge-review]="rev.decision === ReviewDecision.REVISION_REQUESTED"
                >
                  {{ rev.decision === ReviewDecision.APPROVED ? 'Onaylandı' : 'Revizyon İstendi' }}
                </span>
              </div>
              <p class="history-feedback">{{ rev.feedback }}</p>
              <span class="history-meta">
                İnceleyen: {{ reviewer?.fullName ?? '—' }} · {{ formatDate(rev.reviewedAt) }}
              </span>
            </div>
          } @empty {
            <div class="empty-card">Henüz inceleme geçmişi yok.</div>
          }
        </div>
      }
    </div>
  `,
  styles: `
    .reviews-page { display: flex; flex-direction: column; gap: 16px; }
    .back-link { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; color: var(--text-secondary); }
    .tabs {
      display: inline-flex;
      gap: 4px;
      padding: 4px;
      background-color: var(--bg-surface);
      border: 1px solid var(--border-default);
      border-radius: var(--radius-md);
    }
    .tab-btn {
      height: 28px;
      padding: 0 12px;
      border: none;
      border-radius: var(--radius-sm);
      background: transparent;
      color: var(--text-secondary);
      font-size: 12.5px;
      font-weight: 500;
      &.active { background-color: var(--color-primary-soft); color: var(--color-primary); font-weight: 600; }
    }
    .notice-banner {
      padding: 10px 14px;
      border-radius: var(--radius-md);
      background-color: var(--status-done-bg);
      color: var(--status-done-text);
      font-size: 13px;
      &.error { background-color: var(--status-danger-bg); color: var(--status-danger-text); }
    }
    .review-cards { display: flex; flex-direction: column; gap: 14px; }
    .review-card { padding: 20px; display: flex; flex-direction: column; gap: 12px; }
    .card-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
    .head-left { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .code-pill, .attempt-pill {
      padding: 2px 8px;
      border-radius: var(--radius-xs);
      background-color: var(--bg-subtle);
      font-size: 11.5px;
      font-weight: 700;
      color: var(--text-secondary);
    }
    .task-link { font-size: 14.5px; font-weight: 600; &:hover { color: var(--color-primary); } }
    .submitter-row { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; font-size: 12.5px; color: var(--text-secondary); }
    .branch-chip { display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: var(--radius-xs); background-color: var(--bg-subtle); font-family: monospace; font-size: 11.5px; }
    .mr-link { display: inline-flex; align-items: center; gap: 4px; font-size: 12px; font-weight: 500; color: var(--color-primary); }
    .summary-box { padding: 12px 14px; border-radius: var(--radius-md); background-color: var(--bg-canvas); border: 1px solid var(--border-subtle); font-size: 13px; color: var(--text-secondary); }
    .decision-bar { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; padding-top: 4px; }
    .feedback-input { flex: 1; min-width: 240px; height: 36px; padding: 0 12px; border-radius: var(--radius-md); border: 1px solid var(--border-default); background-color: var(--bg-surface); font-size: 13px; }
    .decision-actions { display: flex; gap: 8px; }
    .btn-danger-outline { background: transparent; color: var(--status-danger-text); border: 1px solid var(--status-danger-text); &:hover { background-color: var(--status-danger-bg); } }
    .self-warn { font-size: 12px; color: var(--status-danger-text); font-weight: 500; }
    .history-card { overflow: hidden; }
    .history-row { padding: 16px 20px; border-bottom: 1px solid var(--border-subtle); display: flex; flex-direction: column; gap: 6px; &:last-child { border-bottom: none; } }
    .history-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
    .history-feedback { font-size: 13px; color: var(--text-secondary); }
    .history-meta { font-size: 11.5px; color: var(--text-muted); }
    .empty-card { padding: 40px 20px; display: flex; flex-direction: column; align-items: center; gap: 10px; color: var(--text-muted); }
  `,
})
export class ReviewCenterComponent {
  readonly store = inject(WorkspaceStoreService);
  readonly permissions = inject(PermissionService);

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
    const res = this.store.approveTask(taskId, this.getFeedback(taskId));
    this.showNotice(res.ok ? 'Görev onaylandı ve Tamamlandı durumuna alındı.' : res.error!, !res.ok);
  }

  requestRevision(taskId: string): void {
    const res = this.store.requestRevision(taskId, this.getFeedback(taskId));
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
