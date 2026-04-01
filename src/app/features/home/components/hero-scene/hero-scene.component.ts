import { Component, DestroyRef, ElementRef, afterNextRender, computed, effect, inject, signal, viewChild } from '@angular/core';

import { ThemeService } from '../../../../core/services/theme.service';
import { FORMATIONS } from './formations';
import { HeroSceneRenderer } from './hero-scene.renderer';

/**
 * three.js particle field behind the home hero. Loaded with `@defer`, so neither
 * this component nor three.js is in the initial bundle. If WebGL isn't available
 * the hero simply keeps its CSS grid background.
 */
@Component({
  selector: 'app-hero-scene',
  templateUrl: './hero-scene.component.html',
  styleUrl: './hero-scene.component.scss',
  host: {
    '[class.hero-scene--ready]': 'ready()'
  }
})
export class HeroSceneComponent {
  private readonly theme = inject(ThemeService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private renderer?: HeroSceneRenderer;

  readonly ready = signal(false);
  readonly index = signal(0);
  readonly formation = computed(() => FORMATIONS[this.index()]);
  readonly steps = FORMATIONS.map((_, index) => index);

  constructor() {
    afterNextRender(() => {
      try {
        this.renderer = new HeroSceneRenderer({
          canvas: this.canvas().nativeElement,
          container: this.host.nativeElement,
          theme: this.theme.resolvedTheme(),
          reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
          // Phones, tablets and other touch screens: animate briefly, then hold still.
          settle: window.matchMedia('(max-width: 760px), (pointer: coarse)').matches,
          onFormation: (index) => this.index.set(index)
        });
        this.ready.set(true);
      } catch {
        // No WebGL (old device, blocked GPU): leave the plain background.
      }
    });

    effect(() => {
      const theme = this.theme.resolvedTheme();
      this.renderer?.setTheme(theme);
    });

    inject(DestroyRef).onDestroy(() => this.renderer?.dispose());
  }

  next(): void {
    this.renderer?.next();
  }
}
