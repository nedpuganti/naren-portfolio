import { Component, computed, input } from '@angular/core';

import { TECH_LOGOS, techLogoFor } from './tech-logos';

/**
 * A technology's logo, picked from its display name ("Angular 22", "NestJS 11", "EKS").
 * Renders nothing when no logo matches, so tags without one stay plain text.
 * Pass `logo` to choose a logo key directly instead.
 */
@Component({
  selector: 'app-tech-logo',
  template: `
    @if (path(); as d) {
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path [attr.d]="d" fill="currentColor" /></svg>
    }
  `,
  styles: `
    :host {
      display: inline-flex;
      flex: none;
      width: 1em;
      height: 1em;
      vertical-align: -0.15em;
    }

    :host(:empty) {
      display: none;
    }

    svg {
      width: 100%;
      height: 100%;
    }
  `
})
export class TechLogoComponent {
  readonly tech = input('');
  readonly logo = input<string | null>(null);

  readonly path = computed(() => {
    const key = this.logo() ?? techLogoFor(this.tech());
    return key ? (TECH_LOGOS[key] ?? null) : null;
  });
}
