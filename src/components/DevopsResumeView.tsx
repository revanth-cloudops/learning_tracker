import React, { useMemo, useState } from 'react';
import {
  Bot,
  CloudUpload,
  Copy,
  Download,
  FileCode2,
  Loader2,
  Printer,
  RotateCcw,
  UserPen,
} from 'lucide-react';
import {
  compileDevopsResume,
  formatDevopsResumeMarkdown,
  serializeDevopsResumeJSON,
  type DevopsResumeTailoring,
  type ProfileData,
  type StorageStatus,
  type WorkspaceState,
} from '../lib/Devops_resume';

interface DevopsResumeViewProps {
  state: WorkspaceState;
  storage: StorageStatus | null;
  onUpdateResumeConfig: (patch: Partial<DevopsResumeTailoring>) => void;
  onUpdateProfile: (patch: Partial<ProfileData>) => void;
  onForceSync: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export const DevopsResumeView: React.FC<DevopsResumeViewProps> = ({
  state,
  storage,
  onUpdateResumeConfig,
  onUpdateProfile,
  onForceSync,
  onNotify,
}) => {
  const [jdInput, setJdInput] = useState(state.devopsResume.jobDescription);
  const [tailoring, setTailoring] = useState(false);
  const [tailorError, setTailorError] = useState<string | null>(null);
  const [showProfileEdit, setShowProfileEdit] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const compiled = useMemo(() => compileDevopsResume(state), [state]);

  function downloadFile(filename: string, content: string, mime: string) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function handleDownloadMarkdown() {
    const md = formatDevopsResumeMarkdown(state);
    downloadFile('Devops_resume.md', md, 'text/markdown;charset=utf-8');
    onNotify('Downloaded Devops_resume.md');
  }

  async function handleCopyMarkdown() {
    try {
      await navigator.clipboard.writeText(formatDevopsResumeMarkdown(state));
      onNotify('Copied Devops_resume Markdown to clipboard');
    } catch {
      onNotify('Clipboard access blocked—use Download .md instead.');
    }
  }

  function handleDownloadJson() {
    const json = serializeDevopsResumeJSON(state);
    downloadFile('Devops_resume.json', json, 'application/json;charset=utf-8');
    onNotify('Exported Devops_resume.json');
  }

  function handlePrintPdf() {
    window.print();
  }

  async function handleSyncClick() {
    setSyncing(true);
    try {
      await onForceSync();
    } finally {
      setSyncing(false);
    }
  }

  async function handleTailorWithAI() {
    setTailorError(null);
    if (jdInput.trim().length < 25) {
      setTailorError('Paste a full Job Description (at least 25 characters) to tailor Devops_resume.');
      return;
    }

    setTailoring(true);
    try {
      const res = await fetch('/api/ai/tailor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobDescription: jdInput.trim(),
          state,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Resume tailoring request failed.');
      }

      onUpdateResumeConfig({
        jobDescription: jdInput.trim(),
        targetRole: data.targetRole,
        tailoredSummary: data.tailoredSummary,
        matchedKeywords: data.matchedKeywords || [],
        missingKeywords: data.missingKeywords || [],
        prioritizedProjectIds: data.prioritizedProjectIds || [],
        projectBulletOverrides: data.projectBulletOverrides || {},
        atsRecommendations: data.atsRecommendations || [],
        lastTailoredAt: new Date().toISOString(),
      });
      onNotify('Devops_resume tailored to target Job Description.');
    } catch (err) {
      setTailorError(err instanceof Error ? err.message : 'Unable to tailor resume.');
    } finally {
      setTailoring(false);
    }
  }

  function handleResetTailoring() {
    setJdInput('');
    onUpdateResumeConfig({
      jobDescription: '',
      tailoredSummary: '',
      targetRole: state.profile.headline,
      matchedKeywords: [],
      missingKeywords: [],
      prioritizedProjectIds: [],
      projectBulletOverrides: {},
      atsRecommendations: [],
      lastTailoredAt: undefined,
    });
    onNotify('Reset Devops_resume to base profile.');
  }

  return (
    <div className="space-y-6">
      {/* Header & Export Toolbar (hidden when printing PDF) */}
      <div className="no-print flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Central Module: <span className="font-mono">Devops_resume</span> · Pulls Live from Skills &amp; Projects
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Devops_resume ATS Studio
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handlePrintPdf}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 px-4 py-2 text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            Print / Save PDF
          </button>
          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Devops_resume.md
          </button>
          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Copy className="h-3.5 w-3.5" />
            Copy MD
          </button>
          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileCode2 className="h-3.5 w-3.5" />
            JSON
          </button>
          <button
            type="button"
            disabled={syncing}
            onClick={handleSyncClick}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
          >
            {syncing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <CloudUpload className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400" />
            )}
            {storage?.mode === 'aws-s3' ? 'Sync to Amazon S3' : 'Save Snapshot'}
          </button>
        </div>
      </div>

