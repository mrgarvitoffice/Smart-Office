'use client';

import { isHexColorDark } from '@/lib/themes';
import { MobileWordStudioDock, MobileWordTopBar } from './MobileWordStudio';

import {
  WordAiSuggestBanner,
  WordGrammarPanel,
  WordProofingStatusControls,
  useWordProofingController,
} from '@/components/word/WordProofingSuite';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Highlight from '@tiptap/extension-highlight';
import Image from '@tiptap/extension-image';
import { TableKit } from '@tiptap/extension-table';
import TextAlign from '@tiptap/extension-text-align';
import { TextStyleKit } from '@tiptap/extension-text-style';
import { EditorContent, Mark, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Check, MessageSquare, Trash2, X } from 'lucide-react';
import { JarvisCommandBar } from '@/components/jarvis/JarvisCommandBar';
import { JarvisPanel } from '@/components/jarvis/JarvisPanel';
import { JarvisThinkingOverlay } from '@/components/jarvis/JarvisThinkingOverlay';
import { ImageInsertDialog } from '@/components/ppt/ElementModals';
import { AppHeader } from '@/components/shared/AppHeader';
import { FlowchartDialog } from '@/components/shared/FlowchartDialog';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { useOfficeStore } from '@/store/office-store';
import type { DocDocument } from '@/types/documents';
import { WordRibbon } from './WordRibbon';

const SubscriptMark = Mark.create({
  name: 'subscript',
  excludes: 'superscript',
  parseHTML: () => [{ tag: 'sub' }],
  renderHTML: () => ['sub', 0],
});

const SuperscriptMark = Mark.create({
  name: 'superscript',
  excludes: 'subscript',
  parseHTML: () => [{ tag: 'sup' }],
  renderHTML: () => ['sup', 0],
});

interface WordEditorProps {
  docId: string;
  onExecuteAIPrompt?: (prompt: string, signal: AbortSignal) => Promise<string>;
}

function extractDocText(node: Record<string, unknown> | undefined): string {
  if (!node) return '';
  if (typeof node.text === 'string') return node.text;
  if (Array.isArray(node.content)) {
    return (node.content as Record<string, unknown>[])
      .map(extractDocText)
      .filter(Boolean)
      .join(node.type === 'doc' ? '\n' : ' ');
  }
  return '';
}

