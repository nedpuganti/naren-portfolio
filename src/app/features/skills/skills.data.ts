/**
 * Skills page content. Each core skill carries a proof line (a fact already on this
 * site) instead of a self-scored percentage, and links to the projects that use it.
 * No counts of a client's current setup, and no dates on client work.
 */

export interface CoreSkill {
  name: string;
  /** Name in the shared icon set (a technology logo or a UI icon). */
  icon: string;
  proof: string;
  tools: string[];
  /** Projects page search text; the tile counts matches the same way the search does. */
  search?: string;
  /** Or link to a whole Projects category instead. */
  category?: string;
}

export const CORE_SKILLS: CoreSkill[] = [
  {
    name: 'Angular & TypeScript',
    icon: 'angular',
    proof: 'Home base. Signals, standalone components and Nx monorepos, kept current to Angular 22.',
    tools: ['Angular 22', 'RxJS', 'Nx'],
    search: 'angular'
  },
  {
    name: 'Ionic & Capacitor',
    icon: 'ionic',
    proof: 'Five apps shipped to the App Store from one codebase for iOS and Android.',
    tools: ['Ionic', 'Capacitor', 'Cordova'],
    search: 'ionic'
  },
  {
    name: 'Node.js backend',
    icon: 'nodedotjs',
    proof: 'APIs and services in NestJS and Express: OAuth and passkey sign-in, Stripe payments, WebSockets, and the API behind this site’s AI.',
    tools: ['NestJS 11', 'Express 5', 'OpenAPI'],
    search: 'node'
  },
  {
    name: 'Data',
    icon: 'postgresql',
    proof: 'PostgreSQL first; Kafka and ClickHouse when the data needs to stream.',
    tools: ['PostgreSQL', 'Drizzle / Prisma', 'Kafka']
  },
  {
    name: 'Kubernetes & GitOps',
    icon: 'kubernetes',
    proof: 'The whole product suite runs on it, deployed through Argo CD and Helm.',
    tools: ['EKS', 'Argo CD', 'Helm'],
    search: 'kubernetes'
  },
  {
    name: 'AWS & Terraform',
    icon: 'terraform',
    proof: 'Every AWS resource moved into Terraform without rebuilding a single one.',
    tools: ['Control Tower', 'Terragrunt', 'OpenTofu'],
    search: 'terraform'
  },
  {
    name: 'Observability & security',
    icon: 'grafana',
    proof: 'Dashboards, tracing and security scans built into every pipeline.',
    tools: ['Grafana', 'OpenTelemetry', 'Trivy']
  },
  {
    name: 'AI & LLMs',
    icon: 'spark',
    proof: 'Self-hosted assistants with tracing and evals, and the AI on this site.',
    tools: ['LibreChat', 'Langfuse', 'MCP'],
    category: 'AI/ML'
  }
];

/** Groups the API's skill areas into the same layers used on the home page. */
export const TOOLBOX_GROUPS: Array<{ title: string; icon: string; areas: string[] }> = [
  { title: 'Product', icon: 'MB', areas: ['Web/Frontend Development', 'UI/Web Development', 'Mobile Development', 'Testing'] },
  { title: 'Backend & data', icon: 'database', areas: ['Backend Development', 'Database', 'Data & Streaming'] },
  { title: 'Platform', icon: 'layers', areas: ['DevOps', 'Cloud', 'Observability', 'Security & Quality', 'Developer Platform', 'Docs & DX'] },
  { title: 'AI', icon: 'spark', areas: ['AI/ML Development'] }
];
