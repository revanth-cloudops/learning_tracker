import React, { useMemo, useState } from 'react';
import { CheckSquare, Edit3, ExternalLink, Plus, Square, Trash2, X } from 'lucide-react';
import {
  createId,
  sanitizeExternalUrl,
  type ProjectItem,
  type ProjectTier,
} from '../lib/Devops_resume';

interface ProjectsViewProps {
  projects: ProjectItem[];
  onUpdateProjects: (projects: ProjectItem[]) => void;
}

export const ProjectsView: React.FC<ProjectsViewProps> = ({
  projects,
  onUpdateProjects,
}) => {
  const [activeTier, setActiveTier] = useState<ProjectTier>('big');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [tier, setTier] = useState<ProjectTier>('big');
  const [summary, setSummary] = useState('');
  const [architecture, setArchitecture] = useState('');
  const [techStackText, setTechStackText] = useState('');
  const [bulletsText, setBulletsText] = useState('');
  const [repoUrl, setRepoUrl] = useState('');
  const [liveUrl, setLiveUrl] = useState('');
  const [includeInResume, setIncludeInResume] = useState(true);
  const [error, setError] = useState('');

  const counts = useMemo(
    () => ({
      big: projects.filter((p) => p.tier === 'big').length,
      small: projects.filter((p) => p.tier === 'small').length,
    }),
    [projects]
  );

  const visibleProjects = useMemo(
    () => projects.filter((p) => p.tier === activeTier),
    [projects, activeTier]
  );

  function openNewForm() {
    setEditingId(null);
    setTitle('');
    setTier(activeTier);
    setSummary('');
    setArchitecture('');
    setTechStackText('AWS EKS, Terraform, Helm, ArgoCD');
    setBulletsText('');
    setRepoUrl('');
    setLiveUrl('');
    setIncludeInResume(true);
    setError('');
    setShowForm(true);
  }

  function openEditForm(item: ProjectItem) {
    setEditingId(item.id);
    setTitle(item.title);
    setTier(item.tier);
    setSummary(item.summary);
    setArchitecture(item.architecture);
    setTechStackText(item.techStack.join(', '));
    setBulletsText(item.impactBullets.join('\n'));
    setRepoUrl(item.repoUrl || '');
    setLiveUrl(item.liveUrl || '');
    setIncludeInResume(item.includeInResume);
    setError('');
    setShowForm(true);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !summary.trim()) {
      setError('Project title and summary are required.');
      return;
    }

    const safeRepo = repoUrl.trim() ? sanitizeExternalUrl(repoUrl) : null;
    if (repoUrl.trim() && !safeRepo) {
      setError('Repository URL must start with http:// or https://.');
      return;
    }
    const safeLive = liveUrl.trim() ? sanitizeExternalUrl(liveUrl) : null;
    if (liveUrl.trim() && !safeLive) {
      setError('Live URL must start with http:// or https://.');
      return;
    }

    const techStack = techStackText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const impactBullets = bulletsText
      .split('\n')
      .map((b) => b.replace(/^[-•*]\s*/, '').trim())
      .filter(Boolean);

    const today = new Date().toISOString().slice(0, 10);

    if (editingId) {
      onUpdateProjects(
        projects.map((p) =>
          p.id === editingId
            ? {
                ...p,
                title: title.trim(),
                tier,
                summary: summary.trim(),
                architecture: architecture.trim() || summary.trim(),
                techStack: techStack.length > 0 ? techStack : ['AWS'],
                impactBullets: impactBullets.length > 0 ? impactBullets : [summary.trim()],
                repoUrl: safeRepo ?? undefined,
                liveUrl: safeLive ?? undefined,
                includeInResume,
              }
            : p
        )
      );
    } else {
      const created: ProjectItem = {
        id: createId('proj'),
        title: title.trim(),
        tier,
        summary: summary.trim(),
        architecture: architecture.trim() || summary.trim(),
        techStack: techStack.length > 0 ? techStack : ['AWS'],
        impactBullets: impactBullets.length > 0 ? impactBullets : [summary.trim()],
        repoUrl: safeRepo ?? undefined,
        liveUrl: safeLive ?? undefined,
        includeInResume,
        completedDate: today,
      };
      onUpdateProjects([created, ...projects]);
    }

    setActiveTier(tier);
    setShowForm(false);
    setEditingId(null);
  }

  function handleToggleResume(id: string) {
    onUpdateProjects(
      projects.map((p) => (p.id === id ? { ...p, includeInResume: !p.includeInResume } : p))
    );
  }

  function handleDelete(id: string) {
    onUpdateProjects(projects.filter((p) => p.id !== id));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Production Systems &amp; Hands-On Labs · Connected to Devops_resume
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Project Portfolios
          </h1>
        </div>

        <button
          type="button"
          onClick={openNewForm}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 px-4 py-2 text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Add Project
        </button>
      </div>

      {/* Big Projects vs Small Projects Segmented Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-900 p-1 border border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setActiveTier('big')}
            className={`px-4 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTier === 'big'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Big Projects ({counts.big})
          </button>
          <button
            type="button"
            onClick={() => setActiveTier('small')}
            className={`px-4 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTier === 'small'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Small Projects ({counts.small})
          </button>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          {activeTier === 'big'
            ? 'End-to-end multi-service AWS EKS platforms, GitOps pipelines, and observability stacks'
            : 'Focused Terraform modules, AWS Lambda scripts, and single-purpose automation utilities'}
        </p>
      </div>

      {/* Add / Edit Project Form */}
      {showForm && (
        <form
          onSubmit={handleSave}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {editingId ? 'Edit Project' : 'New Portfolio Project'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              aria-label="Close form"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Project Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Multi-AZ Amazon EKS GitOps Platform"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/40"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Portfolio Tab
              </label>
              <select
                value={tier}
                onChange={(e) => setTier(e.target.value as ProjectTier)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/40"
              >
                <option value="big">Big Projects</option>
                <option value="small">Small Projects</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Executive Summary
            </label>
            <textarea
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Concise overview of problem solved and cloud architecture..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/40"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Architecture Flow
              </label>
              <input
                type="text"
                value={architecture}
                onChange={(e) => setArchitecture(e.target.value)}
                placeholder="GitHub Actions -> CodeBuild -> ECR -> ArgoCD -> EKS"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/40"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Tech Stack (comma-separated)
              </label>
              <input
                type="text"
                value={techStackText}
                onChange={(e) => setTechStackText(e.target.value)}
                placeholder="AWS EKS, Terraform, Amazon S3, Helm, ArgoCD"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/40"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Resume Impact Bullets (one per line)
            </label>
            <textarea
              rows={3}
              value={bulletsText}
              onChange={(e) => setBulletsText(e.target.value)}
              placeholder="Reduced release lead time by 70% by automating ECR pushes and ArgoCD GitOps sync..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/40"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                GitHub Repository URL
              </label>
              <input
                type="url"
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                placeholder="https://github.com/username/project"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/40"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Live Demo / Architecture URL (optional)
              </label>
              <input
                type="url"
                value={liveUrl}
                onChange={(e) => setLiveUrl(e.target.value)}
                placeholder="https://demo.example.com"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/40"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={includeInResume}
                onChange={(e) => setIncludeInResume(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
              />
              Include automatically in central Devops_resume compilation
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white dark:text-slate-900 px-4 py-2 text-sm font-medium text-white cursor-pointer"
              >
                {editingId ? 'Save Project' : 'Create Project'}
              </button>
            </div>
          </div>

          {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
        </form>
      )}

      {/* Project Cards List */}
      {visibleProjects.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-10 text-center space-y-3">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            No projects logged under {activeTier === 'big' ? 'Big Projects' : 'Small Projects'} yet.
          </p>
          <button
            type="button"
            onClick={openNewForm}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 px-4 py-2 text-sm font-medium text-white cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Add First Project
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5">
          {visibleProjects.map((project) => {
            const safeRepo = sanitizeExternalUrl(project.repoUrl);
            const safeLive = sanitizeExternalUrl(project.liveUrl);

            return (
              <article
                key={project.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                  <div className="space-y-1">
                    <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                      {project.title}
                    </h2>
                    {/* Clean unboxed metadata per Zero-Pill discipline */}
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      <span>{project.techStack.join(' · ')}</span>
                      <span className="mx-2" aria-hidden="true">/</span>
                      <span className="font-mono tabular-nums">{project.completedDate}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleResume(project.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 whitespace-nowrap cursor-pointer"
                    >
                      {project.includeInResume ? (
                        <CheckSquare className="h-4 w-4 text-blue-700 dark:text-blue-400" />
                      ) : (
                        <Square className="h-4 w-4 text-slate-400" />
                      )}
                      In Devops_resume
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditForm(project)}
                      aria-label={`Edit ${project.title}`}
                      className="p-1.5 text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(project.id)}
                      aria-label={`Delete ${project.title}`}
                      className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {project.summary}
                </p>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 space-y-1">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Architecture Flow
                  </p>
                  <p className="font-mono text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    {project.architecture}
                  </p>
                </div>

                {project.impactBullets.length > 0 && (
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 space-y-2">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Measurable Impact &amp; Resume Bullets
                    </p>
                    <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                      {project.impactBullets.map((b, idx) => (
                        <li key={idx} className="leading-relaxed">
                          {b}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {(safeRepo || safeLive) && (
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center gap-5 text-xs font-medium">
                    {safeRepo && (
                      <a
                        href={safeRepo}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-blue-700 dark:text-blue-400 hover:underline"
                      >
                        GitHub Repository
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                    {safeLive && (
                      <a
                        href={safeLive}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300 hover:underline"
                      >
                        Live Architecture
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
