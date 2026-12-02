import React, { useEffect, useRef, useState } from 'react';
import { Bot, CheckCircle2, Loader2, Send, X } from 'lucide-react';
import {
  applyAIActionsToState,
  type AIActionMutation,
  type WorkspaceState,
} from '../lib/Devops_resume';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  appliedUpdates?: string[];
  error?: boolean;
}

interface AICopilotDrawerProps {
  open: boolean;
  prefill?: string;
  state: WorkspaceState;
  onClose: () => void;
  onApplyState: (nextState: WorkspaceState) => void;
  onNotify: (msg: string) => void;
}

const QUICK_PROMPTS = [
  'Today I learned setting up EKS OIDC IRSA for private Amazon S3 access',
  'Mark Karpenter Autoscaling on EKS as Completed in my Skills Matrix',
  'Update my Devops_resume summary to target Senior AWS EKS & GitOps roles',
];

export const AICopilotDrawer: React.FC<AICopilotDrawerProps> = ({
  open,
  prefill,
  state,
  onClose,
  onApplyState,
  onNotify,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Tell me what you learned today, what skill you progressed, or how you want to refine your Devops_resume. I will update your Dashboard, Skills Matrix, and resume automatically.',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (open && prefill) {
      setInput(prefill);
      setTimeout(() => inputRef.current?.focus(), 60);
    } else if (open) {
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [open, prefill]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, sending]);

  async function sendMessage(textOverride?: string) {
    const trimmed = (textOverride ?? input).trim();
    if (!trimmed || sending) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: trimmed,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setSending(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: nextMessages.slice(-8).map((m) => ({
            role: m.role,
            content: m.content,
          })),
          state,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'AI Copilot request failed.');
      }

      const actions: AIActionMutation[] = Array.isArray(data.actions) ? data.actions : [];
      let appliedUpdates: string[] = [];

      if (actions.length > 0) {
        const result = applyAIActionsToState(state, actions);
        appliedUpdates = result.appliedSummaries;
        onApplyState(result.nextState);
        if (appliedUpdates.length > 0) {
          onNotify(`AI Copilot applied ${appliedUpdates.length} workspace update(s).`);
        }
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          content: data.reply || 'Workspace updated.',
          appliedUpdates,
        },
      ]);
    } catch (err) {
      const errorText = err instanceof Error ? err.message : 'Unable to reach AI Copilot.';
      setMessages((prev) => [
        ...prev,
        {
          id: `e_${Date.now()}`,
          role: 'assistant',
          content: errorText,
          error: true,
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  if (!open) return null;

  return (
    <div className="no-print fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-[1px]">
      <aside
        aria-label="AI Learning and Resume Copilot"
        className="w-full max-w-md h-full bg-white dark:bg-[#111827] border-l border-slate-200 dark:border-slate-800 flex flex-col shadow-xl"
      >
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-blue-700/10 dark:bg-blue-500/15 flex items-center justify-center text-blue-700 dark:text-blue-400">
              <Bot className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                DevOps AI Copilot
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Updates Dashboard, Skills &amp; Devops_resume
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI Copilot"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Message List */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${
                msg.role === 'user' ? 'items-end' : 'items-start'
              }`}
            >
              <div
                className={`max-w-[90%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-blue-700 text-white'
                    : msg.error
                    ? 'border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300'
                    : 'border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200'
                }`}
              >
                <p className="whitespace-pre-line">{msg.content}</p>

                {msg.appliedUpdates && msg.appliedUpdates.length > 0 && (
                  <div className="mt-3 pt-2.5 border-t border-slate-200 dark:border-slate-800 space-y-1">
                    <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      Applied Workspace Updates
                    </p>
                    {msg.appliedUpdates.map((u, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-1.5 text-xs text-slate-700 dark:text-slate-300"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        <span>{u}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}

          {sending && (
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Processing update &amp; syncing Devops_resume...
            </div>
          )}
        </div>

        {/* Suggested Quick Actions */}
        <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800/80 space-y-2">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Quick Check-In Examples
          </p>
          <div className="flex flex-col gap-1.5">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={sending}
                onClick={() => sendMessage(q)}
                className="text-left text-xs text-slate-700 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 rounded-md px-2.5 py-1.5 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors truncate cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {/* Input Composer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50">
          <div className="flex items-end gap-2">
            <textarea
              ref={inputRef}
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder='e.g., "Today I learned ArgoCD sync waves and Helm hooks"'
              className="flex-1 resize-none rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/40"
            />
            <button
              type="button"
              disabled={sending || !input.trim()}
              onClick={() => sendMessage()}
              aria-label="Send message"
              className="inline-flex items-center justify-center rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 disabled:opacity-50 p-2.5 text-white transition-colors shrink-0 cursor-pointer"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
};
