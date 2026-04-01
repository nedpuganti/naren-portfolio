import { Component, DestroyRef, ErrorHandler, computed, effect, inject, isDevMode, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { AppErrorHandler } from '../../core/services/app-error-handler';
import { AssistantDrawerService } from '../../core/services/assistant-drawer.service';
import { PortfolioDataService } from '../../core/services/portfolio-data.service';
import { ThemeService } from '../../core/services/theme.service';
import { CommandPaletteComponent } from '../../features/home/components/command-palette/command-palette.component';
import { AppIconComponent } from '../../shared/components/app-icon/app-icon.component';

interface NavItem {
  label: string;
  href: string;
}

@Component({
  selector: 'app-app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, AppIconComponent, CommandPaletteComponent],
  templateUrl: './app-shell.component.html',
  styleUrl: './app-shell.component.scss',
  host: {
    '(window:scroll)': 'onScroll()',
    '(document:keydown)': 'onKeydown($event)'
  }
})
export class AppShellComponent {
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly errorHandler = inject(ErrorHandler);
  readonly portfolioData = inject(PortfolioDataService);
  readonly themeService = inject(ThemeService);

  readonly menuOpen = signal(false);
  readonly scrolled = signal(false);
  readonly scrollProgress = signal(0);
  private readonly drawer = inject(AssistantDrawerService);
  readonly drawerOpen = this.drawer.isOpen;
  readonly url = signal(this.router.url);
  readonly isHome = computed(() => this.url().split(/[?#]/)[0] === '/');
  /** On home the hero palette is right there, so the launcher only appears once it scrolls away. */
  readonly showLauncher = computed(() => !this.drawerOpen() && (!this.isHome() || this.scrollProgress() > 0.18));
  readonly year = new Date().getFullYear();
  readonly isDevMode = isDevMode();

  readonly navItems: NavItem[] = [
    { label: 'Work', href: '/projects' },
    { label: 'Experience', href: '/experience' },
    { label: 'Skills', href: '/skills' },
    { label: 'About', href: '/about' },
    { label: 'Education', href: '/education' }
  ];

  constructor() {
    effect(() => {
      if (
        this.portfolioData.error() &&
        !this.portfolioData.loading() &&
        !this.portfolioData.loaded() &&
        this.router.url !== '/unavailable'
      ) {
        void this.router.navigateByUrl('/unavailable', { replaceUrl: true });
      }
    });

    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => {
        this.menuOpen.set(false);
        this.drawer.close();
        this.url.set(this.router.url);

        // A page that crashed shouldn't keep its fallback after the visitor navigates away.
        if (this.errorHandler instanceof AppErrorHandler) {
          this.errorHandler.resetBoundariesIn(AppShellComponent);
        }

        if (!this.router.url.includes('#')) {
          window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
        }
      });
  }

  onScroll(): void {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    this.scrolled.set(window.scrollY > 8);
    this.scrollProgress.set(max > 0 ? Math.min(1, window.scrollY / max) : 0);
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape' && this.drawerOpen()) {
      this.closeDrawer();
      return;
    }

    // The home palette owns ⌘K on the home page; everywhere else it opens the drawer.
    if (!this.isHome() && (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      this.drawer.toggle();
    }
  }

  openDrawer(): void {
    this.drawer.open();
  }

  closeDrawer(): void {
    this.drawer.close();
  }

  toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  toggleTheme(): void {
    this.themeService.setMode(this.themeService.resolvedTheme() === 'dark' ? 'light' : 'dark');
  }
}
