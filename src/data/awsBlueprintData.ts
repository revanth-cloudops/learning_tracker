export type BlueprintLayerId =
  | 'terraform'
  | 'cicd'
  | 'helm'
  | 'argocd'
  | 'observability';

export interface BlueprintFile {
  id: string;
  filename: string;
  language: string;
  summary: string;
  code: string;
}

export interface BlueprintLayer {
  id: BlueprintLayerId;
  step: string;
  title: string;
  shortLabel: string;
  awsService: string;
  description: string;
  keyGuarantees: string[];
  files: BlueprintFile[];
}

export const AWS_BLUEPRINT_LAYERS: BlueprintLayer[] = [
  {
    id: 'terraform',
    step: '01',
    title: 'Terraform AWS Infrastructure (VPC, EKS, CodeBuild, ECR & S3 IRSA)',
    shortLabel: 'Terraform AWS',
    awsService: 'AWS EKS · ECR · CodeBuild · S3',
    description:
      'Modular Terraform layout provisioning a multi-AZ VPC, private Amazon EKS cluster with OIDC enabled, Amazon ECR registry, AWS CodeBuild self-hosted GitHub Actions runner, and a private versioned Amazon S3 bucket bound to pods via IRSA.',
    keyGuarantees: [
      'Zero static AWS keys in cluster workloads via EKS OIDC + IRSA ServiceAccount binding',
      'Private Amazon S3 bucket with Block Public Access, versioning, and AES256/KMS encryption',
      'Isolated CodeBuild runner project executing GitHub Actions jobs inside private VPC subnets',
    ],
    files: [
      {
        id: 'tf-tree',
        filename: 'terraform/structure.txt',
        language: 'text',
        summary: 'Enterprise Terraform directory layout with remote S3 state & DynamoDB locking',
        code: `terraform/
├── backend.tf                  # Remote S3 state bucket + DynamoDB lock table
├── versions.tf                 # Terraform >= 1.9, aws >= 5.70, helm >= 2.15
├── variables.tf                # region, cluster_name, github_repo, s3_bucket_name
├── main.tf                     # Root composition wiring VPC, EKS, ECR, CodeBuild, S3
├── outputs.tf                  # EKS endpoint, ECR repo URL, IRSA Role ARN, S3 bucket
└── modules/
    ├── vpc/                    # 3-AZ public/private subnets, NAT GW, EKS/ALB tags
    ├── eks/                    # Amazon EKS control plane, managed nodes, OIDC provider
    ├── ecr-codebuild/          # Amazon ECR + AWS CodeBuild GitHub Actions runner
    ├── s3-irsa/                # Private versioned S3 bucket + pod IRSA IAM role
    └── gitops-bootstrap/       # AWS Load Balancer Controller + ArgoCD Helm bootstrap`,
      },
      {
        id: 'tf-main',
        filename: 'terraform/main.tf',
        language: 'hcl',
        summary: 'Root Terraform configuration for VPC, Amazon EKS, OIDC, and Managed Node Groups',
        code: `terraform {
  required_version = ">= 1.9.0"
  backend "s3" {
    bucket         = "devops-hub-tfstate-prod"
    key            = "eks-platform/terraform.tfstate"
    region         = "us-east-1"
    dynamodb_table = "devops-hub-tflocks"
    encrypt        = true
  }
}

provider "aws" {
  region = var.aws_region
  default_tags {
    tags = {
      Project     = "devops-command-hub"
      ManagedBy   = "Terraform"
      Environment = var.environment
    }
  }
}

module "vpc" {
  source  = "terraform-aws-modules/vpc/aws"
  version = "~> 5.13"

  name = "\${var.cluster_name}-vpc"
  cidr = "10.20.0.0/16"

  azs             = ["\${var.aws_region}a", "\${var.aws_region}b", "\${var.aws_region}c"]
  private_subnets = ["10.20.1.0/24", "10.20.2.0/24", "10.20.3.0/24"]
  public_subnets  = ["10.20.101.0/24", "10.20.102.0/24", "10.20.103.0/24"]

  enable_nat_gateway   = true
  single_nat_gateway   = var.environment != "prod"
  enable_dns_hostnames = true

  public_subnet_tags = {
    "kubernetes.io/role/elb" = 1
  }
  private_subnet_tags = {
    "kubernetes.io/role/internal-elb" = 1
  }
}

module "eks" {
  source  = "terraform-aws-modules/eks/aws"
  version = "~> 20.24"

  cluster_name    = var.cluster_name
  cluster_version = "1.31"

  vpc_id                   = module.vpc.vpc_id
  subnet_ids               = module.vpc.private_subnets
  enable_irsa              = true
  cluster_endpoint_private_access = true
  cluster_endpoint_public_access  = var.enable_public_eks_api

  eks_managed_node_groups = {
    app_nodes = {
      instance_types = ["t3.large"]
      min_size       = 2
      max_size       = 6
      desired_size   = 2
      capacity_type  = "ON_DEMAND"
    }
  }
}`,
      },
      {
        id: 'tf-ecr-codebuild',
        filename: 'terraform/modules/ecr-codebuild/main.tf',
        language: 'hcl',
        summary: 'Amazon ECR repository & AWS CodeBuild webhook configured as a GitHub Actions runner',
        code: `resource "aws_ecr_repository" "app" {
  name                 = "devops-command-hub"
  image_tag_mutability = "IMMUTABLE"

  image_scanning_configuration {
    scan_on_push = true
  }

  encryption_configuration {
    encryption_type = "AES256"
  }
}

resource "aws_ecr_lifecycle_policy" "retain_recent" {
  repository = aws_ecr_repository.app.name
  policy = jsonencode({
    rules = [{
      rulePriority = 1
      description  = "Keep last 20 immutable release images"
      selection = {
        tagStatus   = "any"
        countType   = "imageCountMoreThan"
        countNumber = 20
      }
      action = { type = "expire" }
    }]
  })
}

resource "aws_codebuild_project" "gh_runner" {
  name          = "devops-hub-gh-runner"
  service_role  = aws_iam_role.codebuild_runner.arn
  build_timeout = 30

  artifacts {
    type = "NO_ARTIFACTS"
  }

  environment {
    compute_type                = "BUILD_GENERAL1_MEDIUM"
    image                       = "aws/codebuild/amazonlinux-x86_64-standard:5.0"
    type                        = "LINUX_CONTAINER"
    privileged_mode             = true
  }

  source {
    type            = "GITHUB"
    location        = var.github_repo_url
    git_clone_depth = 1
  }

  vpc_config {
    vpc_id             = var.vpc_id
    subnets            = var.private_subnet_ids
    security_group_ids = [aws_security_group.codebuild.id]
  }
}

resource "aws_codebuild_webhook" "gh_actions_runner" {
  project_name = aws_codebuild_project.gh_runner.name
  build_type   = "BUILD"

  filter_group {
    filter {
      type    = "EVENT"
      pattern = "WORKFLOW_JOB_QUEUED"
    }
  }
}`,
      },
      {
        id: 'tf-s3-irsa',
        filename: 'terraform/modules/s3-irsa/main.tf',
        language: 'hcl',
        summary: 'Versioned Amazon S3 bucket for Devops_resume state + EKS IRSA IAM role',
        code: `resource "aws_s3_bucket" "workspace_state" {
  bucket = var.s3_bucket_name
}

resource "aws_s3_bucket_public_access_block" "workspace_state" {
  bucket                  = aws_s3_bucket.workspace_state.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_versioning" "workspace_state" {
  bucket = aws_s3_bucket.workspace_state.id
  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "workspace_state" {
  bucket = aws_s3_bucket.workspace_state.id
  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

module "app_s3_irsa" {
  source  = "terraform-aws-modules/iam/aws//modules/iam-role-for-service-accounts-eks"
  version = "~> 5.44"

  role_name = "\${var.cluster_name}-devops-hub-s3-irsa"

  oidc_providers = {
    main = {
      provider_arn               = var.eks_oidc_provider_arn
      namespace_service_accounts = ["devops-hub:devops-hub-sa"]
    }
  }

  role_policy_arns = {
    s3_rw = aws_iam_policy.s3_workspace_rw.arn
  }
}

resource "aws_iam_policy" "s3_workspace_rw" {
  name = "\${var.cluster_name}-devops-hub-s3-rw"
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect   = "Allow"
        Action   = ["s3:ListBucket", "s3:GetBucketLocation"]
        Resource = [aws_s3_bucket.workspace_state.arn]
      },
      {
        Effect   = "Allow"
        Action   = ["s3:GetObject", "s3:PutObject"]
        Resource = ["\${aws_s3_bucket.workspace_state.arn}/devops-hub/*"]
      }
    ]
  })
}`,
      },
    ],
  },
  {
    id: 'cicd',
    step: '02',
    title: 'CI Pipeline (GitHub Actions + AWS CodeBuild Self-Hosted Runner -> Amazon ECR)',
    shortLabel: 'CI · CodeBuild',
    awsService: 'GitHub Actions · CodeBuild · ECR',
    description:
      'GitHub Actions dispatches build jobs directly onto ephemeral AWS CodeBuild self-hosted runners using AWS IAM roles—building a hardened container image, scanning with Trivy, pushing to Amazon ECR, and updating the Helm image tag for ArgoCD.',
    keyGuarantees: [
      'No static AWS access keys stored in GitHub Secrets—CodeBuild runner assumes IAM role natively',
      'Immutable Git SHA container tags pushed to Amazon ECR with Trivy HIGH/CRITICAL gating',
      'Strict CI/CD decoupling: CI writes the new tag to GitOps values; ArgoCD handles EKS deployment',
    ],
    files: [
      {
        id: 'gha-workflow',
        filename: '.github/workflows/ci-codebuild-ecr.yml',
        language: 'yaml',
        summary: 'GitHub Actions workflow targeting AWS CodeBuild managed self-hosted runner',
        code: `name: Build & Push to Amazon ECR via AWS CodeBuild

on:
  push:
    branches: [main]
    paths-ignore:
      - 'gitops/**'
      - '**.md'

permissions:
  contents: write

env:
  AWS_REGION: us-east-1
  ECR_REPOSITORY: devops-command-hub

jobs:
  build-scan-push:
    # Dispatches directly to AWS CodeBuild self-hosted runner provisioned by Terraform
    runs-on: codebuild-devops-hub-gh-runner-\${{ github.run_id }}-\${{ github.run_attempt }}

    steps:
      - name: Checkout source
        uses: actions/checkout@v4

      - name: Install dependencies & verify TypeScript build
        run: |
          npm ci
          npm run lint
          npm run build

      - name: Login to Amazon ECR using CodeBuild IAM Role
        id: ecr
        run: |
          ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
          REGISTRY="\${ACCOUNT_ID}.dkr.ecr.\${AWS_REGION}.amazonaws.com"
          aws ecr get-login-password --region "$AWS_REGION" | docker login --username AWS --password-stdin "$REGISTRY"
          echo "registry=$REGISTRY" >> "$GITHUB_OUTPUT"

      - name: Build, Trivy scan, and push immutable image
        env:
          IMAGE_URI: \${{ steps.ecr.outputs.registry }}/\${{ env.ECR_REPOSITORY }}:\${{ github.sha }}
        run: |
          docker build -t "$IMAGE_URI" .
          trivy image --exit-code 1 --severity CRITICAL,HIGH --no-progress "$IMAGE_URI"
          docker push "$IMAGE_URI"

      - name: Bump Helm image tag for ArgoCD GitOps sync
        run: |
          sed -i "s|tag: .*|tag: \\"\${{ github.sha }}\\"|" gitops/helm/devops-hub/values-prod.yaml
          git config user.name "devops-ci-bot"
          git config user.email "ci-bot@users.noreply.github.com"
          git add gitops/helm/devops-hub/values-prod.yaml
          git commit -m "chore(release): bump devops-hub image to \${{ github.sha }}"
          git push origin main`,
      },
      {
        id: 'dockerfile',
        filename: 'Dockerfile',
        language: 'dockerfile',
        summary: 'Multi-stage non-root Node 22 production container image for Amazon EKS',
        code: `FROM node:22-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000

RUN addgroup -S appgroup && adduser -S appuser -G appgroup

COPY --from=builder /app/package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/server.ts ./server.ts
COPY --from=builder /app/server ./server
COPY --from=builder /app/src/lib/Devops_resume.ts ./src/lib/Devops_resume.ts

USER appuser
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s CMD wget -qO- http://127.0.0.1:3000/healthz || exit 1
CMD ["npx", "tsx", "server.ts"]`,
      },
    ],
  },
  {
    id: 'helm',
    step: '03',
    title: 'Helm Packaging (IRSA ServiceAccount, Deployment, AWS ALB Ingress & HPA)',
    shortLabel: 'Helm Chart',
    awsService: 'Helm v3 · AWS ALB · EKS IRSA',
    description:
      'Parameterized Helm chart packaging the web application for Amazon EKS with IRSA ServiceAccount annotations for Amazon S3 access, liveness/readiness probes, HorizontalPodAutoscaler, and AWS Application Load Balancer Ingress.',
    keyGuarantees: [
      'ServiceAccount annotated with eks.amazonaws.com/role-arn for passwordless S3 access',
      'Non-root securityContext, dropped Linux capabilities, and PodDisruptionBudget support',
      'AWS ALB Ingress configured with TLS termination and /healthz target group probes',
    ],
    files: [
      {
        id: 'helm-values',
        filename: 'gitops/helm/devops-hub/values-prod.yaml',
        language: 'yaml',
        summary: 'Production Helm values binding Amazon ECR image, S3 bucket, and IRSA role',
        code: `replicaCount: 2

image:
  repository: 123456789012.dkr.ecr.us-east-1.amazonaws.com/devops-command-hub
  tag: "a1b2c3d4e5f6"
  pullPolicy: IfNotPresent

serviceAccount:
  create: true
  name: devops-hub-sa
  annotations:
    eks.amazonaws.com/role-arn: arn:aws:iam::123456789012:role/prod-eks-devops-hub-s3-irsa

env:
  NODE_ENV: production
  AWS_REGION: us-east-1
  AWS_S3_BUCKET: devops-hub-workspace-prod
  AWS_S3_PREFIX: devops-hub/

externalSecret:
  secretName: devops-hub-ai-secret # Synced from AWS Secrets Manager via ESO

resources:
  requests:
    cpu: 200m
    memory: 256Mi
  limits:
    cpu: 750m
    memory: 512Mi

autoscaling:
  enabled: true
  minReplicas: 2
  maxReplicas: 6
  targetCPUUtilizationPercentage: 70

ingress:
  enabled: true
  className: alb
  host: devops-portfolio.example.com
  certificateArn: arn:aws:acm:us-east-1:123456789012:certificate/replace-me`,
      },
      {
        id: 'helm-deploy',
        filename: 'gitops/helm/devops-hub/templates/deployment.yaml',
        language: 'yaml',
        summary: 'Hardened Kubernetes Deployment template with /healthz, /readyz, and IRSA',
        code: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: {{ include "devops-hub.fullname" . }}
  labels:
    app.kubernetes.io/name: {{ include "devops-hub.name" . }}
spec:
  replicas: {{ .Values.replicaCount }}
  selector:
    matchLabels:
      app.kubernetes.io/name: {{ include "devops-hub.name" . }}
  template:
    metadata:
      labels:
        app.kubernetes.io/name: {{ include "devops-hub.name" . }}
    spec:
      serviceAccountName: {{ .Values.serviceAccount.name }}
      securityContext:
        runAsNonRoot: true
        runAsUser: 1000
        fsGroup: 1000
      containers:
        - name: web
          image: "{{ .Values.image.repository }}:{{ .Values.image.tag }}"
          imagePullPolicy: {{ .Values.image.pullPolicy }}
          ports:
            - name: http
              containerPort: 3000
          env:
            - name: AWS_REGION
              value: {{ .Values.env.AWS_REGION | quote }}
            - name: AWS_S3_BUCKET
              value: {{ .Values.env.AWS_S3_BUCKET | quote }}
            - name: AWS_S3_PREFIX
              value: {{ .Values.env.AWS_S3_PREFIX | quote }}
            - name: GEMINI_API_KEY
              valueFrom:
                secretKeyRef:
                  name: {{ .Values.externalSecret.secretName }}
                  key: GEMINI_API_KEY
          livenessProbe:
            httpGet:
              path: /healthz
              port: http
            initialDelaySeconds: 15
            periodSeconds: 20
          readinessProbe:
            httpGet:
              path: /readyz
              port: http
            initialDelaySeconds: 10
            periodSeconds: 10
          resources:
            {{- toYaml .Values.resources | nindent 12 }}
          securityContext:
            allowPrivilegeEscalation: false
            capabilities:
              drop: ["ALL"]`,
      },
      {
        id: 'helm-ingress',
        filename: 'gitops/helm/devops-hub/templates/ingress.yaml',
        language: 'yaml',
        summary: 'AWS Load Balancer Controller Ingress with ACM HTTPS redirect & IP target mode',
        code: `apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: {{ include "devops-hub.fullname" . }}
  annotations:
    alb.ingress.kubernetes.io/scheme: internet-facing
    alb.ingress.kubernetes.io/target-type: ip
    alb.ingress.kubernetes.io/listen-ports: '[{"HTTP": 80}, {"HTTPS": 443}]'
    alb.ingress.kubernetes.io/ssl-redirect: "443"
    alb.ingress.kubernetes.io/certificate-arn: {{ .Values.ingress.certificateArn | quote }}
    alb.ingress.kubernetes.io/healthcheck-path: /healthz
    alb.ingress.kubernetes.io/success-codes: "200"
spec:
  ingressClassName: {{ .Values.ingress.className }}
  rules:
    - host: {{ .Values.ingress.host }}
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: {{ include "devops-hub.fullname" . }}
                port:
                  number: 80`,
      },
    ],
  },
  {
    id: 'argocd',
    step: '04',
    title: 'ArgoCD GitOps Continuous Delivery (AppProject & Automated Sync)',
    shortLabel: 'ArgoCD GitOps',
    awsService: 'ArgoCD on AWS EKS',
    description:
      'Pull-based GitOps deployment model inside Amazon EKS. ArgoCD watches the Helm GitOps repository, reconciles configuration drift automatically, prunes stale resources, and gives single-click revision rollback.',
    keyGuarantees: [
      'AppProject RBAC strictly scopes deployments to the devops-hub namespace',
      'Automated prune + selfHeal prevents manual kubectl drift in production',
      'Retry with exponential backoff handles transient EKS control-plane throttling',
    ],
    files: [
      {
        id: 'argocd-tree',
        filename: 'gitops/argocd/structure.txt',
        language: 'text',
        summary: 'ArgoCD GitOps manifest repository layout',
        code: `gitops/
├── argocd/
│   ├── appproject.yaml            # Namespace & source repo guardrails
│   ├── application-staging.yaml   # Staging auto-sync from values-staging.yaml
│   └── application-prod.yaml      # Production auto-sync + self-heal
├── helm/
│   └── devops-hub/
│       ├── Chart.yaml
│       ├── values.yaml
│       ├── values-staging.yaml
│       ├── values-prod.yaml       # Updated by CodeBuild CI on main merge
│       └── templates/
│           ├── serviceaccount.yaml
│           ├── deployment.yaml
│           ├── service.yaml
│           ├── ingress.yaml
│           └── hpa.yaml
└── ops/
    ├── network-policy.yaml
    ├── servicemonitor.yaml
    └── fluentbit-cloudwatch.yaml`,
      },
      {
        id: 'argocd-project',
        filename: 'gitops/argocd/appproject.yaml',
        language: 'yaml',
        summary: 'ArgoCD AppProject enforcing allowed source repos and cluster destinations',
        code: `apiVersion: argoproj.io/v1alpha1
kind: AppProject
metadata:
  name: devops-hub-platform
  namespace: argocd
spec:
  description: Production GitOps boundary for DevOps Command & Devops_resume Hub
  sourceRepos:
    - https://github.com/revanth-devops/devops-command-hub.git
  destinations:
    - namespace: devops-hub
      server: https://kubernetes.default.svc
    - namespace: monitoring
      server: https://kubernetes.default.svc
  clusterResourceWhitelist:
    - group: ""
      kind: Namespace
  namespaceResourceWhitelist:
    - group: "*"
      kind: "*"`,
      },
      {
        id: 'argocd-app',
        filename: 'gitops/argocd/application-prod.yaml',
        language: 'yaml',
        summary: 'ArgoCD Application manifest synchronizing the Helm chart into AWS EKS',
        code: `apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: devops-hub-prod
  namespace: argocd
  finalizers:
    - resources-finalizer.argocd.argoproj.io
spec:
  project: devops-hub-platform
  source:
    repoURL: https://github.com/revanth-devops/devops-command-hub.git
    targetRevision: main
    path: gitops/helm/devops-hub
    helm:
      valueFiles:
        - values.yaml
        - values-prod.yaml
  destination:
    server: https://kubernetes.default.svc
    namespace: devops-hub
  syncPolicy:
    automated:
      prune: true
      selfHeal: true
      allowEmpty: false
    syncOptions:
      - CreateNamespace=true
      - PrunePropagationPolicy=foreground
      - ApplyOutOfSyncOnly=true
    retry:
      limit: 5
      backoff:
        duration: 5s
        factor: 2
        maxDuration: 3m`,
      },
    ],
  },
  {
    id: 'observability',
    step: '05',
    title: 'EKS Cluster Operations: Networking, Prometheus/Grafana & CloudWatch',
    shortLabel: 'Ops & Telemetry',
    awsService: 'NetworkPolicy · Prometheus · CloudWatch',
    description:
      'Baseline Day-2 operational guardrails inside Amazon EKS: namespace NetworkPolicies, Prometheus metrics scraping via ServiceMonitor, Grafana SLO alerts, and Fluent Bit log forwarding to Amazon CloudWatch Logs.',
    keyGuarantees: [
      'Default-deny pod ingress with explicit allow rules for ALB/ingress and Prometheus scraping',
      'Golden-signal alerting (5xx error ratio, pod CrashLoopBackOff, high p95 latency)',
      'Structured JSON container logs streamed to Amazon CloudWatch with 30-day retention',
    ],
    files: [
      {
        id: 'ops-netpol',
        filename: 'gitops/ops/network-policy.yaml',
        language: 'yaml',
        summary: 'Zero-trust Kubernetes NetworkPolicy restricting pod ingress and egress',
        code: `apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: devops-hub-netpol
  namespace: devops-hub
spec:
  podSelector:
    matchLabels:
      app.kubernetes.io/name: devops-hub
  policyTypes:
    - Ingress
    - Egress
  ingress:
    - from:
        - namespaceSelector:
            matchLabels:
              kubernetes.io/metadata.name: kube-system
        - namespaceSelector:
            matchLabels:
              kubernetes.io/metadata.name: monitoring
      ports:
        - protocol: TCP
          port: 3000
  egress:
    # Allow DNS + outbound HTTPS to AWS S3 / STS / AI APIs
    - ports:
        - protocol: UDP
          port: 53
        - protocol: TCP
          port: 53
        - protocol: TCP
          port: 443`,
      },
      {
        id: 'ops-prom',
        filename: 'gitops/ops/servicemonitor-prometheus.yaml',
        language: 'yaml',
        summary: 'Prometheus Operator ServiceMonitor and PrometheusRule SLO alerts',
        code: `apiVersion: monitoring.coreos.com/v1
kind: ServiceMonitor
metadata:
  name: devops-hub-metrics
  namespace: monitoring
  labels:
    release: kube-prometheus-stack
spec:
  namespaceSelector:
    matchNames:
      - devops-hub
  selector:
    matchLabels:
      app.kubernetes.io/name: devops-hub
  endpoints:
    - port: http
      path: /readyz
      interval: 30s
---
apiVersion: monitoring.coreos.com/v1
kind: PrometheusRule
metadata:
  name: devops-hub-alerts
  namespace: monitoring
  labels:
    release: kube-prometheus-stack
spec:
  groups:
    - name: devops-hub.rules
      rules:
        - alert: DevopsHubPodCrashLooping
          expr: rate(kube_pod_container_status_restarts_total{namespace="devops-hub"}[15m]) * 60 * 15 > 2
          for: 5m
          labels:
            severity: critical
          annotations:
            summary: "DevOps Hub pod restarting repeatedly in EKS"
            description: "Pod {{ $labels.pod }} restarted more than twice in 15 minutes."`,
      },
      {
        id: 'ops-fluentbit',
        filename: 'gitops/ops/fluentbit-cloudwatch.yaml',
        language: 'yaml',
        summary: 'AWS for Fluent Bit ConfigMap shipping EKS container logs to Amazon CloudWatch',
        code: `apiVersion: v1
kind: ConfigMap
metadata:
  name: fluent-bit-config
  namespace: amazon-cloudwatch
data:
  output-cloudwatch.conf: |
    [OUTPUT]
        Name                cloudwatch_logs
        Match               kube.var.log.containers.devops-hub*
        region              us-east-1
        log_group_name      /aws/eks/devops-hub-prod/application
        log_stream_prefix   pod-
        auto_create_group   true
        log_retention_days  30`,
      },
    ],
  },
];
