/** A themed group of achievements within one role. */
export interface ExperienceStat {
  value: string;
  label: string;
}

/** One client engagement or body of work within a role. */
export interface ExperienceArea {
  title: string;
  period: string;
  summary: string;
  bullets: string[];
  stack: string[];
  stats: ExperienceStat[];
}

/** A client or project listed under a role. */
export interface ExperienceClient {
  name: string;
  summary: string;
}

export interface ExperienceItem {
  id: string;
  company: string;
  role: string;
  /** Other titles held in the same role, e.g. "Digital Productivity Engineer (DPE)". */
  otherTitles: string[];
  duration: string;
  location: string;
  summary: string;
  bullets: string[];
  technologies: string[];
  industries: string[];
  stats: ExperienceStat[];
  areas: ExperienceArea[];
  clients: ExperienceClient[];
}
