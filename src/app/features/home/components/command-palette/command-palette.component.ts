import { AfterViewInit, Component, DestroyRef, ElementRef, computed, inject, input, signal, viewChild } from '@angular/core';

import { PROMPT_CHIP_LABELS } from '../../../../core/data/highlights.data';
import { ChatStateService } from '../../../../core/services/chat-state.service';
import { PortfolioDataService } from '../../../../core/services/portfolio-data.service';
import { ChatWindowComponent } from '../chat-window/chat-window.component';

const PLACEHOLDERS = [
  'How did you build your cloud platform?',
  'Which mobile apps have you shipped?',
  'What does your Angular stack look like?',
  'Are you open to new roles?'
];

@Component({
  selector: 'app-command-palette',
  imports: [ChatWindowComponent],
  templateUrl: './command-palette.component.html',
  styleUrl: './command-palette.component.scss',
  host: {
    '(document:keydown)': 'onGlobalKeydown($event)',
    '[class.palette-host--fill]': 'fill()'
  }
})
export class CommandPaletteComponent implements AfterViewInit {
  /** Whether this instance owns the ⌘K shortcut. The drawer copy leaves it to the shell. */
  readonly shortcut = input(true);
  readonly autofocus = input(false);
  /** Stretch to the container's height (the side panel) instead of the fixed home-page size. */
  readonly fill = input(false);

  readonly chatState = inject(ChatStateService);
  readonly portfolioData = inject(PortfolioDataService);
  private readonly input = viewChild.required<ElementRef<HTMLInputElement>>('promptInput');

  readonly draft = signal('');
  readonly placeholderIndex = signal(0);
  readonly placeholder = computed(() => PLACEHOLDERS[this.placeholderIndex()]);
  readonly hasConversation = computed(() => this.chatState.messages().length > 0);
  readonly isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

  readonly chips = computed(() =>
    this.chatState
      .promptSuggestions()
      .slice(0, 6)
      .map((suggestion) => ({
        id: suggestion.id,
        prompt: suggestion.prompt,
        label: PROMPT_CHIP_LABELS[suggestion.id] ?? suggestion.label
      }))
  );

  constructor() {
    const timer = window.setInterval(() => {
      this.placeholderIndex.update((index) => (index + 1) % PLACEHOLDERS.length);
    }, 3200);
    inject(DestroyRef).onDestroy(() => window.clearInterval(timer));
  }

  ngAfterViewInit(): void {
    if (this.autofocus()) {
      this.input().nativeElement.focus();
    }
  }

  onGlobalKeydown(event: KeyboardEvent): void {
    if (this.shortcut() && (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      const element = this.input().nativeElement;
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      element.focus({ preventScroll: true });
    }
  }

  updateDraft(event: Event): void {
    this.draft.set((event.target as HTMLInputElement).value);
  }

  ask(prompt: string): void {
    const value = prompt.trim();

    if (!value || this.chatState.loading()) {
      return;
    }

    this.chatState.sendPrompt(value);
    this.draft.set('');
  }

  submit(event: Event): void {
    event.preventDefault();
    this.ask(this.draft());
  }

  clear(): void {
    this.chatState.resetConversation();
    this.input().nativeElement.focus();
  }
}
