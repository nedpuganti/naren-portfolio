import { Component, inject } from '@angular/core';

import { AppIconComponent } from '../../shared/components/app-icon/app-icon.component';
import { PortfolioDataService } from '../../core/services/portfolio-data.service';
import { RevealDirective } from '../../shared/directives/reveal.directive';
import { SpotlightDirective } from '../../shared/directives/spotlight.directive';

@Component({
  selector: 'app-education-page',
  imports: [AppIconComponent, RevealDirective, SpotlightDirective],
  templateUrl: './education-page.component.html',
  styleUrl: './education-page.component.scss'
})
export class EducationPageComponent {
  readonly portfolioData = inject(PortfolioDataService);

  /** NCC → plane (Air Wing), sport → dumbbell, martial arts → medal. */
  activityIcon(kind: string): string {
    const value = kind.toLowerCase();
    return value.includes('ncc') ? 'plane' : value.includes('sport') ? 'dumbbell' : 'medal';
  }

  /** "2014 - 2015" → "2015": the year a programme finished, shown large. */
  endYear(duration: string): string {
    const years = duration.match(/\d{4}/g);
    return years?.at(-1) ?? duration;
  }
}
