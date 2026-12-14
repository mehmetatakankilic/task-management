import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  GitBranch,
  Hand,
  LucideAngularModule,
  Play,
  RotateCcw,
  Send,
} from 'lucide-angular';
import { ReviewApiService, TaskApiService } from '../../../core/api';
import {
  ReviewDecision,
  SUBMISSION_STATUS_LABELS,
  SubmissionStatus,
  TASK_PRIORITY_LABELS,
  TASK_STATUS_LABELS,
  TASK_TYPE_LABELS,
  TaskStatus,
  TaskType,
} from '../../../core/models';
import { ApiSyncService } from '../../../core/services/api-sync.service';
import { AuthService } from '../../../core/services/auth.service';
import { PermissionService } from '../../../core/services/permission.service';
import { WorkspaceStoreService } from '../../../core/services/workspace-store.service';

@Component({
  selector: 'app-task-detail',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, LucideAngularModule],
  templateUrl: './task-detail.component.html',
  styleUrl: './task-detail.component.scss',
})
export class TaskDetailComponent implements OnInit {
  readonly store = inject(WorkspaceStoreService);
  readonly auth = inject(AuthService);
  readonly permissions = inject(PermissionService);
  private readonly taskApi = inject(TaskApiService);
  private readonly reviewApi = inject(ReviewApiService);
  private readonly apiSync = inject(ApiSyncService);
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder);

  readonly backIcon = ArrowLeft;
  readonly handIcon = Hand;
  readonly playIcon = Play;
  readonly undoIcon = RotateCcw;
  readonly branchIcon = GitBranch;
  readonly sendIcon = Send;
  readonly checkIcon = CheckCircle2;
  readonly alertIcon = AlertCircle;
  readonly linkIcon = ExternalLink;

  readonly TaskStatus = TaskStatus;
  readonly TaskType = TaskType;
  readonly ReviewDecision = ReviewDecision;
  readonly statusLabels = TASK_STATUS_LABELS;
  readonly priorityLabels = TASK_PRIORITY_LABELS;
  readonly typeLabels = TASK_TYPE_LABELS;
  readonly subStatusLabels = SUBMISSION_STATUS_LABELS;

  private readonly taskId =
    this.route.snapshot.paramMap.get('taskId') ?? this.route.snapshot.paramMap.get('id') ?? '';

  readonly task = computed(() => this.store.getTaskById(this.taskId));
  readonly project = computed(() => this.store.getProjectById(this.task()?.projectId));
  readonly submissions = computed(() => this.store.getTaskSubmissions(this.taskId));
  readonly latestReview = computed(() => this.store.getTaskReviews(this.taskId).at(0));
  readonly activities = computed(() => this.store.getTaskActivities(this.taskId));

  readonly isTaskOwner = computed(
    () => this.task()?.assigneeId === this.auth.currentUser().id
  );

  readonly canClaim = computed(() => {
    const t = this.task();
    return Boolean(t && this.permissions.canClaimTask(t.projectId) && t.status === TaskStatus.TODO && !t.assigneeId);
  });

  readonly canStart = computed(() => {
    const t = this.task();
    return Boolean(
      t &&
        t.status === TaskStatus.TODO &&
        this.isTaskOwner() &&
        this.permissions.canWorkOnProjectTasks(t.projectId)
    );
  });

  readonly canRelease = computed(() => {
    const t = this.task();
    return Boolean(
      t &&
        t.status === TaskStatus.IN_PROGRESS &&
        (this.isTaskOwner() || this.permissions.canAssignTask(t.projectId)) &&
        this.permissions.canReleaseTask(t.projectId)
    );
  });

  readonly backRoute = computed(() => {
    const wsId = this.store.activeWorkspaceId();
    const pid = this.task()?.projectId ?? this.store.activeProjectId() ?? 'proj-1';
    return ['/workspaces', wsId, 'projects', pid, 'board'];
  });

  readonly bannerMessage = signal<string | null>(null);
  readonly bannerError = signal(false);

  readonly submissionForm = this.fb.nonNullable.group({
    sourceBranch: [this.task()?.sourceBranch ?? ''],
    mergeRequestUrl: [this.task()?.mergeRequestUrl ?? ''],
    submissionNote: [''],
  });

  readonly noteForm = this.fb.nonNullable.group({
    body: ['', [Validators.required, Validators.minLength(2)]],
  });

  readonly reviewForm = this.fb.nonNullable.group({
    feedback: [''],
  });

  ngOnInit(): void {
    const wsId = this.route.parent?.snapshot.paramMap.get('workspaceId') ?? this.store.activeWorkspaceId();
    const projId = this.route.parent?.snapshot.paramMap.get('projectId') ?? this.store.activeProjectId();
    if (this.auth.apiMode() && wsId && projId && this.taskId) {
      this.apiSync.syncTaskDetail(wsId, projId, this.taskId).subscribe(() => {
        const t = this.task();
        if (t) {
          this.submissionForm.patchValue({
            sourceBranch: t.sourceBranch ?? '',
            mergeRequestUrl: t.mergeRequestUrl ?? '',
          });
        }
      });
    }
  }

  claimTask(): void {
    const t = this.task();
    if (!t) return;
    if (this.auth.apiMode()) {
      this.taskApi.claim(t.workspaceId, t.projectId, t.id, t.version).subscribe({
        next: () => {
          this.apiSync.syncTaskDetail(t.workspaceId, t.projectId, t.id).subscribe();
          this.showBanner('Görevi üstlendiniz.', false);
        },
        error: (err) => this.showBanner(err?.message ?? 'Görev üstlenilemedi.', true),
      });
      return;
    }
    const res = this.store.claimTask(t.id, t.version);
    this.showBanner(res.ok ? 'Görevi üstlendiniz.' : res.error!, !res.ok);
  }

  startTask(): void {
    const t = this.task();
    if (!t) return;
    if (this.auth.apiMode()) {
      this.taskApi.start(t.workspaceId, t.projectId, t.id, t.version).subscribe({
        next: () => {
          this.apiSync.syncTaskDetail(t.workspaceId, t.projectId, t.id).subscribe();
          this.showBanner('Görev başlatıldı (Devam Ediyor).', false);
        },
        error: (err) => this.showBanner(err?.message ?? 'Görev başlatılamadı.', true),
      });
      return;
    }
    const res = this.store.startTask(t.id, t.version);
    this.showBanner(res.ok ? 'Görev başlatıldı (Devam Ediyor).' : res.error!, !res.ok);
  }

  releaseTask(): void {
    const t = this.task();
    if (!t) return;
    if (this.auth.apiMode()) {
      this.taskApi.release(t.workspaceId, t.projectId, t.id, t.version).subscribe({
        next: () => {
          this.apiSync.syncTaskDetail(t.workspaceId, t.projectId, t.id).subscribe();
          this.showBanner('Görev bırakıldı (Yapılacak).', false);
        },
        error: (err) => this.showBanner(err?.message ?? 'Görev bırakılamadı.', true),
      });
      return;
    }
    const res = this.store.releaseTask(t.id, t.version);
    this.showBanner(res.ok ? 'Görev bırakıldı (Yapılacak).' : res.error!, !res.ok);
  }

  saveTechnicalInfo(): void {
    const t = this.task();
    if (!t) return;
    const { sourceBranch, mergeRequestUrl } = this.submissionForm.getRawValue();
    if (this.auth.apiMode()) {
      this.taskApi
        .updateTechnicalInfo(t.workspaceId, t.projectId, t.id, {
          expectedVersion: t.version,
          sourceBranch: sourceBranch.trim() || null,
          targetBranch: t.targetBranch,
          mergeRequestUrl: mergeRequestUrl.trim() || null,
        })
        .subscribe({
          next: () => {
            this.apiSync.syncTaskDetail(t.workspaceId, t.projectId, t.id).subscribe();
            this.showBanner('Teknik bilgiler kaydedildi.', false);
          },
          error: (err) => this.showBanner(err?.message ?? 'Teknik bilgiler kaydedilemedi.', true),
        });
      return;
    }
    const res = this.store.updateTechnicalInfo(t.id, sourceBranch, t.targetBranch, mergeRequestUrl);
    this.showBanner(res.ok ? 'Teknik bilgiler kaydedildi.' : res.error!, !res.ok);
  }

  submitForReview(): void {
    const t = this.task();
    if (!t) return;
    const { sourceBranch, mergeRequestUrl, submissionNote } = this.submissionForm.getRawValue();
    if (this.auth.apiMode()) {
      this.reviewApi
        .submitTask(t.workspaceId, t.projectId, t.id, t.version, submissionNote.trim() || null)
        .subscribe({
          next: () => {
            this.submissionForm.controls.submissionNote.reset('');
            this.apiSync.syncTaskDetail(t.workspaceId, t.projectId, t.id).subscribe();
            this.showBanner('Teslim kaydedildi.', false);
          },
          error: (err) => this.showBanner(err?.message ?? 'Teslim başarısız.', true),
        });
      return;
    }
    const res = this.store.submitTaskForReview({
      taskId: t.id,
      expectedVersion: t.version,
      sourceBranch,
      mergeRequestUrl,
      submissionNote,
    });
    if (res.ok) {
      this.submissionForm.controls.submissionNote.reset('');
      this.showBanner('Teslim kaydedildi.', false);
    } else {
      this.showBanner(res.error ?? 'Teslim başarısız.', true);
    }
  }

  addNote(): void {
    if (this.noteForm.invalid) return;
    const t = this.task();
    const body = this.noteForm.controls.body.value.trim();
    if (this.auth.apiMode() && t) {
      this.taskApi.addProgressNote(t.workspaceId, t.projectId, t.id, t.version, body).subscribe({
        next: () => {
          this.noteForm.reset({ body: '' });
          this.apiSync.syncTaskDetail(t.workspaceId, t.projectId, t.id).subscribe();
        },
        error: (err) => this.showBanner(err?.message ?? 'Not eklenemedi.', true),
      });
      return;
    }
    this.store.addProgressNote(this.taskId, body);
    this.noteForm.reset({ body: '' });
  }

  approveTask(): void {
    const t = this.task();
    const pendingSub = this.submissions().find((s) => s.status === SubmissionStatus.PENDING_REVIEW);
    const feedback = this.reviewForm.controls.feedback.value.trim();
    if (this.auth.apiMode() && t && pendingSub) {
      this.reviewApi
        .approve(t.workspaceId, t.projectId, t.id, pendingSub.id, t.version, feedback || null)
        .subscribe({
          next: () => {
            this.apiSync.syncTaskDetail(t.workspaceId, t.projectId, t.id).subscribe();
            this.showBanner('Görev onaylandı ve tamamlandı.', false);
          },
          error: (err) => this.showBanner(err?.message ?? 'Onaylanamadı.', true),
        });
      return;
    }
    const res = this.store.approveTask(this.taskId, feedback);
    this.showBanner(res.ok ? 'Görev onaylandı ve tamamlandı.' : res.error!, !res.ok);
  }

  requestRevision(): void {
    const t = this.task();
    const pendingSub = this.submissions().find((s) => s.status === SubmissionStatus.PENDING_REVIEW);
    const feedback = this.reviewForm.controls.feedback.value.trim();
    if (this.auth.apiMode() && t && pendingSub) {
      if (!feedback) {
        this.showBanner('Revizyon açıklaması zorunludur.', true);
        return;
      }
      this.reviewApi
        .requestRevision(t.workspaceId, t.projectId, t.id, pendingSub.id, t.version, feedback)
        .subscribe({
          next: () => {
            this.reviewForm.reset({ feedback: '' });
            this.apiSync.syncTaskDetail(t.workspaceId, t.projectId, t.id).subscribe();
            this.showBanner('Revizyon talebi gönderildi.', false);
          },
          error: (err) => this.showBanner(err?.message ?? 'Revizyon gönderilemedi.', true),
        });
      return;
    }
    const res = this.store.requestRevision(this.taskId, feedback);
    if (res.ok) {
      this.reviewForm.reset({ feedback: '' });
      this.showBanner('Revizyon talebi gönderildi.', false);
    } else {
      this.showBanner(res.error ?? 'Revizyon açıklaması zorunludur.', true);
    }
  }

  getStatusClass(status: TaskStatus): string {
    switch (status) {
      case TaskStatus.TODO:
        return 'badge-todo';
      case TaskStatus.IN_PROGRESS:
        return 'badge-progress';
      case TaskStatus.IN_REVIEW:
        return 'badge-review';
      case TaskStatus.DONE:
        return 'badge-done';
    }
  }

  getSubmissionClass(status: SubmissionStatus): string {
    switch (status) {
      case SubmissionStatus.PENDING_REVIEW:
        return 'badge-review';
      case SubmissionStatus.APPROVED:
      case SubmissionStatus.AUTO_COMPLETED:
        return 'badge-done';
      case SubmissionStatus.REVISION_REQUESTED:
        return 'badge-todo';
    }
  }

  formatDate(iso?: string | null): string {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('tr-TR', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  formatDateTime(iso?: string | null): string {
    if (!iso) return '—';
    return new Date(iso).toLocaleString('tr-TR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  }

  private showBanner(msg: string, isError: boolean): void {
    this.bannerMessage.set(msg);
    this.bannerError.set(isError);
    setTimeout(() => this.bannerMessage.set(null), 4000);
  }
}
