export interface EducationItem {
  id: string;
  institution: string;
  degree: string;
  duration: string;
  location: string;
  summary: string;
  focusAreas: string[];
  /** On-campus roles held during the programme, e.g. graduate assistantships. */
  roles: string[];
  /** Notable projects and research. */
  highlights: string[];
  link?: string;
}

/** Activity or award outside the classroom (NCC, sport, martial arts). */
export interface ActivityItem {
  year: string;
  kind: string;
  title: string;
  detail: string;
}
