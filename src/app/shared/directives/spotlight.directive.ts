import { Directive, ElementRef, inject } from '@angular/core';

/**
 * Tracks the pointer over an element and exposes it as `--spot-x` / `--spot-y`,
 * which the global `.spotlight` styles turn into a soft glow that follows the cursor.
 */
@Directive({
  selector: '[appSpotlight]',
  host: {
    class: 'spotlight',
    '(pointermove)': 'onMove($event)'
  }
})
export class SpotlightDirective {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);

  onMove(event: PointerEvent): void {
    const node = this.element.nativeElement;
    const rect = node.getBoundingClientRect();
    node.style.setProperty('--spot-x', `${event.clientX - rect.left}px`);
    node.style.setProperty('--spot-y', `${event.clientY - rect.top}px`);
  }
}
