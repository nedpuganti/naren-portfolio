/**
 * Case studies. Every sentence here is a fact already published in the experience and
 * project data; no reasons or results are invented.
 *
 * TO ADD OUTCOMES: fill `outcomes` with real, shareable results (rounded figures or
 * percentages are fine, e.g. { value: '−70%', label: 'time to onboard a new app' }).
 * The Outcomes section only appears once this list has entries. Keep client-confidential
 * figures out (see the visa-safe content rules).
 */

export interface CaseStudy {
  slug: string;
  eyebrow: string;
  title: string;
  summary: string;
  goal: string;
  /** What was built, area by area. */
  built: Array<{ icon: string; title: string; text: string }>;
  /** Choices made, stated as facts (no invented rationale). */
  choices: string[];
  outcomes: Array<{ value: string; label: string }>;
  stack: string[];
}

export const CASE_STUDIES: CaseStudy[] = [
  {
    slug: 'platform',
    eyebrow: 'case study · platform engineering',
    title: 'The platform a retail SaaS suite runs on.',
    summary:
      'Sole or main author of the internal developer platform behind a convenience-store retail SaaS suite: the AWS estate, Kubernetes, GitOps delivery, security checks, observability and the tooling every product ships through.',
    goal: 'Give every product in the suite one dependable way to ship: safe deployments, built-in security checks, observability, and infrastructure that lives in code.',
    built: [
      {
        icon: 'terraform',
        title: 'Infrastructure as code',
        text: 'A multi-account AWS organisation on Control Tower, SSO-only with no IAM users. Every existing resource was imported into Terraform without rebuilding a single one, and drift is checked daily.'
      },
      {
        icon: 'kubernetes',
        title: 'GitOps delivery',
        text: 'EKS clusters run from one Argo CD hub. Every service deploys from one shared Helm chart, with blue-green and canary rollouts, Envoy Gateway and default-deny network policies.'
      },
      {
        icon: 'jenkins',
        title: 'Security and quality gates',
        text: 'Jenkins CI/CD as code with promote, rollback and approvals, plus Trivy, gitleaks, Semgrep and ZAP checks; Kyverno and Falco guard the clusters.'
      },
      {
        icon: 'grafana',
        title: 'Observability',
        text: 'The Grafana LGTM stack with Thanos, Pyroscope and OpenTelemetry tracing across services.'
      },
      {
        icon: 'nx',
        title: 'Developer experience',
        text: 'A one-spec app onboarding CLI, a self-hosted Nx remote cache, hardened base images, and in-house Angular and NestJS frameworks published as packages.'
      },
      {
        icon: 'ollama',
        title: 'AI platform',
        text: 'A store-data assistant on LibreChat with a ClickHouse MCP server, Langfuse tracing and evals, and a ChromaDB-backed docs assistant.'
      }
    ],
    choices: [
      'Import, don’t rebuild: existing AWS resources were adopted into Terraform in place.',
      'One shared Helm chart for every service, delivered by GitOps from a single Argo CD hub.',
      'SSO-only access across the AWS organisation, with no IAM users.',
      'Security scanning and approvals built into the pipeline, not bolted on after.'
    ],
    outcomes: [],
    stack: ['AWS', 'Terraform', 'Terragrunt', 'EKS', 'Argo CD', 'Helm', 'Jenkins', 'Docker', 'Karpenter', 'Grafana', 'Prometheus', 'OpenTelemetry', 'Trivy', 'Nx']
  }
];
