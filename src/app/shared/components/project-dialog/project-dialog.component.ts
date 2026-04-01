import { Component, ElementRef, effect, input, output, viewChild } from '@angular/core';

import { TechLogoComponent } from '../tech-logo/tech-logo.component';
import { Project, ProjectLink } from '../../../core/models';
import { linkIcon } from '../../utils/link-icon';
import { AppIconComponent } from '../app-icon/app-icon.component';

/** Full-screen detail view for one project, built on the native modal <dialog>. */
@Component({
  selector: 'app-project-dialog',
  imports: [TechLogoComponent, AppIconComponent],
  templateUrl: './project-dialog.component.html',
  styleUrl: './project-dialog.component.scss'
})
export class ProjectDialogComponent {
  readonly project = input<Project | null>(null);
  readonly closed = output<void>();
  readonly linkIcon = linkIcon;

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    effect(() => {
      const element = this.dialog().nativeElement;

      if (this.project() && !element.open) {
        element.showModal();
      } else if (!this.project() && element.open) {
        element.close();
      }
    });
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) {
      this.dialog().nativeElement.close();
    }
  }

  linkLabel(link: ProjectLink): string {
    switch (link.kind) {
      case 'app-store':
        return 'Open in App Store';
      case 'play-store':
        return 'Open in Google Play';
      default:
        return link.label;
    }
  }
}
