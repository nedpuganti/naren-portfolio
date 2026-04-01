export interface StatItem {
  label: string;
  value: string;
  hint: string;
  /** Shown after the number, e.g. "+" for "13+"; empty for exact counts. */
  suffix?: string;
}
