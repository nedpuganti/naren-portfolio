import { Component, DestroyRef, ElementRef, afterNextRender, computed, effect, inject, signal, viewChild, viewChildren } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ThemeService } from '../../../../core/services/theme.service';
import { StackSceneRenderer } from './stack-scene.renderer';

interface StackLayer {
  layer: number;
  title: string;
  detail: string;
  /** Shown when the layer is focused: what Naren built there. */
  story: string;
  link: { label: string; queryParams: Record<string, string> } | { label: string; path: string };
}

/** Scroll band (0–1 of the section's trip through the viewport) used for the scroll story. */
const STORY_START = 0.3;
const STORY_END = 0.78;

/**
 * Interactive 3D model of the stack Naren ships, bottom to top: cloud, platform,
 * products, apps, with requests flowing between them. Click a layer's label to focus
 * it; while scrolling, focus walks apps → products → platform → cloud until the
 * visitor picks one. Loaded with `@defer`, so three.js stays out of the initial bundle.
 * Without WebGL, the same layers show as a plain list.
 */
@Component({
  selector: 'app-stack-scene',
  imports: [RouterLink],
  templateUrl: './stack-scene.component.html',
  styleUrl: './stack-scene.component.scss',
  host: {
    '[class.stack-scene--ready]': 'ready()',
    '[class.stack-scene--fallback]': 'fallback()'
  }
})
export class StackSceneComponent {
  private readonly theme = inject(ThemeService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly labelElements = viewChildren<ElementRef<HTMLElement>>('label');
  private renderer?: StackSceneRenderer;
  /** Once the visitor clicks a layer, scrolling stops moving the focus. */
  private pickedByVisitor = false;

  readonly ready = signal(false);
  readonly fallback = signal(false);
  readonly focused = signal<number | null>(null);

  /** Top to bottom, as read. Describes each layer rather than counting today's setup. */
  readonly layers: StackLayer[] = [
    {
      layer: 3,
      title: 'Apps',
      detail: 'iOS, Android & web',
      story: 'Five apps on the App Store, from the Mercury|One back office to the Trunow rewards apps, built with Angular, Ionic and Capacitor.',
      link: { label: 'See the apps', queryParams: { category: 'Mobile' } }
    },
    {
      layer: 2,
      title: 'Products',
      detail: 'portals, dashboards & APIs',
      story: 'Retail portals, dashboards and the APIs behind them, built as Angular and NestJS monorepos on shared libraries.',
      link: { label: 'See the portals', queryParams: { category: 'Portal' } }
    },
    {
      layer: 1,
      title: 'Platform',
      detail: 'Kubernetes · GitOps · CI/CD',
      story: 'EKS clusters run from one Argo CD hub, every service on one shared Helm chart, with CI/CD and security checks built in.',
      link: { label: 'See the platform', queryParams: { q: 'kubernetes' } }
    },
    {
      layer: 0,
      title: 'Cloud',
      detail: 'AWS · Terraform',
      story: 'A multi-account AWS organisation with every resource in Terraform, moved in without rebuilding a single one and checked for drift daily.',
      link: { label: 'See the stack', path: '/skills' }
    }
  ];

  readonly focusedLayer = computed(() => this.layers.find((item) => item.layer === this.focused()) ?? null);

  constructor() {
    afterNextRender(() => {
      try {
        this.renderer = new StackSceneRenderer({
          canvas: this.canvas().nativeElement,
          container: this.host.nativeElement,
          labels: this.labelElements().map((ref, index) => ({ element: ref.nativeElement, layer: this.layers[index].layer })),
          // Illustrative shape only; the labels carry the meaning.
          counts: { apps: 5, products: 20, services: 96, clusters: 4 },
          theme: this.theme.resolvedTheme(),
          reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        });
        this.ready.set(true);
        window.addEventListener('scroll', this.onScroll, { passive: true });
      } catch {
        this.fallback.set(true); // No WebGL: show the layers as a list.
      }
    });

    effect(() => {
      const theme = this.theme.resolvedTheme();
      this.renderer?.setTheme(theme);
    });

    effect(() => {
      const layer = this.focused();
      this.renderer?.setFocus(layer);
    });

    inject(DestroyRef).onDestroy(() => {
      window.removeEventListener('scroll', this.onScroll);
      this.renderer?.dispose();
    });
  }

  /** Click a label: focus that layer, or click it again to show the whole stack. */
  toggleLayer(layer: number): void {
    this.pickedByVisitor = true;
    this.focused.update((current) => (current === layer ? null : layer));
  }

  isLink(link: StackLayer['link']): link is { label: string; path: string } {
    return 'path' in link;
  }

  /** Scroll story: as the section moves up the screen, focus apps → products → platform → cloud. */
  private readonly onScroll = (): void => {
    if (this.pickedByVisitor || !this.renderer?.isBuilt) {
      return;
    }
    const rect = this.host.nativeElement.getBoundingClientRect();
    const progress = (window.innerHeight - rect.top) / (window.innerHeight + rect.height);
    const order = this.layers.map((item) => item.layer); // apps first
    const step = (progress - STORY_START) / ((STORY_END - STORY_START) / order.length);
    const next = step < 0 || step >= order.length ? null : order[Math.floor(step)];
    if (next !== this.focused()) {
      this.focused.set(next);
    }
  };
}
