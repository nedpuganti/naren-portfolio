import { Component, computed, input, output } from '@angular/core';

import { TechLogoComponent } from '../tech-logo/tech-logo.component';
import { Project, ProjectLink } from '../../../core/models';
import { SpotlightDirective } from '../../directives/spotlight.directive';
import { linkIcon } from '../../utils/link-icon';
import { AppIconComponent } from '../app-icon/app-icon.component';

const MAX_VISIBLE_TECH = 3;

/** Cover glow per category (RGB), so the all-dark grid still has some variety. */
const CATEGORY_TINTS: Record<string, string> = {
  Mobile: '198, 244, 50',
  Portal: '56, 189, 248',
  Platform: '167, 139, 250',
  'AI/ML': '52, 211, 153',
  Website: '251, 146, 60',
  'Open Source': '244, 114, 182',
  Academic: '250, 204, 21'
};

/** Line-icon paths (24×24) shown on the cover for each category. */
const CATEGORY_ICONS: Record<string, string[]> = {
  Mobile: ['M9 2h6a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z', 'M11 18h2'],
  Portal: ['M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z', 'M3 9h18', 'M9 9v11'],
  Platform: ['M12 2 2 7l10 5 10-5-10-5z', 'M2 12l10 5 10-5', 'M2 17l10 5 10-5'],
  'AI/ML': ['M12 4l1.9 5.1L19 11l-5.1 1.9L12 18l-1.9-5.1L5 11l5.1-1.9z', 'M19 2v4', 'M17 4h4'],
  Website: ['M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z', 'M3 12h18', 'M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18'],
  'Open Source': ['M16 18l6-6-6-6', 'M8 6l-6 6 6 6'],
  Academic: ['M22 10 12 5 2 10l10 5 10-5z', 'M6 12v5c3 2 9 2 12 0v-5']
};

@Component({
  selector: 'app-project-card',
  imports: [TechLogoComponent, AppIconComponent],
  hostDirectives: [SpotlightDirective],
  templateUrl: './project-card.component.html',
  styleUrl: './project-card.component.scss'
})
export class ProjectCardComponent {
  readonly project = input.required<Project>();
  readonly compact = input(false);
  /** Emits when the visitor asks for the full project details. */
  readonly opened = output<Project>();

  readonly visibleTech = computed(() => this.project().techStack.slice(0, MAX_VISIBLE_TECH));
  readonly tint = computed(() => CATEGORY_TINTS[this.project().category] ?? CATEGORY_TINTS['Mobile']);
  readonly iconPaths = computed(() => CATEGORY_ICONS[this.project().category] ?? CATEGORY_ICONS['Portal']);
  readonly hiddenTechCount = computed(() => Math.max(0, this.project().techStack.length - MAX_VISIBLE_TECH));

  readonly linkIcon = linkIcon;

  linkLabel(kind: ProjectLink['kind'], fallback: string): string {
    switch (kind) {
      case 'app-store':
        return 'App Store';
      case 'play-store':
        return 'Google Play';
      default:
        return fallback;
    }
  }
}
