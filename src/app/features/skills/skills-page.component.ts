import { Component, computed, inject } from '@angular/core';
import { TechLogoComponent } from '../../shared/components/tech-logo/tech-logo.component';
import { TECH_LOGOS } from '../../shared/components/tech-logo/tech-logos';
import { RouterLink } from '@angular/router';

import { AppIconComponent } from '../../shared/components/app-icon/app-icon.component';
import { AssistantDrawerService } from '../../core/services/assistant-drawer.service';
import { PortfolioDataService } from '../../core/services/portfolio-data.service';
import { RevealDirective } from '../../shared/directives/reveal.directive';
import { SpotlightDirective } from '../../shared/directives/spotlight.directive';
import { CORE_SKILLS, TOOLBOX_GROUPS } from './skills.data';

@Component({
  selector: 'app-skills-page',
  imports: [TechLogoComponent, AppIconComponent, RouterLink, RevealDirective, SpotlightDirective],
  templateUrl: './skills-page.component.html',
  styleUrl: './skills-page.component.scss'
})
export class SkillsPageComponent {
  readonly portfolioData = inject(PortfolioDataService);
  readonly drawer = inject(AssistantDrawerService);

  /**
   * Core skills with a live count of matching projects, counted the way the Projects
   * page search works (every word somewhere in title, client, category, description,
   * stack or industries), so the number on the link matches what the link shows.
   */
  readonly core = computed(() => {
    const projects = this.portfolioData.projects();
    // Self-ratings come from the API (out of 100 there, shown out of 10), matched by tile name.
    const ratings = new Map(
      this.portfolioData
        .skillLevels()
        .filter((level) => level.type === 'hard')
        .map((level) => [level.name, level.level / 10])
    );
    return CORE_SKILLS.map((skill) => {
      const terms = skill.search?.toLowerCase().split(/\s+/).filter(Boolean) ?? [];
      const projectCount = skill.category
        ? projects.filter((project) => project.category === skill.category).length
        : terms.length
          ? projects.filter((project) => {
              const haystack = [project.title, project.client, project.category, project.shortDescription, ...project.techStack, ...project.industries]
                .join(' ')
                .toLowerCase();
              return terms.every((term) => haystack.includes(term));
            }).length
          : 0;
      const queryParams = skill.category ? { category: skill.category } : skill.search ? { q: skill.search } : null;
      const rating = ratings.get(skill.name) ?? null;
      // Ten segments: full, half (for x.5) or empty.
      const segments = rating === null ? [] : Array.from({ length: 10 }, (_, i) => (rating >= i + 1 ? 'full' : rating > i ? 'half' : 'empty'));
      return { ...skill, projectCount, queryParams, rating, segments };
    });
  });

  /** The full toolbox, grouped by layer; any area not listed lands in "More". */
  readonly toolbox = computed(() => {
    const services = this.portfolioData.services();
    const used = new Set<string>();
    const groups = TOOLBOX_GROUPS.map((group) => {
      const areas = group.areas
        .map((name) => services.find((service) => service.title === name))
        .filter((service) => !!service);
      areas.forEach((area) => used.add(area.title));
      return { title: group.title, icon: group.icon, areas };
    });
    const rest = services.filter((service) => !used.has(service.title));
    return [...groups, ...(rest.length ? [{ title: 'More', icon: 'server', areas: rest }] : [])].filter((group) => group.areas.length);
  });

  /** Technology logos come from the tech-logo set; UI icons (e.g. the AI spark) from app-icon. */
  isTechLogo(icon: string): boolean {
    return icon in TECH_LOGOS;
  }

  readonly toolCount = computed(() => this.portfolioData.services().reduce((total, service) => total + service.capabilities.length, 0));
}
