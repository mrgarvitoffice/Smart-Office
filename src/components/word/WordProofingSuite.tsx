'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { Editor } from '@tiptap/react';
import type { EditorView } from '@tiptap/pm/view';
import {
  Check,
  CheckCheck,
  RefreshCw,
  Sparkles,
  SpellCheck2,
  Wand2,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  findAutoCorrectReplacement,
  findLocalGrammarIssues,
  type GrammarIssue,
} from '@/lib/word/proofing';

export {
  findAutoCorrectReplacement,
  findLocalGrammarIssues,
  type GrammarIssue,
} from '@/lib/word/proofing';

/**
 * Replaces an exact substring inside TipTap's ProseMirror textblocks while preserving surrounding marks & blocks.
 */
export function applyProseMirrorTextReplacement(
  editor: Editor | null,
  original: string,
  replacement: string
): boolean {
  if (!editor || !original) return false;
  const { state, view } = editor;

  let matchRange: { from: number; to: number } | null = null;

  state.doc.descendants((node, pos) => {
    if (matchRange) return false;
    if (!node.isTextblock) return true;

    let blockText = '';
    const posMap: number[] = [];

    node.descendants((child, relPos) => {
      const absStart = pos + 1 + relPos;
      if (child.isText && child.text) {
        for (let i = 0; i < child.text.length; i++) {
          blockText += child.text[i];
          posMap.push(absStart + i);
        }
      } else if (child.isInline && child.isLeaf) {
        blockText += '\ufffc';
        posMap.push(absStart);
      }
      return false;
    });

    const foundIdx = blockText.indexOf(original);
    if (foundIdx !== -1 && foundIdx + original.length - 1 < posMap.length) {
      const from = posMap[foundIdx];
      const to = posMap[foundIdx + original.length - 1] + 1;
      matchRange = { from, to };
      return false;
    }

    return false;
  });

  if (!matchRange) return false;
  const { from, to } = matchRange;
  view.dispatch(state.tr.insertText(replacement, from, to));
  return true;
}

function mergeGrammarIssues(
  aiIssues: GrammarIssue[],
  localIssues: GrammarIssue[],
  dismissed: Set<string>
): GrammarIssue[] {
  const result: GrammarIssue[] = [];
  const seenOrig = new Set<string>();

  for (const issue of aiIssues) {
    const key = `${issue.original}=>${issue.replacement}`;
    if (dismissed.has(key) || seenOrig.has(issue.original)) continue;
    seenOrig.add(issue.original);
    result.push(issue);
  }

  for (const loc of localIssues) {
    const key = `${loc.original}=>${loc.replacement}`;
    if (dismissed.has(key) || seenOrig.has(loc.original)) continue;
    const coveredByAi = aiIssues.some(
      (ai) => ai.original.includes(loc.original) || loc.original.includes(ai.original)
    );
    if (coveredByAi) continue;
    seenOrig.add(loc.original);
    result.push(loc);
  }

  return result;
}

