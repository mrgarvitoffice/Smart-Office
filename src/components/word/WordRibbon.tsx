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
  Maximize2,
  MessageSquarePlus,
  Mic,
  MicOff,
  Palette,
  Quote,
  Redo2,
  Ruler,
  Search,
  SeparatorHorizontal,
  Sparkles,
  SpellCheck2,
  Strikethrough,
  Subscript as SubIcon,
  Superscript as SupIcon,
  Table as TableIcon,
  Trash2,
  Underline,
  Undo2,
  Volume2,
  VolumeX,
  Wand2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { WordPageLayout } from '@/types/documents';
import { WordPalettesDialog } from './WordPalettesDialog';

export type WordRibbonTab = 'home' | 'insert' | 'layout' | 'review' | 'view';

const SYMBOLS = ['©', '®', '™', '§', '¶', '—', '–', '±', '×', '÷', '≤', '≥', '≠', '≈', '→', '✓', '★', '₹', '€', '£', '°'];

interface WordRibbonProps {
  editor: Editor | null;
  pageLayout: WordPageLayout;
  zoom: number;
  showRuler: boolean;
  showOutline: boolean;
  focusMode: boolean;
  readMode: boolean;
  showComments: boolean;
  commentsCount: number;
  trackChanges: boolean;
  dictating: boolean;
  readingAloud: boolean;
  showFindReplace: boolean;
  canUndo: boolean;
  canRedo: boolean;
  autoCorrectEnabled: boolean;
  grammarCheckEnabled: boolean;
  aiSuggestEnabled: boolean;
  spaceAcceptsSuggestion: boolean;
  showGrammarPanel: boolean;
  grammarCount: number;
  onUndo: () => void;
  onRedo: () => void;
  onToggleAutoCorrect: () => void;
  onToggleGrammarCheck: () => void;
  onToggleAiSuggest: () => void;
  onToggleSpaceAccept: () => void;
  onRunGrammarScan: () => void;
  onUpdateLayout: (patch: Partial<WordPageLayout>) => void;
  onSetZoom: (z: number) => void;
  onToggleRuler: () => void;
  onToggleOutline: () => void;
  onToggleFocusMode: () => void;
  onToggleReadMode: () => void;
  onToggleComments: () => void;
  onAddComment: () => void;
  onToggleTrackChanges: () => void;
  onToggleDictate: () => void;
  onToggleReadAloud: () => void;
  onOpenStatsModal: () => void;
  onInsertTOC: () => void;
  onDownloadTextFormat: (fmt: 'md' | 'txt' | 'html') => void;
  onToggleFindReplace: () => void;
  onOpenImageModal: () => void;
  onOpenFlowchartModal: () => void;
}

