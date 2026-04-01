import { Component, computed, inject } from '@angular/core';

import { PortfolioDataService } from '../../../core/services/portfolio-data.service';
import { AppIconComponent } from '../app-icon/app-icon.component';

/**
 * "Short on time?" summary for recruiters: what Naren is looking for, the three strongest
 * proof points and his top-rated skills, with the CV and email one click away.
 * Every line is a fact already published elsewhere on the site.
 */
@Component({
  selector: 'app-hiring-summary',
  imports: [AppIconComponent],
  templateUrl: './hiring-summary.component.html',
  styleUrl: './hiring-summary.component.scss'
})
export class HiringSummaryComponent {
  readonly portfolioData = inject(PortfolioDataService);

  readonly lookingFor = [
    'Senior product or platform engineering roles',
    'Angular, mobile and Node.js on top of AWS and Kubernetes',
    'Atlanta, USA · remote, hybrid or on-site'
  ];

  readonly proof = [
    { icon: 'appstore', text: 'Shipped five apps to the App Store, from the Mercury|One back office to the Trunow rewards apps.' },
    { icon: 'layers', text: 'Built the cloud platform a whole retail SaaS suite runs on, with every AWS resource in Terraform.' },
    { icon: 'spark', text: 'Built self-hosted AI tooling: LLMs on vLLM, MCP servers, tracing and evals, and this site’s assistant.' }
  ];

  /** Top three self-ratings from the Skills page (out of 10). */
  readonly topSkills = computed(() =>
    this.portfolioData
      .skillLevels()
      .filter((skill) => skill.type === 'hard')
      .sort((a, b) => b.level - a.level)
      .slice(0, 3)
      .map((skill) => ({ name: skill.name, rating: skill.level / 10 }))
  );
}
