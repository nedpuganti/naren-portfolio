import { TestBed } from '@angular/core/testing';

import { TechLogoComponent } from './tech-logo.component';

describe('TechLogoComponent', () => {
  function render(inputs: Record<string, unknown>): HTMLElement {
    const fixture = TestBed.createComponent(TechLogoComponent);
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('draws the logo for a technology name', () => {
    expect(render({ tech: 'Angular 22' }).querySelector('svg path')?.getAttribute('d')).toBeTruthy();
  });

  it('draws a logo chosen by key', () => {
    expect(render({ logo: 'terraform' }).querySelector('svg')).not.toBeNull();
  });

  it('renders nothing for an unknown technology or key', () => {
    expect(render({ tech: 'Control Tower' }).querySelector('svg')).toBeNull();
    expect(render({ logo: 'nope' }).querySelector('svg')).toBeNull();
  });
});