      {/* Main Split Pane: Left Controls (no-print) + Right Live ATS Resume Sheet (print-only-sheet) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Controls */}
        <div className="no-print xl:col-span-5 space-y-5">
          {/* Job Description AI Tailoring Panel */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Target Job Description Tailor
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Re-ranks projects and sharpens ATS keywords using your real skills
                </p>
              </div>
              {state.devopsResume.lastTailoredAt && (
                <button
                  type="button"
                  onClick={handleResetTailoring}
                  className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
              )}
            </div>

            <textarea
              rows={7}
              value={jdInput}
              onChange={(e) => setJdInput(e.target.value)}
              placeholder="Paste a target AWS DevOps / Platform / SRE Job Description here (e.g., responsibilities, required EKS, Terraform, CodeBuild, Helm, ArgoCD, Prometheus experience)..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/40"
            />

            {tailorError && (
              <p className="text-xs text-red-600 dark:text-red-400">{tailorError}</p>
            )}

            <button
              type="button"
              disabled={tailoring}
              onClick={handleTailorWithAI}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white dark:text-slate-900 px-4 py-2.5 text-sm font-medium text-white transition-colors disabled:opacity-60 cursor-pointer"
            >
              {tailoring ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Bot className="h-4 w-4" />
              )}
              {tailoring ? 'Analyzing JD & Recompiling Devops_resume...' : 'Tailor Devops_resume with AI'}
            </button>

