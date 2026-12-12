import { Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AlertCircle, LucideAngularModule, X } from 'lucide-angular';
import { ApiErrorService } from './core/http/api-error.service';
import { ConfirmDialogComponent } from './shared/components/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, ConfirmDialogComponent, LucideAngularModule],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly title = signal('TaskFlow');
  readonly apiError = inject(ApiErrorService);
  readonly alertIcon = AlertCircle;
  readonly closeIcon = X;
}
