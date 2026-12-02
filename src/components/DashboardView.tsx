import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bot,
  Check,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  SKILL_DOMAINS,
  createId,
  type DailyGoal,
  type GoalStatus,
  type SkillDomain,
  type WorkspaceState,
} from '../lib/Devops_resume';

interface DashboardViewProps {
  state: WorkspaceState;
  onUpdateGoals: (goals: DailyGoal[]) => void;
  onOpenCopilot: (prefill?: string) => void;
  onNavigate: (tab: string) => void;
}

const COLUMNS: {
  id: GoalStatus;
  title: string;
  subtitle: string;
  accentText: string;
  nextStatus?: GoalStatus;
  nextLabel?: string;
}[] = [
  {
    id: 'achieved',
    title: 'Achieved',
    subtitle: 'Verified learnings & completed milestones',
    accentText: 'text-emerald-700 dark:text-emerald-400',
  },
  {
    id: 'today',
    title: "Today's Plan",
    subtitle: 'Active focus items for this session',
    accentText: 'text-amber-700 dark:text-amber-400',
    nextStatus: 'achieved',
    nextLabel: 'Mark Achieved',
  },
  {
    id: 'next',
    title: 'Next Steps',
    subtitle: 'Queued topics & upcoming AWS labs',
    accentText: 'text-blue-700 dark:text-blue-400',
    nextStatus: 'today',
    nextLabel: 'Move to Today',
  },
];

