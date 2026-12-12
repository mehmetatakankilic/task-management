import { Component, computed, input, output } from '@angular/core';
import { ChevronLeft, ChevronRight, LucideAngularModule } from 'lucide-angular';

/**
 * docs/14 PageResponse<T> uyumlu ortak sayfalama bileşeni (0-tabanlı page, varsayılan size=25).
 */
@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [LucideAngularModule],
  template: `
    @if (totalPages() > 1) {
      <nav class="pagination" aria-label="Sayfalama">
        <span class="summary">
          Toplam <strong>{{ totalElements() }}</strong> kayıt · Sayfa {{ page() + 1 }} / {{ totalPages() }}
        </span>
        <div class="controls">
          <button
            type="button"
            class="btn btn-secondary sm"
            [disabled]="page() <= 0"
            (click)="goTo(page() - 1)"
            aria-label="Önceki sayfa"
          >
            <lucide-icon [img]="prevIcon" [size]="14"></lucide-icon>
            <span>Önceki</span>
          </button>
          <button
            type="button"
            class="btn btn-secondary sm"
            [disabled]="page() + 1 >= totalPages()"
            (click)="goTo(page() + 1)"
            aria-label="Sonraki sayfa"
          >
            <span>Sonraki</span>
            <lucide-icon [img]="nextIcon" [size]="14"></lucide-icon>
          </button>
        </div>
      </nav>
    }
  `,
  styles: `
    .pagination {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 18px;
      border-top: 1px solid var(--border-subtle);
      flex-wrap: wrap;
    }
    .summary { font-size: 12.5px; color: var(--text-muted); strong { color: var(--text-primary); } }
    .controls { display: flex; gap: 6px; }
    .btn.sm { height: 30px; padding: 0 10px; font-size: 12px; &:disabled { opacity: 0.45; cursor: not-allowed; } }
  `,
})
export class PaginationComponent {
  readonly page = input<number>(0);
  readonly size = input<number>(25);
  readonly totalElements = input<number>(0);
  readonly pageChange = output<number>();

  readonly prevIcon = ChevronLeft;
  readonly nextIcon = ChevronRight;

  readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.totalElements() / Math.max(1, this.size())))
  );

  goTo(nextPage: number): void {
    if (nextPage < 0 || nextPage >= this.totalPages()) return;
    this.pageChange.emit(nextPage);
  }
}
