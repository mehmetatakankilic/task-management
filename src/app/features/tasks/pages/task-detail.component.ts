import { Component, computed, inject, signal } from '@angular/core';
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
import { AuthService } from '../../../core/services/auth.service';
import { PermissionService } from '../../../core/services/permission.service';
import { WorkspaceStoreService } from '../../../core/services/workspace-store.service';

@Component({
  selector: 'app-task-detail',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, LucideAngularModule],
  template: `
    @if (task(); as t) {
      <div class="task-detail-page">
        <div class="top-bar">
          <a class="back-link" [routerLink]="backRoute()">
            <lucide-icon [img]="backIcon" [size]="15"></lucide-icon>
            <span>Görev Panosuna Dön</span>
          </a>

          <div class="top-actions">
            @if (canClaim()) {
              <button type="button" class="btn btn-primary" (click)="claimTask()">
                <lucide-icon [img]="handIcon" [size]="15"></lucide-icon>
                <span>Görevi Üstlen</span>
              </button>
            }
            @if (canStart()) {
              <button type="button" class="btn btn-primary" (click)="startTask()">
                <lucide-icon [img]="playIcon" [size]="14"></lucide-icon>
                <span>Görevi Başlat</span>
              </button>
            }
            @if (canRelease()) {
              <button type="button" class="btn btn-secondary" (click)="releaseTask()">
                <lucide-icon [img]="undoIcon" [size]="14"></lucide-icon>
                <span>Görevi Bırak</span>
              </button>
            }
          </div>
        </div>

        @if (bannerMessage()) {
          <div class="alert-banner" [class.error]="bannerError()">
            {{ bannerMessage() }}
          </div>
        }

        <div class="detail-grid">
          <div class="main-col">
            <section class="card content-card">
              <div class="task-header-meta">
                <span class="code-pill">{{ t.taskKey }}</span>
                <span class="type-pill">{{ typeLabels[t.taskType] }}</span>
                <span class="badge" [class]="getStatusClass(t.status)">
                  {{ statusLabels[t.status] }}
                </span>
                <span class="priority-pill" [class]="'priority-' + t.priority.toLowerCase()">
                  {{ priorityLabels[t.priority] }}
                </span>
                <span class="version-pill">v{{ t.version }}</span>
              </div>

              <h2>{{ t.title }}</h2>
              <p class="task-desc">{{ t.description }}</p>
            </section>

            @if (latestReview(); as rev) {
              <section
                class="card review-feedback-card"
                [class.approved]="rev.decision === ReviewDecision.APPROVED"
                [class.revision]="rev.decision === ReviewDecision.REVISION_REQUESTED"
              >
                <div class="feedback-header">
                  <lucide-icon
                    [img]="rev.decision === ReviewDecision.APPROVED ? checkIcon : alertIcon"
                    [size]="16"
                  ></lucide-icon>
                  <strong>
                    {{
                      rev.decision === ReviewDecision.APPROVED
                        ? 'Görev Onaylandı'
                        : 'Revizyon İstendi'
                    }}
                  </strong>
                  <span class="feedback-meta">
                    {{ store.getUserById(rev.reviewerId)?.fullName }} · {{ formatDateTime(rev.reviewedAt) }}
                  </span>
                </div>
                <p>{{ rev.feedback }}</p>
              </section>
            }

            <!-- Geliştirme & Teslim Paneli (Yalnızca görev sahibi + IN_PROGRESS) -->
            @if (isTaskOwner() && t.status === TaskStatus.IN_PROGRESS) {
              <section class="card action-card">
                <div class="section-head">
                  <h3>Teslim Et / Kontrole Gönder</h3>
                  <span>
                    {{
                      project()?.settings?.reviewRequired
                        ? 'Onay zorunlu: Görev İncelemede aşamasına taşınacaktır.'
                        : 'Onay kapalı: Teslim edildiğinde görev otomatik tamamlanacaktır.'
                    }}
                  </span>
                </div>

                <form class="submit-form" [formGroup]="submissionForm" (ngSubmit)="submitForReview()">
                  @if (t.taskType === TaskType.SOFTWARE) {
                    <div class="form-row">
                      <div class="form-field flex-1">
                        <label for="sourceBranch">
                          Çalışılan Branch {{ project()?.settings?.requireBranch ? '*' : '(Opsiyonel)' }}
                        </label>
                        <input
                          id="sourceBranch"
                          type="text"
                          formControlName="sourceBranch"
                          placeholder="Ör: feat/core-103-isolation"
                        />
                      </div>
                      <div class="form-field flex-1">
                        <label for="mergeRequestUrl">
                          Merge / Pull Request URL {{ project()?.settings?.requireMergeRequest ? '*' : '(Opsiyonel)' }}
                        </label>
                        <input
                          id="mergeRequestUrl"
                          type="url"
                          formControlName="mergeRequestUrl"
                          placeholder="https://gitlab.com/org/repo/-/merge_requests/12"
                        />
                      </div>
                    </div>
                  }

                  <div class="form-field">
                    <label for="submissionNote">
                      Teslim Açıklaması {{ project()?.settings?.submissionNotesRequired ? '*' : '(Opsiyonel)' }}
                    </label>
                    <textarea
                      id="submissionNote"
                      rows="3"
                      formControlName="submissionNote"
                      placeholder="Yapılan çalışmalar, kontrol edilmesi gereken noktalar..."
                    ></textarea>
                  </div>

                  <div class="form-actions">
                    @if (t.taskType === TaskType.SOFTWARE) {
                      <button type="button" class="btn btn-secondary" (click)="saveTechnicalInfo()">
                        <lucide-icon [img]="branchIcon" [size]="14"></lucide-icon>
                        <span>Teknik Bilgileri Kaydet</span>
                      </button>
                    }
                    <button type="submit" class="btn btn-primary">
                      <lucide-icon [img]="sendIcon" [size]="14"></lucide-icon>
                      <span>{{ project()?.settings?.reviewRequired ? 'Kontrole Gönder' : 'Teslim Et & Tamamla' }}</span>
                    </button>
                  </div>
                </form>
              </section>

              <section class="card action-card">
                <div class="section-head">
                  <h3>Süreç Notları (Progress Notes)</h3>
                  <span>Geliştirme sırasında ara ilerleme notlarınızı kaydedin (yalnızca eklenir).</span>
                </div>

                <form class="inline-form" [formGroup]="noteForm" (ngSubmit)="addNote()">
                  <input type="text" formControlName="body" placeholder="Ör: Form validasyonları tamamlandı..." />
                  <button type="submit" class="btn btn-secondary">Not Ekle</button>
                </form>

                @if (t.progressNotes.length > 0) {
                  <div class="notes-list">
                    @for (n of t.progressNotes; track n.id) {
                      <div class="note-item">
                        <p>{{ n.body }}</p>
                        <span>{{ store.getUserById(n.authorId)?.fullName }} · {{ formatDateTime(n.createdAt) }}</span>
                      </div>
                    }
                  </div>
                }
              </section>
            }

            <!-- İnceleme Paneli (ST-05: Kendi teslimini onaylama engellenir) -->
            @if (t.status === TaskStatus.IN_REVIEW && permissions.canApproveTask(t.projectId)) {
              <section class="card action-card">
                <div class="section-head">
                  <h3>Kontrol & Onay İşlemi</h3>
                  @if (!permissions.canDecideTaskReview(t.id)) {
                    <span class="self-review-warning">
                      Kendi gönderdiğiniz teslimi onaylayamaz veya revizyon kararı veremezsiniz (ST-05).
                    </span>
                  } @else {
                    <span>Son teslimi inceleyip onaylayabilir veya açıklamayla revizyon isteyebilirsiniz.</span>
                  }
                </div>

                @if (permissions.canDecideTaskReview(t.id)) {
                  <form class="review-form" [formGroup]="reviewForm">
                    <div class="form-field">
                      <label for="rev-feedback">İnceleme / Revizyon Açıklaması (Revizyon için zorunlu)</label>
                      <textarea
                        id="rev-feedback"
                        rows="3"
                        formControlName="feedback"
                        placeholder="Onay notu veya revizyon talebinin detaylarını yazın..."
                      ></textarea>
                    </div>
                    <div class="form-actions">
                      <button type="button" class="btn btn-danger-outline" (click)="requestRevision()">
                        <lucide-icon [img]="undoIcon" [size]="14"></lucide-icon>
                        <span>Revizyon İste</span>
                      </button>
                      <button type="button" class="btn btn-primary" (click)="approveTask()">
                        <lucide-icon [img]="checkIcon" [size]="14"></lucide-icon>
                        <span>Onayla ve Tamamla</span>
                      </button>
                    </div>
                  </form>
                }
              </section>
            }

            <!-- Değişmez Teslim & İnceleme Geçmişi (UC-042) -->
            @if (submissions().length > 0) {
              <section class="card content-card">
                <h3 class="sub-heading">Teslim ve İnceleme Geçmişi ({{ submissions().length }})</h3>
                @for (sub of submissions(); track sub.id) {
                  <div class="submission-box">
                    <div class="sub-meta">
                      <span class="attempt-pill">Deneme #{{ sub.attemptNumber }}</span>
                      <span class="badge" [class]="getSubmissionClass(sub.status)">
                        {{ subStatusLabels[sub.status] }}
                      </span>
                      @if (sub.sourceBranch) {
                        <span class="branch-chip">
                          <lucide-icon [img]="branchIcon" [size]="12"></lucide-icon>
                          {{ sub.sourceBranch }}
                        </span>
                      }
                      @if (sub.mergeRequestUrl) {
                        <a class="mr-link" [href]="sub.mergeRequestUrl" target="_blank" rel="noopener">
                          <lucide-icon [img]="linkIcon" [size]="12"></lucide-icon>
                          MR / PR
                        </a>
                      }
                      <span class="time">{{ formatDateTime(sub.submittedAt) }}</span>
                    </div>
                    @if (sub.submissionNote) {
                      <p class="sub-summary">{{ sub.submissionNote }}</p>
                    }
                    @if (sub.review; as r) {
                      <p class="sub-review-note">
                        <strong>{{ store.getUserById(r.reviewerId)?.fullName }}:</strong> {{ r.feedback }}
                      </p>
                    }
                  </div>
                }
              </section>
            }
          </div>

          <aside class="side-col">
            <section class="card meta-card">
              <h3>Görev Bilgileri</h3>
              <dl class="meta-list">
                <div><dt>Oluşturan</dt><dd>{{ store.getUserById(t.reporterId)?.fullName ?? '—' }}</dd></div>
                <div><dt>Sorumlu</dt><dd>{{ store.getUserById(t.assigneeId)?.fullName ?? 'Atanmadı' }}</dd></div>
                <div><dt>Oluşturulma</dt><dd>{{ formatDate(t.createdAt) }}</dd></div>
                <div><dt>Başlama</dt><dd>{{ t.startedAt ? formatDate(t.startedAt) : '—' }}</dd></div>
                <div><dt>Tamamlanma</dt><dd>{{ t.completedAt ? formatDate(t.completedAt) : '—' }}</dd></div>
                <div><dt>Teslim Tarihi</dt><dd>{{ formatDate(t.dueDate) }}</dd></div>
                @if (t.taskType === TaskType.SOFTWARE) {
                  <div><dt>Source Branch</dt><dd class="mono">{{ t.sourceBranch ?? '—' }}</dd></div>
                  <div><dt>Target Branch</dt><dd class="mono">{{ t.targetBranch ?? project()?.defaultTargetBranch ?? 'main' }}</dd></div>
                }
              </dl>
            </section>

            <section class="card meta-card">
              <h3>İşlem Geçmişi</h3>
              <div class="activity-list">
                @for (a of activities(); track a.id) {
                  <div class="activity-row">
                    <strong>{{ store.getUserById(a.actorId)?.fullName ?? 'Sistem' }}</strong>
                    <p>{{ a.detail }}</p>
                    <span>{{ formatDateTime(a.occurredAt) }}</span>
                  </div>
                } @empty {
                  <p class="muted-empty">Kayıtlı işlem yok.</p>
                }
              </div>
            </section>
          </aside>
        </div>
      </div>
    }
  `,
  styles: `
    .task-detail-page { display: flex; flex-direction: column; gap: 16px; }
    .top-bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
    .top-actions { display: flex; gap: 8px; }
    .back-link { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 500; color: var(--text-secondary); }
    .alert-banner {
      padding: 11px 15px;
      border-radius: var(--radius-md);
      background-color: var(--status-done-bg);
      color: var(--status-done-text);
      font-size: 13px;
      font-weight: 500;
      &.error { background-color: var(--status-danger-bg); color: var(--status-danger-text); }
    }
    .detail-grid { display: grid; grid-template-columns: minmax(0, 1.7fr) minmax(280px, 1fr); gap: 18px; align-items: start; }
    .main-col, .side-col { display: flex; flex-direction: column; gap: 16px; }
    .content-card, .action-card, .meta-card { padding: 20px; display: flex; flex-direction: column; gap: 14px; }
    .task-header-meta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .code-pill, .type-pill, .version-pill {
      padding: 3px 8px;
      border-radius: var(--radius-xs);
      background-color: var(--bg-subtle);
      font-size: 11.5px;
      font-weight: 600;
      color: var(--text-secondary);
    }
    .version-pill { margin-left: auto; font-family: monospace; color: var(--text-muted); }
    h2 { font-size: 19px; line-height: 1.3; }
    .task-desc { font-size: 13.5px; color: var(--text-secondary); line-height: 1.6; }
    .review-feedback-card {
      padding: 16px 18px;
      display: flex;
      flex-direction: column;
      gap: 6px;
      &.approved { border-color: var(--status-done-text); background-color: var(--status-done-bg); color: var(--status-done-text); }
      &.revision { border-color: var(--status-danger-text); background-color: var(--status-danger-bg); color: var(--status-danger-text); }
      p { font-size: 13px; color: var(--text-primary); }
    }
    .feedback-header { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 13px; }
    .feedback-meta { font-size: 11.5px; opacity: 0.85; margin-left: auto; }
    .section-head { h3 { font-size: 14.5px; } span { font-size: 12px; color: var(--text-muted); } }
    .self-review-warning { color: var(--status-danger-text) !important; font-weight: 500; }
    .submit-form, .review-form { display: flex; flex-direction: column; gap: 12px; }
    .form-row { display: flex; gap: 12px; }
    .flex-1 { flex: 1; }
    .form-field {
      display: flex;
      flex-direction: column;
      gap: 5px;
      label { font-size: 12px; font-weight: 500; color: var(--text-secondary); }
      input, textarea {
        padding: 8px 11px;
        border-radius: var(--radius-md);
        border: 1px solid var(--border-default);
        background-color: var(--bg-surface);
        font-size: 13px;
        outline: none;
        &:focus { border-color: var(--color-primary); box-shadow: 0 0 0 3px var(--color-primary-soft); }
      }
    }
    .form-actions { display: flex; justify-content: flex-end; gap: 8px; flex-wrap: wrap; }
    .btn-danger-outline {
      background-color: transparent;
      color: var(--status-danger-text);
      border: 1px solid var(--status-danger-text);
      &:hover { background-color: var(--status-danger-bg); }
    }
    .inline-form {
      display: flex;
      gap: 8px;
      input { flex: 1; padding: 8px 11px; border-radius: var(--radius-md); border: 1px solid var(--border-default); background-color: var(--bg-surface); font-size: 13px; }
    }
    .notes-list { display: flex; flex-direction: column; gap: 8px; }
    .note-item {
      padding: 10px 12px;
      border-radius: var(--radius-md);
      background-color: var(--bg-canvas);
      border: 1px solid var(--border-subtle);
      display: flex;
      justify-content: space-between;
      gap: 10px;
      font-size: 12.5px;
      span { font-size: 11px; color: var(--text-muted); white-space: nowrap; }
    }
    .submission-box {
      padding: 12px 14px;
      border-radius: var(--radius-md);
      background-color: var(--bg-canvas);
      border: 1px solid var(--border-default);
      display: flex;
      flex-direction: column;
      gap: 7px;
    }
    .attempt-pill { font-size: 11.5px; font-weight: 700; color: var(--text-secondary); }
    .sub-meta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .sub-summary { font-size: 13px; color: var(--text-secondary); }
    .sub-review-note { font-size: 12px; color: var(--text-secondary); padding-top: 4px; border-top: 1px solid var(--border-subtle); }
    .mr-link { display: inline-flex; align-items: center; gap: 4px; font-size: 12px; font-weight: 500; color: var(--color-primary); }
    .time { margin-left: auto; font-size: 11px; color: var(--text-muted); }
    .branch-chip {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 2px 8px;
      border-radius: var(--radius-xs);
      background-color: var(--bg-subtle);
      font-family: monospace;
      font-size: 11px;
    }
    .sub-heading { font-size: 14.5px; }
    .meta-card h3 { font-size: 14px; }
    .meta-list {
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: 9px;
      > div {
        display: flex;
        justify-content: space-between;
        gap: 12px;
        font-size: 12.5px;
        padding-bottom: 8px;
        border-bottom: 1px solid var(--border-subtle);
        &:last-child { border-bottom: none; padding-bottom: 0; }
      }
      dt { color: var(--text-muted); }
      dd { margin: 0; font-weight: 500; text-align: right; }
      .mono { font-family: monospace; font-size: 11.5px; }
    }
    .activity-list { display: flex; flex-direction: column; gap: 10px; }
    .activity-row {
      padding-bottom: 10px;
      border-bottom: 1px solid var(--border-subtle);
      &:last-child { border-bottom: none; padding-bottom: 0; }
      strong { font-size: 12px; }
      p { font-size: 12px; color: var(--text-secondary); margin: 2px 0; }
      span { font-size: 11px; color: var(--text-muted); }
    }
    .priority-pill {
      font-size: 11px;
      font-weight: 600;
      padding: 2px 7px;
      border-radius: var(--radius-xs);
      &.priority-critical { background-color: var(--status-danger-bg); color: var(--status-danger-text); }
      &.priority-high { background-color: #fff7ed; color: #c2410c; }
      &.priority-medium { background-color: var(--status-progress-bg); color: var(--status-progress-text); }
      &.priority-low { background-color: var(--bg-subtle); color: var(--text-secondary); }
    }
    .muted-empty { font-size: 12.5px; color: var(--text-muted); }
    @media (max-width: 1024px) { .detail-grid { grid-template-columns: 1fr; } }
    @media (max-width: 640px) { .form-row { flex-direction: column; } }
  `,
})
export class TaskDetailComponent {
  readonly store = inject(WorkspaceStoreService);
  readonly auth = inject(AuthService);
  readonly permissions = inject(PermissionService);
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

