import { Directive, ElementRef, OnDestroy, effect, inject, input } from '@angular/core';

/** Counts a number up from zero the first time the element scrolls into view. */
@Directive({
  selector: '[appCountUp]'
})
export class CountUpDirective implements OnDestroy {
  readonly appCountUp = input.required<number>();
  readonly suffix = input('');
  readonly duration = input(1400);

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private observer?: IntersectionObserver;
  private frame = 0;

  constructor() {
    effect(() => {
      const target = this.appCountUp();
      const node = this.element.nativeElement;
      const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      this.observer?.disconnect();

      if (reduceMotion || typeof IntersectionObserver === 'undefined' || target === 0) {
        node.textContent = `${target.toLocaleString('en-US')}${this.suffix()}`;
        return;
      }

      node.textContent = `0${this.suffix()}`;
      this.observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            this.observer?.disconnect();
            this.animate(target);
          }
        },
        { threshold: 0.4 }
      );
      this.observer.observe(node);
    });
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
    cancelAnimationFrame(this.frame);
  }

  private animate(target: number): void {
    const start = performance.now();
    const node = this.element.nativeElement;

    const step = (now: number): void => {
      const progress = Math.min(1, (now - start) / this.duration());
      const eased = 1 - Math.pow(1 - progress, 3);
      node.textContent = `${Math.round(target * eased).toLocaleString('en-US')}${this.suffix()}`;

      if (progress < 1) {
        this.frame = requestAnimationFrame(step);
      }
    };

    this.frame = requestAnimationFrame(step);
  }
}