export const DashboardView: React.FC<DashboardViewProps> = ({
  state,
  onUpdateGoals,
  onOpenCopilot,
  onNavigate,
}) => {
  const [title, setTitle] = useState('');
  const [status, setStatus] = useState<GoalStatus>('today');
  const [domain, setDomain] = useState<SkillDomain>('AWS Cloud');
  const [notes, setNotes] = useState('');
  const [domainFilter, setDomainFilter] = useState<'All' | SkillDomain>('All');
  const [formError, setFormError] = useState('');

  const metrics = useMemo(() => {
    const achievedCount = state.dailyGoals.filter((g) => g.status === 'achieved').length;
    const todayCount = state.dailyGoals.filter((g) => g.status === 'today').length;
    const nextCount = state.dailyGoals.filter((g) => g.status === 'next').length;
    const completedSkills = state.skills.filter((s) => s.status === 'Completed').length;
    const resumeProjects = state.projects.filter((p) => p.includeInResume).length;
    const completionPct =
      state.skills.length > 0 ? Math.round((completedSkills / state.skills.length) * 100) : 0;

    return {
      achievedCount,
      todayCount,
      nextCount,
      completedSkills,
      totalSkills: state.skills.length,
      completionPct,
      resumeProjects,
    };
  }, [state.dailyGoals, state.skills, state.projects]);

  const domainDistribution = useMemo(() => {
    return SKILL_DOMAINS.map((d) => {
      const domainSkills = state.skills.filter((s) => s.domain === d);
      const completed = domainSkills.filter((s) => s.status === 'Completed').length;
      const started = domainSkills.filter((s) => s.status === 'Started').length;
      return {
        domain: d,
        total: domainSkills.length,
        completed,
        started,
        pct: domainSkills.length > 0 ? Math.round((completed / domainSkills.length) * 100) : 0,
      };
    });
  }, [state.skills]);

  const filteredGoals = useMemo(() => {
    if (domainFilter === 'All') return state.dailyGoals;
    return state.dailyGoals.filter((g) => g.domain === domainFilter);
  }, [state.dailyGoals, domainFilter]);

  function handleAddGoal(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setFormError('Enter a goal or learning milestone before adding.');
      return;
    }
    setFormError('');
    const newGoal: DailyGoal = {
      id: createId('goal'),
      title: trimmed,
      status,
      domain,
      date: new Date().toISOString().slice(0, 10),
      notes: notes.trim() || undefined,
    };
    onUpdateGoals([newGoal, ...state.dailyGoals]);
    setTitle('');
    setNotes('');
  }

  function handleMoveGoal(id: string, targetStatus: GoalStatus) {
    onUpdateGoals(
      state.dailyGoals.map((g) =>
        g.id === id ? { ...g, status: targetStatus, date: new Date().toISOString().slice(0, 10) } : g
      )
    );
  }

  function handleDeleteGoal(id: string) {
    onUpdateGoals(state.dailyGoals.filter((g) => g.id !== id));
  }

  return (
    <div className="space-y-8">
      {/* Page Title & Primary Action */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Daily Learning &amp; Portfolio Overview · {state.profile.headline}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Engineering Command Dashboard
          </h1>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onOpenCopilot('Today I learned ')}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 px-4 py-2 text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Bot className="h-4 w-4" />
            Log Learning via AI
          </button>
          <button
            type="button"
            onClick={() => onNavigate('resume')}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Compile Devops_resume
          </button>
        </div>
      </div>

      {/* 4-Column Tabular KPI Strip (Flat single-elevation with clean dividers) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#111827] divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Goals Achieved</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {metrics.achievedCount}
            </span>
            <span className="text-xs text-emerald-700 dark:text-emerald-400">Logged milestones</span>
          </div>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Today&apos;s Focus</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {metrics.todayCount}
            </span>
            <span className="text-xs text-amber-700 dark:text-amber-400">
              {metrics.nextCount} queued next
            </span>
          </div>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Skills Mastered</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {metrics.completedSkills}/{metrics.totalSkills}
            </span>
            <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {metrics.completionPct}% complete
            </span>
          </div>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Devops_resume Projects
          </p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-3xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {metrics.resumeProjects}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              of {state.projects.length} linked
            </span>
          </div>
        </div>
      </div>

      {/* Quick Goal Composer + Domain Filter Bar */}
      <form
        onSubmit={handleAddGoal}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Add Daily Goal or Learning Entry
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Syncs automatically to your workspace store and feeds Devops_resume context
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5">
            <label htmlFor="goal-title" className="sr-only">
              Goal or learning summary
            </label>
            <input
              id="goal-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Built Terraform module for EKS IRSA and tested S3 writes"
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/40"
            />
          </div>
          <div className="md:col-span-2">
            <label htmlFor="goal-status" className="sr-only">
              Column
            </label>
            <select
              id="goal-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as GoalStatus)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/40"
            >
              <option value="achieved">Achieved</option>
              <option value="today">Today&apos;s Plan</option>
              <option value="next">Next Steps</option>
            </select>
          </div>
          <div className="md:col-span-3">
            <label htmlFor="goal-domain" className="sr-only">
              Domain
            </label>
            <select
              id="goal-domain"
              value={domain}
              onChange={(e) => setDomain(e.target.value as SkillDomain)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/40"
            >
              {SKILL_DOMAINS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white dark:text-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Add Entry
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional implementation notes, commands, or takeaways..."
            className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-1.5 text-xs text-slate-700 dark:text-slate-300 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/40"
          />
          {formError && <p className="text-xs text-red-600 dark:text-red-400">{formError}</p>}
        </div>
      </form>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-900 p-1 border border-slate-200 dark:border-slate-800">
          {(['All', ...SKILL_DOMAINS] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDomainFilter(d)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                domainFilter === d
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {d}
            </button>
          ))}
        </div>
        <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
          Showing {filteredGoals.length} of {state.dailyGoals.length} goals
        </span>
      </div>

      {/* 3-Column Daily Learning Board */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {COLUMNS.map((col) => {
          const items = filteredGoals.filter((g) => g.status === col.id);
          return (
            <section
              key={col.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                <div>
                  <h3 className={`text-sm font-semibold ${col.accentText}`}>{col.title}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {col.subtitle}
                  </p>
                </div>
                <span className="font-mono text-sm font-semibold tabular-nums text-slate-700 dark:text-slate-300">
                  {items.length}
                </span>
              </div>

              {items.length === 0 ? (
                <div className="p-6 text-center">
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    No entries in {col.title.toLowerCase()} for this filter.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {items.map((item) => (
                    <li
                      key={item.id}
                      className="p-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 leading-snug">
                          {item.title}
                        </p>
                        <button
                          type="button"
                          onClick={() => handleDeleteGoal(item.id)}
                          aria-label={`Delete ${item.title}`}
                          className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition-colors shrink-0 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {item.notes && (
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                          {item.notes}
                        </p>
                      )}

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                          <span className="truncate">{item.domain}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums shrink-0">{item.date}</span>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {col.nextStatus && (
                            <button
                              type="button"
                              onClick={() => handleMoveGoal(item.id, col.nextStatus!)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap cursor-pointer"
                            >
                              {col.nextStatus === 'achieved' ? (
                                <Check className="h-3.5 w-3.5" />
                              ) : (
                                <ArrowRight className="h-3.5 w-3.5" />
                              )}
                              {col.nextLabel}
                            </button>
                          )}
                          {col.id === 'achieved' && (
                            <button
                              type="button"
                              onClick={() => handleMoveGoal(item.id, 'today')}
                              className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 whitespace-nowrap cursor-pointer"
                            >
                              <RotateCcw className="h-3 w-3" />
                              Reopen
                            </button>
                          )}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>

      {/* Domain Mastery Progress Breakdown */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              AWS &amp; DevOps Domain Mastery
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Calculated live from your Skills Matrix statuses
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('skills')}
            className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline self-start sm:self-auto cursor-pointer"
          >
            Manage Skills Matrix
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-5">
          {domainDistribution.map((row) => (
            <div key={row.domain} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-800 dark:text-slate-200">{row.domain}</span>
                <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {row.completed}/{row.total} completed · {row.pct}%
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-blue-700 dark:bg-blue-500 transition-all duration-300"
                  style={{ width: `${row.pct}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