export function useWordProofingController() {
  const editorRef = useRef<Editor | null>(null);

  const [autoCorrectEnabled, setAutoCorrectEnabled] = useState(true);
  const [grammarCheckEnabled, setGrammarCheckEnabled] = useState(true);
  const [aiSuggestEnabled, setAiSuggestEnabled] = useState(true);
  const [spaceAcceptsSuggestion, setSpaceAcceptsSuggestion] = useState(true);

  const [showGrammarPanel, setShowGrammarPanel] = useState(false);
  const [grammarScanning, setGrammarScanning] = useState(false);
  const [issues, setIssues] = useState<GrammarIssue[]>([]);
  const [inlineSuggestion, setInlineSuggestion] = useState('');
  const [aiSuggestLoading, setAiSuggestLoading] = useState(false);
  const [autoCorrectNotice, setAutoCorrectNotice] = useState<string | null>(null);

  const dismissedKeysRef = useRef<Set<string>>(new Set());
  const suggestTimerRef = useRef<number | null>(null);
  const localGrammarTimerRef = useRef<number | null>(null);
  const noticeTimerRef = useRef<number | null>(null);
  const suggestAbortRef = useRef<AbortController | null>(null);
  const skipNextSuggestRef = useRef(false);

  const stateRef = useRef({
    autoCorrectEnabled,
    grammarCheckEnabled,
    aiSuggestEnabled,
    spaceAcceptsSuggestion,
    inlineSuggestion,
  });
  stateRef.current = {
    autoCorrectEnabled,
    grammarCheckEnabled,
    aiSuggestEnabled,
    spaceAcceptsSuggestion,
    inlineSuggestion,
  };

  useEffect(() => {
    return () => {
      if (suggestTimerRef.current) window.clearTimeout(suggestTimerRef.current);
      if (localGrammarTimerRef.current) window.clearTimeout(localGrammarTimerRef.current);
      if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
      suggestAbortRef.current?.abort();
    };
  }, []);

  const flashNotice = useCallback((msg: string) => {
    setAutoCorrectNotice(msg);
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => {
      setAutoCorrectNotice(null);
    }, 2600);
  }, []);

  const refreshLocalGrammar = useCallback((ed: Editor | null) => {
    if (!ed || !stateRef.current.grammarCheckEnabled) return;
    const text = ed.getText({ blockSeparator: '\n' });
    const local = findLocalGrammarIssues(text);
    setIssues((prev) => {
      const stillValidAi = prev.filter(
        (item) => item.id.startsWith('ai_') && text.includes(item.original)
      );
      return mergeGrammarIssues(stillValidAi, local, dismissedKeysRef.current);
    });
  }, []);

  const acceptInlineSuggestion = useCallback(() => {
    const ed = editorRef.current;
    const sug = stateRef.current.inlineSuggestion;
    if (!ed || !sug) return false;

    const { $from, from, to } = ed.state.selection;
    const textBefore = $from.parent.textBetween(0, $from.parentOffset, undefined, '\ufffc');
    const needsLeadingSpace =
      textBefore.length > 0 && !/\s$/.test(textBefore) && !/^[.,!?;:]/.test(sug);
    const insertStr = `${needsLeadingSpace ? ' ' : ''}${sug} `;

    skipNextSuggestRef.current = true;
    setInlineSuggestion('');
    ed.view.dispatch(ed.state.tr.insertText(insertStr, from, to));
    ed.commands.focus();
    return true;
  }, []);

  const dismissInlineSuggestion = useCallback(() => {
    suggestAbortRef.current?.abort();
    setInlineSuggestion('');
    setAiSuggestLoading(false);
  }, []);

  const handleKeyDown = useCallback(
    (view: EditorView, event: KeyboardEvent): boolean => {
      if (event.ctrlKey || event.metaKey || event.altKey) return false;
      const st = stateRef.current;
      const { from, to, empty, $from } = view.state.selection;

      if (st.inlineSuggestion && st.aiSuggestEnabled) {
        if (event.key === 'Escape') {
          event.preventDefault();
          setInlineSuggestion('');
          return true;
        }
        if (event.key === 'Tab' || (st.spaceAcceptsSuggestion && event.key === ' ')) {
          const textBefore = $from.parent.textBetween(0, $from.parentOffset, undefined, '\ufffc');
          const needsLeadingSpace =
            textBefore.length > 0 &&
            !/\s$/.test(textBefore) &&
            !/^[.,!?;:]/.test(st.inlineSuggestion);
          const insertStr = `${needsLeadingSpace ? ' ' : ''}${st.inlineSuggestion} `;
          event.preventDefault();
          skipNextSuggestRef.current = true;
          setInlineSuggestion('');
          view.dispatch(view.state.tr.insertText(insertStr, from, to));
          return true;
        }
      }

      if (empty && st.autoCorrectEnabled && (event.key === ' ' || event.key === 'Enter')) {
        const textBefore = $from.parent.textBetween(0, $from.parentOffset, undefined, '\ufffc');
        const match = findAutoCorrectReplacement(textBefore);
        if (match) {
          const wordStart = from - match.wrong.length;
          if (wordStart >= 0) {
            if (event.key === ' ') {
              event.preventDefault();
              setInlineSuggestion('');
              view.dispatch(view.state.tr.insertText(`${match.corrected} `, wordStart, from));
              flashNotice(`Auto-corrected "${match.wrong}" -> "${match.corrected}"`);
              return true;
            }
            view.dispatch(view.state.tr.insertText(match.corrected, wordStart, from));
            flashNotice(`Auto-corrected "${match.wrong}" -> "${match.corrected}"`);
            return false;
          }
        }
      }

      if (
        st.inlineSuggestion &&
        (event.key.length === 1 || event.key === 'Backspace' || event.key === 'Delete' || event.key === 'Enter')
      ) {
        setInlineSuggestion('');
      }

      return false;
    },
    [flashNotice]
  );

  const handleEditorCreate = useCallback(
    (ed: Editor) => {
      editorRef.current = ed;
      refreshLocalGrammar(ed);
    },
    [refreshLocalGrammar]
  );

  const handleEditorUpdate = useCallback(
    (ed: Editor) => {
      editorRef.current = ed;
      const text = ed.getText({ blockSeparator: '\n' });

      if (localGrammarTimerRef.current) window.clearTimeout(localGrammarTimerRef.current);
      if (stateRef.current.grammarCheckEnabled) {
        localGrammarTimerRef.current = window.setTimeout(() => {
          refreshLocalGrammar(ed);
        }, 320);
      }

      if (suggestTimerRef.current) window.clearTimeout(suggestTimerRef.current);
      suggestAbortRef.current?.abort();

      if (!stateRef.current.aiSuggestEnabled) {
        setInlineSuggestion('');
        setAiSuggestLoading(false);
        return;
      }

      if (skipNextSuggestRef.current) {
        skipNextSuggestRef.current = false;
        return;
      }

      const { empty, $from } = ed.state.selection;
      if (!empty) return;
      const blockBefore = $from.parent.textBetween(0, $from.parentOffset, undefined, '\ufffc');
      const snippet = blockBefore.trim().length >= 8 ? blockBefore : text.slice(-360);
      if (snippet.trim().length < 8) {
        setInlineSuggestion('');
        return;
      }

      suggestTimerRef.current = window.setTimeout(async () => {
        if (!stateRef.current.aiSuggestEnabled) return;
        const controller = new AbortController();
        suggestAbortRef.current = controller;
        setAiSuggestLoading(true);
        try {
          const res = await fetch('/api/grammar', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ mode: 'complete', context: snippet }),
            signal: controller.signal,
          });
          if (!res.ok) return;
          const data = (await res.json()) as { suggestion?: string };
          if (!controller.signal.aborted && stateRef.current.aiSuggestEnabled && data.suggestion) {
            setInlineSuggestion(data.suggestion);
          }
        } catch {
          // Ignore aborted / transient completion failures silently
        } finally {
          if (!controller.signal.aborted) {
            setAiSuggestLoading(false);
          }
        }
      }, 650);
    },
    [refreshLocalGrammar]
  );

  const runGrammarScan = useCallback(async () => {
    setShowGrammarPanel(true);
    const ed = editorRef.current;
    if (!ed) return;
    const text = ed.getText({ blockSeparator: '\n' });
    const local = findLocalGrammarIssues(text);
    setIssues(mergeGrammarIssues([], local, dismissedKeysRef.current));

    if (!stateRef.current.grammarCheckEnabled || text.trim().length < 4) return;
    setGrammarScanning(true);
    try {
      const res = await fetch('/api/grammar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'grammar', text }),
      });
      if (res.ok) {
        const data = (await res.json()) as { issues?: GrammarIssue[] };
        const aiIssues = Array.isArray(data.issues) ? data.issues : [];
        const latestText = ed.getText({ blockSeparator: '\n' });
        const latestLocal = findLocalGrammarIssues(latestText);
        setIssues(mergeGrammarIssues(aiIssues, latestLocal, dismissedKeysRef.current));
      }
    } catch {
      // Keep local grammar detections on network failure
    } finally {
      setGrammarScanning(false);
    }
  }, []);

  const applyIssue = useCallback(
    (issue: GrammarIssue) => {
      const ed = editorRef.current;
      if (!ed) return;
      const applied = applyProseMirrorTextReplacement(ed, issue.original, issue.replacement);
      if (applied) {
        flashNotice(`Fixed "${issue.original}" -> "${issue.replacement}"`);
      }
      setIssues((prev) => prev.filter((item) => item.id !== issue.id));
      window.setTimeout(() => refreshLocalGrammar(ed), 150);
    },
    [flashNotice, refreshLocalGrammar]
  );

  const fixAllIssues = useCallback(() => {
    const ed = editorRef.current;
    if (!ed || issues.length === 0) return;
    let fixedCount = 0;
    for (const issue of issues) {
      if (applyProseMirrorTextReplacement(ed, issue.original, issue.replacement)) {
        fixedCount++;
      }
    }
    if (fixedCount > 0) {
      flashNotice(`Applied ${fixedCount} grammar & spelling fix${fixedCount > 1 ? 'es' : ''}`);
    }
    const remainingText = ed.getText({ blockSeparator: '\n' });
    const remainingLocal = findLocalGrammarIssues(remainingText);
    setIssues(mergeGrammarIssues([], remainingLocal, dismissedKeysRef.current));
  }, [issues, flashNotice]);

  const dismissIssue = useCallback((id: string) => {
    setIssues((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) {
        dismissedKeysRef.current.add(`${target.original}=>${target.replacement}`);
      }
      return prev.filter((i) => i.id !== id);
    });
  }, []);

  const toggleAutoCorrect = useCallback(() => {
    setAutoCorrectEnabled((prev) => {
      const next = !prev;
      if (!next) setAutoCorrectNotice(null);
      return next;
    });
  }, []);

  const toggleGrammarCheck = useCallback(() => {
    setGrammarCheckEnabled((prev) => {
      const next = !prev;
      if (!next) {
        setIssues([]);
      } else if (editorRef.current) {
        const text = editorRef.current.getText({ blockSeparator: '\n' });
        setIssues(mergeGrammarIssues([], findLocalGrammarIssues(text), dismissedKeysRef.current));
      }
      return next;
    });
  }, []);

  const toggleAiSuggest = useCallback(() => {
    setAiSuggestEnabled((prev) => {
      const next = !prev;
      if (!next) {
        if (suggestTimerRef.current) window.clearTimeout(suggestTimerRef.current);
        suggestAbortRef.current?.abort();
        setInlineSuggestion('');
        setAiSuggestLoading(false);
      }
      return next;
    });
  }, []);

  const toggleSpaceAccept = useCallback(() => {
    setSpaceAcceptsSuggestion((prev) => !prev);
  }, []);

  return {
    autoCorrectEnabled,
    grammarCheckEnabled,
    aiSuggestEnabled,
    spaceAcceptsSuggestion,
    showGrammarPanel,
    grammarScanning,
    issues,
    inlineSuggestion,
    aiSuggestLoading,
    autoCorrectNotice,
    setShowGrammarPanel,
    handleKeyDown,
    handleEditorCreate,
    handleEditorUpdate,
    acceptInlineSuggestion,
    dismissInlineSuggestion,
    runGrammarScan,
    applyIssue,
    fixAllIssues,
    dismissIssue,
    toggleAutoCorrect,
    toggleGrammarCheck,
    toggleAiSuggest,
    toggleSpaceAccept,
  };
}

