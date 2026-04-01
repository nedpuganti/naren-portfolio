import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { PortfolioDataService } from './core/services/portfolio-data.service';
import { ThemeService } from './core/services/theme.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {
  readonly themeService = inject(ThemeService);
  readonly portfolioData = inject(PortfolioDataService);
  readonly bootSteps = ['profile', 'projects', 'experience', 'skills & stack', 'AI assistant'];
}
