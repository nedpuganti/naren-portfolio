import { Component, computed, inject, signal } from '@angular/core';
import { TechLogoComponent } from '../../shared/components/tech-logo/tech-logo.component';
import { RouterLink } from '@angular/router';

import { PLATFORM_HIGHLIGHTS, PLATFORM_TERMINAL_LINES, SERVICE_LANES } from '../../core/data/highlights.data';
import { Project } from '../../core/models';
import { ChatStateService } from '../../core/services/chat-state.service';
import { PortfolioDataService } from '../../core/services/portfolio-data.service';
import { ProjectCardComponent } from '../../shared/components/project-card/project-card.component';
import { ProjectDialogComponent } from '../../shared/components/project-dialog/project-dialog.component';
import { CountUpDirective } from '../../shared/directives/count-up.directive';
import { RevealDirective } from '../../shared/directives/reveal.directive';
import { SpotlightDirective } from '../../shared/directives/spotlight.directive';
import { HeroSceneComponent } from './components/hero-scene/hero-scene.component';
import { HiringSummaryComponent } from '../../shared/components/hiring-summary/hiring-summary.component';
import { AppIconComponent } from '../../shared/components/app-icon/app-icon.component';
import { StackSceneComponent } from './components/stack-scene/stack-scene.component';
import { CommandPaletteComponent } from './components/command-palette/command-palette.component';
import { TestimonialsComponent } from '../../shared/components/testimonials/testimonials.component';

const PLATFORM_PROJECT_PATTERN = /platform/i;

@Component({
  selector: 'app-home-page',
  imports: [TestimonialsComponent, TechLogoComponent, 
    AppIconComponent,
    HiringSummaryComponent,
    RouterLink,
    CommandPaletteComponent,
    HeroSceneComponent,
    StackSceneComponent,
    ProjectCardComponent,
    ProjectDialogComponent,
    RevealDirective,
    CountUpDirective,
    SpotlightDirective
  ],
  templateUrl: './home-page.component.html',
  styleUrl: './home-page.component.scss'
})
export class HomePageComponent {
  readonly portfolioData = inject(PortfolioDataService);
  private readonly chatState = inject(ChatStateService);

  readonly highlights = PLATFORM_HIGHLIGHTS;
  /** Icon per layer card: product (apps), platform (layers), AI (spark). */
  /** Tags shown per layer card before a "+N more" link to the Skills page. */
  readonly maxLaneTags = 8;
  readonly laneIcons: Record<string, string> = { product: 'MB', platform: 'layers', ai: 'spark' };
  readonly terminalLines = PLATFORM_TERMINAL_LINES;

  readonly yearsExperience = this.portfolioData.yearsExperience;
  readonly projectCount = this.portfolioData.projectCount;

  readonly platformProject = computed(() =>
    this.portfolioData.projects().find((project) => PLATFORM_PROJECT_PATTERN.test(`${project.category} ${project.title}`))
  );

  readonly featuredProjects = computed(() => {
    const platformId = this.platformProject()?.id;
    const projects = this.portfolioData.projects().filter((project) => project.id !== platformId);

    // Hand-picked "featured" projects win; the automatic mix below is only a fallback.
    const curated = projects.filter((project) => project.featured);
    if (curated.length >= 3) {
      return curated.slice(0, 6);
    }
    const picks: typeof projects = [];
    const seenCategories = new Set<string>();

    // One per category first, then new clients, then anything left, so the grid shows range.
    for (const project of projects) {
      if (!seenCategories.has(project.category) && project.previewImage) {
        picks.push(project);
        seenCategories.add(project.category);
      }
    }

    const seenClients = new Set(picks.map((project) => project.client));
    const fill = (allowRepeatClient: boolean): void => {
      for (const project of projects) {
        if (picks.length >= 6) {
          return;
        }

        if (!picks.includes(project) && project.previewImage && (allowRepeatClient || !seenClients.has(project.client))) {
          picks.push(project);
          seenClients.add(project.client);
        }
      }
    };

    fill(false);
    fill(true);

    return picks.slice(0, 6);
  });

  readonly experience = computed(() => this.portfolioData.experience());
  readonly selectedProject = signal<Project | null>(null);

  /** Every capability from the API's service list, tidied for the scrolling marquee. */
  readonly marquee = computed(() => {
    const items = this.portfolioData.services().flatMap((service) => service.capabilities.map(cleanCapability));
    return [...new Set(items)].filter(Boolean);
  });

  readonly lanes = computed(() =>
    SERVICE_LANES.map((lane) => ({
      ...lane,
      capabilities: [
        ...new Set(
          lane.services
            .map((name) => this.portfolioData.services().find((service) => service.title === name))
            .flatMap((service) => service?.capabilities.map(cleanCapability) ?? [])
        )
      ].slice(0, 12)
    }))
  );

  constructor() {
    this.chatState.restoreHomeContext();
  }
}

/** "AWS (EKS, Control Tower, …)" → "AWS"; keeps marquee and lane tags short. */
function cleanCapability(value: string): string {
  return value.replace(/\s*\(.*?\)\s*/g, ' ').trim();
}