interface WordAiSuggestBannerProps {
  suggestion: string;
  loading: boolean;
  spaceAccepts: boolean;
  autoCorrectNotice: string | null;
  onAccept: () => void;
  onDismiss: () => void;
}

export function WordAiSuggestBanner({
  suggestion,
  loading,
  spaceAccepts,
  autoCorrectNotice,
  onAccept,
  onDismiss,
}: WordAiSuggestBannerProps) {
  if (!suggestion && !loading && !autoCorrectNotice) return null;

  return (
    <div className="shrink-0 border-t bg-gradient-to-r from-indigo-500/[0.08] via-violet-500/[0.06] to-transparent px-4 py-1.5 backdrop-blur-md">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {autoCorrectNotice && !suggestion && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300 animate-fade-up">
              <Check className="h-3 w-3" />
              {autoCorrectNotice}
            </span>
          )}

          {loading && !suggestion && (
            <span className="inline-flex items-center gap-1.5 text-[11px] text-indigo-600 dark:text-indigo-300">
              <Wand2 className="h-3.5 w-3.5 animate-pulse" />
              Thinking of next words...
            </span>
          )}

          {suggestion && (
            <div className="flex min-w-0 items-center gap-2 animate-fade-up">
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-indigo-500/15 px-2 py-0.5 text-[10px] font-semibold text-indigo-600 dark:text-indigo-300">
                <Sparkles className="h-3 w-3" />
                AI Suggest
              </span>
              <span className="truncate italic text-foreground/85" title={suggestion}>
                &ldquo;...{suggestion}&rdquo;
              </span>
            </div>
          )}
        </div>

        {suggestion && (
          <div className="flex shrink-0 items-center gap-1.5">
            <span className="hidden sm:inline text-[10px] text-muted-foreground">
              Press{' '}
              <kbd className="rounded border bg-background px-1 py-0.5 font-mono text-[10px]">
                {spaceAccepts ? 'Space' : 'Tab'}
              </kbd>
              {spaceAccepts ? ' or Tab' : ''} to add
            </span>
            <Button
              type="button"
              size="xs"
              onClick={onAccept}
              className="h-6 gap-1 rounded-md bg-indigo-600 px-2 text-[11px] text-white hover:bg-indigo-500"
            >
              <Check className="h-3 w-3" />
              Insert
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={onDismiss}
              className="h-6 px-1.5 text-[11px] text-muted-foreground"
              title="Dismiss suggestion (Esc)"
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

interface WordProofingStatusControlsProps {
  autoCorrectEnabled: boolean;
  grammarCheckEnabled: boolean;
  aiSuggestEnabled: boolean;
  spaceAcceptsSuggestion: boolean;
  issuesCount: number;
  onToggleAutoCorrect: () => void;
  onToggleGrammarCheck: () => void;
  onToggleAiSuggest: () => void;
  onToggleSpaceAccept: () => void;
  onOpenGrammar: () => void;
}

export function WordProofingStatusControls({
  autoCorrectEnabled,
  grammarCheckEnabled,
  aiSuggestEnabled,
  spaceAcceptsSuggestion,
  issuesCount,
  onToggleAutoCorrect,
  onToggleGrammarCheck,
  onToggleAiSuggest,
  onToggleSpaceAccept,
  onOpenGrammar,
}: WordProofingStatusControlsProps) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        onClick={onOpenGrammar}
        className={cn(
          'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium transition-colors',
          issuesCount > 0
            ? 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20'
            : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/15'
        )}
        title="Open Grammar & Style AI inspector"
      >
        <SpellCheck2 className="h-3 w-3" />
        Grammar {issuesCount > 0 ? `(${issuesCount})` : 'Check'}
      </button>

      <button
        type="button"
        onClick={onToggleAutoCorrect}
        aria-pressed={autoCorrectEnabled}
        className={cn(
          'rounded-full border px-2 py-0.5 text-[10px] font-medium transition-colors',
          autoCorrectEnabled
            ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
            : 'border-border bg-muted/40 text-muted-foreground'
        )}
      >
        Auto-Correct: {autoCorrectEnabled ? 'ON' : 'OFF'}
      </button>

      <button
        type="button"
        onClick={onToggleGrammarCheck}
        aria-pressed={grammarCheckEnabled}
        className={cn(
          'rounded-full border px-2 py-0.5 text-[10px] font-medium transition-colors',
          grammarCheckEnabled
            ? 'border-sky-500/35 bg-sky-500/10 text-sky-700 dark:text-sky-300'
            : 'border-border bg-muted/40 text-muted-foreground'
        )}
      >
        Grammar AI: {grammarCheckEnabled ? 'ON' : 'OFF'}
      </button>

      <button
        type="button"
        onClick={onToggleAiSuggest}
        aria-pressed={aiSuggestEnabled}
        className={cn(
          'rounded-full border px-2 py-0.5 text-[10px] font-medium transition-colors',
          aiSuggestEnabled
            ? 'border-violet-500/35 bg-violet-500/10 text-violet-700 dark:text-violet-300'
            : 'border-border bg-muted/40 text-muted-foreground'
        )}
      >
        AI Suggest: {aiSuggestEnabled ? 'ON' : 'OFF'}
      </button>

      <button
        type="button"
        onClick={onToggleSpaceAccept}
        disabled={!aiSuggestEnabled}
        aria-pressed={spaceAcceptsSuggestion}
        className={cn(
          'rounded-full border px-2 py-0.5 text-[10px] font-medium transition-colors disabled:opacity-40',
          aiSuggestEnabled && spaceAcceptsSuggestion
            ? 'border-indigo-500/35 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300'
            : 'border-border bg-muted/40 text-muted-foreground'
        )}
      >
        Space Accept: {spaceAcceptsSuggestion ? 'ON' : 'OFF'}
      </button>
    </div>
  );
}

interface WordGrammarPanelProps {
  open: boolean;
  scanning: boolean;
  issues: GrammarIssue[];
  grammarCheckEnabled: boolean;
  autoCorrectEnabled: boolean;
  aiSuggestEnabled: boolean;
  spaceAcceptsSuggestion: boolean;
  onClose: () => void;
  onRescan: () => void;
  onApplyIssue: (issue: GrammarIssue) => void;
  onFixAll: () => void;
  onDismissIssue: (id: string) => void;
  onToggleGrammarCheck: () => void;
  onToggleAutoCorrect: () => void;
  onToggleAiSuggest: () => void;
  onToggleSpaceAccept: () => void;
}

export function WordGrammarPanel({
  open,
  scanning,
  issues,
  grammarCheckEnabled,
  autoCorrectEnabled,
  aiSuggestEnabled,
  spaceAcceptsSuggestion,
  onClose,
  onRescan,
  onApplyIssue,
  onFixAll,
  onDismissIssue,
  onToggleGrammarCheck,
  onToggleAutoCorrect,
  onToggleAiSuggest,
  onToggleSpaceAccept,
}: WordGrammarPanelProps) {
  if (!open) return null;

  return (
    <aside className="flex w-80 md:w-80 shrink-0 flex-col gap-3 overflow-y-auto border-l bg-card p-3 max-md:fixed max-md:inset-x-0 max-md:bottom-12 max-md:top-[32vh] max-md:z-30 max-md:w-full max-md:rounded-t-2xl max-md:border-l-0 max-md:border-t max-md:shadow-2xl">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-xs font-semibold">
          <SpellCheck2 className="h-4 w-4 text-[#2B579A]" />
          Grammar &amp; Writing AI ({issues.length})
        </span>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={onRescan}
            disabled={scanning}
            className="h-7 w-7 p-0"
            title="Re-scan document"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', scanning && 'animate-spin')} />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={onClose}
            className="h-7 w-7 p-0"
            title="Close panel"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Independent feature switches */}
      <div className="grid grid-cols-2 gap-1.5 rounded-xl border bg-muted/25 p-2 text-[11px]">
        <button
          type="button"
          onClick={onToggleAutoCorrect}
          className={cn(
            'flex items-center justify-between rounded-lg border px-2 py-1.5 font-medium transition-colors',
            autoCorrectEnabled ? 'border-emerald-500/40 bg-emerald-500/10' : 'bg-background'
          )}
        >
          <span>Auto-Correct</span>
          <span
            className={
              autoCorrectEnabled
                ? 'text-emerald-600 dark:text-emerald-400 font-bold'
                : 'text-muted-foreground'
            }
          >
            {autoCorrectEnabled ? 'ON' : 'OFF'}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleGrammarCheck}
          className={cn(
            'flex items-center justify-between rounded-lg border px-2 py-1.5 font-medium transition-colors',
            grammarCheckEnabled ? 'border-sky-500/40 bg-sky-500/10' : 'bg-background'
          )}
        >
          <span>Grammar AI</span>
          <span
            className={
              grammarCheckEnabled
                ? 'text-sky-600 dark:text-sky-400 font-bold'
                : 'text-muted-foreground'
            }
          >
            {grammarCheckEnabled ? 'ON' : 'OFF'}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleAiSuggest}
          className={cn(
            'flex items-center justify-between rounded-lg border px-2 py-1.5 font-medium transition-colors',
            aiSuggestEnabled ? 'border-violet-500/40 bg-violet-500/10' : 'bg-background'
          )}
        >
          <span>AI Suggest</span>
          <span
            className={
              aiSuggestEnabled
                ? 'text-violet-600 dark:text-violet-400 font-bold'
                : 'text-muted-foreground'
            }
          >
            {aiSuggestEnabled ? 'ON' : 'OFF'}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleSpaceAccept}
          disabled={!aiSuggestEnabled}
          className={cn(
            'flex items-center justify-between rounded-lg border px-2 py-1.5 font-medium transition-colors disabled:opacity-40',
            aiSuggestEnabled && spaceAcceptsSuggestion
              ? 'border-indigo-500/40 bg-indigo-500/10'
              : 'bg-background'
          )}
        >
          <span>Space Add</span>
          <span
            className={
              aiSuggestEnabled && spaceAcceptsSuggestion
                ? 'text-indigo-600 dark:text-indigo-400 font-bold'
                : 'text-muted-foreground'
            }
          >
            {spaceAcceptsSuggestion ? 'ON' : 'OFF'}
          </span>
        </button>
      </div>

      {issues.length > 0 && (
        <Button
          type="button"
          size="xs"
          onClick={onFixAll}
          className="w-full gap-1.5 bg-[#2B579A] text-white hover:bg-[#1e3f73]"
        >
          <CheckCheck className="h-3.5 w-3.5" />
          Fix All ({issues.length})
        </Button>
      )}

      {!grammarCheckEnabled && (
        <div className="rounded-lg border border-dashed p-3 text-[11px] text-muted-foreground">
          Grammar AI is currently paused (OFF). Turn it ON above or click Re-scan anytime.
        </div>
      )}

      {scanning && (
        <div className="rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-indigo-500 animate-spin" />
          Checking grammar, spelling &amp; clarity...
        </div>
      )}

      {!scanning && issues.length === 0 && (
        <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-4 text-center space-y-1">
          <CheckCheck className="mx-auto h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            Looks crisp &amp; clean!
          </div>
          <p className="text-[11px] text-muted-foreground">
            No grammar or spelling issues detected.
          </p>
        </div>
      )}

      <div className="space-y-2">
        {issues.map((issue) => (
          <div
            key={issue.id}
            className="rounded-xl border bg-background p-2.5 text-xs space-y-2 shadow-sm animate-fade-up"
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={cn(
                  'rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase',
                  issue.category === 'grammar' && 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
                  issue.category === 'spelling' && 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
                  issue.category === 'punctuation' && 'bg-sky-500/10 text-sky-600 dark:text-sky-400',
                  issue.category === 'clarity' && 'bg-violet-500/10 text-violet-600 dark:text-violet-400'
                )}
              >
                {issue.category}
              </span>
              <button
                type="button"
                onClick={() => onDismissIssue(issue.id)}
                className="text-muted-foreground hover:text-foreground"
                title="Ignore suggestion"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="rounded-lg bg-muted/40 px-2.5 py-1.5 text-xs leading-relaxed">
              <span className="line-through text-rose-600 dark:text-rose-400 mr-1.5">
                {issue.original}
              </span>
              <span className="text-muted-foreground mr-1.5">→</span>
              <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                {issue.replacement}
              </span>
            </div>

            <p className="text-[11px] text-muted-foreground">{issue.reason}</p>

            <Button
              type="button"
              size="xs"
              variant="secondary"
              onClick={() => onApplyIssue(issue)}
              className="w-full h-7 text-[11px] gap-1"
            >
              <Check className="h-3 w-3" />
              Apply Fix
            </Button>
          </div>
        ))}
      </div>
    </aside>
  );
}
