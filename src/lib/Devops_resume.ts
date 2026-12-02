/**
 * Central `Devops_resume` Compilation, Schema & Export Module.
 *
 * All portfolio data exports, ATS resume rendering, Markdown compilation,
 * Amazon S3 JSON snapshots, and AI Copilot workspace mutations flow through
 * this canonical module.
 */

export type GoalStatus = 'achieved' | 'today' | 'next';
export type SkillStatus = 'Planned' | 'Started' | 'Completed';
export type SkillDomain =
  | 'AWS Cloud'
  | 'Kubernetes & EKS'
  | 'IaC & Terraform'
  | 'CI/CD & GitOps'
  | 'Observability & Security'
  | 'Scripting & Linux';

export type ProjectTier = 'small' | 'big';
export type InterviewCategory = 'behavioral' | 'architectural';
export type InterviewReadiness = 'Reviewing' | 'Practiced' | 'Interview Ready';
export type ResourceCategory =
  | 'AWS & EKS'
  | 'Terraform & IaC'
  | 'CI/CD & ArgoCD'
  | 'Observability'
  | 'Linux & Networking'
  | 'Interview Notes';

export interface ExperienceItem {
  id: string;
  role: string;
  company: string;
  location: string;
  period: string;
  highlights: string[];
}

export interface ProfileData {
  fullName: string;
  headline: string;
  location: string;
  email: string;
  githubUrl: string;
  linkedinUrl: string;
  portfolioUrl: string;
  summary: string;
  certifications: string[];
  experience: ExperienceItem[];
}

export interface DailyGoal {
  id: string;
  title: string;
  status: GoalStatus;
  domain: SkillDomain;
  date: string;
  notes?: string;
}

export interface SkillItem {
  id: string;
  name: string;
  domain: SkillDomain;
  status: SkillStatus;
  implementationUrl?: string;
  notes: string;
  updatedAt: string;
}

export interface ProjectItem {
  id: string;
  title: string;
  tier: ProjectTier;
  summary: string;
  architecture: string;
  techStack: string[];
  impactBullets: string[];
  repoUrl?: string;
  liveUrl?: string;
  includeInResume: boolean;
  completedDate: string;
}

export interface InterviewItem {
  id: string;
  category: InterviewCategory;
  question: string;
  focusArea: string;
  readiness: InterviewReadiness;
  notes: string;
  starBreakdown?: {
    situation: string;
    task: string;
    action: string;
    result: string;
  };
  aiFeedback?: string;
}

export interface ResourceItem {
  id: string;
  title: string;
  category: ResourceCategory;
  url: string;
  sourceLabel: string;
  notes: string;
  addedAt: string;
}

export interface DevopsResumeTailoring {
  targetRole: string;
  jobDescription: string;
  tailoredSummary: string;
  matchedKeywords: string[];
  missingKeywords: string[];
  prioritizedProjectIds: string[];
  projectBulletOverrides: Record<string, string[]>;
  atsRecommendations: string[];
  includeStartedSkills: boolean;
  includeSmallProjects: boolean;
  lastTailoredAt?: string;
}

export interface WorkspaceState {
  version: string;
  updatedAt: string;
  profile: ProfileData;
  dailyGoals: DailyGoal[];
  skills: SkillItem[];
  projects: ProjectItem[];
  interviewPrep: InterviewItem[];
  resources: ResourceItem[];
  devopsResume: DevopsResumeTailoring;
}

export interface StorageStatus {
  mode: 'aws-s3' | 'server-file';
  connected: boolean;
  bucket?: string;
  region?: string;
  prefix?: string;
  lastSyncedAt?: string;
  message: string;
}

export interface AIActionMutation {
  type: 'logDailyGoal' | 'updateSkillStatus' | 'addProject' | 'updateResumeSummary';
  payload: Record<string, unknown>;
}

export interface CompiledDevopsResume {
  moduleName: 'Devops_resume';
  generatedAt: string;
  header: {
    fullName: string;
    headline: string;
    location: string;
    email: string;
    links: { label: string; url: string }[];
  };
  summary: string;
  skillGroups: { domain: SkillDomain; items: string[] }[];
  projects: {
    id: string;
    title: string;
    tier: ProjectTier;
    techStack: string[];
    bullets: string[];
    repoUrl?: string;
  }[];
  experience: ExperienceItem[];
  certifications: string[];
  recentAchievements: string[];
}

