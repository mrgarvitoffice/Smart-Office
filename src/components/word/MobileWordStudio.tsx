'use client';

import React, { useState } from 'react';
import type { Editor } from '@tiptap/react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  BarChart2,
  Bold,
  BookOpen,
  Calendar,
  CheckSquare,
  Download,
  Eraser,
  FileCheck2,
  GitBranch,
  Highlighter,
  Image as ImageIcon,
  Italic,
  List,
  ListOrdered,
  ListTree,
  MessageSquare,
  Mic,
  MicOff,
  Palette,
  Plus,
  Quote,
  Redo2,
  Search,
  SeparatorHorizontal,
  Sparkles,
  SpellCheck2,
  Table as TableIcon,
  Underline,
  Undo2,
  Volume2,
  VolumeX,
  Wand2,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { WordPageLayout } from '@/types/documents';
import { WordPalettesDialog } from './WordPalettesDialog';

const SYMBOLS = ['©', '®', '™', '—', '–', '•', '→', '✓', '★', '₹', '€', '£', '°', '±'];

type MobileWordSheet = 'none' | 'insert' | 'design' | 'proofing' | 'pages';

interface MobileWordStudioProps {
  editor: Editor | null;
  pageLayout: WordPageLayout;
  canUndo: boolean;
  canRedo: boolean;
  showOutline: boolean;
  readMode: boolean;
  showComments: boolean;
  commentsCount: number;
  trackChanges: boolean;
  dictating: boolean;
  readingAloud: boolean;
  showFindReplace: boolean;
  jarvisOpen: boolean;
  autoCorrectEnabled: boolean;
  grammarCheckEnabled: boolean;
  aiSuggestEnabled: boolean;
  spaceAcceptsSuggestion: boolean;
  showGrammarPanel: boolean;
  grammarCount: number;
  onUndo: () => void;
  onRedo: () => void;
  onUpdateLayout: (patch: Partial<WordPageLayout>) => void;
  onToggleOutline: (open: boolean) => void;
  onToggleReadMode: () => void;
  onToggleComments: (open: boolean) => void;
  onToggleTrackChanges: () => void;
  onToggleDictate: () => void;
  onToggleReadAloud: () => void;
  onOpenStatsModal: () => void;
  onInsertTOC: () => void;
  onDownloadTextFormat: (fmt: 'md' | 'txt' | 'html') => void;
  onToggleFindReplace: () => void;
  onOpenImageModal: () => void;
  onOpenFlowchartModal: () => void;
  onToggleAutoCorrect: () => void;
  onToggleGrammarCheck: () => void;
  onToggleAiSuggest: () => void;
  onToggleSpaceAccept: () => void;
  onRunGrammarScan: () => void;
  onCloseGrammarPanel: () => void;
  onToggleJarvis: (open: boolean) => void;
}

export function MobileWordTopBar({
  editor,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onOpenFlowchartModal,
  onRunGrammarScan,
  grammarCount,
}: Pick<
  MobileWordStudioProps,
  | 'editor'
  | 'canUndo'
  | 'canRedo'
  | 'onUndo'
  | 'onRedo'
  | 'onOpenFlowchartModal'
  | 'onRunGrammarScan'
  | 'grammarCount'
>) {
  return (
    <div className="flex md:hidden items-center justify-between gap-1 border-b bg-card px-2 py-1.5 text-xs shrink-0">
      <div className="flex items-center gap-0.5 overflow-x-auto">
        <Button type="button" variant="ghost" size="icon" className="h-7 w-7 shrink-0" disabled={!canUndo} onClick={onUndo} title="Undo">
          <Undo2 className="h-3.5 w-3.5" />
        </Button>
        <Button type="button" variant="ghost" size="icon" className="h-7 w-7 shrink-0" disabled={!canRedo} onClick={onRedo} title="Redo">
          <Redo2 className="h-3.5 w-3.5" />
        </Button>
        <Button
          type="button"
          variant={editor?.isActive('bold') ? 'secondary' : 'ghost'}
          size="icon"
          className="h-7 w-7 shrink-0"
          onClick={() => editor?.chain().focus().toggleBold().run()}
          title="Bold"
        >
          <Bold className="h-3.5 w-3.5" />
        </Button>
        <Button
          type="button"
          variant={editor?.isActive('italic') ? 'secondary' : 'ghost'}
          size="icon"
          className="h-7 w-7 shrink-0"
          onClick={() => editor?.chain().focus().toggleItalic().run()}
          title="Italic"
        >
          <Italic className="h-3.5 w-3.5" />
        </Button>
        <Button
          type="button"
          variant={editor?.isActive('underline') ? 'secondary' : 'ghost'}
          size="icon"
          className="h-7 w-7 shrink-0"
          onClick={() => editor?.chain().focus().toggleUnderline().run()}
          title="Underline"
        >
          <Underline className="h-3.5 w-3.5" />
        </Button>
        <Button
          type="button"
          variant={editor?.isActive('bulletList') ? 'secondary' : 'ghost'}
          size="icon"
          className="h-7 w-7 shrink-0"
          onClick={() => editor?.chain().focus().toggleBulletList().run()}
          title="Bullets"
        >
          <List className="h-3.5 w-3.5" />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="xs"
          onClick={onOpenFlowchartModal}
          className="h-7 shrink-0 gap-1 px-2 border-indigo-500/40 bg-indigo-500/5 text-indigo-600 dark:text-indigo-300"
        >
          <GitBranch className="h-3.5 w-3.5" />
          Flowchart
        </Button>
      </div>
      <Button
        type="button"
        size="xs"
        onClick={onRunGrammarScan}
        className="h-7 shrink-0 gap-1 bg-[#2B579A] px-2 text-white"
      >
        <SpellCheck2 className="h-3.5 w-3.5" />
        {grammarCount > 0 ? grammarCount : 'Check'}
      </Button>
    </div>
  );
}

