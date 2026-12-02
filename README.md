# DevOps Command & `Devops_resume` Hub

An interactive full-stack web application combining a daily DevOps learning tracker, skills matrix, project portfolio, HR/architectural interview prep workspace, resource directory, an AI-assisted ATS resume compiler centered on the **`Devops_resume`** module, and an interactive **100% AWS Cloud** production deployment blueprint (Amazon S3, AWS EKS, AWS CodeBuild, Amazon ECR, Helm, and ArgoCD).

---

## Table of Contents

1. [Architecture & Application Flow](#1-architecture--application-flow)
2. [Core Application Features](#2-core-application-features)
3. [Central `Devops_resume` Module](#3-central-devops_resume-module)
4. [Amazon S3 Cloud Persistence](#4-amazon-s3-cloud-persistence)
5. [AWS Cloud Infrastructure & GitOps Architecture](#5-aws-cloud-infrastructure--gitops-architecture)
6. [Project Structure](#6-project-structure)
7. [API Endpoints & Health Probes](#7-api-endpoints--health-probes)
8. [Getting Started & Environment Variables](#8-getting-started--environment-variables)
9. [Security & Operational Guardrails](#9-security--operational-guardrails)

---

## 1. Architecture & Application Flow

### System Data Flow

```text
┌────────────────────────────────────────────────────────────────────────────┐
│                        FRONTEND (React 19 + Vite + TS)                     │
│                                                                            │
│  Sidebar Navigation ──► Active Workspace View                              │
│    • Dashboard            (Achieved · Today's Plan · Next Steps)           │
│    • Skills Matrix        (Planned · Started · Completed + Repo Links)     │
│    • Project Portfolios   (Big Projects · Small Projects)                  │
│    • Interview Prep       (Behavioral STAR · Architectural Discussions)    │
│    • Resource Library     (Drive Notes · AWS Docs · Runbooks)              │
│    • Devops_resume Studio (Live ATS Sheet · PDF Print · MD · JSON)         │
│    • AWS Blueprint        (Interactive EKS / Terraform / ArgoCD Configs)   │
│                                                                            │
│  Collapsible AI Copilot Drawer ──► Natural-Language Tracker & Resume Edits │
└──────────────────────────────────────┬─────────────────────────────────────┘
                                       │ HTTPS JSON API (/api/*)
┌──────────────────────────────────────▼─────────────────────────────────────┐
│                      BACKEND API SERVER (Express + TS)                     │
│                                                                            │
│  ┌──────────────────────┐  ┌──────────────────────┐  ┌──────────────────┐  │
│  │ /api/state           │  │ /api/export/         │  │ /api/ai/*        │  │
│  │ /api/s3/status       │  │   devops-resume      │  │ (Chat Tools,     │  │
│  │ (Workspace + S3 Sync)│  │ (MD & JSON Download) │  │  JD Tailor,      │  │
│  └──────────┬───────────┘  └──────────┬───────────┘  │  Critique)       │  │
│             │                         │              └────────┬─────────┘  │
└─────────────┼─────────────────────────┼───────────────────────┼────────────┘
              │                         │                       │
              ▼                         ▼                       ▼
  ┌───────────────────────┐  ┌─────────────────────┐  ┌────────────────────┐
  │ Amazon S3 Bucket      │  │ Central Module:     │  │ Server-Side AI SDK │
  │ (@aws-sdk/client-s3)  │  │ src/lib/            │  │ (@google/genai     │
  │ • workspace_state.json│  │ Devops_resume.ts    │  │  gemini-4-hydrogen)│
  │ • Devops_resume.json  │  └─────────────────────┘  └────────────────────┘
  │ (Fallback: data/*.json│
  │  until S3 configured) │
  └───────────────────────┘
```

### End-to-End User Workflow

1. **Hydration & Theme Sync**: On load, the app applies the saved Light/Dark preference without flicker and fetches the latest workspace snapshot from `GET /api/state` (reading from Amazon S3 if configured, or web server storage as fallback), caching locally for instant responsiveness.
2. **Daily Learning Check-In**: Log goals manually on the **Dashboard** or open the **AI Copilot** drawer and type natural-language updates such as *"Today I learned setting up EKS OIDC IRSA for private Amazon S3 access"*. The server-side AI invokes structured tool calls (`logDailyGoal`, `updateSkillStatus`, `addProject`, `updateResumeSummary`) that mutate workspace state deterministically.
3. **Portfolio & Interview Curation**: Maintain hands-on proof in the **Skills Matrix** and **Project Portfolios** (flagging which projects compile into your resume), rehearse answers in **Interview Prep** with optional AI critique, and organize Google Drive / AWS references in the **Resource Library**.
4. **Tailored Resume Compilation**: Open **`Devops_resume` Studio**, paste a target Job Description, and click **Tailor `Devops_resume` with AI**. The central `Devops_resume` compiler updates your live single-column ATS preview with matched/missing keywords and tailored impact bullets, ready for **Print / Save PDF**, **`Devops_resume.md`**, **`Devops_resume.json`**, or **Sync to Amazon S3**.
5. **AWS Deployment Reference**: Switch to the **AWS Blueprint** tab to walk through the 5-stage production topology and copy Terraform, GitHub Actions + AWS CodeBuild, Helm, ArgoCD, and cluster observability configs.

---

## 2. Core Application Features

| Module | Capabilities |
| :--- | :--- |
| **Interactive Dashboard** | Visual 3-column daily goal board (**Achieved**, **Today's Plan**, **Next Steps**), one-click goal promotion (`Next -> Today -> Achieved`), domain filtering, 4-column tabular KPI strip, and live AWS/DevOps domain mastery progress bars. |
| **Skills Matrix** | Searchable, filterable table across 6 DevOps domains (`AWS Cloud`, `Kubernetes & EKS`, `IaC & Terraform`, `CI/CD & GitOps`, `Observability & Security`, `Scripting & Linux`). One-click status cycling (`Planned -> Started -> Completed`), validated GitHub implementation links, and full add/edit/delete support. |
| **Project Portfolios** | Segmented **Big Projects** (production EKS/observability platforms) and **Small Projects** (focused Terraform modules, Boto3 scripts) views with architecture flow notes, measurable impact bullets, repository/live links, and per-project `Include in Devops_resume` toggles. |
| **HR & Interview Prep** | Dedicated tabs for **Behavioral (STAR)** stories (`Situation`, `Task`, `Action`, `Result`) and **Architectural Discussions** (AWS/Kubernetes design & troubleshooting). Supports readiness cycling (`Reviewing -> Practiced -> Interview Ready`) and on-demand **AI Interview Critique**. |
| **Resource Library** | Searchable, category-filtered index for Google Drive study notes, AWS documentation, and operational runbooks with strict `http:`/`https:` URL validation. |
| **`Devops_resume` Studio** | Split-pane ATS builder powered by the central `Devops_resume` module. Includes Job Description AI tailoring, matched vs. gap keyword analysis, live single-column ATS preview, print-optimized PDF stylesheet, Markdown copy/download, JSON export, and Amazon S3 snapshot sync. |
| **Embedded AI Copilot** | Slide-over chat drawer accessible from any screen. Uses Gemini Function Calling (`gemini-4-hydrogen`) to convert natural-language updates directly into Dashboard entries, Skills Matrix status updates, Projects, and `Devops_resume` summaries. |
| **AWS EKS & GitOps Blueprint** | Interactive 5-stage clickable deployment diagram with live Amazon S3 status verification and one-click copyable Terraform, CI/CD, Helm, ArgoCD, and Kubernetes observability files. |
| **Light & Dark Mode** | First-class dual-theme workspace toggled from the top header with persisted preference and WCAG AA contrast across all views. |

---

## 3. Central `Devops_resume` Module

All data exports, resume compilation, AI workspace mutations, and S3 snapshots flow through a single canonical module: **`src/lib/Devops_resume.ts`**.

Key exports:
- `compileDevopsResume(state)` — Compiles Profile, completed (and optionally started) Skills grouped by domain, prioritized Projects flagged `includeInResume`, Experience, and Certifications into an ATS-ready model.
- `formatDevopsResumeMarkdown(state)` — Produces clean ATS-friendly Markdown (`Devops_resume.md`).
- `serializeDevopsResumeJSON(state)` — Produces the canonical JSON bundle (`Devops_resume.json`) combining compiled resume output and full workspace state.
- `applyAIActionsToState(state, actions)` — Deterministically applies AI Copilot function-call actions to workspace state.
- `sanitizeExternalUrl(url)` — Enforces safe `http:`/`https:` links across all user-supplied URLs.

---

## 4. Amazon S3 Cloud Persistence

Persistence is handled server-side in **`server/storage.ts`** using **`@aws-sdk/client-s3`**:

- **Objects Written**:
  - `s3://<AWS_S3_BUCKET>/<AWS_S3_PREFIX>workspace_state.json` (full workspace state)
  - `s3://<AWS_S3_BUCKET>/<AWS_S3_PREFIX>Devops_resume.json` (compiled resume + export snapshot)
- **Authentication Modes**:
  1. **AWS EKS with IRSA (Recommended for Production)**: Attach the Terraform-provisioned IAM Role to the Kubernetes `ServiceAccount` (`devops-hub-sa`). Only `AWS_REGION` and `AWS_S3_BUCKET` are required—zero static AWS keys.
  2. **Standalone Web Deployment**: Provide `AWS_REGION`, `AWS_S3_BUCKET`, `AWS_ACCESS_KEY_ID`, and `AWS_SECRET_ACCESS_KEY` via server-side environment secrets.
  3. **Automatic Local/Web Fallback**: When `AWS_S3_BUCKET` is not set, the Express backend persists `data/workspace_state.json` and `data/Devops_resume.json` locally on the server and mirrors state in browser storage so the app works immediately out of the box.

---

## 5. AWS Cloud Infrastructure & GitOps Architecture

Full copyable configurations for every layer below are also embedded interactively inside the **AWS Blueprint** tab of the web app (`src/data/awsBlueprintData.ts`).

### Production Delivery Topology

```text
┌────────────────┐   triggers    ┌───────────────────────────┐   docker push   ┌────────────┐
│ GitHub Actions ├──────────────►│ AWS CodeBuild             ├────────────────►│ Amazon ECR │
│ (CI Workflow)  │               │ (Self-Hosted GH Runner)   │                 └─────┬──────┘
└───────┬────────┘               └───────────────────────────┘                       │
        │ updates Helm image tag in GitOps repo                                      │ pulls
        ▼                                                                            ▼
┌────────────────┐   git sync    ┌───────────────────────────┐   deploys Helm  ┌────────────┐
│ Helm Chart     ├──────────────►│ ArgoCD (GitOps Controller)├────────────────►│ AWS EKS    │
│ (Values + K8s) │               │ (Auto-Sync + Self-Heal)   │                 │ Cluster    │
└────────────────┘               └───────────────────────────┘                 └─────┬──────┘
                                                                                     │
         ┌─────────────────────────────┬──────────────────────────────┐              │
         ▼                             ▼                              ▼              │
┌─────────────────────┐   ┌─────────────────────────┐   ┌─────────────────────────┐  │
│ AWS Load Balancer   │   │ Observability Stack     │   │ Amazon S3 Bucket via    │  │
│ Controller (ALB) +  │   │ (Prometheus, Grafana,   │   │ EKS OIDC / IRSA Role    │◄─┘
│ K8s NetworkPolicy   │   │  Fluent Bit->CloudWatch)│   │ (Versioned State + SSE) │
└─────────────────────┘   └─────────────────────────┘   └─────────────────────────┘
```

### Infrastructure Components

1. **Terraform (`terraform/`)**:
   - **Remote State**: Amazon S3 backend with encryption + DynamoDB state locking.
   - **VPC (`modules/vpc`)**: 3-AZ public/private subnet design, NAT Gateways, and AWS Load Balancer Controller subnet discovery tags (`kubernetes.io/role/elb`, `kubernetes.io/role/internal-elb`).
   - **EKS (`modules/eks`)**: Amazon EKS 1.31 cluster with private API access, Managed Node Groups, and OIDC provider enabled (`enable_irsa = true`).
   - **ECR + CodeBuild (`modules/ecr-codebuild`)**: Immutable Amazon ECR repository with scan-on-push and lifecycle retention policy, paired with an AWS CodeBuild project and `WORKFLOW_JOB_QUEUED` GitHub webhook acting as a VPC-hosted ephemeral GitHub Actions runner.
   - **S3 + IRSA (`modules/s3-irsa`)**: Private, versioned, AES256-encrypted Amazon S3 bucket (`block_public_acls = true`) bound via OIDC IAM role strictly to namespace `devops-hub` and ServiceAccount `devops-hub-sa`.
2. **CI Pipeline (`.github/workflows/ci-codebuild-ecr.yml` & `Dockerfile`)**:
   - Dispatches directly to the AWS CodeBuild self-hosted runner (eliminating static AWS credentials in GitHub Secrets).
   - Runs `npm ci`, `npm run lint`, `npm run build`, builds a non-root multi-stage Node 22 Alpine container image, scans with Trivy (`CRITICAL,HIGH`), pushes immutable SHA tags to Amazon ECR, and commits the updated image tag to `gitops/helm/devops-hub/values-prod.yaml`.
3. **Helm Packaging (`gitops/helm/devops-hub/`)**:
   - Parameterized `Deployment`, `Service`, `ServiceAccount` (IRSA role annotation), `HorizontalPodAutoscaler`, and AWS ALB `Ingress` (ACM HTTPS redirect, IP target mode, `/healthz` health checks).
   - Non-root container security context (`runAsNonRoot: true`, `allowPrivilegeEscalation: false`, `capabilities.drop: ["ALL"]`) and `/healthz` + `/readyz` Kubernetes probes.
4. **ArgoCD GitOps (`gitops/argocd/`)**:
   - `AppProject` constraining allowed repositories and target namespaces.
   - `Application` configured with `automated.prune: true`, `automated.selfHeal: true`, and exponential retry backoff for drift-free delivery into EKS.
5. **Cluster Operations & Observability (`gitops/ops/`)**:
   - **Networking**: Default-restrictive `NetworkPolicy` allowing ingress strictly from ingress/monitoring namespaces and egress for DNS/HTTPS.
   - **Metrics & Alerting**: Prometheus Operator `ServiceMonitor` scraping `/readyz` and `PrometheusRule` alerts for pod CrashLoopBackOff / restart spikes.
   - **Logging**: AWS for Fluent Bit streaming container logs to Amazon CloudWatch Logs with 30-day retention.

---

## 6. Project Structure

```text
.
├── server.ts                          # Express server + Vite dev middleware + production SPA host
├── server/
│   ├── ai.ts                          # Server-side @google/genai Copilot tools, JD tailor & critique
│   └── storage.ts                     # Amazon S3 (@aws-sdk/client-s3) persistence + server fallback
├── src/
│   ├── main.tsx                       # React entry point
│   ├── App.tsx                        # Workspace shell, sidebar nav, Light/Dark toggle, state sync
│   ├── index.css                      # Tailwind v4 custom dark variant, typography & ATS print CSS
│   ├── lib/
│   │   └── Devops_resume.ts           # Central Devops_resume types, compiler, MD/JSON export & reducer
│   ├── data/
│   │   └── awsBlueprintData.ts        # Interactive Terraform, CodeBuild, Helm, ArgoCD & Ops configs
│   └── components/
│       ├── DashboardView.tsx          # Daily Goals board (Achieved / Today / Next) + KPIs
│       ├── SkillsMatrixView.tsx       # Searchable Skills Matrix with status cycling & repo links
│       ├── ProjectsView.tsx           # Big Projects & Small Projects portfolios
│       ├── InterviewPrepView.tsx      # Behavioral (STAR) & Architectural Prep + AI critique
│       ├── ResourceLibraryView.tsx    # Categorized Drive & AWS reference links
│       ├── DevopsResumeView.tsx       # Live ATS Devops_resume Studio (PDF, MD, JSON, AI Tailor)
│       ├── AwsBlueprintView.tsx       # Interactive AWS EKS / GitOps topology & copyable configs
│       └── AICopilotDrawer.tsx        # Collapsible conversational AI Copilot drawer
├── index.html                         # Fonts (Plus Jakarta Sans, DM Sans, JetBrains Mono) & meta
├── .env.example                       # Documented environment variable placeholders
├── metadata.json                      # Application metadata & server-side Gemini capability
├── package.json                       # Scripts & dependencies
└── vite.config.ts                     # Vite + Tailwind v4 configuration
```

---

## 7. API Endpoints & Health Probes

| Method & Route | Description |
| :--- | :--- |
| `GET /healthz` | Lightweight liveness probe for AWS ALB Target Group and Kubernetes `livenessProbe`. |
| `GET /readyz` | Readiness probe reporting server readiness and active storage mode (`aws-s3` or `server-file`). |
| `GET /api/s3/status` | Verifies Amazon S3 bucket reachability (`HeadBucketCommand`) when configured and returns non-sensitive connection metadata. |
| `GET /api/state` | Loads workspace state from Amazon S3 (or server fallback) along with current storage status. |
| `PUT /api/state` | Validates and persists updated workspace state and compiled `Devops_resume.json` to Amazon S3 (and local server cache). |
| `GET /api/export/devops-resume?format=markdown\|json` | Downloads compiled `Devops_resume.md` or `Devops_resume.json` directly from the central `Devops_resume` module. |
| `POST /api/ai/chat` | Runs the server-side AI Copilot with Gemini Function Calling to return both conversational responses and structured workspace mutations. |
| `POST /api/ai/tailor` | Analyzes a pasted Job Description against the candidate's real Skills and Projects, returning ATS keyword alignment and tailored summary/bullets. |
| `POST /api/ai/interview-critique` | Evaluates a Behavioral (STAR) or Architectural draft response and returns concise senior-interviewer coaching feedback. |

---

## 8. Getting Started & Environment Variables

### Prerequisites

- **Node.js** `>= 20` (Node 22 recommended)
- **npm** or **bun**

### Environment Variables

Copy `.env.example` to `.env` (or configure via your deployment platform's Secrets manager / EKS IRSA):

| Variable | Required | Description |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | Yes (for AI features) | Server-side API key powering the AI Copilot, JD Tailor, and Interview Critique. Never exposed to the browser. |
| `PORT` | No (default `3000`) | HTTP port for the Express server. |
| `AWS_REGION` | Optional (`us-east-1`) | AWS region for your Amazon S3 state bucket. |
| `AWS_S3_BUCKET` | Optional | Target S3 bucket name. When set, enables live Amazon S3 persistence for `workspace_state.json` and `Devops_resume.json`. |
| `AWS_S3_PREFIX` | Optional (`devops-hub/`) | Object key prefix inside the Amazon S3 bucket. |
| `AWS_ACCESS_KEY_ID` | Optional outside EKS | IAM access key scoped to the bucket prefix. **Omit on AWS EKS when using IRSA.** |
| `AWS_SECRET_ACCESS_KEY` | Optional outside EKS | IAM secret key paired with `AWS_ACCESS_KEY_ID`. **Omit on AWS EKS when using IRSA.** |

### Commands

```bash
# Install dependencies
npm install

# Run full-stack development server (Express API + Vite SPA on http://localhost:3000)
npm run dev

# Type-check TypeScript
npm run lint

# Build production client bundle into dist/
npm run build

# Run in production mode (serves dist/ + /api/* on port 3000)
NODE_ENV=production npx tsx server.ts
```

---

## 9. Security & Operational Guardrails

- **Zero Client-Side Secret Exposure**: Both `GEMINI_API_KEY` and AWS S3 credentials are read strictly on the server via `process.env`; no credentials or key-entry forms exist in the browser bundle.
- **Least-Privilege AWS IAM**: On Amazon EKS, pods authenticate to Amazon S3 via OIDC IRSA scoped only to `s3:GetObject` / `s3:PutObject` under the configured bucket prefix, with S3 public access blocked and encryption enabled.
- **Input & Link Validation**: Backend endpoints enforce schema checks and bounded request payload limits (`2mb` JSON limit, bounded chat/JD text lengths). All user-provided external links (repositories, demos, Drive notes) are sanitized via `sanitizeExternalUrl` to allow only `http:` and `https:` protocols.
- **Path Confinement**: Local server fallback writes normalize file paths with `path.resolve` and enforce strict directory boundary verification inside `data/`.
- **Production Container Hardening**: The included Dockerfile and Helm manifests enforce a non-root user, dropped Linux capabilities, read-only privilege settings, resource requests/limits, and Kubernetes liveness/readiness probes.