export const SKILL_DOMAINS: SkillDomain[] = [
  'AWS Cloud',
  'Kubernetes & EKS',
  'IaC & Terraform',
  'CI/CD & GitOps',
  'Observability & Security',
  'Scripting & Linux',
];

export const RESOURCE_CATEGORIES: ResourceCategory[] = [
  'AWS & EKS',
  'Terraform & IaC',
  'CI/CD & ArgoCD',
  'Observability',
  'Linux & Networking',
  'Interview Notes',
];

/**
 * Strictly validates external URLs to allow only safe http(s) schemes.
 */
export function sanitizeExternalUrl(raw?: string): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function createId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Central `Devops_resume` compilation function.
 * Synthesizes Profile, Skills Matrix, Project Portfolios, and Tailoring Config
 * into a deterministic ATS-ready document structure.
 */
export function compileDevopsResume(state: WorkspaceState): CompiledDevopsResume {
  const { profile, skills, projects, dailyGoals, devopsResume } = state;

  const links: { label: string; url: string }[] = [];
  const github = sanitizeExternalUrl(profile.githubUrl);
  const linkedin = sanitizeExternalUrl(profile.linkedinUrl);
  const portfolio = sanitizeExternalUrl(profile.portfolioUrl);
  if (github) links.push({ label: 'GitHub', url: github });
  if (linkedin) links.push({ label: 'LinkedIn', url: linkedin });
  if (portfolio) links.push({ label: 'Portfolio', url: portfolio });

  const eligibleSkills = skills.filter(
    (s) => s.status === 'Completed' || (devopsResume.includeStartedSkills && s.status === 'Started')
  );

  const skillGroups = SKILL_DOMAINS.map((domain) => ({
    domain,
    items: eligibleSkills
      .filter((s) => s.domain === domain)
      .map((s) => (s.status === 'Started' ? `${s.name} (In Progress)` : s.name)),
  })).filter((g) => g.items.length > 0);

  const eligibleProjects = projects.filter(
    (p) => p.includeInResume && (p.tier === 'big' || devopsResume.includeSmallProjects)
  );

  const priorityIndex = new Map<string, number>();
  devopsResume.prioritizedProjectIds.forEach((id, idx) => priorityIndex.set(id, idx));

  const sortedProjects = [...eligibleProjects].sort((a, b) => {
    const ai = priorityIndex.has(a.id) ? priorityIndex.get(a.id)! : 999;
    const bi = priorityIndex.has(b.id) ? priorityIndex.get(b.id)! : 999;
    if (ai !== bi) return ai - bi;
    if (a.tier !== b.tier) return a.tier === 'big' ? -1 : 1;
    return b.completedDate.localeCompare(a.completedDate);
  });

  const compiledProjects = sortedProjects.map((p) => {
    const overrides = devopsResume.projectBulletOverrides[p.id];
    const bullets =
      Array.isArray(overrides) && overrides.length > 0 ? overrides : p.impactBullets;
    return {
      id: p.id,
      title: p.title,
      tier: p.tier,
      techStack: p.techStack,
      bullets,
      repoUrl: sanitizeExternalUrl(p.repoUrl) ?? undefined,
    };
  });

  const recentAchievements = dailyGoals
    .filter((g) => g.status === 'achieved')
    .slice(0, 5)
    .map((g) => `${g.title} (${g.domain})`);

  return {
    moduleName: 'Devops_resume',
    generatedAt: new Date().toISOString(),
    header: {
      fullName: profile.fullName,
      headline: devopsResume.targetRole || profile.headline,
      location: profile.location,
      email: profile.email,
      links,
    },
    summary: devopsResume.tailoredSummary.trim() || profile.summary,
    skillGroups,
    projects: compiledProjects,
    experience: profile.experience,
    certifications: profile.certifications,
    recentAchievements,
  };
}

/**
 * Generates clean, ATS-friendly Markdown output (`Devops_resume.md`).
 */
