import { Component, computed, inject, signal } from '@angular/core';
import { TechLogoComponent } from '../../shared/components/tech-logo/tech-logo.component';
import { RouterLink } from '@angular/router';

import { ExperienceArea, ExperienceItem } from '../../core/models';
import { AssistantDrawerService } from '../../core/services/assistant-drawer.service';
import { PortfolioDataService } from '../../core/services/portfolio-data.service';
import { CountUpDirective } from '../../shared/directives/count-up.directive';
import { RevealDirective } from '../../shared/directives/reveal.directive';
import { SpotlightDirective } from '../../shared/directives/spotlight.directive';

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/** One bar on the career map. */
interface Track {
  id: string;
  roleId: string;
  label: string;
  period: string;
  kind: 'client' | 'own';
  current: boolean;
  /** Left offset and width on the map, in % of the axis. */
  left: number;
  width: number;
  /** Too short to hold its label, which is drawn beside the bar instead. */
  narrow: boolean;
}

@Component({
  selector: 'app-experience-page',
  imports: [TechLogoComponent, RouterLink, CountUpDirective, RevealDirective, SpotlightDirective],
  templateUrl: './experience-page.component.html',
  styleUrl: './experience-page.component.scss'
})
export class ExperiencePageComponent {
  /** Bullets shown before "Show N more". */
  readonly bulletPreview = 2;
  private readonly expandedAreas = signal(new Set<string>());

  isExpanded(title: string): boolean {
    return this.expandedAreas().has(title);
  }

  toggleBullets(title: string): void {
    this.expandedAreas.update((current) => {
      const next = new Set(current);
      if (next.has(title)) {
        next.delete(title);
      } else {
        next.add(title);
      }
      return next;
    });
  }

  readonly portfolioData = inject(PortfolioDataService);
  readonly drawer = inject(AssistantDrawerService);

  /** Selected engagement per role (role id → area id). Unset roles show their first engagement. */
  private readonly selection = signal<Record<string, string>>({});

  /** The current role's headline numbers (commits, repos, clients…), straight from the data. */
  readonly headlineStats = computed(() => this.portfolioData.experience()[0]?.stats ?? []);

  /** Map axis: from the earliest start year to the end of this year. */
  readonly axis = computed(() => {
    const starts = this.portfolioData.experience().flatMap((item) => [
      yearRange(item.duration).start,
      ...item.areas.map((area) => yearRange(area.period).start)
    ]);
    const from = Math.floor(Math.min(...starts.filter(Number.isFinite), new Date().getFullYear()));
    const to = new Date().getFullYear() + 1;
    return { from, to, years: Array.from({ length: to - from }, (_, index) => from + index) };
  });

  readonly tracks = computed<Track[]>(() => {
    const { from, to } = this.axis();
    const span = to - from;

    // Undated entries (e.g. earlier web projects) are deliberately left off the map.
    return this.portfolioData.experience().filter((item) => item.duration).flatMap((item) => {
      // Only real employment gets the lime "employment" bar; open source and earlier projects don't.
      const kind: Track['kind'] = /open source/i.test(item.company) || !item.company ? 'own' : 'client';
      // Client engagements carry no dates on purpose, so a role usually maps to one bar.
      const dated = item.areas.filter((area) => area.period);
      const rows = dated.length
        ? dated.map((area) => ({ id: this.areaId(area.title), label: area.title, period: area.period }))
        : [{ id: `role-${item.id}`, label: item.company || item.role, period: item.duration }];

      return rows.map((row) => {
        const range = yearRange(row.period);
        const width = Math.max(((range.end - range.start) / span) * 100, 100 / span / 2);
        return {
          narrow: width < 16,
          id: row.id,
          roleId: item.id,
          label: row.label,
          period: row.period,
          kind,
          current: range.current,
          left: ((range.start - from) / span) * 100,
          width
        };
      });
    });
  });

