import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { CsrfService } from './csrf.service';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function readCookie(name: string): string | null {
  const prefix = `${name}=`;
  const parts = document.cookie.split(';');
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      return decodeURIComponent(trimmed.slice(prefix.length));
    }
  }
  return null;
}

/**
 * Aynı kaynak (same-origin) /api isteklerine cookie (withCredentials) ve
 * mutasyon isteklerine X-XSRF-TOKEN başlığı ekler.
 * Öncelikle tarayıcıdaki güncel XSRF-TOKEN cookie'sini okur (Spring Security ile her zaman senkron).
 */
export const csrfInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith('/api')) {
    return next(req);
  }

  const csrf = inject(CsrfService);
  const headers: Record<string, string> = {};

  if (MUTATING_METHODS.has(req.method.toUpperCase())) {
    const token = readCookie('XSRF-TOKEN') ?? csrf.token();
    if (token) {
      headers[csrf.headerName()] = token;
    }
  }

  const cloned = req.clone({
    withCredentials: true,
    setHeaders: headers,
  });

  return next(cloned);
};
