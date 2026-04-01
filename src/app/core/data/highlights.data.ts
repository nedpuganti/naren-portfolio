/**
 * Headline numbers for the home page. Only figures that stay true and describe Naren
 * (experience, output, achievements), not the current shape of a client's platform
 * (service or cluster counts), which changes and is client detail.
 */
export interface Highlight {
  value: number;
  suffix?: string;
  label: string;
  accent?: boolean;
}

/** Joined Allied Informatics in March 2016 (matches the experience data). */
export const ALLIED_START_YEAR = 2016;

/** ngx-advanced-daterangepicker releases on npm (from the experience data). */
export const OPEN_SOURCE_RELEASES = 64;

/** Platform engineering (AWS, Kubernetes, CI/CD) has been part of the job since 2018. */
const PLATFORM_START_YEAR = 2018;

/**
 * The home strip (after "years shipping"): what a hiring manager scans for, i.e. seniority,
 * scope and proof of shipping; the last one is shown in accent green.
 */
export const PLATFORM_HIGHLIGHTS: Highlight[] = [
  { value: new Date().getFullYear() - PLATFORM_START_YEAR, suffix: '+', label: 'years running cloud platforms' },
  { value: 5, label: 'apps on the App Store' },
  // Includes ~1,200 commits in a client's internal repos (kept anonymous). Last, in accent green.
  { value: 18000, suffix: '+', label: 'commits shipped', accent: true }
];

export const PLATFORM_TERMINAL_LINES: Array<{ key: string; value: string; ok?: boolean }> = [
  { key: 'aws-org', value: 'multi-account' },
  { key: 'eks', value: 'GitOps-managed' },
  { key: 'argocd/apps', value: 'all synced' },
  { key: 'tofu plan', value: 'no changes' },
  { key: 'drift', value: 'none detected ✓', ok: true }
];

/** Short chip labels for the AI palette, keyed by prompt suggestion id. */
export const PROMPT_CHIP_LABELS: Record<string, string> = {
  'platform-work': 'Platform work',
  'technical-stack': 'My stack',
  'mobile-apps': 'Mobile apps',
  projects: 'Best projects',
  'experience-history': 'Experience',
  'contact-availability': 'Hire Naren'
};

export interface ServiceLane {
  key: 'product' | 'platform' | 'ai';
  index: string;
  title: string;
  tagline: string;
  copy: string;
  /** Portfolio API service names whose capabilities feed this lane. */
  services: string[];
}

/** The three kinds of work Naren does, grouped from the API's service list. */
export const SERVICE_LANES: ServiceLane[] = [
  {
    key: 'product',
    index: '01',
    title: 'Product',
    tagline: 'Apps people use every day',
    copy: 'Angular web apps, Ionic and Flutter mobile apps, dashboards and portals, designed, built and shipped to stores.',
    services: ['Web/Frontend Development', 'UI/Web Development', 'Mobile Development', 'Backend Development']
  },
  {
    key: 'platform',
    index: '02',
    title: 'Platform',
    tagline: 'The ground they run on',
    copy: 'Multi-account AWS, Kubernetes, GitOps and CI/CD, so every product deploys safely, with every resource in Terraform.',
    services: ['DevOps', 'Cloud', 'Observability', 'Security & Quality']
  },
  {
    key: 'ai',
    index: '03',
    title: 'AI',
    tagline: 'The newest layer',
    copy: 'Grounded assistants built on LLM APIs, RAG and MCP, like the one answering questions on this site.',
    services: ['AI/ML Development', 'Data & Streaming']
  }
];

/** How Naren works, paraphrased from the long bio. */
export const WORKING_PRINCIPLES: Array<{ title: string; icon: string; copy: string }> = [
  { title: 'Polish people can feel', icon: 'spark', copy: 'Interfaces should feel premium to the people using them, on the web and in their pocket.' },
  { title: 'Dependable for the team', icon: 'shield', copy: 'What I ship has to be easy to run, debug and extend for the people behind it.' },
  { title: 'Close to the platform', icon: 'server', copy: 'I stay near the APIs, releases and infrastructure, so the product never hits a wall.' }
];
