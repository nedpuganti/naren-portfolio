import { TestBed } from '@angular/core/testing';

import { TestimonialsComponent } from './testimonials.component';

describe('TestimonialsComponent', () => {
  it('stays hidden with no testimonials', () => {
    const fixture = TestBed.createComponent(TestimonialsComponent);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('section')).toBeNull();
  });

  it('shows each quote with its author', () => {
    const fixture = TestBed.createComponent(TestimonialsComponent);
    fixture.componentRef.setInput('items', [{ quote: 'Great to work with.', name: 'A. Person', role: 'Manager' }]);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('figure')).toHaveLength(1);
    expect(el.textContent).toContain('A. Person');
  });
});
