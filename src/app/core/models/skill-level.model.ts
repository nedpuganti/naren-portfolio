export interface SkillLevel {
  name: string;
  /** 0–100, as given by the portfolio API. */
  level: number;
  type: 'hard' | 'soft';
}
