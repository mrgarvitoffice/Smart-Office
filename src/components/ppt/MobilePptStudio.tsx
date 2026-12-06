'use client';

import React, { useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  AreaChart,
  ArrowRight,
  BarChart3,
  Bold,
  Circle,
  Copy,
  Diamond,
  Eye,
  EyeOff,
  GitBranch,
  Grid,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  LineChart,
  Palette,
  PieChart,
  Play,
  Plus,
  Redo2,
  SlidersHorizontal,
  Sparkles,
  Square,
  Star,
  StickyNote,
  Table as TableIcon,
  Trash2,
  Triangle,
  Type,
  Undo2,
  Wand2,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DECK_THEMES } from '@/lib/themes';
import { cn } from '@/lib/utils';
import type {
  ShapeKind,
  Slide,
  SlideElement,
  SlideLayoutType,
  SlideTransition,
  TextElement,
} from '@/types/documents';
import { PPT_LAYOUT_OPTIONS } from './PptRibbon';
import { SlideDesignsDialog } from './SlideDesignsDialog';

const TRANSITIONS: { id: SlideTransition; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'fade', label: 'Fade' },
  { id: 'slide', label: 'Slide' },
  { id: 'push', label: 'Push' },
  { id: 'wipe', label: 'Wipe' },
  { id: 'zoom', label: 'Zoom' },
  { id: 'morph', label: 'Morph' },
];

type MobilePptSheet = 'none' | 'slides' | 'insert' | 'design';

interface MobilePptStudioProps {
  slides: Slide[];
  activeSlide: Slide;
  activeSlideIndex: number;
  themeId: string;
  aspectRatio: '16:9' | '4:3' | '1:1' | '9:16';
  selectedElement: SlideElement | undefined;
  showGrid: boolean;
  showNotes: boolean;
  showInspector: boolean;
  jarvisOpen: boolean;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onSelectSlide: (id: string) => void;
  onAddSlide: (layout: SlideLayoutType) => void;
  onDuplicateSlide: (id: string) => void;
  onDeleteSlide: (id: string) => void;
  onToggleHideSlide: (id: string) => void;
  onSetLayout: (layout: SlideLayoutType) => void;
  onApplyTheme: (themeId: string) => void;
  onSetAspectRatio: (ar: '16:9' | '4:3' | '1:1' | '9:16') => void;
  onSetTransition: (t: SlideTransition) => void;
  onAddTextBox: () => void;
  onAddShape: (shape: ShapeKind) => void;
  onOpenImageModal: () => void;
  onOpenFlowchartModal: () => void;
  onAddChart: (chartType: 'bar' | 'line' | 'pie' | 'area') => void;
  onAddTable: (rows: number, cols: number) => void;
  onUpdateSelected: (patch: Partial<SlideElement>) => void;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
  onTidySlide: () => void;
  onToggleGrid: () => void;
  onToggleNotes: () => void;
  onToggleInspector: (open: boolean) => void;
  onToggleJarvis: (open: boolean) => void;
  onPresent: () => void;
}

export function MobilePptTopBar({
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onOpenFlowchartModal,
  onOpenImageModal,
  onAddTextBox,
  onPresent,
}: Pick<
  MobilePptStudioProps,
  | 'onUndo'
  | 'onRedo'
  | 'canUndo'
  | 'canRedo'
  | 'onOpenFlowchartModal'
  | 'onOpenImageModal'
  | 'onAddTextBox'
  | 'onPresent'
>) {
  return (
    <div className="flex md:hidden items-center justify-between gap-1 border-b bg-card px-2 py-1.5 text-xs shrink-0">
      <div className="flex items-center gap-1 overflow-x-auto">
        <Button type="button" variant="ghost" size="icon" className="h-7 w-7 shrink-0" disabled={!canUndo} onClick={onUndo} title="Undo">
          <Undo2 className="h-3.5 w-3.5" />
        </Button>
        <Button type="button" variant="ghost" size="icon" className="h-7 w-7 shrink-0" disabled={!canRedo} onClick={onRedo} title="Redo">
          <Redo2 className="h-3.5 w-3.5" />
        </Button>
        <Button type="button" variant="outline" size="xs" onClick={onAddTextBox} className="h-7 shrink-0 gap-1 px-2">
          <Type className="h-3.5 w-3.5" />
          Text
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
        <Button type="button" variant="outline" size="xs" onClick={onOpenImageModal} className="h-7 shrink-0 gap-1 px-2">
          <ImageIcon className="h-3.5 w-3.5" />
          Image
        </Button>
      </div>
      <Button
        type="button"
        size="xs"
        onClick={onPresent}
        className="h-7 shrink-0 gap-1 bg-[#D24726] px-2.5 text-white hover:bg-[#b93d20]"
      >
        <Play className="h-3 w-3 fill-current" />
        Present
      </Button>
    </div>
  );
}

