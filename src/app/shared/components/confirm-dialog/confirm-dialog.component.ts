import { Component, HostListener, inject } from '@angular/core';
import { AlertTriangle, LucideAngularModule } from 'lucide-angular';
import { ConfirmDialogService } from './confirm-dialog.service';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [LucideAngularModule],
  template: `
    @if (dialog.active(); as opts) {
      <div class="backdrop" (click)="dialog.decide(false)" role="dialog" aria-modal="true">
        <div class="card panel" (click)="$event.stopPropagation()">
          <div class="head">
            <span class="icon" [class.danger]="opts.danger">
              <lucide-icon [img]="warnIcon" [size]="18"></lucide-icon>
            </span>
            <h3>{{ opts.title }}</h3>
          </div>
          <p class="message">{{ opts.message }}</p>
          <div class="actions">
            <button type="button" class="btn btn-secondary" (click)="dialog.decide(false)">
              {{ opts.cancelLabel }}
            </button>
            <button
              type="button"
              class="btn"
              [class.btn-danger]="opts.danger"
              [class.btn-primary]="!opts.danger"
              (click)="dialog.decide(true)"
            >
              {{ opts.confirmLabel }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: `
    .backdrop {
      position: fixed;
      inset: 0;
      background-color: rgba(15, 23, 42, 0.5);
      backdrop-filter: blur(2px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      z-index: 100;
    }
    .panel { width: 100%; max-width: 420px; padding: 22px; display: flex; flex-direction: column; gap: 14px; box-shadow: var(--shadow-lg); }
    .head { display: flex; align-items: center; gap: 10px; h3 { font-size: 16px; } }
    .icon {
      width: 34px;
      height: 34px;
      border-radius: var(--radius-md);
      background-color: var(--status-review-bg);
      color: var(--status-review-text);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      &.danger { background-color: var(--status-danger-bg); color: var(--status-danger-text); }
    }
    .message { font-size: 13px; color: var(--text-secondary); line-height: 1.55; }
    .actions { display: flex; justify-content: flex-end; gap: 8px; padding-top: 4px; }
    .btn-danger { background-color: var(--status-danger-text); color: #ffffff; &:hover { opacity: 0.92; } }
  `,
})
export class ConfirmDialogComponent {
  readonly dialog = inject(ConfirmDialogService);
  readonly warnIcon = AlertTriangle;

  @HostListener('document:keydown.escape')
  onEsc(): void {
    if (this.dialog.active()) {
      this.dialog.decide(false);
    }
  }
}
