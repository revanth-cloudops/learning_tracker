import { GoogleGenAI, Type, type FunctionDeclaration } from '@google/genai';
import {
  compileDevopsResume,
  type AIActionMutation,
  type WorkspaceState,
} from '../src/lib/Devops_resume.ts';

const MODEL_NAME = 'gemini-4-hydrogen';

function getAIClient(): GoogleGenAI {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    throw new Error(
      'AI service key is not configured in server environment (Settings > Secrets).'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const copilotTools: FunctionDeclaration[] = [
  {
    name: 'logDailyGoal',
    description:
      'Log a daily learning milestone, task, or next step on the user Dashboard tracker. Use status="achieved" when the user says "Today I learned...", "I finished...", or "I completed...". Use status="today" for today plans, and status="next" for upcoming next steps.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: {
          type: Type.STRING,
          description: 'Concise action-oriented summary of the learning or goal.',
        },
        status: {
          type: Type.STRING,
          description: 'Must be one of: achieved, today, next',
        },
        domain: {
          type: Type.STRING,
          description:
            'Must be one of: AWS Cloud, Kubernetes & EKS, IaC & Terraform, CI/CD & GitOps, Observability & Security, Scripting & Linux',
        },
        notes: {
          type: Type.STRING,
          description: 'Optional technical implementation notes or key takeaway.',
        },
      },
      required: ['title', 'status', 'domain'],
    },
  },
  {
    name: 'updateSkillStatus',
    description:
      'Add a new DevOps skill or update an existing skill status in the Skills Matrix (Planned, Started, Completed). Automatically updates the Devops_resume skills section when Completed or Started.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        name: {
          type: Type.STRING,
          description: 'Name of the DevOps skill or tool (e.g., "Karpenter Autoscaling on EKS").',
        },
        domain: {
          type: Type.STRING,
          description:
            'Must be one of: AWS Cloud, Kubernetes & EKS, IaC & Terraform, CI/CD & GitOps, Observability & Security, Scripting & Linux',
        },
        status: {
          type: Type.STRING,
          description: 'Must be one of: Planned, Started, Completed',
        },
        implementationUrl: {
          type: Type.STRING,
          description: 'Optional https:// GitHub repo or documentation URL.',
        },
        notes: {
          type: Type.STRING,
          description: 'Short technical note on hands-on mastery.',
        },
      },
      required: ['name', 'domain', 'status'],
    },
  },
  {
    name: 'addProject',
    description:
      'Add a new DevOps project to the Project Portfolios ("small" for labs/scripts/modules, "big" for production EKS/multi-service architectures) and mark it to include in Devops_resume.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'Clear project title.' },
        tier: { type: Type.STRING, description: 'Either "small" or "big".' },
        summary: { type: Type.STRING, description: '1-2 sentence overview.' },
        architecture: {
          type: Type.STRING,
          description: 'Concise architecture flow string.',
        },
        techStack: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'List of AWS/DevOps technologies used.',
        },
        impactBullets: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: '2-3 resume-ready impact bullets with metrics.',
        },
        repoUrl: {
          type: Type.STRING,
          description: 'Optional https:// repository URL.',
        },
      },
      required: ['title', 'tier', 'summary', 'techStack', 'impactBullets'],
    },
  },
  {
    name: 'updateResumeSummary',
    description:
      'Update the tailored professional summary and optionally the target role headline in the central Devops_resume module.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        tailoredSummary: {
          type: Type.STRING,
          description: 'ATS-optimized 2-3 sentence professional summary.',
        },
        targetRole: {
          type: Type.STRING,
          description: 'Optional target job title headline.',
        },
      },
      required: ['tailoredSummary'],
    },
  },
];

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export async function runCopilotChat(
  message: string,
  history: ChatTurn[],
  state: WorkspaceState
): Promise<{ reply: string; actions: AIActionMutation[] }> {
  const ai = getAIClient();

  const snapshot = {
    targetRole: state.devopsResume.targetRole || state.profile.headline,
    recentGoals: state.dailyGoals.slice(0, 8).map((g) => ({
      title: g.title,
      status: g.status,
      domain: g.domain,
    })),
    skills: state.skills.map((s) => ({
      name: s.name,
      domain: s.domain,
      status: s.status,
    })),
    projects: state.projects.map((p) => ({
      title: p.title,
      tier: p.tier,
      includeInResume: p.includeInResume,
    })),
  };

  const recentHistoryText = history
    .slice(-6)
    .map((h) => `${h.role === 'user' ? 'User' : 'Assistant'}: ${h.content}`)
    .join('\n');

  const prompt = [
    `Current Workspace Snapshot (JSON):\n${JSON.stringify(snapshot)}`,
    recentHistoryText ? `Recent Conversation:\n${recentHistoryText}` : '',
    `User Message:\n${message}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: {
      systemInstruction:
        'You are a Senior AWS DevOps Coach and embedded workspace assistant for the user\'s DevOps Command & Devops_resume Hub. ' +
        'When the user reports learning something (e.g., "Today I learned X"), finishing a task, planning work, adding a project, or wanting to format/refine their Devops_resume, ALWAYS call the appropriate function tool(s) so the Dashboard, Skills Matrix, or Devops_resume updates automatically. ' +
        'You may call multiple tools in one turn (for instance, logDailyGoal as achieved AND updateSkillStatus AND suggest a follow-up goal as next if appropriate). ' +
        'Keep your conversational response concise, technical, and directly actionable (2-4 sentences). Never invent fake work history.',
      tools: [{ functionDeclarations: copilotTools }],
    },
  });

  const actions: AIActionMutation[] = [];
  const functionCalls = response.functionCalls;

  if (functionCalls && functionCalls.length > 0) {
    for (const fc of functionCalls) {
      if (
        fc.name === 'logDailyGoal' ||
        fc.name === 'updateSkillStatus' ||
        fc.name === 'addProject' ||
        fc.name === 'updateResumeSummary'
      ) {
        actions.push({
          type: fc.name,
          payload: (fc.args as Record<string, unknown>) || {},
        });
      }
    }
  }

  let reply = (response.text || '').trim();
  if (!reply && actions.length > 0) {
    reply =
      'Done — I updated your workspace tracker and synced the changes with your Devops_resume module. Review the applied updates below or ask me to refine any bullet points.';
  } else if (!reply) {
    reply = 'I am ready to log your DevOps learning progress, update your Skills Matrix, or tailor your Devops_resume.';
  }

  return { reply, actions };
}

export interface TailorResumeResult {
  targetRole: string;
  tailoredSummary: string;
  matchedKeywords: string[];
  missingKeywords: string[];
  prioritizedProjectIds: string[];
  projectBulletOverrides: Record<string, string[]>;
  atsRecommendations: string[];
}

export async function tailorDevopsResume(
  jobDescription: string,
  state: WorkspaceState
): Promise<TailorResumeResult> {
  const ai = getAIClient();
  const compiled = compileDevopsResume(state);

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: `Target Job Description:\n${jobDescription}\n\nCandidate Current Devops_resume Data:\n${JSON.stringify(
      {
        profile: state.profile,
        skills: state.skills,
        projects: state.projects.map((p) => ({
          id: p.id,
          title: p.title,
          tier: p.tier,
          techStack: p.techStack,
          impactBullets: p.impactBullets,
        })),
        compiled,
      }
    )}`,
    config: {
      systemInstruction:
        'You are an expert AWS DevOps Hiring Manager and ATS Resume Specialist compiling the user\'s central Devops_resume. ' +
        'Analyze the Target Job Description strictly against the candidate\'s real Skills Matrix and Projects. ' +
        'Do NOT fabricate fake employers, degrees, or skills the candidate does not have. ' +
        'Instead: (1) infer the exact targetRole from the JD, (2) craft a crisp 2-3 sentence ATS-optimized tailoredSummary, ' +
        '(3) list matchedKeywords found in both JD and candidate profile, (4) list honest missingKeywords to study next, ' +
        '(5) rank existing project IDs by relevance to the JD, (6) rewrite each relevant project\'s impactBullets to highlight JD-aligned AWS/Kubernetes/GitOps impact truthfully, and (7) provide 3 concise ATS recommendations.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          targetRole: { type: Type.STRING },
          tailoredSummary: { type: Type.STRING },
          matchedKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
          missingKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
          prioritizedProjectIds: { type: Type.ARRAY, items: { type: Type.STRING } },
          projectBulletSuggestions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                projectId: { type: Type.STRING },
                bullets: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ['projectId', 'bullets'],
            },
          },
          atsRecommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: [
          'targetRole',
          'tailoredSummary',
          'matchedKeywords',
          'missingKeywords',
          'prioritizedProjectIds',
          'projectBulletSuggestions',
          'atsRecommendations',
        ],
      },
    },
  });

  const parsed = JSON.parse((response.text || '{}').trim()) as {
    targetRole: string;
    tailoredSummary: string;
    matchedKeywords: string[];
    missingKeywords: string[];
    prioritizedProjectIds: string[];
    projectBulletSuggestions: { projectId: string; bullets: string[] }[];
    atsRecommendations: string[];
  };

  const projectBulletOverrides: Record<string, string[]> = {};
  for (const item of parsed.projectBulletSuggestions || []) {
    if (item.projectId && Array.isArray(item.bullets) && item.bullets.length > 0) {
      projectBulletOverrides[item.projectId] = item.bullets;
    }
  }

  return {
    targetRole: parsed.targetRole || state.profile.headline,
    tailoredSummary: parsed.tailoredSummary || state.profile.summary,
    matchedKeywords: parsed.matchedKeywords || [],
    missingKeywords: parsed.missingKeywords || [],
    prioritizedProjectIds: parsed.prioritizedProjectIds || [],
    projectBulletOverrides,
    atsRecommendations: parsed.atsRecommendations || [],
  };
}

export async function critiqueInterviewAnswer(
  question: string,
  category: 'behavioral' | 'architectural',
  answer: string
): Promise<string> {
  const ai = getAIClient();
  const rubric =
    category === 'behavioral'
      ? 'Evaluate using the STAR framework (Situation, Task, Action, Result). Check for personal ownership ("I" vs "we"), measurable operational metrics (SLA, MTTR, cost, deployment frequency), and conciseness.'
      : 'Evaluate as a Principal AWS DevOps Architect. Check for security boundaries (IAM/IRSA, private subnets), failure modes, scalability, observability, and trade-offs.';

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: `Interview Question (${category}): ${question}\n\nCandidate Draft Answer:\n${answer}`,
    config: {
      systemInstruction:
        `You are a Principal AWS DevOps Interviewer. ${rubric} ` +
        'Return concise plain-text coaching with three short sections: Strengths (2 bullets), Gaps to Tighten (2 bullets), and Stronger Phrasing (2-3 crisp sentences). Keep total length under 180 words.',
    },
  });

  return (response.text || 'Unable to generate critique right now.').trim();
}