export function MobileWordStudioDock({
  editor,
  pageLayout,
  showOutline,
  readMode,
  showComments,
  commentsCount,
  trackChanges,
  dictating,
  readingAloud,
  showFindReplace,
  jarvisOpen,
  autoCorrectEnabled,
  grammarCheckEnabled,
  aiSuggestEnabled,
  spaceAcceptsSuggestion,
  showGrammarPanel,
  grammarCount,
  onUpdateLayout,
  onToggleOutline,
  onToggleReadMode,
  onToggleComments,
  onToggleTrackChanges,
  onToggleDictate,
  onToggleReadAloud,
  onOpenStatsModal,
  onInsertTOC,
  onDownloadTextFormat,
  onToggleFindReplace,
  onOpenImageModal,
  onOpenFlowchartModal,
  onToggleAutoCorrect,
  onToggleGrammarCheck,
  onToggleAiSuggest,
  onToggleSpaceAccept,
  onRunGrammarScan,
  onCloseGrammarPanel,
  onToggleJarvis,
}: MobileWordStudioProps) {
  const [sheet, setSheet] = useState<MobileWordSheet>('none');
  const [palettesOpen, setPalettesOpen] = useState(false);

  const currentTextStyle = editor?.getAttributes('textStyle') || {};

  const openSheet = (target: MobileWordSheet) => {
    onToggleOutline(false);
    onToggleComments(false);
    onCloseGrammarPanel();
    onToggleJarvis(false);
    setSheet((prev) => (prev === target ? 'none' : target));
  };

  return (
    <div className="md:hidden">
      {/* + Insert Touch Sheet */}
      {sheet === 'insert' && (
        <div className="fixed inset-x-0 bottom-12 top-[30vh] z-30 flex flex-col rounded-t-2xl border-t bg-card shadow-2xl p-3.5 space-y-3 overflow-y-auto animate-fade-up">
          <div className="flex items-center justify-between border-b pb-2">
            <span className="text-xs font-semibold flex items-center gap-1.5">
              <Plus className="h-4 w-4 text-[#2B579A]" />
              Insert into Document
            </span>
            <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => setSheet('none')}>
              <X className="h-4 w-4" />
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setSheet('none');
                onOpenFlowchartModal();
              }}
              className="h-11 justify-start gap-2 border-indigo-500/40 bg-indigo-500/5 text-indigo-600 dark:text-indigo-300"
            >
              <GitBranch className="h-4 w-4" />
              Flowchart &amp; Diagram
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setSheet('none');
                onOpenImageModal();
              }}
              className="h-11 justify-start gap-2"
            >
              <ImageIcon className="h-4 w-4 text-violet-500" />
              AI / Upload Image
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                editor?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
                setSheet('none');
              }}
              className="h-10 justify-start gap-2"
            >
              <TableIcon className="h-4 w-4" />
              Table (3×3)
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                editor?.chain().focus().toggleBlockquote().run();
                setSheet('none');
              }}
              className="h-10 justify-start gap-2"
            >
              <Quote className="h-4 w-4" />
              Callout Quote
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                editor
                  ?.chain()
                  .focus()
                  .insertContent({
                    type: 'bulletList',
                    content: [
                      { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: '☐ Action item 1' }] }] },
                      { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: '☐ Action item 2' }] }] },
                    ],
                  })
                  .run();
                setSheet('none');
              }}
              className="h-10 justify-start gap-2"
            >
              <CheckSquare className="h-4 w-4 text-emerald-500" />
              Checklist
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                editor?.chain().focus().setHorizontalRule().run();
                setSheet('none');
              }}
              className="h-10 justify-start gap-2"
            >
              <SeparatorHorizontal className="h-4 w-4" />
              Page Divider
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                onInsertTOC();
                setSheet('none');
              }}
              className="h-10 justify-start gap-2"
            >
              <ListTree className="h-4 w-4" />
              Table of Contents
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                editor?.chain().focus().insertContent(new Date().toLocaleDateString()).run();
                setSheet('none');
              }}
              className="h-10 justify-start gap-2"
            >
              <Calendar className="h-4 w-4" />
              Today&apos;s Date
            </Button>
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold uppercase text-muted-foreground">Headings &amp; Lists</span>
            <div className="grid grid-cols-5 gap-1.5">
              {[1, 2, 3].map((lvl) => (
                <Button
                  key={lvl}
                  type="button"
                  variant={editor?.isActive('heading', { level: lvl }) ? 'secondary' : 'outline'}
                  size="sm"
                  onClick={() => {
                    editor?.chain().focus().toggleHeading({ level: lvl as 1 | 2 | 3 }).run();
                    setSheet('none');
                  }}
                  className="h-9 text-xs font-bold"
                >
                  H{lvl}
                </Button>
              ))}
              <Button
                type="button"
                variant={editor?.isActive('bulletList') ? 'secondary' : 'outline'}
                size="sm"
                onClick={() => editor?.chain().focus().toggleBulletList().run()}
                className="h-9"
              >
                <List className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant={editor?.isActive('orderedList') ? 'secondary' : 'outline'}
                size="sm"
                onClick={() => editor?.chain().focus().toggleOrderedList().run()}
                className="h-9"
              >
                <ListOrdered className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold uppercase text-muted-foreground">Symbols</span>
            <div className="grid grid-cols-7 gap-1">
              {SYMBOLS.map((sym) => (
                <button
                  key={sym}
                  type="button"
                  onClick={() => {
                    editor?.chain().focus().insertContent(sym).run();
                    setSheet('none');
                  }}
                  className="h-8 rounded-lg border text-xs hover:bg-accent"
                >
                  {sym}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Design & Writing Fonts Touch Sheet */}
      {sheet === 'design' && (
        <div className="fixed inset-x-0 bottom-12 top-[28vh] z-30 flex flex-col rounded-t-2xl border-t bg-card shadow-2xl p-3.5 space-y-3 overflow-y-auto animate-fade-up">
          <div className="flex items-center justify-between border-b pb-2">
            <span className="text-xs font-semibold flex items-center gap-1.5">
              <Palette className="h-4 w-4 text-[#2B579A]" />
              Writing Fonts &amp; 50 Color Schemes
            </span>
            <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => setSheet('none')}>
              <X className="h-4 w-4" />
            </Button>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setSheet('none');
              setPalettesOpen(true);
            }}
            className="w-full h-10 justify-between border-indigo-500/40 bg-indigo-500/5 text-indigo-600 dark:text-indigo-300"
          >
            <span className="flex items-center gap-2 font-semibold text-xs">
              <Palette className="h-4 w-4" />
              50 Award-Winning Page Palettes
            </span>
            <span className="text-[11px]">Choose →</span>
          </Button>

          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1 text-xs">
              <span className="text-[10px] font-semibold uppercase text-muted-foreground">Font Family</span>
              <select
                disabled={!editor}
                value={(currentTextStyle.fontFamily as string) || 'Plus Jakarta Sans'}
                onChange={(e) => editor?.chain().focus().setFontFamily(e.target.value).run()}
                className="h-9 w-full rounded-lg border bg-background px-2 text-xs"
              >
                <optgroup label="Modern Sans">
                  <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                  <option value="Space Grotesk">Space Grotesk</option>
                  <option value="Outfit">Outfit</option>
                  <option value="DM Sans">DM Sans</option>
                  <option value="Inter">Inter</option>
                  <option value="Nunito">Nunito</option>
                </optgroup>
                <optgroup label="Editorial & Serif">
                  <option value="Playfair Display">Playfair Display</option>
                  <option value="Merriweather">Merriweather</option>
                  <option value="Lora">Lora</option>
                  <option value="Cormorant Garamond">Cormorant Garamond</option>
                  <option value="Georgia">Georgia</option>
                </optgroup>
                <optgroup label="Handwriting & Script">
                  <option value="Caveat">Caveat</option>
                  <option value="Dancing Script">Dancing Script</option>
                  <option value="Pacifico">Pacifico</option>
                </optgroup>
                <optgroup label="Display & Mono">
                  <option value="Bangers">Bangers</option>
                  <option value="Fira Code">Fira Code</option>
                  <option value="JetBrains Mono">JetBrains Mono</option>
                </optgroup>
              </select>
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-[10px] font-semibold uppercase text-muted-foreground">Font Size</span>
              <select
                disabled={!editor}
                value={(currentTextStyle.fontSize as string) || '16px'}
                onChange={(e) => editor?.chain().focus().setFontSize(e.target.value).run()}
                className="h-9 w-full rounded-lg border bg-background px-2 text-xs"
              >
                {['12px', '14px', '16px', '18px', '20px', '24px', '30px', '36px'].map((sz) => (
                  <option key={sz} value={sz}>
                    {sz}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-6 gap-1.5">
            <Button type="button" variant="outline" size="sm" onClick={() => editor?.chain().focus().setTextAlign('left').run()} className="h-9">
              <AlignLeft className="h-4 w-4" />
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => editor?.chain().focus().setTextAlign('center').run()} className="h-9">
              <AlignCenter className="h-4 w-4" />
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => editor?.chain().focus().setTextAlign('right').run()} className="h-9">
              <AlignRight className="h-4 w-4" />
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => editor?.chain().focus().setTextAlign('justify').run()} className="h-9">
              <AlignJustify className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant={editor?.isActive('highlight') ? 'secondary' : 'outline'}
              size="sm"
              onClick={() => editor?.chain().focus().toggleHighlight({ color: '#FEF08A' }).run()}
              className="h-9"
            >
              <Highlighter className="h-4 w-4 text-amber-500" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => editor?.chain().focus().unsetAllMarks().clearNodes().run()}
              className="h-9"
            >
              <Eraser className="h-4 w-4" />
            </Button>
          </div>

          <div className="grid grid-cols-3 gap-2 text-xs">
            <label className="space-y-1">
              <span className="text-[10px] font-semibold uppercase text-muted-foreground">Paper</span>
              <select
                value={pageLayout.size}
                onChange={(e) => onUpdateLayout({ size: e.target.value as 'A4' | 'Letter' })}
                className="h-8 w-full rounded-lg border bg-background px-2 text-xs"
              >
                <option value="A4">A4</option>
                <option value="Letter">Letter</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[10px] font-semibold uppercase text-muted-foreground">Orient</span>
              <select
                value={pageLayout.orientation}
                onChange={(e) => onUpdateLayout({ orientation: e.target.value as 'portrait' | 'landscape' })}
                className="h-8 w-full rounded-lg border bg-background px-2 text-xs"
              >
                <option value="portrait">Portrait</option>
                <option value="landscape">Landscape</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[10px] font-semibold uppercase text-muted-foreground">Border</span>
              <select
                value={pageLayout.pageBorder || 'none'}
                onChange={(e) => onUpdateLayout({ pageBorder: e.target.value as 'none' | 'single' | 'double' })}
                className="h-8 w-full rounded-lg border bg-background px-2 text-xs"
              >
                <option value="none">None</option>
                <option value="single">Single</option>
                <option value="double">Double</option>
              </select>
            </label>
          </div>
        </div>
      )}

      {/* Proofing & Grammar Tools Sheet */}
      {sheet === 'proofing' && (
        <div className="fixed inset-x-0 bottom-12 top-[34vh] z-30 flex flex-col rounded-t-2xl border-t bg-card shadow-2xl p-3.5 space-y-3 overflow-y-auto animate-fade-up">
          <div className="flex items-center justify-between border-b pb-2">
            <span className="text-xs font-semibold flex items-center gap-1.5">
              <SpellCheck2 className="h-4 w-4 text-[#2B579A]" />
              Grammar, Auto-Correct &amp; AI Writing
            </span>
            <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => setSheet('none')}>
              <X className="h-4 w-4" />
            </Button>
          </div>

          <Button
            type="button"
            onClick={() => {
              setSheet('none');
              onRunGrammarScan();
            }}
            className="w-full h-10 gap-2 bg-[#2B579A] text-white"
          >
            <SpellCheck2 className="h-4 w-4" />
            Run Grammar &amp; Style Scan ({grammarCount})
          </Button>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              onClick={onToggleAutoCorrect}
              className={cn(
                'flex items-center justify-between rounded-xl border p-2.5 font-medium',
                autoCorrectEnabled ? 'border-emerald-500/40 bg-emerald-500/10' : 'bg-background'
              )}
            >
              <span>Auto-Correct</span>
              <span className={autoCorrectEnabled ? 'font-bold text-emerald-600' : 'text-muted-foreground'}>
                {autoCorrectEnabled ? 'ON' : 'OFF'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleGrammarCheck}
              className={cn(
                'flex items-center justify-between rounded-xl border p-2.5 font-medium',
                grammarCheckEnabled ? 'border-sky-500/40 bg-sky-500/10' : 'bg-background'
              )}
            >
              <span>Grammar AI</span>
              <span className={grammarCheckEnabled ? 'font-bold text-sky-600' : 'text-muted-foreground'}>
                {grammarCheckEnabled ? 'ON' : 'OFF'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleAiSuggest}
              className={cn(
                'flex items-center justify-between rounded-xl border p-2.5 font-medium',
                aiSuggestEnabled ? 'border-violet-500/40 bg-violet-500/10' : 'bg-background'
              )}
            >
              <span className="flex items-center gap-1">
                <Wand2 className="h-3.5 w-3.5" />
                AI Suggest
              </span>
              <span className={aiSuggestEnabled ? 'font-bold text-violet-600' : 'text-muted-foreground'}>
                {aiSuggestEnabled ? 'ON' : 'OFF'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleSpaceAccept}
              disabled={!aiSuggestEnabled}
              className={cn(
                'flex items-center justify-between rounded-xl border p-2.5 font-medium disabled:opacity-40',
                aiSuggestEnabled && spaceAcceptsSuggestion
                  ? 'border-indigo-500/40 bg-indigo-500/10'
                  : 'bg-background'
              )}
            >
              <span>Space Add</span>
              <span
                className={
                  aiSuggestEnabled && spaceAcceptsSuggestion
                    ? 'font-bold text-indigo-600'
                    : 'text-muted-foreground'
                }
              >
                {spaceAcceptsSuggestion ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs pt-1">
            <Button
              type="button"
              variant={showFindReplace ? 'secondary' : 'outline'}
              onClick={() => {
                onToggleFindReplace();
                setSheet('none');
              }}
              className="h-9 justify-start gap-2"
            >
              <Search className="h-3.5 w-3.5" />
              Find &amp; Replace
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                onOpenStatsModal();
                setSheet('none');
              }}
              className="h-9 justify-start gap-2"
            >
              <BarChart2 className="h-3.5 w-3.5" />
              Word Stats
            </Button>
            <Button
              type="button"
              variant={readingAloud ? 'secondary' : 'outline'}
              onClick={onToggleReadAloud}
              className="h-9 justify-start gap-2"
            >
              {readingAloud ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              {readingAloud ? 'Stop Reading' : 'Read Aloud'}
            </Button>
            <Button
              type="button"
              variant={dictating ? 'destructive' : 'outline'}
              onClick={onToggleDictate}
              className="h-9 justify-start gap-2"
            >
              {dictating ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
              {dictating ? 'Stop Mic' : 'Voice Dictate'}
            </Button>
          </div>
        </div>
      )}

      {/* Pages & Review Touch Sheet */}
      {sheet === 'pages' && (
        <div className="fixed inset-x-0 bottom-12 top-[42vh] z-30 flex flex-col rounded-t-2xl border-t bg-card shadow-2xl p-3.5 space-y-3 overflow-y-auto animate-fade-up">
          <div className="flex items-center justify-between border-b pb-2">
            <span className="text-xs font-semibold flex items-center gap-1.5">
              <BookOpen className="h-4 w-4 text-[#2B579A]" />
              Document Navigation, Review &amp; Export
            </span>
            <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => setSheet('none')}>
              <X className="h-4 w-4" />
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <Button
              type="button"
              variant={showOutline ? 'secondary' : 'outline'}
              onClick={() => {
                setSheet('none');
                onToggleOutline(!showOutline);
              }}
              className="h-10 justify-start gap-2"
            >
              <ListTree className="h-4 w-4" />
              Outline
            </Button>
            <Button
              type="button"
              variant={showComments ? 'secondary' : 'outline'}
              onClick={() => {
                setSheet('none');
                onToggleComments(!showComments);
              }}
              className="h-10 justify-start gap-2"
            >
              <MessageSquare className="h-4 w-4" />
              Comments ({commentsCount})
            </Button>
            <Button
              type="button"
              variant={readMode ? 'secondary' : 'outline'}
              onClick={() => {
                onToggleReadMode();
                setSheet('none');
              }}
              className="h-10 justify-start gap-2"
            >
              <BookOpen className="h-4 w-4" />
              {readMode ? 'Edit View' : 'Read View'}
            </Button>
            <Button
              type="button"
              variant={trackChanges ? 'secondary' : 'outline'}
              onClick={onToggleTrackChanges}
              className="h-10 justify-start gap-2"
            >
              <FileCheck2 className="h-4 w-4" />
              {trackChanges ? 'Suggest ON' : 'Track Edits'}
            </Button>
          </div>

          <div className="grid grid-cols-3 gap-1.5 pt-1 text-xs">
            {(['md', 'html', 'txt'] as const).map((fmt) => (
              <Button
                key={fmt}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  onDownloadTextFormat(fmt);
                  setSheet('none');
                }}
                className="h-9 gap-1 uppercase"
              >
                <Download className="h-3.5 w-3.5" />
                .{fmt}
              </Button>
            ))}
          </div>
        </div>
      )}

      {/* Bottom Native Mobile Word App Bar */}
      <nav
        aria-label="Mobile Word controls"
        className="flex shrink-0 items-center justify-around border-t bg-card/95 backdrop-blur-md px-1 py-1.5 text-[10px] font-medium z-20"
      >
        <button
          type="button"
          onClick={() => openSheet('insert')}
          className={cn(
            'flex flex-col items-center gap-0.5 rounded-lg px-2.5 py-1',
            sheet === 'insert' ? 'text-[#2B579A] bg-[#2B579A]/10' : 'text-muted-foreground'
          )}
        >
          <Plus className="h-4 w-4" />
          <span>Insert</span>
        </button>

        <button
          type="button"
          onClick={() => openSheet('design')}
          className={cn(
            'flex flex-col items-center gap-0.5 rounded-lg px-2.5 py-1',
            sheet === 'design' ? 'text-[#2B579A] bg-[#2B579A]/10' : 'text-muted-foreground'
          )}
        >
          <Palette className="h-4 w-4" />
          <span>Design</span>
        </button>

        <button
          type="button"
          onClick={() => openSheet('proofing')}
          className={cn(
            'flex flex-col items-center gap-0.5 rounded-lg px-2.5 py-1',
            sheet === 'proofing' || showGrammarPanel ? 'text-[#2B579A] bg-[#2B579A]/10' : 'text-muted-foreground'
          )}
        >
          <SpellCheck2 className="h-4 w-4" />
          <span>Grammar{grammarCount > 0 ? ` (${grammarCount})` : ''}</span>
        </button>

        <button
          type="button"
          onClick={() => openSheet('pages')}
          className={cn(
            'flex flex-col items-center gap-0.5 rounded-lg px-2.5 py-1',
            sheet === 'pages' || showOutline || showComments ? 'text-[#2B579A] bg-[#2B579A]/10' : 'text-muted-foreground'
          )}
        >
          <BookOpen className="h-4 w-4" />
          <span>Pages</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setSheet('none');
            onToggleOutline(false);
            onToggleComments(false);
            onCloseGrammarPanel();
            onToggleJarvis(!jarvisOpen);
          }}
          className={cn(
            'flex flex-col items-center gap-0.5 rounded-lg px-2.5 py-1',
            jarvisOpen ? 'text-indigo-600 bg-indigo-500/10' : 'text-muted-foreground'
          )}
        >
          <Sparkles className="h-4 w-4" />
          <span>Office AI</span>
        </button>
      </nav>

      <WordPalettesDialog
        open={palettesOpen}
        onOpenChange={setPalettesOpen}
        editor={editor}
        pageLayout={pageLayout}
        onUpdateLayout={onUpdateLayout}
      />
    </div>
  );
}
