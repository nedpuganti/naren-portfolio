import { provideHttpClient, withXhr } from '@angular/common/http';
import {
  ApplicationConfig,
  ErrorHandler,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
  provideZonelessChangeDetection
} from '@angular/core';
import {
  provideRouter,
  withComponentInputBinding,
  withExperimentalAutoCleanupInjectors,
  withInMemoryScrolling,
  withViewTransitions
} from '@angular/router';

import { appRoutes } from './app.routes';
import { AppErrorHandler } from './core/services/app-error-handler';
import { PortfolioDataService } from './core/services/portfolio-data.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(
      appRoutes,
      // anchorScrolling: links to a #section (e.g. "See the work") scroll there instead of
      // being reset to the top by scroll restoration.
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled' }),
      withComponentInputBinding(),
      withViewTransitions(),
      withExperimentalAutoCleanupInjectors()
    ),
    provideHttpClient(withXhr()),
    provideAppInitializer(() => {
      void inject(PortfolioDataService).load(1900); // long enough for the boot checklist to finish (see app.component.scss)
    }),
    provideBrowserGlobalErrorListeners(),
    { provide: ErrorHandler, useClass: AppErrorHandler },
    provideZonelessChangeDetection()
  ]
};
