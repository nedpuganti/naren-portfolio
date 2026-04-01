import { AppIconComponent } from '../../shared/components/app-icon/app-icon.component';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ALLIED_START_YEAR, OPEN_SOURCE_RELEASES, WORKING_PRINCIPLES } from '../../core/data/highlights.data';
import { PortfolioDataService } from '../../core/services/portfolio-data.service';
import { CountUpDirective } from '../../shared/directives/count-up.directive';
import { RevealDirective } from '../../shared/directives/reveal.directive';
import { SpotlightDirective } from '../../shared/directives/spotlight.directive';

@Component({
  selector: 'app-about-page',
  imports: [AppIconComponent, RouterLink, CountUpDirective, RevealDirective, SpotlightDirective],
  templateUrl: './about-page.component.html',
  styleUrl: './about-page.component.scss'
})
export class AboutPageComponent {
  readonly portfolioData = inject(PortfolioDataService);
  readonly principles = WORKING_PRINCIPLES;

  /** `naren --whoami` output: only fields the API actually filled in. */
  readonly facts = computed(() => {
    const profile = this.portfolioData.profile();
    return [
      { key: 'role', value: profile.role },
      { key: 'based_in', value: profile.location },
      { key: 'languages', value: profile.languages },
      { key: 'status', value: profile.availability, accent: true }
    ].filter((fact) => fact.value);
  });

  /**
   * About-page facts: deliberately different from the home page's metrics strip, so the
   * two pages don't repeat each other. Counts come from live data where possible.
   */
  readonly stats = computed(() => {
    const degrees = this.portfolioData.education().filter((item) => /master|bachelor/i.test(item.degree)).length;
    return [
      { label: 'years at Allied Informatics', value: new Date().getFullYear() - ALLIED_START_YEAR, suffix: '+' },
      { label: 'projects on this site', value: this.portfolioData.projects().length, suffix: '' },
      { label: 'degrees in computer science', value: degrees, suffix: '' },
      { label: 'open-source releases on npm', value: OPEN_SOURCE_RELEASES, suffix: '' }
    ].filter((fact) => fact.value > 0);
  });
}
