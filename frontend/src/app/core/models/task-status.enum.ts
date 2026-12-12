export enum TaskType {
  SOFTWARE = 'SOFTWARE',
  GENERAL = 'GENERAL',
}

export enum TaskStatus {
  TODO = 'TODO',
  IN_PROGRESS = 'IN_PROGRESS',
  IN_REVIEW = 'IN_REVIEW',
  DONE = 'DONE',
}

export enum TaskPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL',
}

export enum SubmissionStatus {
  PENDING_REVIEW = 'PENDING_REVIEW',
  APPROVED = 'APPROVED',
  REVISION_REQUESTED = 'REVISION_REQUESTED',
  AUTO_COMPLETED = 'AUTO_COMPLETED',
}

export enum ReviewDecision {
  APPROVED = 'APPROVED',
  REVISION_REQUESTED = 'REVISION_REQUESTED',
}

/**
 * Görev durum geçiş iş kuralları (docs/08 SM-G01).
 * Backend entegrasyonunda da aynı kurallar zorunlu olarak uygulanacaktır.
 */
export const ALLOWED_TASK_STATUS_TRANSITIONS: Record<TaskStatus, TaskStatus[]> = {
  [TaskStatus.TODO]: [TaskStatus.IN_PROGRESS],
  [TaskStatus.IN_PROGRESS]: [TaskStatus.IN_REVIEW, TaskStatus.DONE, TaskStatus.TODO],
  [TaskStatus.IN_REVIEW]: [TaskStatus.DONE, TaskStatus.IN_PROGRESS],
  [TaskStatus.DONE]: [],
};

export const TASK_TYPE_LABELS: Record<TaskType, string> = {
  [TaskType.SOFTWARE]: 'Yazılım',
  [TaskType.GENERAL]: 'Genel',
};

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  [TaskStatus.TODO]: 'Yapılacak',
  [TaskStatus.IN_PROGRESS]: 'Devam Ediyor',
  [TaskStatus.IN_REVIEW]: 'İncelemede',
  [TaskStatus.DONE]: 'Tamamlandı',
};

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  [TaskPriority.LOW]: 'Düşük',
  [TaskPriority.MEDIUM]: 'Orta',
  [TaskPriority.HIGH]: 'Yüksek',
  [TaskPriority.CRITICAL]: 'Kritik',
};

export const SUBMISSION_STATUS_LABELS: Record<SubmissionStatus, string> = {
  [SubmissionStatus.PENDING_REVIEW]: 'Onay Bekliyor',
  [SubmissionStatus.APPROVED]: 'Onaylandı',
  [SubmissionStatus.REVISION_REQUESTED]: 'Revizyon İstendi',
  [SubmissionStatus.AUTO_COMPLETED]: 'Otomatik Tamamlandı',
};
