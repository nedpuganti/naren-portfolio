import { Component, computed, inject, signal } from '@angular/core';

import { AssistantDrawerService } from '../../core/services/assistant-drawer.service';
import { PortfolioDataService } from '../../core/services/portfolio-data.service';
import { HiringSummaryComponent } from '../../shared/components/hiring-summary/hiring-summary.component';
import { AppIconComponent } from '../../shared/components/app-icon/app-icon.component';
import { RevealDirective } from '../../shared/directives/reveal.directive';
import { SpotlightDirective } from '../../shared/directives/spotlight.directive';

@Component({
  selector: 'app-contact-page',
  imports: [AppIconComponent, HiringSummaryComponent, RevealDirective, SpotlightDirective],
  templateUrl: './contact-page.component.html',
  styleUrl: './contact-page.component.scss'
})
export class ContactPageComponent {
  readonly portfolioData = inject(PortfolioDataService);
  readonly drawer = inject(AssistantDrawerService);
  readonly copied = signal(false);

  readonly githubHref = computed(
    () =>
      this.portfolioData
        .profile()
        .socialLinks.find((link) => link.iconLabel === 'GH' || `${link.label} ${link.url}`.toLowerCase().includes('github'))?.url
  );

  readonly phoneHref = computed(() => `tel:${this.portfolioData.profile().phone.replace(/[^\d+]/g, '')}`);

  async copyEmail(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.portfolioData.profile().email);
      this.copied.set(true);
      window.setTimeout(() => this.copied.set(false), 2000);
    } catch {
      window.location.href = `mailto:${this.portfolioData.profile().email}`;
    }
  }
}
