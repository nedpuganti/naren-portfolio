import { ErrorDetails, ErrorHandler, Injectable, Type } from '@angular/core';

/**
 * Remembers how to reset each `@boundary` that caught a rendering error, so the app can
 * recover it later (for example after navigating away). Angular still logs the error itself.
 */
@Injectable()
export class AppErrorHandler extends ErrorHandler {
  private readonly caught = new Map<Type<unknown>, () => void>();

  override onViewError(_error: Error, details: ErrorDetails): void {
    if (details.boundary) {
      this.caught.set(details.boundary.type, details.boundary.reset);
    }
  }

  /** Re-renders any boundary in `owner` that is currently showing its @error block. */
  resetBoundariesIn(owner: Type<unknown>): void {
    const reset = this.caught.get(owner);

    if (reset) {
      this.caught.delete(owner);
      reset();
    }
  }
}
