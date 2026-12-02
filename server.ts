import 'dotenv/config';
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  formatDevopsResumeMarkdown,
  serializeDevopsResumeJSON,
  type WorkspaceState,
} from './src/lib/Devops_resume.ts';
import {
  getStorageStatus,
  loadWorkspaceState,
  saveWorkspaceState,
} from './server/storage.ts';
import {
  critiqueInterviewAnswer,
  runCopilotChat,
  tailorDevopsResume,
  type ChatTurn,
} from './server/ai.ts';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Kubernetes / AWS EKS Liveness & Readiness Probes
  app.get('/healthz', (_req, res) => {
    res.status(200).json({ status: 'ok', service: 'devops-command-hub' });
  });

  app.get('/readyz', async (_req, res) => {
    const storage = await getStorageStatus();
    res.status(200).json({ status: 'ready', storageMode: storage.mode });
  });

  // Storage status (Amazon S3 or web server fallback)
  app.get('/api/s3/status', async (_req, res) => {
    try {
      const status = await getStorageStatus();
      res.json(status);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to inspect storage status';
      res.status(500).json({ error: message });
    }
  });

  // Load persisted workspace state
  app.get('/api/state', async (_req, res) => {
    try {
      const result = await loadWorkspaceState();
      res.json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load workspace state';
      res.status(500).json({ error: message });
    }
  });

  // Save workspace state + compiled Devops_resume.json to Amazon S3 (or server fallback)
  app.put('/api/state', async (req, res) => {
    try {
      const body = req.body as Partial<WorkspaceState>;
      if (
        !body ||
        typeof body !== 'object' ||
        !body.profile ||
        !Array.isArray(body.dailyGoals) ||
        !Array.isArray(body.skills) ||
        !Array.isArray(body.projects)
      ) {
        res.status(400).json({ error: 'Invalid workspace state payload.' });
        return;
      }

      const storage = await saveWorkspaceState(body as WorkspaceState);
      res.json({ ok: true, storage });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save workspace state';
      res.status(500).json({ error: message });
    }
  });

  // Direct export endpoint bound to central Devops_resume module
  app.get('/api/export/devops-resume', async (req, res) => {
    try {
      const format = String(req.query.format || 'markdown').toLowerCase();
      const { state } = await loadWorkspaceState();

      if (format === 'json') {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Content-Disposition', 'attachment; filename="Devops_resume.json"');
        res.send(serializeDevopsResumeJSON(state));
        return;
      }

      res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="Devops_resume.md"');
      res.send(formatDevopsResumeMarkdown(state));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to export Devops_resume';
      res.status(500).json({ error: message });
    }
  });

  // Embedded Conversational AI Copilot (Function Calling -> Dashboard / Skills / Devops_resume)
  app.post('/api/ai/chat', async (req, res) => {
    try {
      const { message, history, state } = req.body as {
        message?: string;
        history?: ChatTurn[];
        state?: WorkspaceState;
      };

      if (!message || typeof message !== 'string' || !message.trim()) {
        res.status(400).json({ error: 'Message text is required.' });
        return;
      }
      if (message.length > 4000) {
        res.status(400).json({ error: 'Message exceeds maximum allowed length.' });
        return;
      }

      const workspaceState = state || (await loadWorkspaceState()).state;
      const result = await runCopilotChat(
        message.trim(),
        Array.isArray(history) ? history : [],
        workspaceState
      );
      res.json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'AI Copilot request failed.';
      res.status(500).json({ error: message });
    }
  });

  // ATS Resume Tailoring against Target Job Description
  app.post('/api/ai/tailor', async (req, res) => {
    try {
      const { jobDescription, state } = req.body as {
        jobDescription?: string;
        state?: WorkspaceState;
      };

      if (!jobDescription || typeof jobDescription !== 'string' || jobDescription.trim().length < 25) {
        res.status(400).json({
          error: 'Please paste a target Job Description (at least 25 characters) to tailor Devops_resume.',
        });
        return;
      }
      if (jobDescription.length > 15000) {
        res.status(400).json({ error: 'Job Description exceeds 15,000 character limit.' });
        return;
      }

      const workspaceState = state || (await loadWorkspaceState()).state;
      const result = await tailorDevopsResume(jobDescription.trim(), workspaceState);
      res.json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to tailor Devops_resume.';
      res.status(500).json({ error: message });
    }
  });

  // Interview Answer Critique
  app.post('/api/ai/interview-critique', async (req, res) => {
    try {
      const { question, category, answer } = req.body as {
        question?: string;
        category?: 'behavioral' | 'architectural';
        answer?: string;
      };

      if (!question || !answer || answer.trim().length < 20) {
        res.status(400).json({
          error: 'Write at least a brief draft answer before requesting AI interview critique.',
        });
        return;
      }

      const feedback = await critiqueInterviewAnswer(
        question,
        category === 'architectural' ? 'architectural' : 'behavioral',
        answer.trim()
      );
      res.json({ feedback });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to critique answer.';
      res.status(500).json({ error: message });
    }
  });

  if (IS_PROD) {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DevOps Command & Devops_resume Hub running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server startup error:', err);
  process.exit(1);
});