export function formatDevopsResumeMarkdown(state: WorkspaceState): string {
  const compiled = compileDevopsResume(state);
  const lines: string[] = [];

  lines.push(`# ${compiled.header.fullName}`);
  lines.push(`**${compiled.header.headline}**`);
  const contactParts = [
    compiled.header.location,
    compiled.header.email,
    ...compiled.header.links.map((l) => `[${l.label}](${l.url})`),
  ].filter(Boolean);
  lines.push(contactParts.join(' | '));
  lines.push('');

  lines.push('## Professional Summary');
  lines.push(compiled.summary);
  lines.push('');

  if (compiled.skillGroups.length > 0) {
    lines.push('## Technical Skills');
    for (const group of compiled.skillGroups) {
      lines.push(`- **${group.domain}:** ${group.items.join(', ')}`);
    }
    lines.push('');
  }

  if (compiled.projects.length > 0) {
    lines.push('## Key DevOps & Cloud Architecture Projects');
    for (const project of compiled.projects) {
      const repoSuffix = project.repoUrl ? ` — [Repository](${project.repoUrl})` : '';
      lines.push(`### ${project.title}${repoSuffix}`);
      lines.push(`*Stack: ${project.techStack.join(' · ')}*`);
      for (const bullet of project.bullets) {
        lines.push(`- ${bullet}`);
      }
      lines.push('');
    }
  }

  if (compiled.experience.length > 0) {
    lines.push('## Experience');
    for (const exp of compiled.experience) {
      lines.push(`### ${exp.role} — ${exp.company}`);
      lines.push(`*${exp.location} | ${exp.period}*`);
      for (const h of exp.highlights) {
        lines.push(`- ${h}`);
      }
      lines.push('');
    }
  }

  if (compiled.certifications.length > 0) {
    lines.push('## Certifications');
    for (const cert of compiled.certifications) {
      lines.push(`- ${cert}`);
    }
    lines.push('');
  }

  return lines.join('\n').trim() + '\n';
}

/**
 * Generates canonical JSON export (`Devops_resume.json`) linking compiled resume
 * and complete underlying workspace records for S3 backup or portability.
 */
export function serializeDevopsResumeJSON(state: WorkspaceState): string {
  const payload = {
    module: 'Devops_resume',
    exportedAt: new Date().toISOString(),
    compiled: compileDevopsResume(state),
    workspace: state,
  };
  return JSON.stringify(payload, null, 2);
}

/**
 * Deterministically applies structured AI Copilot tool calls to workspace state.
 */
export function applyAIActionsToState(
  state: WorkspaceState,
  actions: AIActionMutation[]
): { nextState: WorkspaceState; appliedSummaries: string[] } {
  let nextState: WorkspaceState = {
    ...state,
    dailyGoals: [...state.dailyGoals],
    skills: [...state.skills],
    projects: [...state.projects],
    devopsResume: { ...state.devopsResume },
    updatedAt: new Date().toISOString(),
  };

  const appliedSummaries: string[] = [];
  const todayStr = new Date().toISOString().slice(0, 10);

  for (const action of actions) {
    if (action.type === 'logDailyGoal') {
      const title = String(action.payload.title || '').trim();
      if (!title) continue;
      const rawStatus = String(action.payload.status || 'achieved');
      const status: GoalStatus =
        rawStatus === 'today' || rawStatus === 'next' ? rawStatus : 'achieved';
      const rawDomain = String(action.payload.domain || 'AWS Cloud');
      const domain: SkillDomain = SKILL_DOMAINS.includes(rawDomain as SkillDomain)
        ? (rawDomain as SkillDomain)
        : 'AWS Cloud';
      const notes = action.payload.notes ? String(action.payload.notes).trim() : undefined;

      const newGoal: DailyGoal = {
        id: createId('goal'),
        title,
        status,
        domain,
        date: todayStr,
        notes,
      };
      nextState.dailyGoals = [newGoal, ...nextState.dailyGoals];
      const statusLabel =
        status === 'achieved' ? 'Achieved' : status === 'today' ? "Today's Plan" : 'Next Steps';
      appliedSummaries.push(`Logged "${title}" under ${statusLabel}`);
    } else if (action.type === 'updateSkillStatus') {
      const name = String(action.payload.name || '').trim();
      if (!name) continue;
      const rawStatus = String(action.payload.status || 'Started');
      const status: SkillStatus =
        rawStatus === 'Planned' || rawStatus === 'Completed' ? rawStatus : 'Started';
      const rawDomain = String(action.payload.domain || 'AWS Cloud');
      const domain: SkillDomain = SKILL_DOMAINS.includes(rawDomain as SkillDomain)
        ? (rawDomain as SkillDomain)
        : 'AWS Cloud';
      const url = sanitizeExternalUrl(String(action.payload.implementationUrl || '')) ?? undefined;
      const notes = String(action.payload.notes || '').trim();

      const existingIdx = nextState.skills.findIndex(
        (s) => s.name.toLowerCase() === name.toLowerCase()
      );
      if (existingIdx >= 0) {
        const current = nextState.skills[existingIdx];
        nextState.skills[existingIdx] = {
          ...current,
          status,
          domain: action.payload.domain ? domain : current.domain,
          implementationUrl: url ?? current.implementationUrl,
          notes: notes || current.notes,
          updatedAt: todayStr,
        };
        appliedSummaries.push(`Updated skill "${current.name}" to ${status}`);
      } else {
        const created: SkillItem = {
          id: createId('skill'),
          name,
          domain,
          status,
          implementationUrl: url,
          notes: notes || 'Added via AI Copilot learning log.',
          updatedAt: todayStr,
        };
        nextState.skills = [created, ...nextState.skills];
        appliedSummaries.push(`Added new skill "${name}" (${status})`);
      }
    } else if (action.type === 'addProject') {
      const title = String(action.payload.title || '').trim();
      if (!title) continue;
      const tier: ProjectTier = action.payload.tier === 'big' ? 'big' : 'small';
      const summary = String(action.payload.summary || 'DevOps engineering project.').trim();
      const techStack = Array.isArray(action.payload.techStack)
        ? action.payload.techStack.map((t) => String(t).trim()).filter(Boolean)
        : ['AWS', 'Terraform'];
      const impactBullets = Array.isArray(action.payload.impactBullets)
        ? action.payload.impactBullets.map((b) => String(b).trim()).filter(Boolean)
        : [summary];
      const repoUrl = sanitizeExternalUrl(String(action.payload.repoUrl || '')) ?? undefined;

      const created: ProjectItem = {
        id: createId('proj'),
        title,
        tier,
        summary,
        architecture: String(action.payload.architecture || summary).trim(),
        techStack,
        impactBullets,
        repoUrl,
        includeInResume: true,
        completedDate: todayStr,
      };
      nextState.projects = [created, ...nextState.projects];
      appliedSummaries.push(
        `Added ${tier === 'big' ? 'Big' : 'Small'} Project "${title}" and linked to Devops_resume`
      );
    } else if (action.type === 'updateResumeSummary') {
      const tailoredSummary = String(action.payload.tailoredSummary || '').trim();
      const targetRole = String(action.payload.targetRole || '').trim();
      if (tailoredSummary) {
        nextState.devopsResume = {
          ...nextState.devopsResume,
          tailoredSummary,
          targetRole: targetRole || nextState.devopsResume.targetRole,
          lastTailoredAt: new Date().toISOString(),
        };
        appliedSummaries.push('Updated Devops_resume professional summary');
      }
    }
  }

  return { nextState, appliedSummaries };
}

