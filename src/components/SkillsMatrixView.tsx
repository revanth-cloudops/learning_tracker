import React, { useMemo, useState } from 'react';
import { ExternalLink, Plus, Search, Trash2, Edit3, X } from 'lucide-react';
import {
  SKILL_DOMAINS,
  createId,
  sanitizeExternalUrl,
  type SkillDomain,
  type SkillItem,
  type SkillStatus,
} from '../lib/Devops_resume';

interface SkillsMatrixViewProps {
  skills: SkillItem[];
  onUpdateSkills: (skills: SkillItem[]) => void;
}

const NEXT_STATUS: Record<SkillStatus, SkillStatus> = {
  Planned: 'Started',
  Started: 'Completed',
  Completed: 'Planned',
};

const STATUS_TEXT_CLASS: Record<SkillStatus, string> = {
  Completed: 'text-emerald-700 dark:text-emerald-400 font-medium',
  Started: 'text-amber-700 dark:text-amber-400 font-medium',
  Planned: 'text-slate-500 dark:text-slate-400 font-medium',
};

export const SkillsMatrixView: React.FC<SkillsMatrixViewProps> = ({
  skills,
  onUpdateSkills,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | SkillStatus>('All');
  const [domainFilter, setDomainFilter] = useState<'All' | SkillDomain>('All');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [domain, setDomain] = useState<SkillDomain>('AWS Cloud');
  const [status, setStatus] = useState<SkillStatus>('Planned');
  const [implementationUrl, setImplementationUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const counts = useMemo(() => {
    return {
      Completed: skills.filter((s) => s.status === 'Completed').length,
      Started: skills.filter((s) => s.status === 'Started').length,
      Planned: skills.filter((s) => s.status === 'Planned').length,
    };
  }, [skills]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return skills.filter((s) => {
      if (statusFilter !== 'All' && s.status !== statusFilter) return false;
      if (domainFilter !== 'All' && s.domain !== domainFilter) return false;
      if (q) {
        const hay = `${s.name} ${s.domain} ${s.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [skills, search, statusFilter, domainFilter]);

  function openNewForm() {
    setEditingId(null);
    setName('');
    setDomain('AWS Cloud');
    setStatus('Started');
    setImplementationUrl('');
    setNotes('');
    setError('');
    setShowForm(true);
  }

  function openEditForm(item: SkillItem) {
    setEditingId(item.id);
    setName(item.name);
    setDomain(item.domain);
    setStatus(item.status);
    setImplementationUrl(item.implementationUrl || '');
    setNotes(item.notes);
    setError('');
    setShowForm(true);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Skill name is required.');
      return;
    }

    let cleanUrl: string | undefined = undefined;
    if (implementationUrl.trim()) {
      const validated = sanitizeExternalUrl(implementationUrl);
      if (!validated) {
        setError('Implementation link must be a valid http:// or https:// URL.');
        return;
      }
      cleanUrl = validated;
    }

    const today = new Date().toISOString().slice(0, 10);
    if (editingId) {
      onUpdateSkills(
        skills.map((s) =>
          s.id === editingId
            ? {
                ...s,
                name: trimmedName,
                domain,
                status,
                implementationUrl: cleanUrl,
                notes: notes.trim(),
                updatedAt: today,
              }
            : s
        )
      );
    } else {
      const created: SkillItem = {
        id: createId('skill'),
        name: trimmedName,
        domain,
        status,
        implementationUrl: cleanUrl,
        notes: notes.trim(),
        updatedAt: today,
      };
      onUpdateSkills([created, ...skills]);
    }
    setShowForm(false);
    setEditingId(null);
  }

  function handleCycleStatus(id: string) {
    const today = new Date().toISOString().slice(0, 10);
    onUpdateSkills(
      skills.map((s) =>
        s.id === id ? { ...s, status: NEXT_STATUS[s.status], updatedAt: today } : s
      )
    );
  }

  function handleDelete(id: string) {
    onUpdateSkills(skills.filter((s) => s.id !== id));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Completed {counts.Completed} · Started {counts.Started} · Planned {counts.Planned}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            DevOps Skills Matrix
          </h1>
        </div>
        <button
          type="button"
          onClick={openNewForm}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 px-4 py-2 text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Add Skill
        </button>
      </div>

      {/* Add / Edit Form Panel */}
      {showForm && (
        <form
          onSubmit={handleSave}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {editingId ? 'Edit Skill Record' : 'Add DevOps Skill'}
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

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Skill Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., AWS EKS Pod Identity"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/40"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Domain
              </label>
              <select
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
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as SkillStatus)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/40"
              >
                <option value="Planned">Planned</option>
                <option value="Started">Started</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Implementation Link (GitHub Repo / Lab URL)
              </label>
              <input
                type="url"
                value={implementationUrl}
                onChange={(e) => setImplementationUrl(e.target.value)}
                placeholder="https://github.com/username/repo"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/40"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Technical Notes
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Key patterns implemented, benchmarks, or lab notes"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/40"
              />
            </div>
          </div>

          {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}

          <div className="flex items-center justify-end gap-2">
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
              {editingId ? 'Save Changes' : 'Create Skill'}
            </button>
          </div>
        </form>
      )}

      {/* Search & Filter Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter skills, AWS services, or notes..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/40"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-900 p-1 border border-slate-200 dark:border-slate-800">
            {(['All', 'Completed', 'Started', 'Planned'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === st
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <select
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value as 'All' | SkillDomain)}
            aria-label="Filter by domain"
            className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600/40"
          >
            <option value="All">All Domains</option>
            {SKILL_DOMAINS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* High-Density Skills Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              No DevOps skills match your current search or filter criteria.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatusFilter('All');
                setDomainFilter('All');
              }}
              className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4">Skill &amp; Technical Notes</th>
                  <th className="py-3 px-4 whitespace-nowrap">Domain</th>
                  <th className="py-3 px-4 whitespace-nowrap">Status (Click to Advance)</th>
                  <th className="py-3 px-4 whitespace-nowrap">Implementation</th>
                  <th className="py-3 px-4 whitespace-nowrap text-right">Updated</th>
                  <th className="py-3 px-4 whitespace-nowrap text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                {filtered.map((skill) => {
                  const safeUrl = sanitizeExternalUrl(skill.implementationUrl);
                  return (
                    <tr
                      key={skill.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3.5 px-4 max-w-md">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {skill.name}
                        </div>
                        {skill.notes && (
                          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                            {skill.notes}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {skill.domain}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleCycleStatus(skill.id)}
                          title="Click to cycle Planned -> Started -> Completed"
                          className={`text-xs hover:underline cursor-pointer ${STATUS_TEXT_CLASS[skill.status]}`}
                        >
                          {skill.status}
                        </button>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {safeUrl ? (
                          <a
                            href={safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
                          >
                            View Repo
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : (
                          <span className="text-xs text-slate-400 dark:text-slate-500">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {skill.updatedAt}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditForm(skill)}
                            aria-label={`Edit ${skill.name}`}
                            className="p-1 text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(skill.id)}
                            aria-label={`Delete ${skill.name}`}
                            className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
