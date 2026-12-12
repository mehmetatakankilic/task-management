import { Component, computed, input, output } from '@angular/core';
import { ChevronLeft, ChevronRight, LucideAngularModule } from 'lucide-angular';

/**
 * docs/14 PageResponse<T> uyumlu ortak sayfalama bileşeni (0-tabanlı page, varsayılan size=25).
 */
@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [LucideAngularModule],
  templateUrl: './pagination.component.html',
  styleUrl: './pagination.component.scss',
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
