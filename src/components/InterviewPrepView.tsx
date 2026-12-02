import React, { useMemo, useState } from 'react';
import { Bot, ChevronDown, ChevronUp, Loader2, Plus, Trash2, X } from 'lucide-react';
import {
  createId,
  type InterviewCategory,
  type InterviewItem,
  type InterviewReadiness,
} from '../lib/Devops_resume';

interface InterviewPrepViewProps {
  items: InterviewItem[];
  onUpdateItems: (items: InterviewItem[]) => void;
  onNotify: (msg: string) => void;
}

const NEXT_READINESS: Record<InterviewReadiness, InterviewReadiness> = {
  Reviewing: 'Practiced',
  Practiced: 'Interview Ready',
  'Interview Ready': 'Reviewing',
};

const READINESS_TEXT: Record<InterviewReadiness, string> = {
  'Interview Ready': 'text-emerald-700 dark:text-emerald-400 font-medium',
  Practiced: 'text-amber-700 dark:text-amber-400 font-medium',
  Reviewing: 'text-slate-500 dark:text-slate-400 font-medium',
};

export const InterviewPrepView: React.FC<InterviewPrepViewProps> = ({
  items,
  onUpdateItems,
  onNotify,
}) => {
  const [category, setCategory] = useState<InterviewCategory>('behavioral');
  const [expandedId, setExpandedId] = useState<string | null>(items[0]?.id ?? null);
  const [critiquingId, setCritiquingId] = useState<string | null>(null);
  const [critiqueError, setCritiqueError] = useState<string | null>(null);

  const [showAdd, setShowAdd] = useState(false);
  const [newQuestion, setNewQuestion] = useState('');
  const [newFocus, setNewFocus] = useState('');
  const [newNotes, setNewNotes] = useState('');

  const counts = useMemo(
    () => ({
      behavioral: items.filter((i) => i.category === 'behavioral').length,
      architectural: items.filter((i) => i.category === 'architectural').length,
      ready: items.filter((i) => i.readiness === 'Interview Ready').length,
    }),
    [items]
  );

  const filtered = useMemo(
    () => items.filter((i) => i.category === category),
    [items, category]
  );

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!newQuestion.trim()) return;
    const created: InterviewItem = {
      id: createId('int'),
      category,
      question: newQuestion.trim(),
      focusArea: newFocus.trim() || (category === 'behavioral' ? 'Leadership & Ownership' : 'AWS System Design'),
      readiness: 'Reviewing',
      notes: newNotes.trim(),
      starBreakdown:
        category === 'behavioral'
          ? { situation: '', task: '', action: '', result: '' }
          : undefined,
    };
    onUpdateItems([created, ...items]);
    setExpandedId(created.id);
    setNewQuestion('');
    setNewFocus('');
    setNewNotes('');
    setShowAdd(false);
  }

  function updateField(id: string, patch: Partial<InterviewItem>) {
    onUpdateItems(items.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }

  function updateStarField(
    id: string,
    key: 'situation' | 'task' | 'action' | 'result',
    value: string
  ) {
    onUpdateItems(
      items.map((item) => {
        if (item.id !== id) return item;
        const current = item.starBreakdown || {
          situation: '',
          task: '',
          action: '',
          result: '',
        };
        return {
          ...item,
          starBreakdown: { ...current, [key]: value },
        };
      })
    );
  }

  function handleDelete(id: string) {
    onUpdateItems(items.filter((i) => i.id !== id));
    if (expandedId === id) setExpandedId(null);
  }

  async function handleRequestCritique(item: InterviewItem) {
    setCritiqueError(null);
    const composedAnswer =
      item.category === 'behavioral' && item.starBreakdown
        ? [
            `Situation: ${item.starBreakdown.situation}`,
            `Task: ${item.starBreakdown.task}`,
            `Action: ${item.starBreakdown.action}`,
            `Result: ${item.starBreakdown.result}`,
            item.notes ? `Additional Notes: ${item.notes}` : '',
          ]
            .filter(Boolean)
            .join('\n')
        : item.notes;

    if (composedAnswer.trim().length < 25) {
      setCritiqueError('Write a fuller draft response before running an AI interview critique.');
      return;
    }

    setCritiquingId(item.id);
    try {
      const res = await fetch('/api/ai/interview-critique', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: item.question,
          category: item.category,
          answer: composedAnswer,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate AI critique.');
      }
      updateField(item.id, { aiFeedback: data.feedback });
      onNotify('AI interviewer feedback saved to question.');
    } catch (err) {
      setCritiqueError(err instanceof Error ? err.message : 'Unable to reach AI interviewer.');
    } finally {
      setCritiquingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Interview Ready {counts.ready}/{items.length} · STAR Stories &amp; AWS Design Drills
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            HR &amp; Technical Interview Prep
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 px-4 py-2 text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Add Question
        </button>
      </div>

      {/* Category Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-900 p-1 border border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setCategory('behavioral')}
            className={`px-4 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              category === 'behavioral'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Behavioral · STAR ({counts.behavioral})
          </button>
          <button
            type="button"
            onClick={() => setCategory('architectural')}
            className={`px-4 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              category === 'architectural'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Architectural Discussions ({counts.architectural})
          </button>
        </div>

        <span className="text-xs text-slate-500 dark:text-slate-400">
          Click any readiness label to advance Reviewing -&gt; Practiced -&gt; Interview Ready
        </span>
      </div>

      {critiqueError && (
        <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-xs text-red-700 dark:text-red-300">
          {critiqueError}
        </div>
      )}

      {/* Add Question Form */}
      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Add {category === 'behavioral' ? 'Behavioral (STAR)' : 'Architectural Discussion'} Prompt
            </h2>
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Interview Prompt
              </label>
              <input
                type="text"
                value={newQuestion}
                onChange={(e) => setNewQuestion(e.target.value)}
                placeholder="e.g., How do you handle zero-downtime EKS Kubernetes version upgrades?"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/40"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Focus Area
              </label>
              <input
                type="text"
                value={newFocus}
                onChange={(e) => setNewFocus(e.target.value)}
                placeholder="e.g., EKS Upgrades & PDBs"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/40"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Initial Talking Points
            </label>
            <textarea
              rows={2}
              value={newNotes}
              onChange={(e) => setNewNotes(e.target.value)}
              placeholder="Outline key metrics, AWS services, or architectural trade-offs..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/40"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-slate-900 dark:bg-slate-100 dark:text-slate-900 px-4 py-2 text-sm font-medium text-white cursor-pointer"
            >
              Add Question
            </button>
          </div>
        </form>
      )}

      {/* Expandable Interview Prep Cards */}
      <div className="space-y-4">
        {filtered.map((item) => {
          const isOpen = expandedId === item.id;
          const isLoading = critiquingId === item.id;

          return (
            <section
              key={item.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden"
            >
              <div className="p-5 flex items-start justify-between gap-4">
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : item.id)}
                  className="text-left flex-1 space-y-1 cursor-pointer"
                >
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                    {item.question}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    <span>{item.focusArea}</span>
                    <span className="mx-2" aria-hidden="true">·</span>
                    <span className={READINESS_TEXT[item.readiness]}>{item.readiness}</span>
                  </p>
                </button>

                <div className="flex items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      updateField(item.id, { readiness: NEXT_READINESS[item.readiness] })
                    }
                    className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap cursor-pointer"
                  >
                    Cycle Status
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    aria-label="Delete interview prompt"
                    className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpandedId(isOpen ? null : item.id)}
                    aria-label={isOpen ? 'Collapse details' : 'Expand details'}
                    className="p-1 text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                  >
                    {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {isOpen && (
                <div className="px-5 pb-5 pt-4 border-t border-slate-100 dark:border-slate-800/80 space-y-4">
                  {item.category === 'behavioral' && item.starBreakdown && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {(['situation', 'task', 'action', 'result'] as const).map((field) => (
                        <div key={field}>
                          <label className="block text-xs font-semibold capitalize text-slate-700 dark:text-slate-300 mb-1">
                            {field}
                          </label>
                          <textarea
                            rows={3}
                            value={item.starBreakdown?.[field] || ''}
                            onChange={(e) => updateStarField(item.id, field, e.target.value)}
                            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-600/40"
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {item.category === 'behavioral'
                        ? 'Delivery Notes & Key Metrics'
                        : 'Architectural Whiteboard Outline & Trade-Offs'}
                    </label>
                    <textarea
                      rows={item.category === 'architectural' ? 6 : 2}
                      value={item.notes}
                      onChange={(e) => updateField(item.id, { notes: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-600/40"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      Edits save automatically to your workspace store
                    </span>
                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={() => handleRequestCritique(item)}
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
                    >
                      {isLoading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Bot className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400" />
                      )}
                      {isLoading ? 'Reviewing Answer...' : 'Get AI Interview Critique'}
                    </button>
                  </div>

                  {item.aiFeedback && (
                    <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80 space-y-1.5">
                      <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                        Principal Interviewer AI Feedback
                      </p>
                      <div className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                        {item.aiFeedback}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
};