  claimTask(): void {
    const t = this.task();
    if (!t) return;
    const res = this.store.claimTask(t.id, t.version);
    this.showBanner(res.ok ? 'Görevi üstlendiniz.' : res.error!, !res.ok);
  }

  startTask(): void {
    const t = this.task();
    if (!t) return;
    const res = this.store.startTask(t.id, t.version);
    this.showBanner(res.ok ? 'Görev başlatıldı (Devam Ediyor).' : res.error!, !res.ok);
  }

  releaseTask(): void {
    const t = this.task();
    if (!t) return;
    const res = this.store.releaseTask(t.id, t.version);
    this.showBanner(res.ok ? 'Görev bırakıldı (Yapılacak).' : res.error!, !res.ok);
  }

  saveTechnicalInfo(): void {
    const t = this.task();
    if (!t) return;
    const { sourceBranch, mergeRequestUrl } = this.submissionForm.getRawValue();
    const res = this.store.updateTechnicalInfo(t.id, sourceBranch, t.targetBranch, mergeRequestUrl);
    this.showBanner(res.ok ? 'Teknik bilgiler kaydedildi.' : res.error!, !res.ok);
  }

  submitForReview(): void {
    const t = this.task();
    if (!t) return;
    const { sourceBranch, mergeRequestUrl, submissionNote } = this.submissionForm.getRawValue();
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
    this.store.addProgressNote(this.taskId, this.noteForm.controls.body.value);
    this.noteForm.reset({ body: '' });
  }

  approveTask(): void {
    const res = this.store.approveTask(this.taskId, this.reviewForm.controls.feedback.value);
    this.showBanner(res.ok ? 'Görev onaylandı ve tamamlandı.' : res.error!, !res.ok);
  }

  requestRevision(): void {
    const res = this.store.requestRevision(this.taskId, this.reviewForm.controls.feedback.value);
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
