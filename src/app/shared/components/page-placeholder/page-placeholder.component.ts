import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ArrowRight, Layers, LucideAngularModule } from 'lucide-angular';

@Component({
  selector: 'app-page-placeholder',
  standalone: true,
  imports: [RouterLink, LucideAngularModule],
  template: `
    <section class="placeholder-page">
      <div class="card hero-card">
        <div class="hero-header">
          <span class="hero-badge">
            <lucide-icon [img]="layersIcon" [size]="14"></lucide-icon>
            {{ phase }}
          </span>
          <h2>{{ title }}</h2>
          <p class="hero-desc">{{ description }}</p>
        </div>

        <div class="status-preview">
          <span class="badge badge-todo">Yapılacak</span>
          <span class="badge badge-progress">Devam Ediyor</span>
          <span class="badge badge-review">İncelemede</span>
          <span class="badge badge-done">Tamamlandı</span>
        </div>

        @if (showBackToDashboard) {
          <div class="hero-actions">
            <a class="btn btn-secondary" routerLink="/dashboard">
              <span>Genel Bakışa Dön</span>
              <lucide-icon [img]="arrowIcon" [size]="14"></lucide-icon>
            </a>
          </div>
        }
      </div>
    </section>
  `,
  styles: `
    .placeholder-page {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .hero-card {
      padding: 28px;
      display: flex;
      flex-direction: column;
      gap: 18px;
    }

    .hero-header {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .hero-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      width: fit-content;
      padding: 4px 10px;
      border-radius: var(--radius-full);
      background-color: var(--color-primary-soft);
      color: var(--color-primary);
      font-size: 12px;
      font-weight: 600;
    }

    h2 {
      font-size: 20px;
      font-weight: 600;
      color: var(--text-primary);
    }

    .hero-desc {
      max-width: 620px;
      font-size: 13.5px;
      color: var(--text-secondary);
      line-height: 1.6;
    }

    .status-preview {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      padding-top: 4px;
    }

    .hero-actions {
      padding-top: 4px;
    }
  `,
})
export class PagePlaceholderComponent {
  private readonly route = inject(ActivatedRoute);

  readonly layersIcon = Layers;
  readonly arrowIcon = ArrowRight;

  readonly title = this.route.snapshot.data['title'] ?? 'Sayfa';
  readonly description =
    this.route.snapshot.data['description'] ??
    'Bu ekran yol haritasındaki ilgili fazda mock servisler ve bileşenlerle doldurulacaktır.';
  readonly phase = this.route.snapshot.data['phase'] ?? 'Faz 2 — İskelet Hazır';
  readonly showBackToDashboard = this.route.snapshot.data['showBackToDashboard'] ?? false;
}
