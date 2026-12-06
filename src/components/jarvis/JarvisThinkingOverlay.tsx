'use client';

import React, { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { useOfficeStore } from '@/store/office-store';
import type { AppModuleType } from '@/types/documents';

const THINKING_PHRASES: Record<AppModuleType, string[]> = {
  ppt: [
    'Structuring storyline and slide flow...',
    'Choosing cohesive palette and typography...',
    'Composing layouts, visuals, and data charts...',
    'Polishing spacing and speaker notes...',
    'Streaming live edits onto your slide canvas...',
  ],
  word: [
    'Outlining clear document hierarchy...',
    'Drafting structured sections and paragraphs...',
    'Formatting lists, tables, and page margins...',
    'Applying live edits onto your document page...',
  ],
  excel: [
    'Designing workbook columns and headers...',
    'Building dynamic expressions...',
    'Configuring number formats and summaries...',
    'Updating cells and charts live on your grid...',
  ],
};

export function JarvisThinkingOverlay({ moduleType }: { moduleType: AppModuleType }) {
  const aiRunning = useOfficeStore((s) => s.aiRunning);
  const aiSteps = useOfficeStore((s) => s.aiSteps);

  const [elapsedMs, setElapsedMs] = useState(0);
  const [phraseIdx, setPhraseIdx] = useState(0);

  useEffect(() => {
    if (!aiRunning) {
      setElapsedMs(0);
      setPhraseIdx(0);
      return;
    }
    const start = Date.now();
    const timer = setInterval(() => {
      setElapsedMs(Date.now() - start);
    }, 100);
    const phraseTimer = setInterval(() => {
      setPhraseIdx((i) => i + 1);
    }, 1700);
    return () => {
      clearInterval(timer);
      clearInterval(phraseTimer);
    };
  }, [aiRunning]);

  if (!aiRunning) return null;

  const phrases = THINKING_PHRASES[moduleType];
  const runningStep = [...aiSteps].reverse().find((s) => s.status === 'running');
  const doneCount = aiSteps.filter((s) => s.status === 'done' && s.id !== 'plan').length;
  const activeLabel =
    doneCount > 0 && runningStep
      ? runningStep.label
      : phrases[phraseIdx % phrases.length];

  return (
    <>
      {/* Top animated neural progress shimmer */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-30 h-1 overflow-hidden bg-indigo-500/15">
        <div className="h-full w-1/3 animate-[shimmer_1.4s_ease-in-out_infinite] rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500" />
      </div>

      {/* Engaging live thinking HUD pill */}
      <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-30 w-[min(460px,92%)]">
        <div className="flex items-center gap-3 rounded-2xl border border-indigo-500/35 bg-card/95 px-4 py-2.5 shadow-xl shadow-indigo-500/15 backdrop-blur-md">
          <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white">
            <Sparkles className="h-4 w-4 animate-pulse" />
            <span className="absolute -inset-0.5 rounded-xl bg-indigo-500/30 animate-ping" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                Office AI is crafting
              </span>
              <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                {(elapsedMs / 1000).toFixed(1)}s
              </span>
            </div>
            <p className="truncate text-xs text-foreground mt-0.5">{activeLabel}</p>
          </div>

          {/* Animated equalizer bars */}
          <div className="flex items-end gap-0.5 h-4 shrink-0" aria-hidden="true">
            <span className="w-1 rounded-full bg-indigo-500 animate-[bounce_0.9s_infinite] h-2.5" />
            <span className="w-1 rounded-full bg-violet-500 animate-[bounce_0.9s_infinite_0.15s] h-4" />
            <span className="w-1 rounded-full bg-fuchsia-500 animate-[bounce_0.9s_infinite_0.3s] h-3" />
          </div>

          {doneCount > 0 && (
            <span className="shrink-0 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
              {doneCount} applied
            </span>
          )}
        </div>
      </div>
    </>
  );
}
