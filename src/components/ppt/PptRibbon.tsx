'use client';

import React, { useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  AreaChart,
  ArrowDown,
  ArrowRight,
  BarChart3,
  Bold,
  Circle,
  Copy,
  Diamond,
  GitBranch,
  Grid,
  Image as ImageIcon,
  Italic,
  LayoutGrid,
  LayoutTemplate,
  LineChart,
  Maximize2,
  Minus,
  Paintbrush,
  Palette,
  PieChart,
  Play,
  Plus,
  Redo2,
  Square,
  Star,
  StickyNote,
  Table as TableIcon,
  Trash2,
  Triangle,
  Type,
  Underline,
  Undo2,
  Wand2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DECK_THEMES, getDeckTheme } from '@/lib/themes';
import { SlideDesignsDialog } from './SlideDesignsDialog';
import { cn } from '@/lib/utils';
import type {
  ShapeKind,
  Slide,
  SlideElement,
  SlideLayoutType,
  SlideTransition,
  TextElement,
} from '@/types/documents';

export type PptRibbonTab = 'home' | 'insert' | 'design' | 'transitions' | 'view';

interface PptRibbonProps {
  slide: Slide | undefined;
  themeId: string;
  aspectRatio: '16:9' | '4:3' | '1:1' | '9:16';
  selectedElement: SlideElement | undefined;
  selectedCount: number;
  formatPainterActive: boolean;
  zoom: number;
  showGrid: boolean;
  showNotes: boolean;
  showInspector: boolean;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onAddSlide: (layout: SlideLayoutType) => void;
  onDuplicateSlide: () => void;
  onDeleteSlide: () => void;
  onSetLayout: (layout: SlideLayoutType) => void;
  onApplyTheme: (themeId: string) => void;
  onSetAspectRatio: (ar: '16:9' | '4:3' | '1:1' | '9:16') => void;
  onSetTransition: (transition: SlideTransition) => void;
  onApplyTransitionAll: (transition: SlideTransition) => void;
  onAddTextBox: () => void;
  onAddShape: (shapeType: ShapeKind) => void;
  onOpenImageModal: () => void;
  onOpenFlowchartModal: () => void;
  onAddChart: (chartType: 'bar' | 'line' | 'pie' | 'area') => void;
  onAddTable: (rows: number, cols: number) => void;
  onUpdateSelected: (patch: Partial<SlideElement>) => void;
  onDeleteSelected: () => void;
  onDuplicateSelected: () => void;
  onToggleFormatPainter: () => void;
  onAlignElements: (mode: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom' | 'distH' | 'distV') => void;
  onTidySlide: () => void;
  onSetSlideBg: (color: string | undefined) => void;
  onSetZoom: (z: number) => void;
  onToggleGrid: () => void;
  onToggleNotes: () => void;
  onToggleInspector: () => void;
  focusMode: boolean;
  onToggleFocusMode: () => void;
  onPresent: () => void;
}

export const PPT_LAYOUT_OPTIONS: { id: SlideLayoutType; label: string }[] = [
  { id: 'title', label: 'Title Cover' },
  { id: 'bento-grid', label: 'Bento Grid (4 Cards)' },
  { id: 'kpi-stats', label: 'KPI Metrics (3 Stats)' },
  { id: 'flowchart', label: 'Process Flowchart' },
  { id: 'timeline', label: 'Timeline Roadmap' },
  { id: 'comparison', label: 'Comparison (Vs)' },
  { id: 'two-column', label: 'Two Column Cards' },
  { id: 'image-text', label: 'Image + Narrative' },
  { id: 'chart', label: 'Chart + Insights' },
  { id: 'table', label: 'Data Table' },
  { id: 'quote', label: 'Quote / Closing' },
  { id: 'title-content', label: 'Content Card' },
  { id: 'section-header', label: 'Section Divider' },
  { id: 'blank', label: 'Blank' },
];

const TRANSITION_OPTIONS: { id: SlideTransition; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'fade', label: 'Fade' },
  { id: 'slide', label: 'Slide' },
  { id: 'push', label: 'Push' },
  { id: 'wipe', label: 'Wipe' },
  { id: 'zoom', label: 'Zoom' },
  { id: 'morph', label: 'Morph' },
];