export function MobilePptStudioDock({
  slides,
  activeSlide,
  activeSlideIndex,
  themeId,
  aspectRatio,
  selectedElement,
  showGrid,
  showNotes,
  showInspector,
  jarvisOpen,
  onSelectSlide,
  onAddSlide,
  onDuplicateSlide,
  onDeleteSlide,
  onToggleHideSlide,
  onSetLayout,
  onApplyTheme,
  onSetAspectRatio,
  onSetTransition,
  onAddTextBox,
  onAddShape,
  onOpenImageModal,
  onOpenFlowchartModal,
  onAddChart,
  onAddTable,
  onUpdateSelected,
  onDuplicateSelected,
  onDeleteSelected,
  onTidySlide,
  onToggleGrid,
  onToggleNotes,
  onToggleInspector,
  onToggleJarvis,
}: MobilePptStudioProps) {
  const [sheet, setSheet] = useState<MobilePptSheet>('none');
  const [designsOpen, setDesignsOpen] = useState(false);

  const textEl = selectedElement?.type === 'text' ? (selectedElement as TextElement) : undefined;

  const openSheet = (target: MobilePptSheet) => {
    onToggleInspector(false);
    onToggleJarvis(false);
    setSheet((prev) => (prev === target ? 'none' : target));
  };

  return (
    <div className="md:hidden">
      {/* Contextual Selected Element Quick Toolbar */}
      {selectedElement && sheet === 'none' && !showInspector && !jarvisOpen && (
        <div className="flex items-center gap-1 border-t bg-muted/40 px-2 py-1 overflow-x-auto text-xs shrink-0">
          {textEl && (
            <>
              <Button
                type="button"
                variant={textEl.fontWeight === 'bold' ? 'secondary' : 'ghost'}
                size="xs"
                onClick={() =>
                  onUpdateSelected({ fontWeight: textEl.fontWeight === 'bold' ? 'normal' : 'bold' })
                }
                className="h-7 px-2"
              >
                <Bold className="h-3.5 w-3.5" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => onUpdateSelected({ align: 'left' })}
                className="h-7 px-1.5"
              >
                <AlignLeft className="h-3.5 w-3.5" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => onUpdateSelected({ align: 'center' })}
                className="h-7 px-1.5"
              >
                <AlignCenter className="h-3.5 w-3.5" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => onUpdateSelected({ align: 'right' })}
                className="h-7 px-1.5"
              >
                <AlignRight className="h-3.5 w-3.5" />
              </Button>
            </>
          )}
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() => {
              setSheet('none');
              onToggleInspector(true);
            }}
            className="h-7 shrink-0 gap-1"
          >
            <SlidersHorizontal className="h-3 w-3" />
            Style &amp; Animate
          </Button>
          <Button type="button" variant="ghost" size="xs" onClick={onDuplicateSelected} className="h-7 px-2">
            <Copy className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={onDeleteSelected}
            className="h-7 px-2 text-destructive"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}

      {/* Slides Manager Bottom Sheet */}
      {sheet === 'slides' && (
        <div className="fixed inset-x-0 bottom-12 top-[34vh] z-30 flex flex-col rounded-t-2xl border-t bg-card shadow-2xl p-3 space-y-3 animate-fade-up">
          <div className="flex items-center justify-between border-b pb-2">
            <span className="text-xs font-semibold flex items-center gap-1.5">
              <Layers className="h-4 w-4 text-[#D24726]" />
              Slides ({slides.length})
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                size="xs"
                onClick={() => onAddSlide('title-content')}
                className="h-7 gap-1 bg-[#D24726] text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Slide
              </Button>
              <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => setSheet('none')}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2">
            {slides.map((s, idx) => (
              <div
                key={s.id}
                onClick={() => onSelectSlide(s.id)}
                className={cn(
                  'flex items-center justify-between gap-2 rounded-xl border p-2.5 text-xs',
                  s.id === activeSlide.id ? 'border-[#D24726] bg-[#D24726]/10' : 'bg-background',
                  s.hidden && 'opacity-50'
                )}
              >
                <div className="min-w-0">
                  <div className="font-semibold">
                    Slide {idx + 1} {s.hidden ? '(Hidden)' : ''}
                  </div>
                  <div className="text-[11px] text-muted-foreground capitalize">
                    Layout: {s.layout}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-7 w-7"
                    onClick={() => onDuplicateSlide(s.id)}
                    title="Duplicate slide"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-7 w-7"
                    onClick={() => onToggleHideSlide(s.id)}
                    title={s.hidden ? 'Show slide' : 'Hide slide'}
                  >
                    {s.hidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  </Button>
                  {slides.length > 1 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-7 w-7 text-destructive"
                      onClick={() => onDeleteSlide(s.id)}
                      title="Delete slide"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* + Insert Touch Sheet */}
      {sheet === 'insert' && (
        <div className="fixed inset-x-0 bottom-12 top-[32vh] z-30 flex flex-col rounded-t-2xl border-t bg-card shadow-2xl p-3.5 space-y-3 overflow-y-auto animate-fade-up">
          <div className="flex items-center justify-between border-b pb-2">
            <span className="text-xs font-semibold flex items-center gap-1.5">
              <Plus className="h-4 w-4 text-[#D24726]" />
              Insert onto Slide {activeSlideIndex + 1}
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
                onAddTextBox();
                setSheet('none');
              }}
              className="h-11 justify-start gap-2"
            >
              <Type className="h-4 w-4" />
              Text Box
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                onAddTable(4, 3);
                setSheet('none');
              }}
              className="h-11 justify-start gap-2"
            >
              <TableIcon className="h-4 w-4" />
              Table (4×3)
            </Button>
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
              Charts
            </span>
            <div className="grid grid-cols-4 gap-1.5">
              {[
                { type: 'bar' as const, label: 'Bar', Icon: BarChart3 },
                { type: 'line' as const, label: 'Line', Icon: LineChart },
                { type: 'pie' as const, label: 'Pie', Icon: PieChart },
                { type: 'area' as const, label: 'Area', Icon: AreaChart },
              ].map(({ type, label, Icon }) => (
                <Button
                  key={type}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    onAddChart(type);
                    setSheet('none');
                  }}
                  className="h-10 flex-col gap-0.5 text-[10px]"
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </Button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
              Shapes &amp; Diagram Nodes
            </span>
            <div className="grid grid-cols-4 gap-1.5">
              {(
                [
                  { shape: 'roundRect', label: 'Card', Icon: Square },
                  { shape: 'pill', label: 'Pill', Icon: Square },
                  { shape: 'diamond', label: 'Diamond', Icon: Diamond },
                  { shape: 'circle', label: 'Circle', Icon: Circle },
                  { shape: 'triangle', label: 'Triangle', Icon: Triangle },
                  { shape: 'arrowRight', label: 'Arrow', Icon: ArrowRight },
                  { shape: 'star', label: 'Star', Icon: Star },
                ] as { shape: ShapeKind; label: string; Icon: typeof Square }[]
              ).map(({ shape, label, Icon }) => (
                <Button
                  key={shape}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    onAddShape(shape);
                    setSheet('none');
                  }}
                  className="h-10 flex-col gap-0.5 text-[10px]"
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </Button>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  onTidySlide();
                  setSheet('none');
                }}
                className="h-10 flex-col gap-0.5 text-[10px] border-indigo-500/30 text-indigo-600 dark:text-indigo-300"
              >
                <Wand2 className="h-3.5 w-3.5" />
                Tidy Grid
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Design & Transitions Touch Sheet */}
      {sheet === 'design' && (
        <div className="fixed inset-x-0 bottom-12 top-[30vh] z-30 flex flex-col rounded-t-2xl border-t bg-card shadow-2xl p-3.5 space-y-3 overflow-y-auto animate-fade-up">
          <div className="flex items-center justify-between border-b pb-2">
            <span className="text-xs font-semibold flex items-center gap-1.5">
              <Palette className="h-4 w-4 text-[#D24726]" />
              Design, Layout &amp; Motion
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
              setDesignsOpen(true);
            }}
            className="w-full h-10 justify-between border-indigo-500/40 bg-indigo-500/5 text-indigo-600 dark:text-indigo-300"
          >
            <span className="flex items-center gap-2 font-semibold text-xs">
              <Palette className="h-4 w-4" />
              All {DECK_THEMES.length} Studio &amp; Awwwards Designs
            </span>
            <span className="text-[11px]">Browse →</span>
          </Button>

          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold text-muted-foreground uppercase">
              Slide Layout
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {PPT_LAYOUT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSetLayout(opt.id)}
                  className={cn(
                    'rounded-lg border px-2 py-2 text-[11px] font-medium truncate',
                    activeSlide.layout === opt.id
                      ? 'border-[#D24726] bg-[#D24726]/10 text-[#D24726]'
                      : 'hover:bg-accent'
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold text-muted-foreground uppercase">
              Slide Transition
            </span>
            <div className="flex flex-wrap gap-1.5">
              {TRANSITIONS.map((tr) => (
                <button
                  key={tr.id}
                  type="button"
                  onClick={() => onSetTransition(tr.id)}
                  className={cn(
                    'rounded-full border px-3 py-1 text-[11px] font-medium',
                    (activeSlide.transition || 'none') === tr.id
                      ? 'border-[#D24726] bg-[#D24726]/10 text-[#D24726]'
                      : 'text-muted-foreground'
                  )}
                >
                  {tr.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
            <label className="space-y-1">
              <span className="text-[10px] font-semibold uppercase text-muted-foreground">Aspect Ratio</span>
              <select
                value={aspectRatio}
                onChange={(e) => onSetAspectRatio(e.target.value as '16:9' | '4:3' | '1:1' | '9:16')}
                className="h-8 w-full rounded-lg border bg-background px-2 text-xs"
              >
                <option value="16:9">16:9 Wide</option>
                <option value="4:3">4:3 Classic</option>
                <option value="1:1">1:1 Square</option>
                <option value="9:16">9:16 Story</option>
              </select>
            </label>
            <div className="grid grid-cols-2 gap-1.5 items-end">
              <Button type="button" variant={showGrid ? 'secondary' : 'outline'} size="sm" onClick={onToggleGrid} className="h-8 gap-1 text-xs">
                <Grid className="h-3.5 w-3.5" />
                Grid
              </Button>
              <Button type="button" variant={showNotes ? 'secondary' : 'outline'} size="sm" onClick={onToggleNotes} className="h-8 gap-1 text-xs">
                <StickyNote className="h-3.5 w-3.5" />
                Notes
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Native Mobile App Navigation */}
      <nav
        aria-label="Mobile PowerPoint controls"
        className="flex shrink-0 items-center justify-around border-t bg-card/95 backdrop-blur-md px-1 py-1.5 text-[10px] font-medium z-20"
      >
        <button
          type="button"
          onClick={() => openSheet('slides')}
          className={cn(
            'flex flex-col items-center gap-0.5 rounded-lg px-2.5 py-1',
            sheet === 'slides' ? 'text-[#D24726] bg-[#D24726]/10' : 'text-muted-foreground'
          )}
        >
          <Layers className="h-4 w-4" />
          <span>Slides ({slides.length})</span>
        </button>

        <button
          type="button"
          onClick={() => openSheet('insert')}
          className={cn(
            'flex flex-col items-center gap-0.5 rounded-lg px-2.5 py-1',
            sheet === 'insert' ? 'text-[#D24726] bg-[#D24726]/10' : 'text-muted-foreground'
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
            sheet === 'design' ? 'text-[#D24726] bg-[#D24726]/10' : 'text-muted-foreground'
          )}
        >
          <LayoutGrid className="h-4 w-4" />
          <span>Design</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setSheet('none');
            onToggleJarvis(false);
            onToggleInspector(!showInspector);
          }}
          className={cn(
            'flex flex-col items-center gap-0.5 rounded-lg px-2.5 py-1',
            showInspector ? 'text-[#D24726] bg-[#D24726]/10' : 'text-muted-foreground'
          )}
        >
          <SlidersHorizontal className="h-4 w-4" />
          <span>Properties</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setSheet('none');
            onToggleInspector(false);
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

      <SlideDesignsDialog
        open={designsOpen}
        onOpenChange={setDesignsOpen}
        themeId={themeId}
        onApplyTheme={onApplyTheme}
      />
    </div>
  );
}
