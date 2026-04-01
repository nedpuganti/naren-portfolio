import { Component, computed, effect, inject, input, linkedSignal, signal, untracked } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { switchMap, timer } from 'rxjs';

import { Project } from '../../core/models';
import { PortfolioDataService } from '../../core/services/portfolio-data.service';
import { ProjectCardComponent } from '../../shared/components/project-card/project-card.component';
import { ProjectDialogComponent } from '../../shared/components/project-dialog/project-dialog.component';
import { RevealDirective } from '../../shared/directives/reveal.directive';

const ALL = 'All';
/** Pause after the last keystroke before asking the server. */
const SEARCH_DEBOUNCE_MS = 250;

@Component({
  selector: 'app-projects-page',
  imports: [ProjectCardComponent, ProjectDialogComponent, RevealDirective],
  templateUrl: './projects-page.component.html',
  styleUrl: './projects-page.component.scss'
})
export class ProjectsPageComponent {
  readonly portfolioData = inject(PortfolioDataService);

  /** `?q=` from the URL (e.g. links from the Skills page) pre-fills the search. */
  readonly q = input<string | undefined>();
  /** `?category=` from the URL preselects a filter (e.g. AI/ML). */
  readonly category = input<string | undefined>();

  readonly activeFilter = linkedSignal(() => this.category() ?? ALL);
  readonly query = linkedSignal(() => this.q() ?? '');
  readonly selected = signal<Project | null>(null);
  /** `?open=<project id>` (e.g. from the AI assistant) opens that project's details. */
  readonly open = input<string | undefined>();

  constructor() {
    effect(() => {
      const id = this.open();
      const project = id ? this.portfolioData.projects().find((item) => item.id === id) : undefined;
      if (project) {
        untracked(() => this.selected.set(project));
      }
    });
  }

  readonly filters = computed(() => {
    const counts = new Map<string, number>();

    for (const project of this.portfolioData.projects()) {
      counts.set(project.category, (counts.get(project.category) ?? 0) + 1);
    }

    return [
      { label: ALL, count: this.portfolioData.projects().length },
      ...[...counts.entries()].sort((a, b) => b[1] - a[1]).map(([label, count]) => ({ label, count }))
    ];
  });

  /**
   * Server-side search over HTTP QUERY. Idle while the search box is empty. Changing the text
   * cancels the in-flight stream, so the timer doubles as a debounce.
   */
  readonly search = rxResource({
    params: () => {
      const text = this.query().trim();
      return text ? { text, category: this.activeFilter() === ALL ? '' : this.activeFilter() } : undefined;
    },
    stream: ({ params }) => timer(SEARCH_DEBOUNCE_MS).pipe(switchMap(() => this.portfolioData.searchProjects(params)))
  });

  /** Instant client-side filter: shown while the server answers, and if QUERY isn't available. */
  private readonly localMatches = computed(() => {
    const filter = this.activeFilter();
    const query = this.query().trim().toLowerCase();

    return this.portfolioData.projects().filter((project) => {
      if (filter !== ALL && project.category !== filter) {
        return false;
      }

      if (!query) {
        return true;
      }

      return [project.title, project.client, project.shortDescription, ...project.techStack, ...project.industries]
        .join(' ')
        .toLowerCase()
        .includes(query);
    });
  });

  /** True when the list on screen is the server's ranked answer. */
  readonly rankedByServer = computed(() => !!this.query().trim() && this.search.status() === 'resolved');

  readonly visibleProjects = computed(() => {
    if (!this.rankedByServer()) {
      return this.localMatches();
    }

    // Map back to the already-loaded projects so cards keep identical data.
    const byId = new Map(this.portfolioData.projects().map((project) => [project.id, project]));
    return (this.search.value()?.results ?? []).map((result) => byId.get(result.id) ?? result);
  });

  setFilter(label: string): void {
    this.activeFilter.set(label);
  }

  updateQuery(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  clearSearch(): void {
    this.query.set('');
    this.activeFilter.set(ALL);
  }
}
