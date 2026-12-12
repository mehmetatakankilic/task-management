import { Component, HostListener, inject } from '@angular/core';
import { AlertTriangle, LucideAngularModule } from 'lucide-angular';
import { ConfirmDialogService } from './confirm-dialog.service';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [LucideAngularModule],
  templateUrl: './confirm-dialog.component.html',
  styleUrl: './confirm-dialog.component.scss',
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