export function PptRibbon({
  slide,
  themeId,
  aspectRatio,
  selectedElement,
  selectedCount,
  formatPainterActive,
  zoom,
  showGrid,
  showNotes,
  showInspector,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onAddSlide,
  onDuplicateSlide,
  onDeleteSlide,
  onSetLayout,
  onApplyTheme,
  onSetAspectRatio,
  onSetTransition,
  onApplyTransitionAll,
  onAddTextBox,
  onAddShape,
  onOpenImageModal,
  onOpenFlowchartModal,
  onAddChart,
  onAddTable,
  onUpdateSelected,
  onDeleteSelected,
  onDuplicateSelected,
  onToggleFormatPainter,
  onAlignElements,
  onTidySlide,
  onSetSlideBg,
  onSetZoom,
  onToggleGrid,
  onToggleNotes,
  onToggleInspector,
  focusMode,
  onToggleFocusMode,
  onPresent,
}: PptRibbonProps) {
  const [tab, setTab] = useState<PptRibbonTab>('home');
  const [layoutMenuOpen, setLayoutMenuOpen] = useState(false);
  const [alignMenuOpen, setAlignMenuOpen] = useState(false);
  const [designsOpen, setDesignsOpen] = useState(false);

  const textEl = selectedElement?.type === 'text' ? (selectedElement as TextElement) : undefined;

  return (
    <div className="hidden md:block border-b bg-card select-none">
      {/* Ribbon Tab Headers */}
      <div className="flex items-center justify-between border-b px-2 sm:px-3 h-8 gap-1">
        <div className="flex items-center gap-0.5 sm:gap-1 overflow-x-auto">
          {(['home', 'insert', 'design', 'transitions', 'view'] as PptRibbonTab[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={cn(
                'relative h-8 shrink-0 px-2.5 sm:px-3 text-xs font-medium capitalize transition-colors',
                tab === t
                  ? 'text-[#D24726] after:absolute after:inset-x-1 after:bottom-0 after:h-0.5 after:bg-[#D24726] after:rounded-full'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {t}
            </button>
          ))}
        </div>

        <Button
          size="xs"
          onClick={onPresent}
          className="h-6 gap-1.5 bg-[#D24726] text-white hover:bg-[#b93d20]"
        >
          <Play className="h-3 w-3 fill-current" />
          Present
        </Button>
      </div>

      {/* Ribbon Tool Controls (swipeable single row on mobile portrait, wrapped on desktop) */}
      <div className="relative z-30 flex min-h-[46px] flex-nowrap overflow-x-auto md:flex-wrap md:overflow-visible items-center gap-1.5 px-3 py-1.5">
        {tab === 'home' && (
          <>
            {/* History */}
            <div className="flex items-center gap-0.5 border-r pr-2">
              <Button variant="ghost" size="xs" disabled={!canUndo} onClick={onUndo} title="Undo">
                <Undo2 className="h-3.5 w-3.5" />
              </Button>
              <Button variant="ghost" size="xs" disabled={!canRedo} onClick={onRedo} title="Redo">
                <Redo2 className="h-3.5 w-3.5" />
              </Button>
            </div>

            {/* Slide actions */}
            <div className="relative flex items-center gap-1 border-r pr-2">
              <Button
                variant="outline"
                size="xs"
                onClick={() => onAddSlide('title-content')}
                className="gap-1"
              >
                <Plus className="h-3.5 w-3.5 text-[#D24726]" />
                New Slide
              </Button>
              <Button
                variant="ghost"
                size="xs"
                onClick={() => {
                  setAlignMenuOpen(false);
                  setLayoutMenuOpen(!layoutMenuOpen);
                }}
                title="Change Slide Layout"
                className="gap-1"
              >
                <LayoutTemplate className="h-3.5 w-3.5" />
                Layout
              </Button>
              <Button variant="ghost" size="xs" onClick={onDuplicateSlide} title="Duplicate Slide">
                <Copy className="h-3.5 w-3.5" />
              </Button>
              <Button variant="ghost" size="xs" onClick={onDeleteSlide} title="Delete Slide">
                <Trash2 className="h-3.5 w-3.5" />
              </Button>

              {layoutMenuOpen && (
                <div className="fixed inset-x-3 top-32 md:inset-x-auto md:absolute md:left-0 md:top-full z-50 mt-1 md:w-52 max-h-80 overflow-y-auto rounded-xl border bg-popover p-1 shadow-xl">
                  {PPT_LAYOUT_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        onSetLayout(opt.id);
                        setLayoutMenuOpen(false);
                      }}
                      className={cn(
                        'block w-full rounded-lg px-2.5 py-1.5 text-left text-xs hover:bg-accent',
                        slide?.layout === opt.id && 'bg-accent font-semibold'
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Quick Insert */}
            <div className="flex items-center gap-1 border-r pr-2">
              <Button variant="ghost" size="xs" onClick={onAddTextBox} className="gap-1">
                <Type className="h-3.5 w-3.5" />
                Text
              </Button>
              <Button
                variant="ghost"
                size="xs"
                onClick={() => onAddShape('roundRect')}
                className="gap-1"
              >
                <Square className="h-3.5 w-3.5" />
                Shape
              </Button>
              <Button variant="ghost" size="xs" onClick={onOpenImageModal} className="gap-1">
                <ImageIcon className="h-3.5 w-3.5" />
                Image
              </Button>
              <Button variant="ghost" size="xs" onClick={onOpenFlowchartModal} className="gap-1">
                <GitBranch className="h-3.5 w-3.5 text-indigo-500" />
                Flowchart
              </Button>
            </div>

            {/* Typography Controls */}
            <div className="flex items-center gap-1 border-r pr-2">
              <select
                disabled={!textEl}
                value={textEl?.fontFamily || 'Plus Jakarta Sans'}
                onChange={(e) => onUpdateSelected({ fontFamily: e.target.value })}
                className="h-7 rounded-md border bg-background px-1.5 text-xs disabled:opacity-40"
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
                  <option value="Bangers">Bangers (Comic)</option>
                  <option value="Fira Code">Fira Code</option>
                  <option value="JetBrains Mono">JetBrains Mono</option>
                </optgroup>
              </select>

              <select
                disabled={!textEl}
                value={textEl?.fontSize || 20}
                onChange={(e) => onUpdateSelected({ fontSize: Number(e.target.value) })}
                className="h-7 w-14 rounded-md border bg-background px-1 text-xs disabled:opacity-40"
              >
                {[12, 14, 16, 18, 20, 24, 28, 32, 36, 40, 44, 54, 64].map((sz) => (
                  <option key={sz} value={sz}>
                    {sz}
                  </option>
                ))}
              </select>

              <Button
                variant={textEl?.fontWeight === 'bold' ? 'secondary' : 'ghost'}
                size="xs"
                disabled={!textEl}
                onClick={() =>
                  onUpdateSelected({
                    fontWeight: textEl?.fontWeight === 'bold' ? 'normal' : 'bold',
                  })
                }
              >
                <Bold className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant={textEl?.fontStyle === 'italic' ? 'secondary' : 'ghost'}
                size="xs"
                disabled={!textEl}
                onClick={() =>
                  onUpdateSelected({
                    fontStyle: textEl?.fontStyle === 'italic' ? 'normal' : 'italic',
                  })
                }
              >
                <Italic className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant={textEl?.textDecoration === 'underline' ? 'secondary' : 'ghost'}
                size="xs"
                disabled={!textEl}
                onClick={() =>
                  onUpdateSelected({
                    textDecoration:
                      textEl?.textDecoration === 'underline' ? 'none' : 'underline',
                  })
                }
              >
                <Underline className="h-3.5 w-3.5" />
              </Button>

              <input
                type="color"
                disabled={!textEl}
                value={textEl?.color || '#0F172A'}
                onChange={(e) => onUpdateSelected({ color: e.target.value })}
                title="Text color"
                className="h-6 w-6 cursor-pointer rounded border bg-transparent p-0.5 disabled:opacity-40"
              />

              <Button
                variant={textEl?.align === 'left' ? 'secondary' : 'ghost'}
                size="xs"
                disabled={!textEl}
                onClick={() => onUpdateSelected({ align: 'left' })}
              >
                <AlignLeft className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant={textEl?.align === 'center' ? 'secondary' : 'ghost'}
                size="xs"
                disabled={!textEl}
                onClick={() => onUpdateSelected({ align: 'center' })}
              >
                <AlignCenter className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant={textEl?.align === 'right' ? 'secondary' : 'ghost'}
                size="xs"
                disabled={!textEl}
                onClick={() => onUpdateSelected({ align: 'right' })}
              >
                <AlignRight className="h-3.5 w-3.5" />
              </Button>
            </div>

            {/* Selected element & Arrange actions */}
            <div className="relative flex items-center gap-1">
              <Button
                variant={formatPainterActive ? 'secondary' : 'ghost'}
                size="xs"
                disabled={!selectedElement && !formatPainterActive}
                onClick={onToggleFormatPainter}
                title="Format Painter — click to copy style, click next object to apply"
              >
                <Paintbrush className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="xs"
                disabled={selectedCount === 0}
                onClick={() => {
                  setLayoutMenuOpen(false);
                  setAlignMenuOpen(!alignMenuOpen);
                }}
                className="gap-1"
                title="Align & Distribute"
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Align
              </Button>
              <Button
                variant="ghost"
                size="xs"
                onClick={onTidySlide}
                className="gap-1"
                title="Auto-snap slide objects to clean grid"
              >
                <Wand2 className="h-3.5 w-3.5 text-indigo-500" />
                Tidy
              </Button>

              {alignMenuOpen && (
                <div className="fixed inset-x-3 top-32 md:inset-x-auto md:absolute md:left-0 md:top-full z-50 mt-1 md:w-44 rounded-xl border bg-popover p-1 shadow-xl">
                  {(
                    [
                      ['left', 'Align Left'],
                      ['center', 'Align Center'],
                      ['right', 'Align Right'],
                      ['top', 'Align Top'],
                      ['middle', 'Align Middle'],
                      ['bottom', 'Align Bottom'],
                      ...(selectedCount >= 3
                        ? ([
                            ['distH', 'Distribute Horizontally'],
                            ['distV', 'Distribute Vertically'],
                          ] as const)
                        : []),
                    ] as ReadonlyArray<
                      readonly [
                        'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom' | 'distH' | 'distV',
                        string,
                      ]
                    >
                  ).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        onAlignElements(mode);
                        setAlignMenuOpen(false);
                      }}
                      className="block w-full rounded-lg px-2.5 py-1.5 text-left text-xs hover:bg-accent"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}

              {selectedElement && (
                <>
                  <Button
                    variant="ghost"
                    size="xs"
                    onClick={onDuplicateSelected}
                    title="Duplicate element (Ctrl+D)"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="xs"
                    onClick={onDeleteSelected}
                    className="text-destructive hover:text-destructive"
                    title="Delete element (Del)"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </>
              )}
            </div>
          </>
        )}

        {tab === 'insert' && (
          <>
            <Button variant="outline" size="xs" onClick={onAddTextBox} className="gap-1.5">
              <Type className="h-3.5 w-3.5" />
              Text Box
            </Button>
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

            <div className="flex items-center gap-1 border-l pl-2">
              <span className="text-[11px] text-muted-foreground mr-1">Shapes:</span>
              <Button variant="ghost" size="xs" onClick={() => onAddShape('rect')} title="Rectangle">
                <Square className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="xs"
                onClick={() => onAddShape('roundRect')}
                title="Rounded Card"
              >
                <span className="h-3.5 w-3.5 rounded border-2 border-current inline-block" />
              </Button>
              <Button
                variant="ghost"
                size="xs"
                onClick={() => onAddShape('pill')}
                title="Pill Badge"
              >
                <span className="h-3 w-4 rounded-full border-2 border-current inline-block" />
              </Button>
              <Button
                variant="ghost"
                size="xs"
                onClick={() => onAddShape('diamond')}
                title="Flowchart Decision Diamond"
              >
                <Diamond className="h-3.5 w-3.5" />
              </Button>
              <Button variant="ghost" size="xs" onClick={() => onAddShape('circle')} title="Circle">
                <Circle className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="xs"
                onClick={() => onAddShape('triangle')}
                title="Triangle"
              >
                <Triangle className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="xs"
                onClick={() => onAddShape('arrowRight')}
                title="Right Arrow"
              >
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="xs"
                onClick={() => onAddShape('arrowDown')}
                title="Down Arrow"
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </Button>
              <Button variant="ghost" size="xs" onClick={() => onAddShape('star')} title="Star">
                <Star className="h-3.5 w-3.5" />
              </Button>
              <Button variant="ghost" size="xs" onClick={() => onAddShape('line')} title="Line">
                <Minus className="h-3.5 w-3.5" />
              </Button>
            </div>

            <div className="flex items-center gap-1 border-l pl-2">
              <span className="text-[11px] text-muted-foreground mr-1">Charts:</span>
              <Button variant="outline" size="xs" onClick={() => onAddChart('bar')} className="gap-1">
                <BarChart3 className="h-3.5 w-3.5" />
                Bar
              </Button>
              <Button
                variant="outline"
                size="xs"
                onClick={() => onAddChart('line')}
                className="gap-1"
              >
                <LineChart className="h-3.5 w-3.5" />
                Line
              </Button>
              <Button variant="outline" size="xs" onClick={() => onAddChart('area')} className="gap-1">
                <AreaChart className="h-3.5 w-3.5" />
                Area
              </Button>
              <Button variant="outline" size="xs" onClick={() => onAddChart('pie')} className="gap-1">
                <PieChart className="h-3.5 w-3.5" />
                Pie
              </Button>
            </div>

            <div className="flex items-center gap-1 border-l pl-2">
              <Button
                variant="outline"
                size="xs"
                onClick={() => onAddTable(4, 3)}
                className="gap-1.5"
              >
                <TableIcon className="h-3.5 w-3.5" />
                Table (4×3)
              </Button>
            </div>
          </>
        )}

        {tab === 'design' && (
          <>
            <Button
              variant="outline"
              size="xs"
              onClick={() => setDesignsOpen(true)}
              className="gap-1.5 border-indigo-500/40 text-indigo-600 dark:text-indigo-300 shrink-0"
            >
              <Palette className="h-3.5 w-3.5" />
              All {DECK_THEMES.length} Designs
            </Button>

            <div className="flex items-center gap-1.5 overflow-x-auto py-0.5 max-w-[68vw]">
              {DECK_THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onApplyTheme(t.id)}
                  className={cn(
                    'flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs transition-all shrink-0',
                    themeId === t.id
                      ? 'border-[#D24726] bg-[#D24726]/10 font-semibold'
                      : 'hover:bg-accent'
                  )}
                  title={t.description}
                >
                  <span
                    className="h-3.5 w-3.5 rounded-full border"
                    style={{ backgroundColor: t.bg, borderColor: t.accentColor }}
                  />
                  <span>{t.name}</span>
                  <span
                    className="h-2.5 w-2.5 rounded-sm"
                    style={{ backgroundColor: t.accentColor }}
                  />
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 border-l pl-2">
              <span className="text-[11px] text-muted-foreground">Size:</span>
              <select
                value={aspectRatio}
                onChange={(e) =>
                  onSetAspectRatio(e.target.value as '16:9' | '4:3' | '1:1' | '9:16')
                }
                className="h-7 rounded-md border bg-background px-1.5 text-xs"
              >
                <option value="16:9">16:9 Wide</option>
                <option value="4:3">4:3 Classic</option>
                <option value="1:1">1:1 Square</option>
                <option value="9:16">9:16 Story</option>
              </select>
              <span className="text-[11px] text-muted-foreground ml-1">Bg:</span>
              <input
                type="color"
                value={slide?.background?.color || getDeckTheme(themeId).bg}
                onChange={(e) => onSetSlideBg(e.target.value)}
                className="h-6 w-7 cursor-pointer rounded border p-0.5"
              />
              {slide?.background && (
                <Button variant="ghost" size="xs" onClick={() => onSetSlideBg(undefined)}>
                  Reset
                </Button>
              )}
            </div>
          </>
        )}

        {tab === 'transitions' && (
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-muted-foreground mr-1">Slide transition:</span>
            {TRANSITION_OPTIONS.map((tr) => (
              <Button
                key={tr.id}
                variant={(slide?.transition || 'none') === tr.id ? 'default' : 'outline'}
                size="xs"
                onClick={() => onSetTransition(tr.id)}
              >
                {tr.label}
              </Button>
            ))}
            <Button
              variant="ghost"
              size="xs"
              className="ml-2 text-xs"
              onClick={() => onApplyTransitionAll(slide?.transition || 'fade')}
            >
              Apply to All Slides
            </Button>
          </div>
        )}

        {tab === 'view' && (
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-muted-foreground">Zoom:</span>
            {[
              { label: 'Fit', value: 0 },
              { label: '50%', value: 0.5 },
              { label: '75%', value: 0.75 },
              { label: '100%', value: 1 },
            ].map((z) => (
              <Button
                key={z.label}
                variant={zoom === z.value ? 'secondary' : 'ghost'}
                size="xs"
                onClick={() => onSetZoom(z.value)}
              >
                {z.label}
              </Button>
            ))}
            <div className="border-l pl-2 flex items-center gap-1">
              <Button
                variant={showGrid ? 'secondary' : 'ghost'}
                size="xs"
                onClick={onToggleGrid}
                className="gap-1"
              >
                <Grid className="h-3.5 w-3.5" />
                Grid
              </Button>
              <Button
                variant={showNotes ? 'secondary' : 'ghost'}
                size="xs"
                onClick={onToggleNotes}
                className="gap-1"
              >
                <StickyNote className="h-3.5 w-3.5" />
                Notes
              </Button>
              <Button
                variant={showInspector ? 'secondary' : 'ghost'}
                size="xs"
                onClick={onToggleInspector}
              >
                Inspector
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
          </div>
        )}
      </div>

      <SlideDesignsDialog
        open={designsOpen}
        onOpenChange={setDesignsOpen}
        themeId={themeId}
        onApplyTheme={onApplyTheme}
      />
    </div>
  );
}
