import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
  provideZoneChangeDetection,
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { LUCIDE_ICONS, LucideIconProvider } from 'lucide-angular';
import { firstValueFrom, of, switchMap } from 'rxjs';

import { routes } from './app.routes';
import { csrfInterceptor } from './core/http/csrf.interceptor';
import { problemDetailInterceptor } from './core/http/problem-detail.interceptor';
import { ApiSyncService } from './core/services/api-sync.service';
import { AuthService } from './core/services/auth.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideHttpClient(withInterceptors([csrfInterceptor, problemDetailInterceptor])),
    provideAppInitializer(() => {
      const auth = inject(AuthService);
      const apiSync = inject(ApiSyncService);
      return firstValueFrom(
        auth.bootstrapSession().pipe(
          switchMap((session) => (session ? apiSync.syncWorkspaces() : of([])))
        )
      );
    }),
    { provide: LUCIDE_ICONS, multi: true, useValue: new LucideIconProvider({}) },
  ],
};
