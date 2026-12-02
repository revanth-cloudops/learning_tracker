/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Bot,
  CloudCog,
  FileText,
  FolderGit2,
  LayoutDashboard,
  ListChecks,
  Menu,
  MessageSquareQuote,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import {
  INITIAL_WORKSPACE_STATE,
  type DailyGoal,
  type DevopsResumeTailoring,
  type InterviewItem,
  type ProfileData,
  type ProjectItem,
  type ResourceItem,
  type SkillItem,
  type StorageStatus,
  type WorkspaceState,
} from './lib/Devops_resume';
import { DashboardView } from './components/DashboardView';
import { SkillsMatrixView } from './components/SkillsMatrixView';
import { ProjectsView } from './components/ProjectsView';
import { InterviewPrepView } from './components/InterviewPrepView';
import { ResourceLibraryView } from './components/ResourceLibraryView';
import { DevopsResumeView } from './components/DevopsResumeView';
import { AwsBlueprintView } from './components/AwsBlueprintView';
import { AICopilotDrawer } from './components/AICopilotDrawer';

type NavTab =
  | 'dashboard'
  | 'skills'
  | 'projects'
  | 'interview'
  | 'resources'
  | 'resume'
  | 'blueprint';

const NAV_ITEMS: {
  id: NavTab;
  label: string;
  breadcrumb: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'dashboard', label: 'Dashboard', breadcrumb: 'Daily Learning Tracker', icon: LayoutDashboard },
  { id: 'skills', label: 'Skills Matrix', breadcrumb: 'DevOps Skills Matrix', icon: ListChecks },
  { id: 'projects', label: 'Projects', breadcrumb: 'Project Portfolios', icon: FolderGit2 },
  { id: 'interview', label: 'Interview Prep', breadcrumb: 'HR & Technical Prep', icon: MessageSquareQuote },
  { id: 'resources', label: 'Resources', breadcrumb: 'Resource Library', icon: BookOpen },
  { id: 'resume', label: 'Devops_resume', breadcrumb: 'Devops_resume Studio', icon: FileText },
  { id: 'blueprint', label: 'AWS Blueprint', breadcrumb: 'AWS EKS & GitOps Blueprint', icon: CloudCog },
];