  selectedArea(item: ExperienceItem): ExperienceArea | undefined {
    const id = this.selection()[item.id];
    return item.areas.find((area) => this.areaId(area.title) === id) ?? item.areas[0];
  }

  select(item: ExperienceItem, area: ExperienceArea): void {
    this.selection.update((current) => ({ ...current, [item.id]: this.areaId(area.title) }));
  }

  /** From the career map: select the engagement and bring its explorer into view. */
  openTrack(track: Track): void {
    const item = this.portfolioData.experience().find((role) => role.id === track.roleId);
    const area = item?.areas.find((candidate) => this.areaId(candidate.title) === track.id);

    if (item && area) {
      this.select(item, area);
    }

    document.getElementById(item?.areas.length ? `explorer-${track.roleId}` : `role-${track.roleId}`)?.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    });
  }

  /** Arrow keys move between engagement tabs, as the tabs pattern expects. */
  onTabKeydown(event: KeyboardEvent, item: ExperienceItem): void {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    const keyEnd = event.key === 'Home' ? 0 : event.key === 'End' ? item.areas.length - 1 : null;

    if (step === undefined && keyEnd === null) {
      return;
    }

    event.preventDefault();
    const index = item.areas.indexOf(this.selectedArea(item) ?? item.areas[0]);
    const next = item.areas[keyEnd ?? (index + (step ?? 0) + item.areas.length) % item.areas.length];
    this.select(item, next);
    queueMicrotask(() => document.getElementById(this.areaId(next.title) + '-tab')?.focus());
  }

  isSelected(item: ExperienceItem, area: ExperienceArea): boolean {
    return this.selectedArea(item) === area;
  }

  areaId(title: string): string {
    return 'xp-' + title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  }

  /** "Mar 2016 - Present" → "10 yrs 9 mos"; "2014 - 2017" → "3 yrs". */
  tenure(duration: string): string {
    const [start, end] = duration.split(/\s*[-–]\s*/);
    const from = parseMonth(start);
    const to = /present/i.test(end ?? '') ? new Date() : parseMonth(end ?? '');

    if (!from || !to) {
      return '';
    }

    const months = (to.getFullYear() - from.getFullYear()) * 12 + (to.getMonth() - from.getMonth());
    const years = Math.floor(months / 12);
    const rest = months % 12;

    return [years ? `${years} yr${years > 1 ? 's' : ''}` : '', rest ? `${rest} mo${rest > 1 ? 's' : ''}` : ''].filter(Boolean).join(' ');
  }

  isCurrent(duration: string): boolean {
    return /present/i.test(duration);
  }

  isPlatform(title: string): boolean {
    return /platform/i.test(title);
  }
}

/** Reads "Mar 2016" or "2014" (taken as January). */
function parseMonth(value: string): Date | null {
  const year = value.match(/\d{4}/)?.[0];
  if (!year) {
    return null;
  }

  const month = MONTHS.indexOf(value.trim().slice(0, 3).toLowerCase());
  return new Date(Number(year), Math.max(0, month), 1);
}

/**
 * "2016 – 2020" → 2016.0 to 2021.0 (whole years); "Mar 2016 - Present" → 2016.17 to now;
 * "2026" → that one year. The current year is treated as running to today.
 */
function yearRange(period: string): { start: number; end: number; current: boolean } {
  const now = new Date();
  const nowYear = now.getFullYear() + now.getMonth() / 12;
  const [startText, endText = startText] = period.split(/\s*[-–]\s*/);
  const startDate = parseMonth(startText);
  const start = startDate ? startDate.getFullYear() + startDate.getMonth() / 12 : nowYear;
  const current = /present/i.test(endText) || Number(endText.match(/\d{4}/)?.[0]) >= now.getFullYear();
  const end = current ? nowYear : Number(endText.match(/\d{4}/)?.[0] ?? start) + 1;

  return { start, end: Math.max(end, start + 0.25), current };
}