/**
 * Rich, realistic AWS DevOps & EKS initial workspace data.
 */
export const INITIAL_WORKSPACE_STATE: WorkspaceState = {
  version: '1.0.0',
  updatedAt: '2026-12-02T09:00:00.000Z',
  profile: {
    fullName: 'Revanth Kumar',
    headline: 'AWS DevOps & Kubernetes Platform Engineer',
    location: 'Hyderabad, IN · Open to Remote',
    email: 'revanth2344@gmail.com',
    githubUrl: 'https://github.com/revanth-devops',
    linkedinUrl: 'https://linkedin.com/in/revanth-devops',
    portfolioUrl: 'https://devops-command.aws-eks.example.com',
    summary:
      'AWS DevOps Engineer specializing in production Amazon EKS platforms, GitOps continuous delivery with ArgoCD and Helm, Terraform infrastructure-as-code, and secure CI/CD automation using GitHub Actions on AWS CodeBuild self-hosted runners.',
    certifications: [
      'AWS Certified Solutions Architect – Associate',
      'AWS Certified DevOps Engineer – Professional (In Progress)',
      'Certified Kubernetes Administrator (CKA)',
    ],
    experience: [
      {
        id: 'exp_1',
        role: 'Cloud & DevOps Engineer',
        company: 'Stratos Cloud Systems',
        location: 'Remote',
        period: '2024 – Present',
        highlights: [
          'Architected multi-AZ Amazon EKS clusters via modular Terraform, reducing environment provisioning time from 3 days to 22 minutes.',
          'Migrated 14 microservices to ArgoCD GitOps with Helm umbrella charts, achieving zero-downtime rolling updates and automated drift reconciliation.',
          'Replaced static AWS IAM keys in workloads with EKS OIDC & IRSA roles scoped to Amazon S3 and ECR, eliminating long-lived credentials.',
        ],
      },
      {
        id: 'exp_2',
        role: 'Junior Infrastructure Engineer',
        company: 'Kestrel Digital Labs',
        location: 'Bengaluru, IN',
        period: '2022 – 2024',
        highlights: [
          'Built containerized CI pipelines using GitHub Actions, AWS CodeBuild, and Amazon ECR with Trivy vulnerability gating prior to image promotion.',
          'Implemented Prometheus, Grafana, and Fluent Bit log shipping to Amazon CloudWatch, cutting mean time to detect (MTTD) latency spikes by 48%.',
        ],
      },
    ],
  },
  dailyGoals: [
    {
      id: 'goal_1',
      title: 'Configured EKS OIDC provider and S3 IRSA least-privilege role in Terraform',
      status: 'achieved',
      domain: 'AWS Cloud',
      date: '2026-12-02',
      notes: 'Verified pod STS AssumeRoleWithWebIdentity token projection without static access keys.',
    },
    {
      id: 'goal_2',
      title: 'Built GitHub Actions workflow targeting AWS CodeBuild self-hosted runner',
      status: 'achieved',
      domain: 'CI/CD & GitOps',
      date: '2026-12-01',
      notes: 'Pushed immutable SHA-tagged container images to Amazon ECR with lifecycle cleanup.',
    },
    {
      id: 'goal_3',
      title: 'Implemented Prometheus ServiceMonitor and Grafana alert rules for EKS ingress',
      status: 'achieved',
      domain: 'Observability & Security',
      date: '2026-11-30',
      notes: 'Tracked p95 latency, 5xx error budgets, and pod restart thresholds.',
    },
    {
      id: 'goal_4',
      title: 'Wire ArgoCD ApplicationSet with multi-environment Helm values overrides',
      status: 'today',
      domain: 'CI/CD & GitOps',
      date: '2026-12-02',
      notes: 'Separate staging and production sync policies with automated self-heal enabled.',
    },
    {
      id: 'goal_5',
      title: 'Practice STAR behavioral stories for incident response and rollback leadership',
      status: 'today',
      domain: 'Observability & Security',
      date: '2026-12-02',
      notes: 'Refine metrics for the EKS node-group upgrade incident.',
    },
    {
      id: 'goal_6',
      title: 'Implement Karpenter NodePool consolidation for EKS Spot + On-Demand workloads',
      status: 'next',
      domain: 'Kubernetes & EKS',
      date: '2026-12-03',
      notes: 'Benchmark 35% compute cost savings versus legacy Cluster Autoscaler.',
    },
    {
      id: 'goal_7',
      title: 'Add AWS Network Firewall & Pod Security Standards (restricted) enforcement',
      status: 'next',
      domain: 'Observability & Security',
      date: '2026-12-04',
      notes: 'Validate Calico/VPC CNI NetworkPolicies blocking lateral pod traffic.',
    },
  ],
  skills: [
    {
      id: 'skill_1',
      name: 'Amazon EKS & Managed Node Groups',
      domain: 'Kubernetes & EKS',
      status: 'Completed',
      implementationUrl: 'https://github.com/revanth-devops/eks-gitops-platform',
      notes: 'Multi-AZ VPC, private subnets, OIDC/IRSA, ALB Controller, CoreDNS tuning.',
      updatedAt: '2026-12-01',
    },
    {
      id: 'skill_2',
      name: 'Terraform Modular Infrastructure',
      domain: 'IaC & Terraform',
      status: 'Completed',
      implementationUrl: 'https://github.com/revanth-devops/terraform-aws-eks-blueprint',
      notes: 'Remote S3 backend with DynamoDB locking, reusable VPC/EKS/ECR/IRSA modules.',
      updatedAt: '2026-12-01',
    },
    {
      id: 'skill_3',
      name: 'GitHub Actions + AWS CodeBuild Runners',
      domain: 'CI/CD & GitOps',
      status: 'Completed',
      implementationUrl: 'https://github.com/revanth-devops/codebuild-gh-runner-ecr',
      notes: 'Self-hosted ephemeral CodeBuild runners pushing signed images to Amazon ECR.',
      updatedAt: '2026-12-02',
    },
    {
      id: 'skill_4',
      name: 'Helm Charts & ArgoCD GitOps',
      domain: 'CI/CD & GitOps',
      status: 'Completed',
      implementationUrl: 'https://github.com/revanth-devops/argocd-eks-gitops',
      notes: 'App-of-Apps pattern, automated drift reconciliation, health checks, rollback hooks.',
      updatedAt: '2026-11-29',
    },
    {
      id: 'skill_5',
      name: 'Amazon S3, IAM IRSA & VPC Networking',
      domain: 'AWS Cloud',
      status: 'Completed',
      implementationUrl: 'https://github.com/revanth-devops/aws-s3-irsa-security',
      notes: 'Versioned SSE-KMS buckets, VPC endpoints for S3/ECR, private NAT routing.',
      updatedAt: '2026-12-02',
    },
    {
      id: 'skill_6',
      name: 'Prometheus, Grafana & CloudWatch',
      domain: 'Observability & Security',
      status: 'Completed',
      implementationUrl: 'https://github.com/revanth-devops/eks-observability-stack',
      notes: 'kube-prometheus-stack, ServiceMonitors, Alertmanager, Fluent Bit to CloudWatch.',
      updatedAt: '2026-11-30',
    },
    {
      id: 'skill_7',
      name: 'Karpenter Autoscaling on EKS',
      domain: 'Kubernetes & EKS',
      status: 'Started',
      implementationUrl: 'https://github.com/revanth-devops/eks-karpenter-lab',
      notes: 'Configuring EC2NodeClass and Spot interruption handling with SQS.',
      updatedAt: '2026-12-02',
    },
    {
      id: 'skill_8',
      name: 'OpenTelemetry Distributed Tracing',
      domain: 'Observability & Security',
      status: 'Started',
      notes: 'Instrumenting Express API routes to AWS X-Ray via ADOT Collector.',
      updatedAt: '2026-12-01',
    },
    {
      id: 'skill_9',
      name: 'Bash, Python (Boto3) & Linux Hardening',
      domain: 'Scripting & Linux',
      status: 'Completed',
      implementationUrl: 'https://github.com/revanth-devops/aws-boto3-ops-toolkit',
      notes: 'Automated ECR stale image pruning, S3 audit scripts, systemd & iptables debugging.',
      updatedAt: '2026-11-25',
    },
    {
      id: 'skill_10',
      name: 'Argo Rollouts Canary Deployments',
      domain: 'CI/CD & GitOps',
      status: 'Planned',
      notes: 'Weighted ALB traffic shifting backed by Prometheus AnalysisTemplates.',
      updatedAt: '2026-12-02',
    },
  ],
  projects: [
    {
      id: 'proj_big_1',
      title: 'Enterprise AWS EKS GitOps Delivery Platform',
      tier: 'big',
      summary:
        'Production-grade multi-AZ Amazon EKS platform provisioned via Terraform with GitHub Actions on AWS CodeBuild self-hosted runners, Amazon ECR, Helm packaging, and ArgoCD continuous delivery.',
      architecture:
        'VPC (3 AZs, public/private subnets) -> AWS ALB Ingress -> EKS Managed Nodes -> ArgoCD GitOps sync from Helm chart repo -> IRSA pod auth to Amazon S3 -> Prometheus/Grafana & Fluent Bit to CloudWatch.',
      techStack: ['AWS EKS', 'Terraform', 'AWS CodeBuild', 'Amazon ECR', 'Helm', 'ArgoCD', 'Prometheus'],
      impactBullets: [
        'Provisioned an end-to-end Amazon EKS cluster, VPC, ECR registry, and CodeBuild webhook runner via modular Terraform with zero manual console steps.',
        'Automated container build, Trivy security scan, Amazon ECR push, and GitOps Helm image-tag promotion, reducing release lead time by 72%.',
        'Enforced pod-level least-privilege access to Amazon S3 using EKS OIDC IRSA roles and Kubernetes NetworkPolicies across namespaces.',
      ],
      repoUrl: 'https://github.com/revanth-devops/eks-gitops-platform',
      liveUrl: 'https://eks-platform.example.com',
      includeInResume: true,
      completedDate: '2026-11-28',
    },
    {
      id: 'proj_big_2',
      title: 'Zero-Downtime Observability & Auto-Remediation Mesh on AWS',
      tier: 'big',
      summary:
        'Cluster-wide telemetry pipeline combining kube-prometheus-stack, Grafana SLO dashboards, Fluent Bit CloudWatch forwarding, and EventBridge/Lambda remediation runbooks.',
      architecture:
        'EKS Workloads -> Prometheus ServiceMonitor & ADOT Collector -> Grafana Alerting -> Amazon SNS & EventBridge -> Lambda automated diagnostics.',
      techStack: ['Prometheus', 'Grafana', 'Fluent Bit', 'Amazon CloudWatch', 'AWS Lambda', 'Helm'],
      impactBullets: [
        'Designed Golden Signals dashboards (latency, traffic, errors, saturation) covering 100% of production EKS ingress routes and node health.',
        'Reduced noisy paging alerts by 61% through multi-window burn-rate SLO alerts and automated pod diagnostics capture on CrashLoopBackOff.',
      ],
      repoUrl: 'https://github.com/revanth-devops/eks-observability-stack',
      includeInResume: true,
      completedDate: '2026-10-19',
    },
    {
      id: 'proj_small_1',
      title: 'Terraform AWS S3 + EKS IRSA Module',
      tier: 'small',
      summary:
        'Reusable Terraform module creating a private, versioned, SSE-KMS encrypted Amazon S3 bucket paired with an EKS OIDC IAM Role scoped to a specific Kubernetes ServiceAccount.',
      architecture: 'Terraform module -> S3 Bucket + Public Access Block + IAM Policy + OIDC Trust Role.',
      techStack: ['Terraform', 'Amazon S3', 'AWS IAM', 'EKS OIDC'],
      impactBullets: [
        'Eliminated static AWS access keys for containerized apps by automating EKS ServiceAccount IRSA annotations and bucket prefix policies.',
      ],
      repoUrl: 'https://github.com/revanth-devops/terraform-s3-irsa-module',
      includeInResume: true,
      completedDate: '2026-12-01',
    },
    {
      id: 'proj_small_2',
      title: 'Amazon ECR Stale Image & Cost Auditor (Python Boto3)',
      tier: 'small',
      summary:
        'Lightweight AWS Lambda & CLI utility that audits untagged ECR artifacts and unattached EBS volumes across regions, posting weekly cost-savings reports.',
      architecture: 'EventBridge Cron -> Python Boto3 Lambda -> ECR/EC2 APIs -> Amazon S3 CSV report.',
      techStack: ['Python', 'Boto3', 'Amazon ECR', 'AWS Lambda', 'Amazon S3'],
      impactBullets: [
        'Reclaimed 420 GB of stale container layers and orphaned EBS snapshots across dev/staging AWS accounts, trimming monthly storage spend by 28%.',
      ],
      repoUrl: 'https://github.com/revanth-devops/aws-boto3-ops-toolkit',
      includeInResume: false,
      completedDate: '2026-11-12',
    },
  ],
  interviewPrep: [
    {
      id: 'int_beh_1',
      category: 'behavioral',
      question: 'Tell me about a high-severity production outage you resolved and what you changed afterward.',
      focusArea: 'Incident Leadership & Blameless Postmortems',
      readiness: 'Interview Ready',
      notes: 'Emphasize calm triage, rapid rollback via ArgoCD history, and permanent preventive guardrails.',
      starBreakdown: {
        situation:
          'During peak traffic, a Helm configuration change tightened memory limits on our API pods in EKS, causing cascading OOMKills and 502 errors on the AWS ALB.',
        task:
          'Restore service within the 15-minute SLA, isolate the root cause without losing forensic logs, and prevent recurrence.',
        action:
          'Triggered an immediate ArgoCD rollback to the last healthy Git commit (recovering traffic in 90 seconds), inspected CloudWatch/Grafana memory profiles, and added automated load-test memory baselines plus PodDisruptionBudgets in CI.',
        result:
          'Total customer impact stayed under 3 minutes; zero OOM-related incidents occurred across the next 180+ deployments.',
      },
    },
    {
      id: 'int_beh_2',
      category: 'behavioral',
      question: 'Describe a time you convinced a development team to adopt a DevOps or security practice they initially resisted.',
      focusArea: 'Cross-Team Collaboration & Ownership',
      readiness: 'Practiced',
      notes: 'Focus on developer velocity (making the secure path the fastest path) rather than gatekeeping.',
      starBreakdown: {
        situation:
          'Feature teams pushed directly to staging with manual kubectl apply commands and resisted migrating to GitOps PR workflows.',
        task:
          'Gain buy-in for ArgoCD GitOps without slowing down daily release cadence.',
        action:
          'Paired with two tech leads to build self-service Helm starter templates and GitHub Actions preview comments that automated image bumps and rollback visibility.',
        result:
          'All 4 product squads migrated within 3 weeks and reported 40% fewer deployment configuration errors.',
      },
    },
    {
      id: 'int_arch_1',
      category: 'architectural',
      question: 'How do you design a secure GitHub Actions + AWS CodeBuild + ECR + ArgoCD pipeline into private Amazon EKS?',
      focusArea: 'AWS CI/CD Security & Private Cluster Access',
      readiness: 'Interview Ready',
      notes:
        'Key design points:\n1. Keep EKS API endpoint private (or restricted CIDR) inside private VPC subnets.\n2. Run GitHub Actions jobs on AWS CodeBuild self-hosted runners inside the VPC with IAM role permissions to push only to Amazon ECR—zero long-lived AWS keys in GitHub Secrets.\n3. Decouple CI from CD: CodeBuild builds, scans (Trivy), signs, and pushes SHA-tagged image to ECR, then updates the image tag in the GitOps Helm repo.\n4. ArgoCD runs inside EKS (pull model) so external CI runners never need kubeconfig cluster-admin access.\n5. Workloads access Amazon S3 via EKS OIDC IRSA rather than node-level IAM roles.',
    },
    {
      id: 'int_arch_2',
      category: 'architectural',
      question: 'Walk through how you troubleshoot a pod stuck in CrashLoopBackOff or an ALB returning 504 Gateway Timeout on EKS.',
      focusArea: 'Kubernetes & AWS Networking Troubleshooting',
      readiness: 'Practiced',
      notes:
        'Structured triage sequence:\n• Pod CrashLoopBackOff: kubectl describe pod (exit code 137 OOMKill vs 1 app crash), kubectl logs --previous, verify ConfigMap/Secret mounts, livenessProbe initialDelaySeconds, and IRSA token audience.\n• ALB 504 Timeout: Verify AWS TargetGroup health checks, Security Group ingress from ALB to Node/Pod ENI (VPC CNI), NetworkPolicy egress/ingress rules, CoreDNS resolution latency, and upstream keep-alive idle timeout alignment (Node keepAliveTimeout > ALB idle timeout).',
    },
  ],
  resources: [
    {
      id: 'res_1',
      title: 'AWS EKS Production Best Practices & Architecture Notes',
      category: 'AWS & EKS',
      url: 'https://aws.github.io/aws-eks-best-practices/',
      sourceLabel: 'Official AWS Guide',
      notes: 'Security, IRSA, VPC CNI networking, cluster upgrades, and Karpenter sizing.',
      addedAt: '2026-11-28',
    },
    {
      id: 'res_2',
      title: 'Personal Drive — Terraform AWS EKS & CodeBuild Study Binder',
      category: 'Terraform & IaC',
      url: 'https://drive.google.com/drive/my-drive',
      sourceLabel: 'Drive Notes',
      notes: 'State locking patterns, module structure diagrams, and exam cheat sheets.',
      addedAt: '2026-11-30',
    },
    {
      id: 'res_3',
      title: 'ArgoCD GitOps & Helm Umbrella Chart Reference',
      category: 'CI/CD & ArgoCD',
      url: 'https://argo-cd.readthedocs.io/en/stable/',
      sourceLabel: 'ArgoCD Docs',
      notes: 'Sync waves, resource hooks, AppProject RBAC boundaries, and automated pruning.',
      addedAt: '2026-12-01',
    },
    {
      id: 'res_4',
      title: 'Prometheus PromQL & Kubernetes Alerting Runbook',
      category: 'Observability',
      url: 'https://prometheus.io/docs/prometheus/latest/querying/basics/',
      sourceLabel: 'Runbook Reference',
      notes: 'Rate vs irate, histogram_quantile for p95 latency, pod restart rate queries.',
      addedAt: '2026-11-26',
    },
    {
      id: 'res_5',
      title: 'Personal Drive — DevOps System Design & STAR Interview Bank',
      category: 'Interview Notes',
      url: 'https://drive.google.com/drive/my-drive',
      sourceLabel: 'Drive Notes',
      notes: 'Whiteboard topologies for multi-region AWS failover and EKS cost optimization.',
      addedAt: '2026-12-02',
    },
  ],
  devopsResume: {
    targetRole: 'Senior AWS DevOps & EKS Engineer',
    jobDescription: '',
    tailoredSummary: '',
    matchedKeywords: ['Amazon EKS', 'Terraform', 'AWS CodeBuild', 'Amazon ECR', 'Helm', 'ArgoCD', 'Amazon S3', 'IRSA', 'Prometheus'],
    missingKeywords: [],
    prioritizedProjectIds: ['proj_big_1', 'proj_big_2', 'proj_small_1'],
    projectBulletOverrides: {},
    atsRecommendations: [],
    includeStartedSkills: true,
    includeSmallProjects: true,
  },
};