export function WordEditor({ docId, onExecuteAIPrompt }: WordEditorProps) {
  const activeDoc = useOfficeStore((s) => s.activeDoc);
  const loadingDoc = useOfficeStore((s) => s.loadingDoc);
  const loadDocument = useOfficeStore((s) => s.loadDocument);
  const dispatchCommand = useOfficeStore((s) => s.dispatchCommand);
  const undo = useOfficeStore((s) => s.undo);
  const redo = useOfficeStore((s) => s.redo);
  const undoStack = useOfficeStore((s) => s.undoStack);
  const redoStack = useOfficeStore((s) => s.redoStack);
  const jarvisOpen = useOfficeStore((s) => s.jarvisOpen);
  const setJarvisOpen = useOfficeStore((s) => s.setJarvisOpen);
  const setPendingPrompt = useOfficeStore((s) => s.setPendingPrompt);
  const setSelectedText = useOfficeStore((s) => s.setSelectedText);

  const [zoom, setZoom] = useState(1);
  const [showRuler, setShowRuler] = useState(true);
  const [showOutline, setShowOutline] = useState(true);
  const [focusMode, setFocusMode] = useState(false);
  const [readMode, setReadMode] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [commentDraft, setCommentDraft] = useState('');
  const [dictating, setDictating] = useState(false);
  const [readingAloud, setReadingAloud] = useState(false);
  const [showFindReplace, setShowFindReplace] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [replaceQuery, setReplaceQuery] = useState('');
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [flowchartModalOpen, setFlowchartModalOpen] = useState(false);

  const lastSerializedRef = useRef<string>('');
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dictRecRef = useRef<{ stop: () => void } | null>(null);

  useEffect(() => {
    if (docId) void loadDocument(docId);
    return () => {
      dictRecRef.current?.stop();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [docId, loadDocument]);

  const wordDoc = activeDoc?.type === 'word' ? (activeDoc as DocDocument) : null;

  const proofing = useWordProofingController();

  const editor = useEditor({
    immediatelyRender: false,
    editorProps: {
      handleKeyDown: proofing.handleKeyDown,
    },
    extensions: [
      StarterKit,
      TextStyleKit,
      SubscriptMark,
      SuperscriptMark,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Highlight.configure({ multicolor: true }),
      TableKit.configure({ table: { resizable: true } }),
      Image,
    ],
    content: wordDoc?.content || { type: 'doc', content: [] },
    onCreate: ({ editor: ed }) => {
      proofing.handleEditorCreate(ed);
    },
    onUpdate: ({ editor: ed }) => {
      proofing.handleEditorUpdate(ed);
      const json = ed.getJSON();
      const fullText = ed.getText();
      setLiveDocText(fullText);
      const serialized = JSON.stringify(json);
      lastSerializedRef.current = serialized;
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      typingTimerRef.current = setTimeout(() => {
        dispatchCommand(
          {
            type: 'doc.setContent',
            payload: {
              content: json as Record<string, unknown>,
              plainTextPreview: fullText.slice(0, 260),
            },
          },
          'user',
          'Edit text'
        );
      }, 320);
    },
    onSelectionUpdate: ({ editor: ed }) => {
      const { from, to } = ed.state.selection;
      if (from !== to) {
        setSelectedText(ed.state.doc.textBetween(from, to, ' '));
      } else {
        setSelectedText(null);
      }
    },
  });

  useEffect(() => {
    if (!editor || !wordDoc) return;
    const incoming = JSON.stringify(wordDoc.content);
    if (incoming !== lastSerializedRef.current) {
      lastSerializedRef.current = incoming;
      setLiveDocText('');
      editor.commands.setContent(wordDoc.content, { emitUpdate: false });
    }
  }, [editor, wordDoc]);

  const wordContentJson = wordDoc?.content;
  const [liveDocText, setLiveDocText] = useState('');
  const stats = useMemo(() => {
    const text = liveDocText || extractDocText(wordContentJson);
    const trimmed = text.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const noSpaces = text.replace(/\s+/g, '').length;
    const sentences = trimmed ? Math.max(1, trimmed.split(/[.!?]+/).filter(Boolean).length) : 1;
    const paragraphs = ((wordContentJson?.content as unknown[] | undefined) || []).length;
    const mins = Math.max(1, Math.ceil(words / 200));
    const avgWordsPerSentence = words ? Math.round((words / sentences) * 10) / 10 : 0;
    return { words, chars: text.length, noSpaces, paragraphs, mins, avgWordsPerSentence };
  }, [liveDocText, wordContentJson]);

  const headings = useMemo(() => {
    const raw = (wordContentJson?.content as Record<string, unknown>[] | undefined) || [];
    return raw
      .filter((n) => n.type === 'heading')
      .map((n, idx) => ({
        idx,
        level: Number((n.attrs as { level?: number } | undefined)?.level || 1),
        text: extractDocText(n).trim() || `Section ${idx + 1}`,
      }));
  }, [wordContentJson]);

  if (loadingDoc || !wordDoc) {
    return (
      <div className="flex h-[100dvh] md:h-screen flex-col overflow-hidden bg-background">
        <AppHeader moduleType="word" onRename={() => {}} />
        <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
          Loading document...
        </div>
      </div>
    );
  }

  const pageWidthPx =
    wordDoc.pageLayout.size === 'A4'
      ? wordDoc.pageLayout.orientation === 'portrait'
        ? 794
        : 1123
      : wordDoc.pageLayout.orientation === 'portrait'
        ? 816
        : 1056;

  const pageMinHeightPx =
    wordDoc.pageLayout.size === 'A4'
      ? wordDoc.pageLayout.orientation === 'portrait'
        ? 1123
        : 794
      : wordDoc.pageLayout.orientation === 'portrait'
        ? 1056
        : 816;

  const isDarkPage = isHexColorDark(wordDoc.pageLayout.pageColor);

  const handleReplaceAll = () => {
    if (!findQuery) return;
    dispatchCommand(
      {
        type: 'doc.replaceText',
        payload: { search: findQuery, replace: replaceQuery, replaceAll: true },
      },
      'user',
      `Replace "${findQuery}"`
    );
  };

  const handleInsertTOC = () => {
    if (headings.length === 0) return;
    const tocLines = headings.map((h, i) => `${i + 1}. ${h.text}`);
    dispatchCommand({ type: 'doc.insertHeading', payload: { level: 2, text: 'Table of Contents' } }, 'user', 'Insert TOC');
    dispatchCommand({ type: 'doc.insertList', payload: { ordered: false, items: tocLines } }, 'user', 'Insert TOC entries');
  };

  const handleToggleDictate = () => {
    if (dictating) {
      dictRecRef.current?.stop();
      setDictating(false);
      return;
    }
    const win = window as unknown as Record<string, unknown>;
    const SpeechCtor = (win.SpeechRecognition || win.webkitSpeechRecognition) as
      | (new () => {
          continuous: boolean;
          interimResults: boolean;
          lang: string;
          onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal?: boolean; 0?: { transcript: string } }> }) => void) | null;
          onend: (() => void) | null;
          onerror: (() => void) | null;
          start: () => void;
          stop: () => void;
        })
      | undefined;
    if (!SpeechCtor) return;
    const rec = new SpeechCtor();
    rec.continuous = true;
    rec.interimResults = false;
    rec.lang = 'en-US';
    rec.onresult = (event) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        if (!res?.[0]?.transcript) continue;
        let spoken = res[0].transcript.trim();
        const lower = spoken.toLowerCase();
        if (lower.includes('stop dictation')) {
          rec.stop();
          setDictating(false);
          return;
        }
        spoken = spoken
          .replace(/\bcomma\b/gi, ',')
          .replace(/\b(full stop|period)\b/gi, '.')
          .replace(/\bquestion mark\b/gi, '?');
        if (/\bnew paragraph\b/i.test(lower)) {
          editor?.chain().focus().splitBlock().run();
        } else {
          editor?.chain().focus().insertContent(`${spoken} `).run();
        }
      }
    };
    rec.onend = () => setDictating(false);
    rec.onerror = () => setDictating(false);
    dictRecRef.current = rec;
    rec.start();
    setDictating(true);
  };

  const handleToggleReadAloud = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (readingAloud) {
      window.speechSynthesis.cancel();
      setReadingAloud(false);
      return;
    }
    const text = (liveDocText || extractDocText(wordContentJson)).trim();
    if (!text) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.slice(0, 4000));
    u.onend = () => setReadingAloud(false);
    u.onerror = () => setReadingAloud(false);
    setReadingAloud(true);
    window.speechSynthesis.speak(u);
  };

  const handleDownloadTextFormat = (fmt: 'md' | 'txt' | 'html') => {
    const rawText = liveDocText || extractDocText(wordContentJson);
    let contentStr = rawText;
    let mime = 'text/plain';
    if (fmt === 'html') {
      contentStr = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${wordDoc.title}</title></head><body>${editor?.getHTML() || rawText}</body></html>`;
      mime = 'text/html';
    } else if (fmt === 'md') {
      const nodes = ((wordContentJson?.content as Record<string, unknown>[]) || []);
      contentStr = nodes
        .map((n) => {
          const t = extractDocText(n);
          if (n.type === 'heading') {
            const lvl = Number((n.attrs as { level?: number })?.level || 1);
            return `${'#'.repeat(lvl)} ${t}`;
          }
          if (n.type === 'blockquote') return `> ${t}`;
          return t;
        })
        .join('\n\n');
      mime = 'text/markdown';
    }
    const blob = new Blob([contentStr], { type: `${mime};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${wordDoc.title || 'document'}.${fmt}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAddComment = () => {
    const selectionText =
      useOfficeStore.getState().selectedText || 'Document passage';
    dispatchCommand(
      {
        type: 'doc.addComment',
        payload: {
          quote: selectionText.slice(0, 64),
          text: commentDraft.trim() || `Review note on "${selectionText.slice(0, 28)}"`,
        },
      },
      'user',
      'Add comment'
    );
    setCommentDraft('');
    setShowComments(true);
  };

  return (
    <div className="flex h-[100dvh] md:h-screen flex-col overflow-hidden bg-background">
      <AppHeader
        moduleType="word"
        onRename={(title) =>
          dispatchCommand({ type: 'doc.rename', payload: { title } }, 'user', 'Rename document')
        }
      />

      <MobileWordTopBar
        editor={editor}
        canUndo={undoStack.length > 0}
        canRedo={redoStack.length > 0}
        onUndo={undo}
        onRedo={redo}
        onOpenFlowchartModal={() => setFlowchartModalOpen(true)}
        onRunGrammarScan={() => void proofing.runGrammarScan()}
        grammarCount={proofing.issues.length}
      />

      <WordRibbon
        editor={editor}
        pageLayout={wordDoc.pageLayout}
        zoom={zoom}
        showRuler={showRuler}
        showOutline={showOutline}
        focusMode={focusMode}
        readMode={readMode}
        showComments={showComments}
        commentsCount={(wordDoc.comments || []).length}
        trackChanges={Boolean(wordDoc.trackChanges)}
        dictating={dictating}
        readingAloud={readingAloud}
        showFindReplace={showFindReplace}
        canUndo={undoStack.length > 0}
        canRedo={redoStack.length > 0}
        autoCorrectEnabled={proofing.autoCorrectEnabled}
        grammarCheckEnabled={proofing.grammarCheckEnabled}
        aiSuggestEnabled={proofing.aiSuggestEnabled}
        spaceAcceptsSuggestion={proofing.spaceAcceptsSuggestion}
        showGrammarPanel={proofing.showGrammarPanel}
        grammarCount={proofing.issues.length}
        onUndo={undo}
        onRedo={redo}
        onToggleAutoCorrect={proofing.toggleAutoCorrect}
        onToggleGrammarCheck={proofing.toggleGrammarCheck}
        onToggleAiSuggest={proofing.toggleAiSuggest}
        onToggleSpaceAccept={proofing.toggleSpaceAccept}
        onRunGrammarScan={proofing.runGrammarScan}
        onUpdateLayout={(patch) =>
          dispatchCommand({ type: 'doc.setPageLayout', payload: patch }, 'user', 'Update layout')
        }
        onSetZoom={setZoom}
        onToggleRuler={() => setShowRuler(!showRuler)}
        onToggleOutline={() => setShowOutline(!showOutline)}
        onToggleFocusMode={() => setFocusMode(!focusMode)}
        onToggleReadMode={() => setReadMode(!readMode)}
        onToggleComments={() => setShowComments(!showComments)}
        onAddComment={handleAddComment}
        onToggleTrackChanges={() =>
          dispatchCommand({ type: 'doc.toggleTrackChanges' }, 'user', 'Toggle suggesting')
        }
        onToggleDictate={handleToggleDictate}
        onToggleReadAloud={handleToggleReadAloud}
        onOpenStatsModal={() => setStatsOpen(true)}
        onInsertTOC={handleInsertTOC}
        onDownloadTextFormat={handleDownloadTextFormat}
        onToggleFindReplace={() => setShowFindReplace(!showFindReplace)}
        onOpenImageModal={() => setImageModalOpen(true)}
        onOpenFlowchartModal={() => setFlowchartModalOpen(true)}
      />

      {showFindReplace && (
        <div className="flex flex-wrap items-center gap-2 border-b bg-muted/40 px-4 py-2 text-xs">
          <Input
            value={findQuery}
            onChange={(e) => setFindQuery(e.target.value)}
            placeholder="Find text..."
            className="h-7 w-44 text-xs"
          />
          <Input
            value={replaceQuery}
            onChange={(e) => setReplaceQuery(e.target.value)}
            placeholder="Replace with..."
            className="h-7 w-44 text-xs"
          />
          <Button size="xs" onClick={handleReplaceAll} disabled={!findQuery}>
            Replace All
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 ml-auto"
            onClick={() => setShowFindReplace(false)}
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}

      <div className="flex flex-1 min-h-0 overflow-hidden">
        {showOutline && !focusMode && !readMode && headings.length > 0 && (
          <aside className="flex w-52 shrink-0 flex-col border-r bg-card/70 p-3 overflow-y-auto max-lg:fixed max-lg:inset-x-0 max-lg:bottom-12 max-lg:top-[38vh] max-lg:z-30 max-lg:w-full max-lg:rounded-t-2xl max-lg:border-r-0 max-lg:border-t max-lg:bg-card max-lg:shadow-2xl">
            <div className="flex items-center justify-between mb-2">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Outline ({headings.length})
              </p>
              <button
                type="button"
                onClick={() => setShowOutline(false)}
                className="lg:hidden text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="space-y-1">
              {headings.map((h) => (
                <button
                  key={`${h.idx}-${h.text}`}
                  type="button"
                  onClick={() => {
                    const domHeadings = document.querySelectorAll(
                      '.smart-word-editor h1, .smart-word-editor h2, .smart-word-editor h3'
                    );
                    domHeadings[h.idx]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }}
                  className="block w-full truncate rounded-md px-2 py-1 text-left text-xs text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
                  style={{ paddingLeft: `${Math.max(0, h.level - 1) * 10 + 8}px` }}
                  title={h.text}
                >
                  {h.text}
                </button>
              ))}
            </div>
          </aside>
        )}

        <div className="relative flex flex-1 min-w-0 flex-col overflow-hidden">
          <JarvisThinkingOverlay moduleType="word" />
          <div className="flex-1 overflow-auto bg-muted/50 py-3 px-2 md:py-6 md:px-4 flex flex-col items-center">
            {showRuler && !readMode && (
              <div
                style={{ width: pageWidthPx * zoom }}
                className="hidden md:flex mb-2 h-5 items-end justify-between rounded border bg-card px-2 text-[9px] text-muted-foreground select-none shadow-sm"
              >
                {Array.from({ length: 9 }, (_, i) => (
                  <span key={i} className="border-l pl-1">
                    {i}&quot;
                  </span>
                ))}
              </div>
            )}

            {/* Paper Page / Read Mode Container */}
            <div
              style={{
                width: readMode ? 'min(760px, 94%)' : pageWidthPx,
                minHeight: readMode ? undefined : pageMinHeightPx,
                backgroundColor: readMode ? undefined : wordDoc.pageLayout.pageColor || '#FFFFFF',
                transform: !readMode && zoom !== 1 ? `scale(${zoom})` : undefined,
                transformOrigin: 'top center',
              }}
              className={cn(
                'relative flex flex-col shadow-xl p-2 md:p-3 overflow-hidden max-md:!w-full max-md:!min-h-[60vh] max-md:!transform-none',
                readMode
                  ? 'rounded-2xl border bg-card text-foreground max-w-3xl my-2'
                  : cn(
                      'rounded-sm border',
                      isDarkPage ? 'text-slate-100 border-slate-700' : 'text-slate-900'
                    )
              )}
            >
              {wordDoc.pageLayout.watermark && !readMode && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
                  <span className="rotate-[-32deg] text-5xl md:text-7xl font-black tracking-widest opacity-[0.06] select-none uppercase">
                    {wordDoc.pageLayout.watermark}
                  </span>
                </div>
              )}

              <div
                className={
                  !readMode && wordDoc.pageLayout.pageBorder === 'double'
                    ? 'relative z-10 flex flex-1 flex-col border-4 border-double border-slate-700'
                    : !readMode && wordDoc.pageLayout.pageBorder === 'single'
                      ? 'relative z-10 flex flex-1 flex-col border-2 border-slate-700'
                      : 'relative z-10 flex flex-1 flex-col'
                }
              >
                {!readMode && (
                  <div
                    style={{
                      paddingLeft: wordDoc.pageLayout.margins.left,
                      paddingRight: wordDoc.pageLayout.margins.right,
                    }}
                    className="flex items-center justify-between border-b border-dashed border-slate-200/70 py-3 text-[11px] opacity-60 max-md:!px-4 max-md:!py-2"
                  >
                    <span className="truncate mr-2">{wordDoc.pageLayout.headerText}</span>
                    <span className="shrink-0">{wordDoc.pageLayout.size}</span>
                  </div>
                )}

                <div
                  style={{
                    paddingTop: readMode ? 32 : Math.max(24, wordDoc.pageLayout.margins.top - 24),
                    paddingBottom: readMode ? 32 : Math.max(24, wordDoc.pageLayout.margins.bottom - 24),
                    paddingLeft: readMode ? 36 : wordDoc.pageLayout.margins.left,
                    paddingRight: readMode ? 36 : wordDoc.pageLayout.margins.right,
                  }}
                  className={cn(
                    'smart-word-editor flex-1 max-md:!px-4 max-md:!py-4',
                    wordDoc.trackChanges && 'ring-1 ring-amber-400/50 rounded'
                  )}
                >
                  <EditorContent editor={editor} />
                </div>

                {!readMode && (
                  <div
                    style={{
                      paddingLeft: wordDoc.pageLayout.margins.left,
                      paddingRight: wordDoc.pageLayout.margins.right,
                    }}
                    className="flex items-center justify-between border-t border-dashed border-slate-200/70 py-3 text-[11px] opacity-60 max-md:!px-4 max-md:!py-2"
                  >
                    <span className="truncate mr-2">{wordDoc.pageLayout.footerText}</span>
                    {wordDoc.pageLayout.showPageNumbers && <span className="shrink-0">Page 1</span>}
                  </div>
                )}
              </div>
            </div>
          </div>

          {!jarvisOpen && !focusMode && (
            <div className="hidden md:block pointer-events-none absolute bottom-10 left-1/2 -translate-x-1/2 z-20 w-[min(480px,90%)]">
              <div className="pointer-events-auto">
                <JarvisCommandBar
                  variant="floating"
                  placeholder="Ask Office AI to write, diagram, or format..."
                  onSubmit={(prompt) => {
                    setPendingPrompt({ docId, prompt });
                    setJarvisOpen(true);
                  }}
                />
              </div>
            </div>
          )}

          <WordAiSuggestBanner
            suggestion={proofing.inlineSuggestion}
            loading={proofing.aiSuggestLoading}
            spaceAccepts={proofing.spaceAcceptsSuggestion}
            autoCorrectNotice={proofing.autoCorrectNotice}
            onAccept={proofing.acceptInlineSuggestion}
            onDismiss={proofing.dismissInlineSuggestion}
          />

          {/* Status Bar */}
          <div className="flex min-h-8 flex-nowrap md:flex-wrap overflow-x-auto shrink-0 items-center justify-between gap-x-3 gap-y-1 border-t bg-card px-3 md:px-4 py-1 text-[11px] text-muted-foreground">
            <button
              type="button"
              onClick={() => setStatsOpen(true)}
              className="shrink-0 hover:text-foreground transition-colors"
            >
              {stats.words} words • {stats.chars} chars • ~{stats.mins} min read
            </button>
            <div className="shrink-0">
              <WordProofingStatusControls
                autoCorrectEnabled={proofing.autoCorrectEnabled}
                grammarCheckEnabled={proofing.grammarCheckEnabled}
                aiSuggestEnabled={proofing.aiSuggestEnabled}
                spaceAcceptsSuggestion={proofing.spaceAcceptsSuggestion}
                issuesCount={proofing.issues.length}
                onToggleAutoCorrect={proofing.toggleAutoCorrect}
                onToggleGrammarCheck={proofing.toggleGrammarCheck}
                onToggleAiSuggest={proofing.toggleAiSuggest}
                onToggleSpaceAccept={proofing.toggleSpaceAccept}
                onOpenGrammar={proofing.runGrammarScan}
              />
            </div>
            <span className="hidden sm:inline shrink-0">
              {wordDoc.pageLayout.size} {wordDoc.pageLayout.orientation} • {Math.round(zoom * 100)}%
            </span>
          </div>
        </div>

        <WordGrammarPanel
          open={proofing.showGrammarPanel}
          scanning={proofing.grammarScanning}
          issues={proofing.issues}
          grammarCheckEnabled={proofing.grammarCheckEnabled}
          autoCorrectEnabled={proofing.autoCorrectEnabled}
          aiSuggestEnabled={proofing.aiSuggestEnabled}
          spaceAcceptsSuggestion={proofing.spaceAcceptsSuggestion}
          onClose={() => proofing.setShowGrammarPanel(false)}
          onRescan={proofing.runGrammarScan}
          onApplyIssue={proofing.applyIssue}
          onFixAll={proofing.fixAllIssues}
          onDismissIssue={proofing.dismissIssue}
          onToggleGrammarCheck={proofing.toggleGrammarCheck}
          onToggleAutoCorrect={proofing.toggleAutoCorrect}
          onToggleAiSuggest={proofing.toggleAiSuggest}
          onToggleSpaceAccept={proofing.toggleSpaceAccept}
        />

        {/* Comments Panel */}
        {showComments && !focusMode && (
          <aside className="flex w-64 shrink-0 flex-col border-l bg-card p-3 space-y-3 overflow-y-auto max-md:fixed max-md:inset-x-0 max-md:bottom-12 max-md:top-[36vh] max-md:z-30 max-md:w-full max-md:rounded-t-2xl max-md:border-l-0 max-md:border-t max-md:shadow-2xl">
            <div className="flex items-center justify-between border-b pb-2">
              <span className="flex items-center gap-1.5 text-xs font-semibold">
                <MessageSquare className="h-3.5 w-3.5 text-indigo-500" />
                Comments ({(wordDoc.comments || []).length})
              </span>
              <button type="button" onClick={() => setShowComments(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="space-y-1.5">
              <Input
                value={commentDraft}
                onChange={(e) => setCommentDraft(e.target.value)}
                placeholder="Write a review comment..."
                className="h-8 text-xs"
              />
              <Button size="xs" onClick={handleAddComment} className="w-full">
                Add Comment
              </Button>
            </div>

            <div className="space-y-2">
              {(wordDoc.comments || []).map((c) => (
                <div
                  key={c.id}
                  className={cn(
                    'rounded-lg border p-2 text-xs space-y-1',
                    c.resolved ? 'opacity-55 bg-muted/30' : 'bg-background'
                  )}
                >
                  <p className="text-[10px] italic text-muted-foreground truncate">
                    &quot;{c.quote}&quot;
                  </p>
                  <p className={cn(c.resolved && 'line-through')}>{c.text}</p>
                  <div className="flex items-center justify-end gap-1 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        dispatchCommand({ type: 'doc.resolveComment', payload: { commentId: c.id } }, 'user', 'Toggle resolve')
                      }
                      className="rounded px-1.5 py-0.5 text-[10px] border hover:bg-accent inline-flex items-center gap-0.5"
                    >
                      <Check className="h-2.5 w-2.5" />
                      {c.resolved ? 'Reopen' : 'Resolve'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        dispatchCommand({ type: 'doc.deleteComment', payload: { commentId: c.id } }, 'user', 'Delete comment')
                      }
                      className="rounded p-1 text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </aside>
        )}

        {!focusMode && <JarvisPanel docId={docId} onExecutePrompt={onExecuteAIPrompt} />}
      </div>

      {!focusMode && (
        <MobileWordStudioDock
          editor={editor}
          pageLayout={wordDoc.pageLayout}
          canUndo={undoStack.length > 0}
          canRedo={redoStack.length > 0}
          showOutline={showOutline}
          readMode={readMode}
          showComments={showComments}
          commentsCount={(wordDoc.comments || []).length}
          trackChanges={Boolean(wordDoc.trackChanges)}
          dictating={dictating}
          readingAloud={readingAloud}
          showFindReplace={showFindReplace}
          jarvisOpen={jarvisOpen}
          autoCorrectEnabled={proofing.autoCorrectEnabled}
          grammarCheckEnabled={proofing.grammarCheckEnabled}
          aiSuggestEnabled={proofing.aiSuggestEnabled}
          spaceAcceptsSuggestion={proofing.spaceAcceptsSuggestion}
          showGrammarPanel={proofing.showGrammarPanel}
          grammarCount={proofing.issues.length}
          onUndo={undo}
          onRedo={redo}
          onUpdateLayout={(patch) =>
            dispatchCommand({ type: 'doc.setPageLayout', payload: patch }, 'user', 'Update page layout')
          }
          onToggleOutline={setShowOutline}
          onToggleReadMode={() => setReadMode(!readMode)}
          onToggleComments={setShowComments}
          onToggleTrackChanges={() =>
            dispatchCommand({ type: 'doc.toggleTrackChanges' }, 'user', 'Toggle suggesting')
          }
          onToggleDictate={handleToggleDictate}
          onToggleReadAloud={handleToggleReadAloud}
          onOpenStatsModal={() => setStatsOpen(true)}
          onInsertTOC={handleInsertTOC}
          onDownloadTextFormat={handleDownloadTextFormat}
          onToggleFindReplace={() => setShowFindReplace(!showFindReplace)}
          onOpenImageModal={() => setImageModalOpen(true)}
          onOpenFlowchartModal={() => setFlowchartModalOpen(true)}
          onToggleAutoCorrect={proofing.toggleAutoCorrect}
          onToggleGrammarCheck={proofing.toggleGrammarCheck}
          onToggleAiSuggest={proofing.toggleAiSuggest}
          onToggleSpaceAccept={proofing.toggleSpaceAccept}
          onRunGrammarScan={() => void proofing.runGrammarScan()}
          onCloseGrammarPanel={() => proofing.setShowGrammarPanel(false)}
          onToggleJarvis={setJarvisOpen}
        />
      )}

      {/* Word Count & Readability Modal */}
      <Dialog open={statsOpen} onOpenChange={setStatsOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Document Statistics</DialogTitle>
          </DialogHeader>
          <div className="space-y-2 text-xs">
            {[
              ['Words', stats.words],
              ['Characters (with spaces)', stats.chars],
              ['Characters (no spaces)', stats.noSpaces],
              ['Blocks / Paragraphs', stats.paragraphs],
              ['Avg Words / Sentence', stats.avgWordsPerSentence],
              ['Estimated Reading Time', `${stats.mins} min`],
            ].map(([label, val]) => (
              <div key={String(label)} className="flex items-center justify-between border-b py-1.5">
                <span className="text-muted-foreground">{label}</span>
                <span className="font-semibold font-mono">{val}</span>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <ImageInsertDialog
        open={imageModalOpen}
        onOpenChange={setImageModalOpen}
        onInsert={(src, alt) =>
          dispatchCommand(
            { type: 'doc.insertImage', payload: { src, alt } },
            'user',
            'Insert image'
          )
        }
      />

      <FlowchartDialog
        open={flowchartModalOpen}
        onOpenChange={setFlowchartModalOpen}
        onInsertSvg={(src, alt) =>
          dispatchCommand(
            { type: 'doc.insertImage', payload: { src, alt } },
            'user',
            `Insert flowchart: ${alt}`
          )
        }
      />
    </div>
  );
}
