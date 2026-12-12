import { Injectable, signal } from '@angular/core';
import { FieldError, ProblemDetail } from '../models';

export interface NormalizedApiError {
  status: number;
  code: string;
  message: string;
  requestId?: string;
  fieldErrors?: FieldError[];
  retryAfterSeconds?: number;
}

@Injectable({
  providedIn: 'root',
})
export class ApiErrorService {
  readonly lastError = signal<NormalizedApiError | null>(null);

  notify(error: NormalizedApiError): void {
    this.lastError.set(error);
  }

  dismiss(): void {
    this.lastError.set(null);
  }

  static toUserMessage(problem: Partial<ProblemDetail>, status: number): string {
    if (problem.detail) return problem.detail;
    switch (problem.code) {
      case 'VERSION_CONFLICT':
        return 'Bu kayıt başka bir kullanıcı tarafından güncellendi. Lütfen sayfayı yenileyin.';
      case 'TASK_ALREADY_CLAIMED':
        return 'Bu görev başka bir geliştirici tarafından üstlenildi.';
      case 'CSRF_INVALID':
        return 'Güvenlik doğrulaması süresi doldu. Lütfen işlemi tekrar deneyin.';
      case 'AUTH_REQUIRED':
        return 'Devam etmek için oturum açmanız gerekiyor.';
      case 'FORBIDDEN':
        return 'Bu işlem için yetkiniz bulunmuyor.';
      case 'RATE_LIMITED':
        return 'Çok fazla istek gönderildi. Lütfen kısa bir süre sonra tekrar deneyin.';
      default:
        return status >= 500
          ? 'Sunucu tarafında beklenmeyen bir hata oluştu.'
          : 'İstek işlenirken bir hata oluştu.';
    }
  }
}
