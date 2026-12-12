import { Injectable, signal } from '@angular/core';

export interface ConfirmDialogOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
}

interface ActiveDialog extends ConfirmDialogOptions {
  resolve: (confirmed: boolean) => void;
}

@Injectable({
  providedIn: 'root',
})
export class ConfirmDialogService {
  readonly active = signal<ActiveDialog | null>(null);

  confirm(options: ConfirmDialogOptions): Promise<boolean> {
    return new Promise<boolean>((resolve) => {
      this.active.set({
        confirmLabel: 'Onayla',
        cancelLabel: 'Vazgeç',
        danger: false,
        ...options,
        resolve,
      });
    });
  }

  decide(confirmed: boolean): void {
    const current = this.active();
    this.active.set(null);
    current?.resolve(confirmed);
  }
}
