import { Service, signal } from '@angular/core';

/** Open state of the slide-over AI assistant, so any page can offer "Ask my AI". */
@Service()
export class AssistantDrawerService {
  readonly isOpen = signal(false);

  open(): void {
    this.isOpen.set(true);
  }

  close(): void {
    this.isOpen.set(false);
  }

  toggle(): void {
    this.isOpen.update((open) => !open);
  }
}