            {/* Keyword Alignment Analysis */}
            {(state.devopsResume.matchedKeywords.length > 0 ||
              state.devopsResume.missingKeywords.length > 0) && (
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3 text-xs">
                {state.devopsResume.matchedKeywords.length > 0 && (
                  <div>
                    <p className="font-semibold text-emerald-700 dark:text-emerald-400">
                      Matched ATS Keywords ({state.devopsResume.matchedKeywords.length})
                    </p>
                    <p className="mt-1 text-slate-600 dark:text-slate-300 leading-relaxed">
                      {state.devopsResume.matchedKeywords.join(' · ')}
                    </p>
                  </div>
                )}

                {state.devopsResume.missingKeywords.length > 0 && (
                  <div>
                    <p className="font-semibold text-amber-700 dark:text-amber-400">
                      Gap Keywords to Study Next ({state.devopsResume.missingKeywords.length})
                    </p>
                    <p className="mt-1 text-slate-600 dark:text-slate-300 leading-relaxed">
                      {state.devopsResume.missingKeywords.join(' · ')}
                    </p>
                  </div>
                )}

                {state.devopsResume.atsRecommendations.length > 0 && (
                  <div>
                    <p className="font-semibold text-slate-800 dark:text-slate-200">
                      ATS Recommendations
                    </p>
                    <ul className="mt-1 list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
                      {state.devopsResume.atsRecommendations.map((rec, i) => (
                        <li key={i}>{rec}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Compilation Options & Quick Profile Editor */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Compilation Controls
              </h2>
              <button
                type="button"
                onClick={() => setShowProfileEdit((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
              >
                <UserPen className="h-3.5 w-3.5" />
                {showProfileEdit ? 'Hide Profile Fields' : 'Edit Profile Header'}
              </button>
            </div>

            <div className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={state.devopsResume.includeStartedSkills}
                  onChange={(e) =>
                    onUpdateResumeConfig({ includeStartedSkills: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-slate-300 text-blue-700"
                />
                Include &ldquo;Started&rdquo; skills alongside &ldquo;Completed&rdquo; skills
              </label>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={state.devopsResume.includeSmallProjects}
                  onChange={(e) =>
                    onUpdateResumeConfig({ includeSmallProjects: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-slate-300 text-blue-700"
                />
                Include selected Small Projects in resume preview
              </label>
            </div>

            {showProfileEdit && (
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={state.profile.fullName}
                      onChange={(e) => onUpdateProfile({ fullName: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                      Target Role Headline
                    </label>
                    <input
                      type="text"
                      value={state.devopsResume.targetRole || state.profile.headline}
                      onChange={(e) => onUpdateResumeConfig({ targetRole: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                      Email
                    </label>
                    <input
                      type="email"
                      value={state.profile.email}
                      onChange={(e) => onUpdateProfile({ email: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                      Location
                    </label>
                    <input
                      type="text"
                      value={state.profile.location}
                      onChange={(e) => onUpdateProfile({ location: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                    Active Summary
                  </label>
                  <textarea
                    rows={3}
                    value={state.devopsResume.tailoredSummary || state.profile.summary}
                    onChange={(e) =>
                      onUpdateResumeConfig({ tailoredSummary: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Live Print-Ready ATS Resume Preview Sheet */}
        <div className="xl:col-span-7">
          <article className="print-only-sheet rounded-xl border border-slate-200 dark:border-slate-800 bg-white text-slate-900 p-8 sm:p-10 shadow-xs space-y-6">
            {tailoring ? (
              <div className="space-y-4 animate-pulse">
                <div className="h-7 w-1/2 bg-slate-200 rounded" />
                <div className="h-4 w-3/4 bg-slate-100 rounded" />
                <div className="h-20 w-full bg-slate-100 rounded mt-6" />
                <div className="h-32 w-full bg-slate-100 rounded" />
                <div className="h-40 w-full bg-slate-100 rounded" />
              </div>
            ) : (
              <>
                {/* ATS Header */}
                <header className="border-b border-slate-300 pb-4 space-y-1">
                  <h2 className="text-2xl font-bold tracking-tight text-slate-950">
                    {compiled.header.fullName}
                  </h2>
                  <p className="text-sm font-semibold text-blue-800">
                    {compiled.header.headline}
                  </p>
                  <p className="text-xs text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-1 pt-1">
                    <span>{compiled.header.location}</span>
                    <span aria-hidden="true">|</span>
                    <span>{compiled.header.email}</span>
                    {compiled.header.links.map((link) => (
                      <React.Fragment key={link.label}>
                        <span aria-hidden="true">|</span>
                        <a
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-slate-800 underline decoration-slate-300 hover:decoration-slate-700"
                        >
                          {link.label}
                        </a>
                      </React.Fragment>
                    ))}
                  </p>
                </header>

                {/* Summary */}
                <section className="space-y-1.5 print-break-inside-avoid">
                  <h3 className="text-xs font-bold tracking-wider uppercase text-slate-900 border-b border-slate-200 pb-1">
                    Professional Summary
                  </h3>
                  <p className="text-sm text-slate-700 leading-relaxed">{compiled.summary}</p>
                </section>

                {/* Technical Skills Matrix */}
                {compiled.skillGroups.length > 0 && (
                  <section className="space-y-2 print-break-inside-avoid">
                    <h3 className="text-xs font-bold tracking-wider uppercase text-slate-900 border-b border-slate-200 pb-1">
                      Technical Skills
                    </h3>
                    <div className="space-y-1 text-sm text-slate-700">
                      {compiled.skillGroups.map((group) => (
                        <p key={group.domain} className="leading-snug">
                          <span className="font-semibold text-slate-900">{group.domain}: </span>
                          <span>{group.items.join(', ')}</span>
                        </p>
                      ))}
                    </div>
                  </section>
                )}

                {/* Key DevOps & AWS Architecture Projects */}
                {compiled.projects.length > 0 && (
                  <section className="space-y-3">
                    <h3 className="text-xs font-bold tracking-wider uppercase text-slate-900 border-b border-slate-200 pb-1">
                      Selected DevOps &amp; Cloud Architecture Projects
                    </h3>
                    <div className="space-y-4">
                      {compiled.projects.map((proj) => (
                        <div key={proj.id} className="space-y-1 print-break-inside-avoid">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <h4 className="text-sm font-bold text-slate-900">{proj.title}</h4>
                            <span className="text-xs font-mono text-slate-500">
                              {proj.techStack.join(' · ')}
                            </span>
                          </div>
                          <ul className="list-disc pl-5 space-y-1 text-sm text-slate-700">
                            {proj.bullets.map((bullet, idx) => (
                              <li key={idx} className="leading-snug">
                                {bullet}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* Experience */}
                {compiled.experience.length > 0 && (
                  <section className="space-y-3">
                    <h3 className="text-xs font-bold tracking-wider uppercase text-slate-900 border-b border-slate-200 pb-1">
                      Experience
                    </h3>
                    <div className="space-y-4">
                      {compiled.experience.map((exp) => (
                        <div key={exp.id} className="space-y-1 print-break-inside-avoid">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <h4 className="text-sm font-bold text-slate-900">
                              {exp.role} — {exp.company}
                            </h4>
                            <span className="text-xs font-mono tabular-nums text-slate-500">
                              {exp.location} · {exp.period}
                            </span>
                          </div>
                          <ul className="list-disc pl-5 space-y-1 text-sm text-slate-700">
                            {exp.highlights.map((h, idx) => (
                              <li key={idx} className="leading-snug">
                                {h}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* Certifications */}
                {compiled.certifications.length > 0 && (
                  <section className="space-y-1.5 print-break-inside-avoid">
                    <h3 className="text-xs font-bold tracking-wider uppercase text-slate-900 border-b border-slate-200 pb-1">
                      Certifications
                    </h3>
                    <p className="text-sm text-slate-700">
                      {compiled.certifications.join(' · ')}
                    </p>
                  </section>
                )}
              </>
            )}
          </article>
        </div>
      </div>
    </div>
  );
};