const LOCAL_CACHE_KEY = 'devops-hub-workspace-v1';
const THEME_STORAGE_KEY = 'devops-hub-theme';
const AVATAR_IMAGE_URL = '/src/assets/images/avatar_devops_engineer_1796234103619.jpg';

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [copilotOpen, setCopilotOpen] = useState(false);
  const [copilotPrefill, setCopilotPrefill] = useState<string | undefined>(undefined);

  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document !== 'undefined') {
      return document.documentElement.classList.contains('dark');
    }
    return false;
  });

  const [workspace, setWorkspace] = useState<WorkspaceState>(() => {
    try {
      const cached = localStorage.getItem(LOCAL_CACHE_KEY);
      if (cached) return JSON.parse(cached) as WorkspaceState;
    } catch {
      // Ignore storage read errors
    }
    return INITIAL_WORKSPACE_STATE;
  });

  const [storageStatus, setStorageStatus] = useState<StorageStatus | null>(null);
  const [loadingRemote, setLoadingRemote] = useState(true);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const hasHydratedRef = useRef(false);

  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  // Apply Light / Dark Theme toggle cleanly on <html>
  const toggleTheme = useCallback(() => {
    setIsDark((prev) => {
      const next = !prev;
      if (next) {
        document.documentElement.classList.add('dark');
        localStorage.setItem(THEME_STORAGE_KEY, 'dark');
      } else {
        document.documentElement.classList.remove('dark');
        localStorage.setItem(THEME_STORAGE_KEY, 'light');
      }
      return next;
    });
  }, []);

  // Hydrate workspace state from Express backend (Amazon S3 or server file)
  useEffect(() => {
    let cancelled = false;
    async function hydrate() {
      try {
        const res = await fetch('/api/state');
        if (!res.ok) throw new Error('Unable to load workspace state');
        const data = (await res.json()) as {
          state: WorkspaceState;
          storage: StorageStatus;
        };
        if (!cancelled && data.state) {
          setWorkspace(data.state);
          setStorageStatus(data.storage);
          try {
            localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(data.state));
          } catch {
            // Ignore quota errors
          }
        }
      } catch {
        // Keep local cached state if backend is momentarily unreachable
      } finally {
        if (!cancelled) {
          hasHydratedRef.current = true;
          setLoadingRemote(false);
        }
      }
    }
    hydrate();
    return () => {
      cancelled = true;
    };
  }, []);

  const persistWorkspace = useCallback(async (nextState: WorkspaceState, showToast = false) => {
    try {
      localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(nextState));
    } catch {
      // Ignore storage quota issues
    }

    try {
      const res = await fetch('/api/state', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextState),
      });
      if (res.ok) {
        const data = (await res.json()) as { storage?: StorageStatus };
        if (data.storage) {
          setStorageStatus(data.storage);
          if (showToast) {
            notify(data.storage.message);
          }
        }
      }
    } catch {
      if (showToast) {
        notify('Saved locally; server sync will retry on next change.');
      }
    }
  }, [notify]);

  const commitWorkspace = useCallback(
    (updater: (prev: WorkspaceState) => WorkspaceState) => {
      setWorkspace((prev) => {
        const next = {
          ...updater(prev),
          updatedAt: new Date().toISOString(),
        };
        if (hasHydratedRef.current) {
          if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
          saveTimerRef.current = window.setTimeout(() => {
            void persistWorkspace(next, false);
          }, 450);
        }
        return next;
      });
    },
    [persistWorkspace]
  );

  const handleRefreshStorage = useCallback(async () => {
    try {
      const res = await fetch('/api/s3/status');
      if (res.ok) {
        const status = (await res.json()) as StorageStatus;
        setStorageStatus(status);
      }
    } catch {
      // Ignore network error
    }
  }, []);

  const handleForceSync = useCallback(async () => {
    await persistWorkspace(workspace, true);
  }, [persistWorkspace, workspace]);

  const openCopilot = useCallback((prefill?: string) => {
    setCopilotPrefill(prefill);
    setCopilotOpen(true);
  }, []);

  const handleUpdateGoals = useCallback(
    (dailyGoals: DailyGoal[]) => commitWorkspace((prev) => ({ ...prev, dailyGoals })),
    [commitWorkspace]
  );

  const handleUpdateSkills = useCallback(
    (skills: SkillItem[]) => commitWorkspace((prev) => ({ ...prev, skills })),
    [commitWorkspace]
  );

  const handleUpdateProjects = useCallback(
    (projects: ProjectItem[]) => commitWorkspace((prev) => ({ ...prev, projects })),
    [commitWorkspace]
  );

  const handleUpdateInterviews = useCallback(
    (interviewPrep: InterviewItem[]) => commitWorkspace((prev) => ({ ...prev, interviewPrep })),
    [commitWorkspace]
  );

  const handleUpdateResources = useCallback(
    (resources: ResourceItem[]) => commitWorkspace((prev) => ({ ...prev, resources })),
    [commitWorkspace]
  );

  const handleUpdateResumeConfig = useCallback(
    (patch: Partial<DevopsResumeTailoring>) =>
      commitWorkspace((prev) => ({
        ...prev,
        devopsResume: { ...prev.devopsResume, ...patch },
      })),
    [commitWorkspace]
  );

  const handleUpdateProfile = useCallback(
    (patch: Partial<ProfileData>) =>
      commitWorkspace((prev) => ({
        ...prev,
        profile: { ...prev.profile, ...patch },
      })),
    [commitWorkspace]
  );

  const handleApplyCopilotState = useCallback(
    (nextState: WorkspaceState) => {
      setWorkspace(nextState);
      void persistWorkspace(nextState, false);
    },
    [persistWorkspace]
  );

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];
  const initials = workspace.profile.fullName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900 dark:bg-[#0B1120] dark:text-slate-100">
      {/* Desktop Left Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col w-64 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A]">
        <div className="h-16 px-6 flex items-center border-b border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap cursor-pointer"
          >
            DevOps Command
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-1" aria-label="Workspace sections">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-blue-700/10 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Engineer Profile Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center gap-3">
            {!avatarFailed ? (
              <img
                src={AVATAR_IMAGE_URL}
                alt={workspace.profile.fullName}
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="h-9 w-9 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
              />
            ) : (
              <div className="h-9 w-9 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-xs font-semibold text-slate-700 dark:text-slate-200 shrink-0">
                {initials}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                {workspace.profile.fullName}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {storageStatus?.mode === 'aws-s3' && storageStatus.connected
                  ? 'Amazon S3 Synced'
                  : 'AWS S3 Ready'}
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-40 lg:hidden flex bg-slate-950/50">
          <aside className="w-64 bg-white dark:bg-[#0F172A] h-full flex flex-col border-r border-slate-200 dark:border-slate-800">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
              <span className="text-base font-bold text-slate-900 dark:text-slate-100">
                DevOps Command
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation"
                className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 p-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-blue-700/10 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
          <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Single-Row Top Header Contract (Breadcrumb Left · Theme + AI Copilot Right) */}
        <header className="no-print sticky top-0 z-30 h-16 px-4 sm:px-8 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-xs flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 -ml-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 dark:text-slate-500 hidden sm:inline whitespace-nowrap">
                Workspace
              </span>
              <span className="text-slate-300 dark:text-slate-700 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                {currentNav.breadcrumb}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{isDark ? 'Light' : 'Dark'}</span>
            </button>

            <button
              type="button"
              onClick={() => openCopilot()}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 px-3.5 py-2 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Bot className="h-3.5 w-3.5" />
              AI Copilot
            </button>
          </div>
        </header>

        {/* Active Workspace Viewport */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-8 py-8">
          {loadingRemote ? (
            <div className="space-y-4 animate-pulse">
              <div className="h-8 w-64 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-28 w-full bg-slate-200 dark:bg-slate-800 rounded-xl" />
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="h-64 bg-slate-200 dark:bg-slate-800 rounded-xl" />
                <div className="h-64 bg-slate-200 dark:bg-slate-800 rounded-xl" />
                <div className="h-64 bg-slate-200 dark:bg-slate-800 rounded-xl" />
              </div>
            </div>
          ) : (
            <>
              {activeTab === 'dashboard' && (
                <DashboardView
                  state={workspace}
                  onUpdateGoals={handleUpdateGoals}
                  onOpenCopilot={openCopilot}
                  onNavigate={(tab) => setActiveTab(tab as NavTab)}
                />
              )}
              {activeTab === 'skills' && (
                <SkillsMatrixView
                  skills={workspace.skills}
                  onUpdateSkills={handleUpdateSkills}
                />
              )}
              {activeTab === 'projects' && (
                <ProjectsView
                  projects={workspace.projects}
                  onUpdateProjects={handleUpdateProjects}
                />
              )}
              {activeTab === 'interview' && (
                <InterviewPrepView
                  items={workspace.interviewPrep}
                  onUpdateItems={handleUpdateInterviews}
                  onNotify={notify}
                />
              )}
              {activeTab === 'resources' && (
                <ResourceLibraryView
                  resources={workspace.resources}
                  onUpdateResources={handleUpdateResources}
                />
              )}
              {activeTab === 'resume' && (
                <DevopsResumeView
                  state={workspace}
                  storage={storageStatus}
                  onUpdateResumeConfig={handleUpdateResumeConfig}
                  onUpdateProfile={handleUpdateProfile}
                  onForceSync={handleForceSync}
                  onNotify={notify}
                />
              )}
              {activeTab === 'blueprint' && (
                <AwsBlueprintView
                  storage={storageStatus}
                  onRefreshStorage={handleRefreshStorage}
                  onNotify={notify}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Collapsible Embedded AI Copilot Drawer */}
      <AICopilotDrawer
        open={copilotOpen}
        prefill={copilotPrefill}
        state={workspace}
        onClose={() => setCopilotOpen(false)}
        onApplyState={handleApplyCopilotState}
        onNotify={notify}
      />

      {/* Non-blocking Confirmation Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-5 right-5 z-50 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-4 py-2.5 text-xs font-medium shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
