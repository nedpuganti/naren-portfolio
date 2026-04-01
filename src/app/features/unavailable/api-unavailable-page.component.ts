import { Component, DestroyRef, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { PortfolioDataService } from '../../core/services/portfolio-data.service';

const AUTO_RETRY_SECONDS = 20;

@Component({
  selector: 'app-api-unavailable-page',
  templateUrl: './api-unavailable-page.component.html',
  styleUrl: './api-unavailable-page.component.scss'
})
export class ApiUnavailablePageComponent {
  readonly portfolioData = inject(PortfolioDataService);
  readonly retrying = signal(false);
  readonly attempts = signal(0);
  readonly countdown = signal(AUTO_RETRY_SECONDS);
  private readonly router = inject(Router);

  constructor() {
    // Count down to an automatic retry, so a visitor who just waits gets the site back.
    const timer = setInterval(() => {
      if (this.retrying()) {
        return;
      }

      const next = this.countdown() - 1;
      if (next <= 0) {
        void this.retry();
      } else {
        this.countdown.set(next);
      }
    }, 1000);

    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  async retry(): Promise<void> {
    if (this.retrying()) {
      return;
    }

    this.retrying.set(true);
    this.attempts.update((count) => count + 1);

    try {
      const loaded = await this.portfolioData.retryLoad(600);
      if (loaded) {
        await this.router.navigateByUrl('/', { replaceUrl: true });
        return;
      }
    } catch {
      // Stay on this page; the countdown below schedules the next attempt.
    }

    this.retrying.set(false);
    this.countdown.set(AUTO_RETRY_SECONDS);
  }
}
