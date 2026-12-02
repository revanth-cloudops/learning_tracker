import React, { useState } from 'react';
import { ArrowRight, Check, Copy, Database, Layers, RefreshCw } from 'lucide-react';
import {
  AWS_BLUEPRINT_LAYERS,
  type BlueprintLayerId,
} from '../data/awsBlueprintData';
import type { StorageStatus } from '../lib/Devops_resume';

interface AwsBlueprintViewProps {
  storage: StorageStatus | null;
  onRefreshStorage: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export const AwsBlueprintView: React.FC<AwsBlueprintViewProps> = ({
  storage,
  onRefreshStorage,
  onNotify,
}) => {
  const [activeLayerId, setActiveLayerId] = useState<BlueprintLayerId>('terraform');
  const [selectedFileIndex, setSelectedFileIndex] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [checkingS3, setCheckingS3] = useState(false);

  const activeLayer =
    AWS_BLUEPRINT_LAYERS.find((l) => l.id === activeLayerId) || AWS_BLUEPRINT_LAYERS[0];
  const activeFile = activeLayer.files[selectedFileIndex] || activeLayer.files[0];

  function handleSelectLayer(id: BlueprintLayerId) {
    setActiveLayerId(id);
    setSelectedFileIndex(0);
  }

  async function handleCopyCode() {
    try {
      await navigator.clipboard.writeText(activeFile.code);
      setCopiedId(activeFile.id);
      onNotify(`Copied ${activeFile.filename}`);
      setTimeout(() => setCopiedId((curr) => (curr === activeFile.id ? null : curr)), 2000);
    } catch {
      onNotify('Clipboard unavailable in this browser context.');
    }
  }

  async function handleCheckS3() {
    setCheckingS3(true);
    try {
      await onRefreshStorage();
      onNotify('Checked Amazon S3 storage connectivity.');
    } finally {
      setCheckingS3(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            100% AWS Cloud Production Architecture · EKS · CodeBuild · ECR · S3 IRSA · Helm · ArgoCD
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            AWS EKS &amp; GitOps Delivery Blueprint
          </h1>
        </div>
        <button
          type="button"
          onClick={handleCheckS3}
          disabled={checkingS3}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${checkingS3 ? 'animate-spin' : ''}`} />
          Verify S3 Persistence
        </button>
      </div>

      {/* Live Amazon S3 Persistence Panel */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <Database className="h-4 w-4 text-blue-700 dark:text-blue-400 shrink-0" />
            <span>
              Amazon S3 Persistence Backend —{' '}
              <span
                className={
                  storage?.mode === 'aws-s3' && storage.connected
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-amber-700 dark:text-amber-400'
                }
              >
                {storage?.mode === 'aws-s3' && storage.connected
                  ? 'Amazon S3 Connected'
                  : 'Web Server Storage (S3 Ready)'}
              </span>
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            {storage?.message ||
              'Set AWS_S3_BUCKET and AWS_REGION in your server environment or attach the EKS IRSA role below to sync workspace_state.json and Devops_resume.json directly to Amazon S3.'}
          </p>
        </div>

        <div className="font-mono text-xs text-slate-600 dark:text-slate-300 shrink-0 space-y-0.5 text-left md:text-right">
          <div>
            Bucket: <span className="font-semibold">{storage?.bucket || 'env:AWS_S3_BUCKET'}</span>
          </div>
          <div>
            Objects: <span className="text-slate-500 dark:text-slate-400">workspace_state.json · Devops_resume.json</span>
          </div>
        </div>
      </section>

      {/* Interactive Clickable AWS Pipeline Topology Strip */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Layers className="h-4 w-4 text-blue-700 dark:text-blue-400" />
            Interactive Deployment Topology (Select any stage to inspect configs)
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {AWS_BLUEPRINT_LAYERS.map((layer, index) => {
            const selected = layer.id === activeLayerId;
            return (
              <div key={layer.id} className="flex items-stretch gap-2">
                <button
                  type="button"
                  onClick={() => handleSelectLayer(layer.id)}
                  className={`flex-1 text-left rounded-lg border p-3.5 transition-colors cursor-pointer ${
                    selected
                      ? 'border-blue-700 dark:border-blue-500 bg-blue-50/70 dark:bg-blue-950/40'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/50 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="font-mono text-xs font-semibold tabular-nums text-blue-700 dark:text-blue-400">
                    Stage {layer.step}
                  </div>
                  <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {layer.shortLabel}
                  </div>
                  <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-snug">
                    {layer.awsService}
                  </div>
                </button>
                {index < AWS_BLUEPRINT_LAYERS.length - 1 && (
                  <div className="hidden lg:flex items-center text-slate-300 dark:text-slate-700">
                    <ArrowRight className="h-4 w-4" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Active Layer Detail & Copyable Config Workspace */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 space-y-4">
          <div>
            <p className="font-mono text-xs text-blue-700 dark:text-blue-400">
              Stage {activeLayer.step} · {activeLayer.awsService}
            </p>
            <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-slate-100">
              {activeLayer.title}
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
              {activeLayer.description}
            </p>
          </div>

          <ul className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1 text-xs text-slate-600 dark:text-slate-300">
            {activeLayer.keyGuarantees.map((item, idx) => (
              <li
                key={idx}
                className="rounded-lg bg-slate-50 dark:bg-slate-900/70 px-3.5 py-2.5 leading-relaxed"
              >
                {item}
              </li>
            ))}
          </ul>
        </div>

        {/* Config File Tabs + Copy Action */}
        <div className="px-6 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {activeLayer.files.map((file, idx) => (
              <button
                key={file.id}
                type="button"
                onClick={() => setSelectedFileIndex(idx)}
                className={`px-3 py-1.5 rounded-md font-mono text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  idx === selectedFileIndex
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 font-medium'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                }`}
              >
                {file.filename}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleCopyCode}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedId === activeFile.id ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy Config
              </>
            )}
          </button>
        </div>

        <div className="px-6 py-2.5 border-b border-slate-100 dark:border-slate-800/80 text-xs text-slate-500 dark:text-slate-400">
          {activeFile.summary}
        </div>

        <div className="bg-slate-950 text-slate-100 p-6 overflow-x-auto">
          <pre className="font-mono text-xs leading-6">
            <code>{activeFile.code}</code>
          </pre>
        </div>
      </section>
    </div>
  );
};
