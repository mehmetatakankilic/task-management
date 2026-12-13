import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { ProblemDetail } from '../models';
import { AuthService } from '../services/auth.service';
import { ApiErrorService, NormalizedApiError } from './api-error.service';

/**
 * docs/14-api-design.md RFC 9457 ProblemDetail (application/problem+json) hata eşleyici.
 * - 401 AUTH_REQUIRED -> oturumu kapatıp /login'e yönlendirir.
 * - 409 VERSION_CONFLICT / 422 VALIDATION_FAILED / 429 RATE_LIMITED -> global hata servisine bildirir.
 */
export const problemDetailInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const auth = inject(AuthService);
  const apiError = inject(ApiErrorService);

  return next(req).pipe(
    catchError((err: unknown) => {
      if (!(err instanceof HttpErrorResponse)) {
        return throwError(() => err);
      }

      const body = (err.error ?? {}) as Partial<ProblemDetail>;
      const retryHeader = err.headers?.get('Retry-After');
      const retryAfterSeconds = retryHeader ? Number.parseInt(retryHeader, 10) : undefined;

      const normalized: NormalizedApiError = {
        status: err.status,
        code: body.code ?? `HTTP_${err.status}`,
        message: ApiErrorService.toUserMessage(body, err.status),
        requestId: body.requestId,
        fieldErrors: body.errors,
        retryAfterSeconds: Number.isNaN(retryAfterSeconds) ? undefined : retryAfterSeconds,
      };

      const isSilentSessionCheck =
        err.status === 401 && req.method === 'GET' && req.url.includes('/auth/session');

      if (isSilentSessionCheck) {
        auth.logout();
        return throwError(() => normalized);
      }

      if (err.status === 401 && !req.url.includes('/auth/login')) {
        auth.logout();
        router.navigateByUrl('/login');
      }

      apiError.notify(normalized);
      return throwError(() => normalized);
    })
  );
};
