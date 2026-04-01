import { Component, input } from '@angular/core';

import { RevealDirective } from '../../directives/reveal.directive';
import { Testimonial, TESTIMONIALS } from './testimonials.data';

/** Quotes from people I've worked with. Renders nothing until testimonials.data.ts has entries. */
@Component({
  selector: 'app-testimonials',
  imports: [RevealDirective],
  template: `
    @if (items().length) {
      <section class="testimonials" aria-labelledby="testimonials-title">
        <h2 id="testimonials-title" class="h-section" appReveal>What people say</h2>
        <div class="testimonials__grid">
          @for (item of items(); track item.name; let index = $index) {
            <figure class="testimonial panel" appReveal [revealDelay]="(index % 3) * 70">
              <blockquote>“{{ item.quote }}”</blockquote>
              <figcaption>
                <strong>{{ item.name }}</strong>
                <span>{{ item.role }}</span>
              </figcaption>
            </figure>
          }
        </div>
      </section>
    }
  `,
  styles: `
    .testimonials {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .testimonials__grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr));
      gap: 16px;
    }

    .testimonial {
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 18px;
      margin: 0;
      padding: 24px;
    }

    blockquote {
      margin: 0;
      font-size: 17px;
      line-height: 1.6;
    }

    figcaption {
      display: flex;
      flex-direction: column;
      gap: 2px;
      font-size: 14px;

      span {
        color: var(--text-secondary);
      }
    }
  `
})
export class TestimonialsComponent {
  readonly items = input<Testimonial[]>(TESTIMONIALS);
}
