import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { RevealDirective } from './reveal.directive';

@Component({
  imports: [RevealDirective],
  template: `<div appReveal [revealDelay]="70">hello</div>`
})
class HostComponent {}

describe('RevealDirective', () => {
  let callback: IntersectionObserverCallback;
  const disconnect = jest.fn();
  const observe = jest.fn();

  afterEach(() => {
    delete (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver;
    jest.clearAllMocks();
  });

  function render(): { div: HTMLElement; destroy: () => void } {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    return { div: fixture.nativeElement.querySelector('div'), destroy: () => fixture.destroy() };
  }

  it('shows the element at once when IntersectionObserver is missing', () => {
    const { div } = render();
    expect(div.classList).toContain('reveal');
    expect(div.classList).toContain('is-visible');
    expect(div.style.transitionDelay).toBe('70ms');
  });

  it('reveals the element once it scrolls into view', () => {
    (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver = jest.fn((cb: IntersectionObserverCallback) => {
      callback = cb;
      return { observe, disconnect };
    });
    const { div, destroy } = render();
    expect(observe).toHaveBeenCalledWith(div);

    callback([{ isIntersecting: false } as IntersectionObserverEntry], {} as IntersectionObserver);
    expect(div.classList).not.toContain('is-visible');

    callback([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver);
    expect(div.classList).toContain('is-visible');
    expect(disconnect).toHaveBeenCalledTimes(1);

    destroy();
    expect(disconnect).toHaveBeenCalledTimes(2);
  });
});
