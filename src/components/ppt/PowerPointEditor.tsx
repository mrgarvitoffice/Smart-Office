'use client';

import React, { useEffect, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { JarvisCommandBar } from '@/components/jarvis/JarvisCommandBar';
import { JarvisPanel } from '@/components/jarvis/JarvisPanel';
import { JarvisThinkingOverlay } from '@/components/jarvis/JarvisThinkingOverlay';
import { AppHeader } from '@/components/shared/AppHeader';
import { FlowchartDialog } from '@/components/shared/FlowchartDialog';
import { Button } from '@/components/ui/button';
import { getSlideDimensions } from '@/lib/slide-layouts';
import { getDeckTheme } from '@/lib/themes';
import { useOfficeStore } from '@/store/office-store';
import type {
  ChartElement,
  DeckDocument,
  ShapeKind,
  SlideElement,
  SlideLayoutType,
  SlideTransition,
  TableElement,
} from '@/types/documents';
import { ChartEditDialog, ImageInsertDialog, TableEditDialog } from './ElementModals';
import { MobilePptStudioDock, MobilePptTopBar } from './MobilePptStudio';
import { PptRibbon } from './PptRibbon';
import { PresentMode } from './PresentMode';
import { PropertiesPanel } from './PropertiesPanel';
import { SlideCanvas } from './SlideCanvas';
import { SlideSorter } from './SlideSorter';

interface PowerPointEditorProps {
  docId: string;
  onExecuteAIPrompt?: (prompt: string, signal: AbortSignal) => Promise<string>;
}

export function PowerPointEditor({ docId, onExecuteAIPrompt }: PowerPointEditorProps) {
  const activeDoc = useOfficeStore((s) => s.activeDoc);
  const loadingDoc = useOfficeStore((s) => s.loadingDoc);
  const loadDocument = useOfficeStore((s) => s.loadDocument);
  const dispatchCommand = useOfficeStore((s) => s.dispatchCommand);
  const undo = useOfficeStore((s) => s.undo);
  const redo = useOfficeStore((s) => s.redo);
  const undoStack = useOfficeStore((s) => s.undoStack);
  const redoStack = useOfficeStore((s) => s.redoStack);
  const activeSlideId = useOfficeStore((s) => s.activeSlideId);
  const setActiveSlideId = useOfficeStore((s) => s.setActiveSlideId);
  const selectedElementIds = useOfficeStore((s) => s.selectedElementIds);
  const setSelectedElementIds = useOfficeStore((s) => s.setSelectedElementIds);
  const aiTouchedIds = useOfficeStore((s) => s.aiTouchedIds);
  const recentHighlightIds = useOfficeStore((s) => s.recentHighlightIds);
  const jarvisOpen = useOfficeStore((s) => s.jarvisOpen);
  const setJarvisOpen = useOfficeStore((s) => s.setJarvisOpen);
  const setPendingPrompt = useOfficeStore((s) => s.setPendingPrompt);

  const [zoom, setZoom] = useState(0); // 0 = auto fit
  const [showGrid, setShowGrid] = useState(false);
  const [showNotes, setShowNotes] = useState(true);
  const [showInspector, setShowInspector] = useState(false);
  const [presenting, setPresenting] = useState(false);
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [flowchartModalOpen, setFlowchartModalOpen] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [copiedStyle, setCopiedStyle] = useState<Partial<SlideElement> | null>(null);
  const [editingChart, setEditingChart] = useState<ChartElement | null>(null);
  const [editingTable, setEditingTable] = useState<TableElement | null>(null);

  useEffect(() => {
    if (docId) void loadDocument(docId);
  }, [docId, loadDocument]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      if (window.innerWidth >= 1280) {
        setShowInspector(true);
      }
      if (window.innerWidth < 768) {
        setShowNotes(false);
      }
    }
  }, []);

  const deck = activeDoc?.type === 'ppt' ? (activeDoc as DeckDocument) : null;
  const activeSlideIndex = deck
    ? Math.max(
        0,
        deck.slides.findIndex((s) => s.id === activeSlideId)
      )
    : 0;
  const activeSlide = deck?.slides[activeSlideIndex] || deck?.slides[0];
  const selectedElement =
    activeSlide && selectedElementIds.length > 0
      ? activeSlide.elements.find((e) => e.id === selectedElementIds[0])
      : undefined;

  // Global keyboard shortcuts for PowerPoint editor
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditingInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.key === 'F5') {
        e.preventDefault();
        setPresenting(true);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        if (isEditingInput) return;
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        if (isEditingInput) return;
        e.preventDefault();
        redo();
        return;
      }

      if (isEditingInput || !activeSlide || !selectedElement) return;

      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        dispatchCommand(
          {
            type: 'deck.deleteElement',
            payload: { slideId: activeSlide.id, elementId: selectedElement.id },
          },
          'user',
          'Delete element'
        );
        setSelectedElementIds([]);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        duplicateSelectedElement();
      } else if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 2;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        dispatchCommand(
          {
            type: 'deck.updateElement',
            payload: {
              slideId: activeSlide.id,
              elementId: selectedElement.id,
              patch: { x: selectedElement.x + dx, y: selectedElement.y + dy },
            },
          },
          'user',
          'Move element'
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSlide, selectedElement, undo, redo]);

  const duplicateSelectedElement = () => {
    if (!activeSlide || !selectedElement) return;
    if (selectedElement.type === 'text') {
      dispatchCommand(
        {
          type: 'deck.addTextBox',
          payload: {
            ...selectedElement,
            slideId: activeSlide.id,
            x: selectedElement.x + 24,
            y: selectedElement.y + 24,
          },
        },
        'user',
        'Duplicate text box'
      );
    } else if (selectedElement.type === 'shape') {
      dispatchCommand(
        {
          type: 'deck.addShape',
          payload: {
            ...selectedElement,
            slideId: activeSlide.id,
            x: selectedElement.x + 24,
            y: selectedElement.y + 24,
          },
        },
        'user',
        'Duplicate shape'
      );
    } else if (selectedElement.type === 'image') {
      dispatchCommand(
        {
          type: 'deck.addImage',
          payload: {
            ...selectedElement,
            slideId: activeSlide.id,
            x: selectedElement.x + 24,
            y: selectedElement.y + 24,
          },
        },
        'user',
        'Duplicate image'
      );
    } else if (selectedElement.type === 'chart') {
      dispatchCommand(
        {
          type: 'deck.addChart',
          payload: {
            ...selectedElement,
            slideId: activeSlide.id,
            x: selectedElement.x + 24,
            y: selectedElement.y + 24,
          },
        },
        'user',
        'Duplicate chart'
      );
    } else if (selectedElement.type === 'table') {
      dispatchCommand(
        {
          type: 'deck.addTable',
          payload: {
            ...selectedElement,
            slideId: activeSlide.id,
            x: selectedElement.x + 24,
            y: selectedElement.y + 24,
          },
        },
        'user',
        'Duplicate table'
      );
    }
  };

  if (loadingDoc || !deck || !activeSlide) {
    return (
      <div className="flex h-[100dvh] md:h-screen flex-col overflow-hidden bg-background">
        <AppHeader moduleType="ppt" onRename={() => {}} />
        <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
          Loading presentation...
        </div>
      </div>
    );
  }

  const theme = getDeckTheme(deck.themeId);

  const handleAddTextBox = () =>
    dispatchCommand(
      {
        type: 'deck.addTextBox',
        payload: {
          slideId: activeSlide.id,
          x: 160,
          y: 180,
          width: 420,
          height: 90,
          text: 'Double-click to edit text',
          fontSize: 22,
          color: theme.bodyColor,
        },
      },
      'user',
      'Insert text box'
    );

  const handleAddShape = (shapeType: ShapeKind) =>
    dispatchCommand(
      {
        type: 'deck.addShape',
        payload: {
          slideId: activeSlide.id,
          shapeType,
          x: 260,
          y: 170,
          width: shapeType === 'line' ? 280 : 180,
          height: shapeType === 'line' ? 24 : 120,
          fill: theme.accentColor,
        },
      },
      'user',
      `Insert ${shapeType}`
    );

  const handleAddChart = (chartType: 'bar' | 'line' | 'pie' | 'area') =>
    dispatchCommand(
      {
        type: 'deck.addChart',
        payload: {
          slideId: activeSlide.id,
          chartType,
          title: 'Sample Metrics',
          x: 160,
          y: 120,
          width: 520,
          height: 310,
          data: [
            { label: 'Q1', value: 38 },
            { label: 'Q2', value: 58 },
            { label: 'Q3', value: 79 },
            { label: 'Q4', value: 104 },
          ],
        },
      },
      'user',
      `Insert ${chartType} chart`
    );

  const handleAddTable = (rowsCount: number, colsCount: number) => {
    const rows = Array.from({ length: rowsCount }, (_, r) =>
      Array.from({ length: colsCount }, (_, c) =>
        r === 0 ? `Header ${c + 1}` : `Cell ${r},${c + 1}`
      )
    );
    dispatchCommand(
      {
        type: 'deck.addTable',
        payload: {
          slideId: activeSlide.id,
          rows,
          headerRow: true,
          x: 140,
          y: 140,
          width: 640,
          height: 240,
        },
      },
      'user',
      'Insert table'
    );
  };

  const handleTidySlide = () => {
    const dims = getSlideDimensions(deck.aspectRatio);
    const store = useOfficeStore.getState();
    store.beginBatch('Tidy slide alignment', 'user');
    for (const el of activeSlide.elements) {
      const snapX = Math.max(0, Math.min(dims.width - el.width, Math.round(el.x / 12) * 12));
      const snapY = Math.max(0, Math.min(dims.height - el.height, Math.round(el.y / 12) * 12));
      if (snapX !== el.x || snapY !== el.y) {
        store.dispatchCommand(
          { type: 'deck.updateElement', payload: { slideId: activeSlide.id, elementId: el.id, patch: { x: snapX, y: snapY } } },
          'user'
        );
      }
    }
    store.commitBatch();
  };

  return (
    <div className="flex h-[100dvh] md:h-screen flex-col overflow-hidden bg-background">
      <AppHeader
        moduleType="ppt"
        onRename={(title) =>
          dispatchCommand({ type: 'deck.rename', payload: { title } }, 'user', 'Rename presentation')
        }
        rightActions={
          <Button
            variant={showInspector ? 'secondary' : 'outline'}
            size="sm"
            onClick={() => setShowInspector(!showInspector)}
            className="h-8 gap-1.5"
            title="Toggle Properties Inspector"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Properties</span>
          </Button>
        }
      />

      <MobilePptTopBar
        canUndo={undoStack.length > 0}
        canRedo={redoStack.length > 0}
        onUndo={undo}
        onRedo={redo}
        onAddTextBox={handleAddTextBox}
        onOpenFlowchartModal={() => setFlowchartModalOpen(true)}
        onOpenImageModal={() => setImageModalOpen(true)}
        onPresent={() => setPresenting(true)}
      />

      <PptRibbon
        slide={activeSlide}
        themeId={deck.themeId}
        aspectRatio={deck.aspectRatio}
        selectedElement={selectedElement}
        selectedCount={selectedElementIds.length}
        formatPainterActive={Boolean(copiedStyle)}
        zoom={zoom}
        showGrid={showGrid}
        showNotes={showNotes}
        showInspector={showInspector}
        canUndo={undoStack.length > 0}
        canRedo={redoStack.length > 0}
        onUndo={undo}
        onRedo={redo}
        onAddSlide={(layout: SlideLayoutType) =>
          dispatchCommand(
            {
              type: 'deck.createSlide',
              payload: { layout, index: activeSlideIndex + 1 },
            },
            'user',
            'Add slide'
          )
        }
        onDuplicateSlide={() =>
          dispatchCommand(
            { type: 'deck.duplicateSlide', payload: { slideId: activeSlide.id } },
            'user',
            'Duplicate slide'
          )
        }
        onDeleteSlide={() =>
          dispatchCommand(
            { type: 'deck.deleteSlide', payload: { slideId: activeSlide.id } },
            'user',
            'Delete slide'
          )
        }
        onSetLayout={(layout) =>
          dispatchCommand(
            { type: 'deck.setSlideLayout', payload: { slideId: activeSlide.id, layout } },
            'user',
            'Change slide layout'
          )
        }
        onApplyTheme={(themeId) =>
          dispatchCommand(
            { type: 'deck.applyTheme', payload: { themeId, recolorExisting: true } },
            'user',
            'Apply theme'
          )
        }
        onSetAspectRatio={(ar) =>
          dispatchCommand(
            { type: 'deck.setAspectRatio', payload: { aspectRatio: ar } },
            'user',
            `Resize deck to ${ar}`
          )
        }
        onToggleFormatPainter={() => {
          if (copiedStyle) {
            setCopiedStyle(null);
            return;
          }
          if (!selectedElement) return;
          const style: Record<string, unknown> = {
            shadowColor: selectedElement.shadowColor,
            shadowBlur: selectedElement.shadowBlur,
            shadowOffsetX: selectedElement.shadowOffsetX,
            shadowOffsetY: selectedElement.shadowOffsetY,
            opacity: selectedElement.opacity,
          };
          if (selectedElement.type === 'text') {
            style.color = selectedElement.color;
            style.fontFamily = selectedElement.fontFamily;
            style.fontSize = selectedElement.fontSize;
            style.fontWeight = selectedElement.fontWeight;
            style.backgroundColor = selectedElement.backgroundColor;
          } else if (selectedElement.type === 'shape') {
            style.fill = selectedElement.fill;
            style.stroke = selectedElement.stroke;
            style.strokeWidth = selectedElement.strokeWidth;
            style.cornerRadius = selectedElement.cornerRadius;
          }
          setCopiedStyle(style as Partial<SlideElement>);
        }}
        onAlignElements={(mode) => {
          const targets = activeSlide.elements.filter((e) => selectedElementIds.includes(e.id));
          if (targets.length === 0) return;
          const dims = getSlideDimensions(deck.aspectRatio);
          const store = useOfficeStore.getState();
          store.beginBatch(`Align ${mode}`, 'user');
          if (mode === 'distH' && targets.length >= 3) {
            const sorted = [...targets].sort((a, b) => a.x - b.x);
            const first = sorted[0];
            const last = sorted[sorted.length - 1];
            const totalW = sorted.reduce((acc, el) => acc + el.width, 0);
            const gap = (last.x + last.width - first.x - totalW) / (sorted.length - 1);
            let cursor = first.x;
            for (const el of sorted) {
              store.dispatchCommand(
                { type: 'deck.updateElement', payload: { slideId: activeSlide.id, elementId: el.id, patch: { x: Math.round(cursor) } } },
                'user'
              );
              cursor += el.width + gap;
            }
          } else if (mode === 'distV' && targets.length >= 3) {
            const sorted = [...targets].sort((a, b) => a.y - b.y);
            const first = sorted[0];
            const last = sorted[sorted.length - 1];
            const totalH = sorted.reduce((acc, el) => acc + el.height, 0);
            const gap = (last.y + last.height - first.y - totalH) / (sorted.length - 1);
            let cursor = first.y;
            for (const el of sorted) {
              store.dispatchCommand(
                { type: 'deck.updateElement', payload: { slideId: activeSlide.id, elementId: el.id, patch: { y: Math.round(cursor) } } },
                'user'
              );
              cursor += el.height + gap;
            }
          } else {
            const boxLeft = targets.length > 1 ? Math.min(...targets.map((t) => t.x)) : 0;
            const boxRight = targets.length > 1 ? Math.max(...targets.map((t) => t.x + t.width)) : dims.width;
            const boxTop = targets.length > 1 ? Math.min(...targets.map((t) => t.y)) : 0;
            const boxBottom = targets.length > 1 ? Math.max(...targets.map((t) => t.y + t.height)) : dims.height;
            for (const el of targets) {
              let patch: Partial<SlideElement> = {};
              if (mode === 'left') patch = { x: boxLeft };
              else if (mode === 'right') patch = { x: boxRight - el.width };
              else if (mode === 'center') patch = { x: Math.round((boxLeft + boxRight - el.width) / 2) };
              else if (mode === 'top') patch = { y: boxTop };
              else if (mode === 'bottom') patch = { y: boxBottom - el.height };
              else if (mode === 'middle') patch = { y: Math.round((boxTop + boxBottom - el.height) / 2) };
              store.dispatchCommand(
                { type: 'deck.updateElement', payload: { slideId: activeSlide.id, elementId: el.id, patch } },
                'user'
              );
            }
          }
          store.commitBatch();
        }}
        onTidySlide={handleTidySlide}
        onSetTransition={(transition: SlideTransition) =>
          dispatchCommand(
            {
              type: 'deck.setSlideTransition',
              payload: { slideId: activeSlide.id, transition },
            },
            'user',
            'Set slide transition'
          )
        }
        onApplyTransitionAll={(transition: SlideTransition) => {
          deck.slides.forEach((s) => {
            dispatchCommand(
              { type: 'deck.setSlideTransition', payload: { slideId: s.id, transition } },
              'user',
              'Apply transition to all'
            );
          });
        }}
        onAddTextBox={() =>
          dispatchCommand(
            {
              type: 'deck.addTextBox',
              payload: {
                slideId: activeSlide.id,
                x: 160,
                y: 180,
                width: 420,
                height: 90,
                text: 'Double-click to edit text',
                fontSize: 22,
                color: theme.bodyColor,
              },
            },
            'user',
            'Insert text box'
          )
        }
        onAddShape={(shapeType: ShapeKind) =>
          dispatchCommand(
            {
              type: 'deck.addShape',
              payload: {
                slideId: activeSlide.id,
                shapeType,
                x: 260,
                y: 170,
                width: shapeType === 'line' ? 280 : 180,
                height: shapeType === 'line' ? 24 : 120,
                fill: theme.accentColor,
              },
            },
            'user',
            `Insert ${shapeType}`
          )
        }
        onOpenImageModal={() => setImageModalOpen(true)}
        onOpenFlowchartModal={() => setFlowchartModalOpen(true)}
        onAddChart={(chartType) =>
          dispatchCommand(
            {
              type: 'deck.addChart',
              payload: {
                slideId: activeSlide.id,
                chartType,
                title: 'Sample Metrics',
                x: 160,
                y: 120,
                width: 520,
                height: 310,
                data: [
                  { label: 'Q1', value: 38 },
                  { label: 'Q2', value: 58 },
                  { label: 'Q3', value: 79 },
                  { label: 'Q4', value: 104 },
                ],
              },
            },
            'user',
            `Insert ${chartType} chart`
          )
        }
        onAddTable={(rowsCount, colsCount) => {
          const rows = Array.from({ length: rowsCount }, (_, r) =>
            Array.from({ length: colsCount }, (_, c) =>
              r === 0 ? `Header ${c + 1}` : `Cell ${r},${c + 1}`
            )
          );
          dispatchCommand(
            {
              type: 'deck.addTable',
              payload: {
                slideId: activeSlide.id,
                rows,
                headerRow: true,
                x: 140,
                y: 140,
                width: 640,
                height: 240,
              },
            },
            'user',
            'Insert table'
          );
        }}
        onUpdateSelected={(patch) => {
          if (!selectedElement) return;
          dispatchCommand(
            {
              type: 'deck.updateElement',
              payload: { slideId: activeSlide.id, elementId: selectedElement.id, patch },
            },
            'user',
            'Format element'
          );
        }}
        onDeleteSelected={() => {
          if (!selectedElement) return;
          dispatchCommand(
            {
              type: 'deck.deleteElement',
              payload: { slideId: activeSlide.id, elementId: selectedElement.id },
            },
            'user',
            'Delete element'
          );
          setSelectedElementIds([]);
        }}
        onDuplicateSelected={duplicateSelectedElement}
        onSetSlideBg={(color) =>
          dispatchCommand(
            {
              type: 'deck.setSlideBackground',
              payload: {
                slideId: activeSlide.id,
                background: color ? { type: 'solid', color } : undefined,
              },
            },
            'user',
            'Change slide background'
          )
        }
        onSetZoom={setZoom}
        onToggleGrid={() => setShowGrid(!showGrid)}
        onToggleNotes={() => setShowNotes(!showNotes)}
        onToggleInspector={() => setShowInspector(!showInspector)}
        focusMode={focusMode}
        onToggleFocusMode={() => setFocusMode(!focusMode)}
        onPresent={() => setPresenting(true)}
      />

      {/* Main 4-region Workspace */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {!focusMode && (
          <SlideSorter
            slides={deck.slides}
            themeId={deck.themeId}
            aspectRatio={deck.aspectRatio}
            activeSlideId={activeSlide.id}
            aiTouchedIds={aiTouchedIds}
            onSelectSlide={setActiveSlideId}
            onAddSlide={(layout) =>
              dispatchCommand(
                {
                  type: 'deck.createSlide',
                  payload: { layout: layout || 'title-content', index: activeSlideIndex + 1 },
                },
                'user',
                'Add slide'
              )
            }
            onDuplicateSlide={(slideId) =>
              dispatchCommand(
                { type: 'deck.duplicateSlide', payload: { slideId } },
                'user',
                'Duplicate slide'
              )
            }
            onDeleteSlide={(slideId) =>
              dispatchCommand(
                { type: 'deck.deleteSlide', payload: { slideId } },
                'user',
                'Delete slide'
              )
            }
            onToggleHideSlide={(slideId) =>
              dispatchCommand(
                { type: 'deck.toggleHideSlide', payload: { slideId } },
                'user',
                'Toggle hide slide'
              )
            }
            onReorderSlides={(fromIndex, toIndex) =>
              dispatchCommand(
                { type: 'deck.reorderSlides', payload: { fromIndex, toIndex } },
                'user',
                'Reorder slides'
              )
            }
          />
        )}

        {/* Center Canvas + Speaker Notes */}
        <div className="relative flex flex-1 min-w-0 flex-col overflow-hidden">
          {!focusMode && (
            <div className="flex md:hidden items-center gap-1 border-b bg-card px-2 py-1 overflow-x-auto text-[11px] shrink-0">
              {deck.slides.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActiveSlideId(s.id)}
                  className={`shrink-0 rounded-md border px-2 py-0.5 font-medium ${
                    s.id === activeSlide.id
                      ? 'border-[#D24726] bg-[#D24726]/10 text-[#D24726]'
                      : 'text-muted-foreground hover:bg-accent'
                  }`}
                >
                  Slide {idx + 1}
                </button>
              ))}
              <button
                type="button"
                onClick={() =>
                  dispatchCommand(
                    {
                      type: 'deck.createSlide',
                      payload: { layout: 'title-content', index: activeSlideIndex + 1 },
                    },
                    'user',
                    'Add slide'
                  )
                }
                className="shrink-0 rounded-md border border-dashed px-2 py-0.5 text-muted-foreground hover:text-foreground"
              >
                + Slide
              </button>
            </div>
          )}
          <JarvisThinkingOverlay moduleType="ppt" />
          <SlideCanvas
            slide={activeSlide}
            themeId={deck.themeId}
            aspectRatio={deck.aspectRatio}
            zoom={zoom}
            showGrid={showGrid}
            selectedElementIds={selectedElementIds}
            aiTouchedIds={aiTouchedIds}
            recentHighlightIds={recentHighlightIds}
            onSelectElements={(ids) => {
              if (copiedStyle && ids.length === 1) {
                const targetEl = activeSlide.elements.find((e) => e.id === ids[0]);
                if (targetEl) {
                  dispatchCommand(
                    {
                      type: 'deck.updateElement',
                      payload: { slideId: activeSlide.id, elementId: targetEl.id, patch: copiedStyle },
                    },
                    'user',
                    'Apply copied format'
                  );
                }
                setCopiedStyle(null);
              }
              setSelectedElementIds(ids);
            }}
            onUpdateElement={(elementId, patch: Partial<SlideElement>) =>
              dispatchCommand(
                {
                  type: 'deck.updateElement',
                  payload: { slideId: activeSlide.id, elementId, patch },
                },
                'user',
                'Update element'
              )
            }
            onEditChart={setEditingChart}
            onEditTable={setEditingTable}
          />

          {!jarvisOpen && (
            <div className="hidden md:block pointer-events-none absolute bottom-28 left-1/2 -translate-x-1/2 z-20 w-[min(480px,90%)]">
              <div className="pointer-events-auto">
                <JarvisCommandBar
                  variant="floating"
                  placeholder="Ask Office AI to edit or add slides..."
                  onSubmit={(prompt) => {
                    setPendingPrompt({ docId, prompt });
                    setJarvisOpen(true);
                  }}
                />
              </div>
            </div>
          )}

          {showNotes && (
            <div className="h-24 shrink-0 border-t bg-card px-4 py-2 flex flex-col gap-1">
              <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
                <span>Speaker Notes — Slide {activeSlideIndex + 1}</span>
                <span>{activeSlide.speakerNotes.length} chars</span>
              </div>
              <textarea
                value={activeSlide.speakerNotes}
                onChange={(e) =>
                  dispatchCommand(
                    {
                      type: 'deck.setSpeakerNotes',
                      payload: { slideId: activeSlide.id, notes: e.target.value },
                    },
                    'user',
                    'Edit speaker notes'
                  )
                }
                placeholder="Click to add presenter speaker notes..."
                className="flex-1 resize-none bg-transparent text-xs outline-none placeholder:text-muted-foreground/70"
              />
            </div>
          )}
        </div>

        {showInspector && !focusMode && (
          <PropertiesPanel
            slide={activeSlide}
            themeId={deck.themeId}
            element={selectedElement}
            onSelectElement={(id) => setSelectedElementIds([id])}
            onUpdateElementById={(id, patch) =>
              dispatchCommand(
                {
                  type: 'deck.updateElement',
                  payload: { slideId: activeSlide.id, elementId: id, patch },
                },
                'user',
                'Update layer'
              )
            }
            onUpdateElement={(patch) => {
              if (!selectedElement) return;
              dispatchCommand(
                {
                  type: 'deck.updateElement',
                  payload: { slideId: activeSlide.id, elementId: selectedElement.id, patch },
                },
                'user',
                'Edit properties'
              );
            }}
            onDeleteElement={() => {
              if (!selectedElement) return;
              dispatchCommand(
                {
                  type: 'deck.deleteElement',
                  payload: { slideId: activeSlide.id, elementId: selectedElement.id },
                },
                'user',
                'Delete element'
              );
              setSelectedElementIds([]);
            }}
            onReorderElement={(direction) => {
              if (!selectedElement) return;
              dispatchCommand(
                {
                  type: 'deck.reorderElement',
                  payload: { slideId: activeSlide.id, elementId: selectedElement.id, direction },
                },
                'user',
                'Reorder element'
              );
            }}
            onReorderElementById={(id, direction) =>
              dispatchCommand(
                {
                  type: 'deck.reorderElement',
                  payload: { slideId: activeSlide.id, elementId: id, direction },
                },
                'user',
                'Reorder layer'
              )
            }
            onSetLayout={(layout) =>
              dispatchCommand(
                { type: 'deck.setSlideLayout', payload: { slideId: activeSlide.id, layout } },
                'user',
                'Set slide layout'
              )
            }
            onApplyTheme={(tid) =>
              dispatchCommand(
                { type: 'deck.applyTheme', payload: { themeId: tid, recolorExisting: true } },
                'user',
                'Apply theme'
              )
            }
            onEditChart={setEditingChart}
            onEditTable={setEditingTable}
            onClose={() => setShowInspector(false)}
          />
        )}

        <JarvisPanel docId={docId} onExecutePrompt={onExecuteAIPrompt} />
      </div>

      <MobilePptStudioDock
        slides={deck.slides}
        activeSlide={activeSlide}
        activeSlideIndex={activeSlideIndex}
        themeId={deck.themeId}
        aspectRatio={deck.aspectRatio}
        selectedElement={selectedElement}
        showGrid={showGrid}
        showNotes={showNotes}
        showInspector={showInspector}
        jarvisOpen={jarvisOpen}
        canUndo={undoStack.length > 0}
        canRedo={redoStack.length > 0}
        onUndo={undo}
        onRedo={redo}
        onSelectSlide={setActiveSlideId}
        onAddSlide={(layout) =>
          dispatchCommand(
            {
              type: 'deck.createSlide',
              payload: { layout, index: activeSlideIndex + 1 },
            },
            'user',
            'Add slide'
          )
        }
        onDuplicateSlide={(slideId) =>
          dispatchCommand(
            { type: 'deck.duplicateSlide', payload: { slideId } },
            'user',
            'Duplicate slide'
          )
        }
        onDeleteSlide={(slideId) =>
          dispatchCommand(
            { type: 'deck.deleteSlide', payload: { slideId } },
            'user',
            'Delete slide'
          )
        }
        onToggleHideSlide={(slideId) =>
          dispatchCommand(
            { type: 'deck.toggleHideSlide', payload: { slideId } },
            'user',
            'Toggle hide slide'
          )
        }
        onSetLayout={(layout) =>
          dispatchCommand(
            { type: 'deck.setSlideLayout', payload: { slideId: activeSlide.id, layout } },
            'user',
            'Change slide layout'
          )
        }
        onApplyTheme={(tid) =>
          dispatchCommand(
            { type: 'deck.applyTheme', payload: { themeId: tid, recolorExisting: true } },
            'user',
            'Apply theme'
          )
        }
        onSetAspectRatio={(ar) =>
          dispatchCommand(
            { type: 'deck.setAspectRatio', payload: { aspectRatio: ar } },
            'user',
            `Resize deck to ${ar}`
          )
        }
        onSetTransition={(transition) =>
          dispatchCommand(
            { type: 'deck.setSlideTransition', payload: { slideId: activeSlide.id, transition } },
            'user',
            'Set slide transition'
          )
        }
        onAddTextBox={handleAddTextBox}
        onAddShape={handleAddShape}
        onOpenImageModal={() => setImageModalOpen(true)}
        onOpenFlowchartModal={() => setFlowchartModalOpen(true)}
        onAddChart={handleAddChart}
        onAddTable={handleAddTable}
        onUpdateSelected={(patch) => {
          if (!selectedElement) return;
          dispatchCommand(
            {
              type: 'deck.updateElement',
              payload: { slideId: activeSlide.id, elementId: selectedElement.id, patch },
            },
            'user',
            'Format element'
          );
        }}
        onDuplicateSelected={duplicateSelectedElement}
        onDeleteSelected={() => {
          if (!selectedElement) return;
          dispatchCommand(
            {
              type: 'deck.deleteElement',
              payload: { slideId: activeSlide.id, elementId: selectedElement.id },
            },
            'user',
            'Delete element'
          );
          setSelectedElementIds([]);
        }}
        onTidySlide={handleTidySlide}
        onToggleGrid={() => setShowGrid(!showGrid)}
        onToggleNotes={() => setShowNotes(!showNotes)}
        onToggleInspector={setShowInspector}
        onToggleJarvis={setJarvisOpen}
        onPresent={() => setPresenting(true)}
      />

      {/* Modals */}
      <ImageInsertDialog
        open={imageModalOpen}
        onOpenChange={setImageModalOpen}
        onInsert={(src, alt) =>
          dispatchCommand(
            {
              type: 'deck.addImage',
              payload: {
                slideId: activeSlide.id,
                src,
                alt,
                x: 240,
                y: 120,
                width: 420,
                height: 280,
                fit: 'cover',
              },
            },
            'user',
            'Insert image'
          )
        }
      />

      <ChartEditDialog
        element={editingChart}
        onClose={() => setEditingChart(null)}
        onSave={(patch) => {
          if (!editingChart) return;
          dispatchCommand(
            {
              type: 'deck.updateElement',
              payload: { slideId: activeSlide.id, elementId: editingChart.id, patch },
            },
            'user',
            'Edit chart data'
          );
        }}
      />

      <TableEditDialog
        element={editingTable}
        onClose={() => setEditingTable(null)}
        onSave={(patch) => {
          if (!editingTable) return;
          dispatchCommand(
            {
              type: 'deck.updateElement',
              payload: { slideId: activeSlide.id, elementId: editingTable.id, patch },
            },
            'user',
            'Edit table cells'
          );
        }}
      />

      <FlowchartDialog
        open={flowchartModalOpen}
        onOpenChange={setFlowchartModalOpen}
        onInsertNativeNodes={(nodes, chartTitle) => {
          const store = useOfficeStore.getState();
          store.beginBatch(`Insert flowchart: ${chartTitle}`, 'user');
          for (const el of nodes) {
            if (el.type === 'text') {
              store.dispatchCommand(
                { type: 'deck.addTextBox', payload: { ...el, slideId: activeSlide.id } },
                'user'
              );
            } else if (el.type === 'shape') {
              store.dispatchCommand(
                { type: 'deck.addShape', payload: { ...el, slideId: activeSlide.id } },
                'user'
              );
            }
          }
          store.commitBatch();
        }}
      />

      {presenting && (
        <PresentMode
          deck={deck}
          initialSlideIndex={activeSlideIndex}
          onExit={() => setPresenting(false)}
        />
      )}
    </div>
  );
}