export function WordRibbon({
  editor,
  pageLayout,
  zoom,
  showRuler,
  showOutline,
  focusMode,
  readMode,
  showComments,
  commentsCount,
  trackChanges,
  dictating,
  readingAloud,
  showFindReplace,
  canUndo,
  canRedo,
  autoCorrectEnabled,
  grammarCheckEnabled,
  aiSuggestEnabled,
  spaceAcceptsSuggestion,
  showGrammarPanel,
  grammarCount,
  onUndo,
  onRedo,
  onToggleAutoCorrect,
  onToggleGrammarCheck,
  onToggleAiSuggest,
  onToggleSpaceAccept,
  onRunGrammarScan,
  onUpdateLayout,
  onSetZoom,
  onToggleRuler,
  onToggleOutline,
  onToggleFocusMode,
  onToggleReadMode,
  onToggleComments,
  onAddComment,
  onToggleTrackChanges,
  onToggleDictate,
  onToggleReadAloud,
  onOpenStatsModal,
  onInsertTOC,
  onDownloadTextFormat,
  onToggleFindReplace,
  onOpenImageModal,
  onOpenFlowchartModal,
}: WordRibbonProps) {
  const [tab, setTab] = useState<WordRibbonTab>('home');
  const [symbolOpen, setSymbolOpen] = useState(false);
  const [palettesOpen, setPalettesOpen] = useState(false);

  const activeHeading = editor?.isActive('heading', { level: 1 })
    ? '1'
    : editor?.isActive('heading', { level: 2 })
      ? '2'
      : editor?.isActive('heading', { level: 3 })
        ? '3'
        : '0';

  const currentTextStyle = editor?.getAttributes('textStyle') || {};
  const inTable = editor?.isActive('table') ?? false;

  const transformCase = (mode: 'upper' | 'lower' | 'title') => {
    if (!editor) return;
    const { from, to } = editor.state.selection;
    if (from === to) return;
    const raw = editor.state.doc.textBetween(from, to, ' ');
    const next =
      mode === 'upper'
        ? raw.toUpperCase()
        : mode === 'lower'
          ? raw.toLowerCase()
          : raw.replace(/\w\S*/g, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase());
    editor.chain().focus().insertContentAt({ from, to }, next).run();
  };

  return (
    <div className="hidden md:block border-b bg-card select-none">
      <div className="flex items-center justify-between border-b px-2 sm:px-3 h-8 gap-1">
        <div className="flex items-center gap-0.5 sm:gap-1 overflow-x-auto">
          {(['home', 'insert', 'layout', 'review', 'view'] as WordRibbonTab[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={cn(
                'relative h-8 shrink-0 px-2.5 sm:px-3 text-xs font-medium capitalize transition-colors',
                tab === t
                  ? 'text-[#2B579A] dark:text-blue-400 after:absolute after:inset-x-1 after:bottom-0 after:h-0.5 after:bg-[#2B579A] dark:after:bg-blue-400 after:rounded-full'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          {dictating && (
            <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] font-semibold text-red-600 animate-pulse">
              <Mic className="h-3 w-3" />
              DICTATING
            </span>
          )}
          <Button
            variant={showFindReplace ? 'secondary' : 'ghost'}
            size="xs"
            onClick={onToggleFindReplace}
            className="h-6 gap-1 text-xs"
          >
            <Search className="h-3 w-3" />
            <span className="hidden sm:inline">Find &amp; Replace</span>
            <span className="sm:hidden">Find</span>
          </Button>
        </div>
      </div>

      <div className="flex min-h-[46px] flex-nowrap overflow-x-auto md:flex-wrap md:overflow-visible items-center gap-1.5 px-3 py-1.5 relative z-30">
        {tab === 'home' && (
          <>
            <div className="flex items-center gap-0.5 border-r pr-2">
              <Button variant="ghost" size="xs" disabled={!canUndo} onClick={onUndo} title="Undo">
                <Undo2 className="h-3.5 w-3.5" />
              </Button>
              <Button variant="ghost" size="xs" disabled={!canRedo} onClick={onRedo} title="Redo">
                <Redo2 className="h-3.5 w-3.5" />
              </Button>
            </div>

            <div className="flex items-center gap-1 border-r pr-2">
              <select
                disabled={!editor}
                value={activeHeading}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (!editor) return;
                  if (v === 0) editor.chain().focus().setParagraph().run();
                  else editor.chain().focus().toggleHeading({ level: v as 1 | 2 | 3 }).run();
                }}
                className="h-7 rounded-md border bg-background px-2 text-xs"
              >
                <option value="0">Normal Text</option>
                <option value="1">Heading 1</option>
                <option value="2">Heading 2</option>
                <option value="3">Heading 3</option>
              </select>

              <select
                disabled={!editor}
                value={(currentTextStyle.fontFamily as string) || 'Plus Jakarta Sans'}
                onChange={(e) => editor?.chain().focus().setFontFamily(e.target.value).run()}
                className="h-7 rounded-md border bg-background px-1.5 text-xs"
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

              <select
                disabled={!editor}
                value={(currentTextStyle.fontSize as string) || '16px'}
                onChange={(e) => editor?.chain().focus().setFontSize(e.target.value).run()}
                className="h-7 w-16 rounded-md border bg-background px-1 text-xs"
              >
                {['12px', '14px', '16px', '18px', '20px', '24px', '30px', '36px'].map((sz) => (
                  <option key={sz} value={sz}>
                    {sz}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-0.5 border-r pr-2">
              <Button
                variant={editor?.isActive('bold') ? 'secondary' : 'ghost'}
                size="xs"
                onClick={() => editor?.chain().focus().toggleBold().run()}
                title="Bold"
              >
                <Bold className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant={editor?.isActive('italic') ? 'secondary' : 'ghost'}
                size="xs"
                onClick={() => editor?.chain().focus().toggleItalic().run()}
                title="Italic"
              >
                <Italic className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant={editor?.isActive('underline') ? 'secondary' : 'ghost'}
                size="xs"
                onClick={() => editor?.chain().focus().toggleUnderline().run()}
                title="Underline"
              >
                <Underline className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant={editor?.isActive('strike') ? 'secondary' : 'ghost'}
                size="xs"
                onClick={() => editor?.chain().focus().toggleStrike().run()}
                title="Strikethrough"
              >
                <Strikethrough className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant={editor?.isActive('subscript') ? 'secondary' : 'ghost'}
                size="xs"
                onClick={() => editor?.chain().focus().toggleMark('subscript').run()}
                title="Subscript"
              >
                <SubIcon className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant={editor?.isActive('superscript') ? 'secondary' : 'ghost'}
                size="xs"
                onClick={() => editor?.chain().focus().toggleMark('superscript').run()}
                title="Superscript"
              >
                <SupIcon className="h-3.5 w-3.5" />
              </Button>

              <input
                type="color"
                value={(currentTextStyle.color as string) || '#0f172a'}
                onChange={(e) => editor?.chain().focus().setColor(e.target.value).run()}
                title="Font color"
                className="h-6 w-6 cursor-pointer rounded border bg-transparent p-0.5 mx-0.5"
              />

              <Button
                variant={editor?.isActive('highlight') ? 'secondary' : 'ghost'}
                size="xs"
                onClick={() =>
                  editor?.chain().focus().toggleHighlight({ color: '#FEF08A' }).run()
                }
                title="Highlight text"
              >
                <Highlighter className="h-3.5 w-3.5" />
              </Button>

              <select
                value=""
                onChange={(e) => {
                  const v = e.target.value as 'upper' | 'lower' | 'title';
                  if (v) transformCase(v);
                }}
                title="Change Case of selected text"
                className="h-7 rounded-md border bg-background px-1 text-[11px]"
              >
                <option value="">Aa</option>
                <option value="upper">UPPERCASE</option>
                <option value="lower">lowercase</option>
                <option value="title">Title Case</option>
              </select>

              <Button
                variant="ghost"
                size="xs"
                onClick={() => editor?.chain().focus().unsetAllMarks().run()}
                title="Clear formatting"
              >
                <Eraser className="h-3.5 w-3.5" />
              </Button>
            </div>

            <div className="flex items-center gap-0.5">
              <Button
                variant={editor?.isActive('bulletList') ? 'secondary' : 'ghost'}
                size="xs"
                onClick={() => editor?.chain().focus().toggleBulletList().run()}
                title="Bullet list"
              >
                <List className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant={editor?.isActive('orderedList') ? 'secondary' : 'ghost'}
                size="xs"
                onClick={() => editor?.chain().focus().toggleOrderedList().run()}
                title="Numbered list"
              >
                <ListOrdered className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant={editor?.isActive('blockquote') ? 'secondary' : 'ghost'}
                size="xs"
                onClick={() => editor?.chain().focus().toggleBlockquote().run()}
                title="Quote"
              >
                <Quote className="h-3.5 w-3.5" />
              </Button>

              <div className="h-4 w-px bg-border mx-1" />

              <Button
                variant={editor?.isActive({ textAlign: 'left' }) ? 'secondary' : 'ghost'}
                size="xs"
                onClick={() => editor?.chain().focus().setTextAlign('left').run()}
              >
                <AlignLeft className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant={editor?.isActive({ textAlign: 'center' }) ? 'secondary' : 'ghost'}
                size="xs"
                onClick={() => editor?.chain().focus().setTextAlign('center').run()}
              >
                <AlignCenter className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant={editor?.isActive({ textAlign: 'right' }) ? 'secondary' : 'ghost'}
                size="xs"
                onClick={() => editor?.chain().focus().setTextAlign('right').run()}
              >
                <AlignRight className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant={editor?.isActive({ textAlign: 'justify' }) ? 'secondary' : 'ghost'}
                size="xs"
                onClick={() => editor?.chain().focus().setTextAlign('justify').run()}
              >
                <AlignJustify className="h-3.5 w-3.5" />
              </Button>
            </div>
          </>
        )}

        {tab === 'insert' && (
          <>
            <Button
              variant="outline"
              size="xs"
              onClick={() =>
                editor?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
              }
              className="gap-1.5"
            >
              <TableIcon className="h-3.5 w-3.5" />
              Table (3×3)
            </Button>

            {inTable && (
              <div className="flex items-center gap-1 border-l pl-2">
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => editor?.chain().focus().addRowAfter().run()}
                >
                  + Row
                </Button>
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => editor?.chain().focus().addColumnAfter().run()}
                >
                  + Col
                </Button>
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => editor?.chain().focus().deleteRow().run()}
                >
                  - Row
                </Button>
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => editor?.chain().focus().deleteColumn().run()}
                >
                  - Col
                </Button>
                <Button
                  variant="ghost"
                  size="xs"
                  className="text-destructive"
                  onClick={() => editor?.chain().focus().deleteTable().run()}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}

            <Button variant="outline" size="xs" onClick={onOpenImageModal} className="gap-1.5">
              <ImageIcon className="h-3.5 w-3.5" />
              Image
            </Button>

            <Button
              variant="outline"
              size="xs"
              onClick={onOpenFlowchartModal}
              className="gap-1.5 border-indigo-500/35 text-indigo-600 dark:text-indigo-300"
            >
              <GitBranch className="h-3.5 w-3.5" />
              Flowchart
            </Button>

            <Button
              variant="outline"
              size="xs"
              onClick={onInsertTOC}
              className="gap-1.5"
              title="Insert Table of Contents from document headings"
            >
              <ListTree className="h-3.5 w-3.5 text-[#2B579A]" />
              TOC
            </Button>

            <Button
              variant="outline"
              size="xs"
              onClick={() =>
                editor
                  ?.chain()
                  .focus()
                  .insertContent({
                    type: 'blockquote',
                    content: [
                      {
                        type: 'paragraph',
                        content: [{ type: 'text', text: 'Key Insight: Add highlight note or takeaway here.' }],
                      },
                    ],
                  })
                  .run()
              }
              className="gap-1.5"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              Callout
            </Button>

            <Button
              variant="outline"
              size="xs"
              onClick={() =>
                editor
                  ?.chain()
                  .focus()
                  .insertContent({
                    type: 'bulletList',
                    content: [
                      {
                        type: 'listItem',
                        content: [
                          { type: 'paragraph', content: [{ type: 'text', text: '☐ Action item 1' }] },
                        ],
                      },
                      {
                        type: 'listItem',
                        content: [
                          { type: 'paragraph', content: [{ type: 'text', text: '☐ Action item 2' }] },
                        ],
                      },
                    ],
                  })
                  .run()
              }
              className="gap-1.5"
            >
              <CheckSquare className="h-3.5 w-3.5 text-emerald-500" />
              Checklist
            </Button>

            <Button
              variant="outline"
              size="xs"
              onClick={() =>
                editor?.chain().focus().insertContent(new Date().toLocaleDateString()).run()
              }
              className="gap-1"
            >
              <Calendar className="h-3.5 w-3.5" />
              Date
            </Button>

            <div className="relative">
              <Button
                variant="outline"
                size="xs"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setSymbolOpen(!symbolOpen)}
                title="Insert Symbol"
              >
                Ω Symbol
              </Button>
              {symbolOpen && (
                <div className="fixed inset-x-3 top-32 md:inset-x-auto md:absolute md:left-0 md:top-full z-50 mt-1 grid grid-cols-7 gap-1 md:w-56 rounded-xl border bg-popover p-2 shadow-xl">
                  {SYMBOLS.map((sym) => (
                    <button
                      key={sym}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        editor?.chain().focus().insertContent(sym).run();
                        setSymbolOpen(false);
                      }}
                      className="rounded border py-1 text-xs hover:bg-accent"
                    >
                      {sym}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <Button
              variant="outline"
              size="xs"
              onClick={() => editor?.chain().focus().setHorizontalRule().run()}
              className="gap-1.5"
            >
              <SeparatorHorizontal className="h-3.5 w-3.5" />
              Page Break
            </Button>
          </>
        )}

        {tab === 'layout' && (
          <>
            <div className="flex items-center gap-1.5 border-r pr-2 text-xs">
              <span className="text-muted-foreground">Size:</span>
              <select
                value={pageLayout.size}
                onChange={(e) => onUpdateLayout({ size: e.target.value as 'A4' | 'Letter' })}
                className="h-7 rounded-md border bg-background px-2 text-xs"
              >
                <option value="A4">A4</option>
                <option value="Letter">Letter</option>
              </select>

              <span className="text-muted-foreground ml-1">Orient:</span>
              <select
                value={pageLayout.orientation}
                onChange={(e) =>
                  onUpdateLayout({ orientation: e.target.value as 'portrait' | 'landscape' })
                }
                className="h-7 rounded-md border bg-background px-2 text-xs"
              >
                <option value="portrait">Portrait</option>
                <option value="landscape">Landscape</option>
              </select>

              <span className="text-muted-foreground ml-1">Margins:</span>
              <Button
                variant={pageLayout.margins.left === 40 ? 'secondary' : 'outline'}
                size="xs"
                onClick={() =>
                  onUpdateLayout({ margins: { top: 40, right: 40, bottom: 40, left: 40 } })
                }
              >
                Narrow
              </Button>
              <Button
                variant={pageLayout.margins.left === 72 ? 'secondary' : 'outline'}
                size="xs"
                onClick={() =>
                  onUpdateLayout({ margins: { top: 72, right: 72, bottom: 72, left: 72 } })
                }
              >
                Normal
              </Button>
              <select
                value={pageLayout.pageBorder || 'none'}
                onChange={(e) =>
                  onUpdateLayout({ pageBorder: e.target.value as 'none' | 'single' | 'double' })
                }
                className="h-7 rounded-md border bg-background px-1.5 text-xs"
              >
                <option value="none">No Border</option>
                <option value="single">Single Border</option>
                <option value="double">Double Border</option>
              </select>

              <span className="text-muted-foreground ml-1">Page:</span>
              <select
                value={pageLayout.pageColor || '#FFFFFF'}
                onChange={(e) => onUpdateLayout({ pageColor: e.target.value })}
                className="h-7 rounded-md border bg-background px-1.5 text-xs"
              >
                <option value="#FFFFFF">White</option>
                <option value="#FEFCE8">Warm Cream</option>
                <option value="#FAF7F2">Eggshell Warm</option>
                <option value="#EFE6DA">Earthy Clay</option>
                <option value="#F4EFE2">Dutch White</option>
                <option value="#F0FDF4">Soft Mint</option>
                <option value="#F4FAFB">Clean Azure</option>
                <option value="#0F172A">Night Slate</option>
                <option value="#191330">Royal Plum Dark</option>
                <option value="#0E0E10">Obsidian Black</option>
              </select>

              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => setPalettesOpen(true)}
                className="gap-1 border-indigo-500/35 text-indigo-600 dark:text-indigo-300"
              >
                <Palette className="h-3.5 w-3.5" />
                50 Palettes
              </Button>

              <select
                value={pageLayout.watermark || ''}
                onChange={(e) => onUpdateLayout({ watermark: e.target.value || undefined })}
                className="h-7 rounded-md border bg-background px-1.5 text-xs"
              >
                <option value="">No Watermark</option>
                <option value="CONFIDENTIAL">CONFIDENTIAL</option>
                <option value="DRAFT">DRAFT</option>
                <option value="SAMPLE">SAMPLE</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5 text-xs">
              <Input
                value={pageLayout.headerText}
                onChange={(e) => onUpdateLayout({ headerText: e.target.value })}
                placeholder="Header..."
                className="h-7 w-28 text-xs"
              />
              <Input
                value={pageLayout.footerText}
                onChange={(e) => onUpdateLayout({ footerText: e.target.value })}
                placeholder="Footer..."
                className="h-7 w-28 text-xs"
              />
              <label className="flex items-center gap-1 cursor-pointer ml-1">
                <input
                  type="checkbox"
                  checked={pageLayout.showPageNumbers}
                  onChange={(e) => onUpdateLayout({ showPageNumbers: e.target.checked })}
                />
                <span>Page #</span>
              </label>
            </div>
          </>
        )}

        {tab === 'review' && (
          <>
            <Button
              variant="outline"
              size="xs"
              onClick={onAddComment}
              className="gap-1.5"
            >
              <MessageSquarePlus className="h-3.5 w-3.5 text-indigo-500" />
              New Comment
            </Button>
            <Button
              variant={showComments ? 'secondary' : 'outline'}
              size="xs"
              onClick={onToggleComments}
              className="gap-1.5"
            >
              Comments ({commentsCount})
            </Button>
            <Button
              variant={trackChanges ? 'secondary' : 'outline'}
              size="xs"
              onClick={onToggleTrackChanges}
              className={cn('gap-1.5', trackChanges && 'border-amber-500 text-amber-600')}
            >
              <FileCheck2 className="h-3.5 w-3.5" />
              {trackChanges ? 'Suggesting ON' : 'Track Suggestions'}
            </Button>
            <Button
              variant="outline"
              size="xs"
              onClick={onOpenStatsModal}
              className="gap-1.5"
            >
              <BarChart2 className="h-3.5 w-3.5" />
              Word Count &amp; Readability
            </Button>
            <Button
              variant={readingAloud ? 'secondary' : 'outline'}
              size="xs"
              onClick={onToggleReadAloud}
              className="gap-1.5"
            >
              {readingAloud ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              {readingAloud ? 'Stop Reading' : 'Read Aloud'}
            </Button>
            <Button
              variant={dictating ? 'destructive' : 'outline'}
              size="xs"
              onClick={onToggleDictate}
              className="gap-1.5"
            >
              {dictating ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
              {dictating ? 'Stop Dictation' : 'Dictate'}
            </Button>

            <div className="mx-1 h-4 w-px bg-border" />

            <Button
              variant={showGrammarPanel ? 'secondary' : 'default'}
              size="xs"
              onClick={onRunGrammarScan}
              className="gap-1.5 bg-[#2B579A] text-white hover:bg-[#1e3f73]"
            >
              <SpellCheck2 className="h-3.5 w-3.5" />
              Check Grammar{grammarCount > 0 ? ` (${grammarCount})` : ''}
            </Button>
            <Button
              variant={autoCorrectEnabled ? 'secondary' : 'outline'}
              size="xs"
              onClick={onToggleAutoCorrect}
              className={cn(
                'gap-1',
                autoCorrectEnabled && 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              )}
              title="Toggle automatic typo fixing when pressing Space or Enter"
            >
              Auto-Correct: {autoCorrectEnabled ? 'ON' : 'OFF'}
            </Button>
            <Button
              variant={grammarCheckEnabled ? 'secondary' : 'outline'}
              size="xs"
              onClick={onToggleGrammarCheck}
              className={cn(
                'gap-1',
                grammarCheckEnabled && 'border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300'
              )}
              title="Toggle live Grammar AI checker"
            >
              Grammar AI: {grammarCheckEnabled ? 'ON' : 'OFF'}
            </Button>
            <Button
              variant={aiSuggestEnabled ? 'secondary' : 'outline'}
              size="xs"
              onClick={onToggleAiSuggest}
              className={cn(
                'gap-1',
                aiSuggestEnabled && 'border-violet-500/40 bg-violet-500/10 text-violet-700 dark:text-violet-300'
              )}
              title="Toggle real-time AI sentence continuation suggestions"
            >
              <Wand2 className="h-3 w-3" />
              AI Suggest: {aiSuggestEnabled ? 'ON' : 'OFF'}
            </Button>
            <Button
              variant={spaceAcceptsSuggestion ? 'secondary' : 'outline'}
              size="xs"
              onClick={onToggleSpaceAccept}
              disabled={!aiSuggestEnabled}
              className={cn(
                'gap-1',
                spaceAcceptsSuggestion &&
                  aiSuggestEnabled &&
                  'border-indigo-500/40 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300'
              )}
              title="When ON, pressing Space adds the suggested AI text automatically"
            >
              Space Accept: {spaceAcceptsSuggestion ? 'ON' : 'OFF'}
            </Button>
          </>
        )}

        {tab === 'view' && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-muted-foreground">Zoom:</span>
            {[0.8, 1, 1.2].map((z) => (
              <Button
                key={z}
                variant={zoom === z ? 'secondary' : 'ghost'}
                size="xs"
                onClick={() => onSetZoom(z)}
              >
                {Math.round(z * 100)}%
              </Button>
            ))}
            <div className="border-l pl-2 flex items-center gap-1">
              <Button
                variant={readMode ? 'secondary' : 'ghost'}
                size="xs"
                onClick={onToggleReadMode}
                className="gap-1"
              >
                <BookOpen className="h-3.5 w-3.5" />
                Read Mode
              </Button>
              <Button
                variant={showRuler ? 'secondary' : 'ghost'}
                size="xs"
                onClick={onToggleRuler}
                className="gap-1"
              >
                <Ruler className="h-3.5 w-3.5" />
                Ruler
              </Button>
              <Button
                variant={showOutline ? 'secondary' : 'ghost'}
                size="xs"
                onClick={onToggleOutline}
                className="gap-1"
              >
                <ListTree className="h-3.5 w-3.5" />
                Outline
              </Button>
              <Button
                variant={focusMode ? 'secondary' : 'ghost'}
                size="xs"
                onClick={onToggleFocusMode}
                className="gap-1"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                Focus
              </Button>
            </div>
            <div className="border-l pl-2 flex items-center gap-1">
              <Button variant="ghost" size="xs" onClick={() => onDownloadTextFormat('md')} className="gap-1">
                <Download className="h-3 w-3" />
                .md
              </Button>
              <Button variant="ghost" size="xs" onClick={() => onDownloadTextFormat('html')} className="gap-1">
                <Download className="h-3 w-3" />
                .html
              </Button>
              <Button variant="ghost" size="xs" onClick={() => onDownloadTextFormat('txt')} className="gap-1">
                <Download className="h-3 w-3" />
                .txt
              </Button>
            </div>
          </div>
        )}
      </div>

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
