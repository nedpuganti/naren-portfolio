import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AssistantDrawerService } from '../../core/services/assistant-drawer.service';
import { PortfolioDataService } from '../../core/services/portfolio-data.service';
import { TechLogoComponent } from '../../shared/components/tech-logo/tech-logo.component';
import { RevealDirective } from '../../shared/directives/reveal.directive';
import { SpotlightDirective } from '../../shared/directives/spotlight.directive';
import { CASE_STUDIES } from './case-studies.data';

/** A long-form case study at /work/:slug. Unknown slugs fall back to the Projects page link. */
@Component({
  selector: 'app-case-study-page',
  imports: [RouterLink, TechLogoComponent, RevealDirective, SpotlightDirective],
  templateUrl: './case-study-page.component.html',
  styleUrl: './case-study-page.component.scss'
})
export class CaseStudyPageComponent {
  readonly portfolioData = inject(PortfolioDataService);
  readonly drawer = inject(AssistantDrawerService);

  /** Route parameter (withComponentInputBinding). */
  readonly slug = input<string>('');

  readonly study = computed(() => CASE_STUDIES.find((item) => item.slug === this.slug()) ?? null);
}
