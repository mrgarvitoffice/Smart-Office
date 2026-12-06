'use client';

import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpToLine,
  Edit3,
  Eye,
  EyeOff,
  FlipHorizontal2,
  FlipVertical2,
  Layers,
  Lock,
  LockOpen,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DECK_THEMES } from '@/lib/themes';
import { cn } from '@/lib/utils';
import type {
  ChartElement,
  ShapeElement,
  Slide,
  SlideElement,
  SlideLayoutType,
  TableElement,
  TextElement,
} from '@/types/documents';
import { PPT_LAYOUT_OPTIONS } from './PptRibbon';

interface PropertiesPanelProps {
  slide: Slide | undefined;
  themeId: string;
  element: SlideElement | undefined;
  onSelectElement: (id: string) => void;
  onUpdateElementById: (id: string, patch: Partial<SlideElement>) => void;
  onUpdateElement: (patch: Partial<SlideElement>) => void;
  onDeleteElement: () => void;
  onReorderElement: (dir: 'front' | 'back' | 'forward' | 'backward') => void;
  onReorderElementById: (id: string, dir: 'front' | 'back' | 'forward' | 'backward') => void;
  onSetLayout: (layout: SlideLayoutType) => void;
  onApplyTheme: (themeId: string) => void;
  onEditChart: (el: ChartElement) => void;
  onEditTable: (el: TableElement) => void;
  onClose?: () => void;
}

export function PropertiesPanel({
  slide,
  themeId,
  element,
  onSelectElement,
  onUpdateElementById,
  onUpdateElement,
  onDeleteElement,
  onReorderElement,
  onReorderElementById,
  onSetLayout,
  onApplyTheme,
  onEditChart,
  onEditTable,
  onClose,
}: PropertiesPanelProps) {
  const [panelTab, setPanelTab] = useState<'props' | 'layers'>('props');

  const orderedLayers = slide
    ? [...slide.elements].sort((a, b) => (b.zIndex ?? 0) - (a.zIndex ?? 0))
    : [];

  return (
    <aside className="fixed inset-x-0 bottom-12 top-[34vh] z-30 rounded-t-2xl border-t md:rounded-none md:border-t-0 md:inset-auto md:static flex md:h-full w-full md:w-60 shrink-0 flex-col md:border-l bg-card shadow-2xl md:shadow-none overflow-y-auto p-3 space-y-3">
      {onClose && (
        <div className="flex md:hidden items-center justify-between pb-1 border-b">
          <span className="text-xs font-semibold">Properties &amp; Layers</span>
          <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      )}
      {/* Top Tab Switcher */}
      <div className="flex items-center rounded-lg border bg-muted/40 p-0.5 text-[11px]">
        <button
          type="button"
          onClick={() => setPanelTab('props')}
          className={cn(
            'flex-1 inline-flex items-center justify-center gap-1 rounded-md py-1 font-medium transition-colors',
            panelTab === 'props' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground'
          )}
        >
          <SlidersHorizontal className="h-3 w-3" />
          Properties
        </button>
        <button
          type="button"
          onClick={() => setPanelTab('layers')}
          className={cn(
            'flex-1 inline-flex items-center justify-center gap-1 rounded-md py-1 font-medium transition-colors',
            panelTab === 'layers' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground'
          )}
        >
          <Layers className="h-3 w-3" />
          Layers ({orderedLayers.length})
        </button>
      </div>

      {panelTab === 'layers' && slide && (
        <div className="space-y-1.5 text-xs">
          {orderedLayers.length === 0 ? (
            <p className="py-6 text-center text-[11px] text-muted-foreground">
              No objects on this slide.
            </p>
          ) : (
            orderedLayers.map((layer) => {
              const isSelected = element?.id === layer.id;
              const isHidden = layer.visible === false;
              const label =
                layer.name ||
                (layer.type === 'text'
                  ? (layer as TextElement).text.slice(0, 18) || 'Text'
                  : layer.type === 'shape'
                    ? (layer as ShapeElement).text?.slice(0, 16) || (layer as ShapeElement).shapeType
                    : layer.type);

              return (
                <div
                  key={layer.id}
                  onClick={() => onSelectElement(layer.id)}
                  className={cn(
                    'flex items-center justify-between gap-1 rounded-lg border px-2 py-1.5 cursor-pointer transition-colors',
                    isSelected ? 'border-indigo-500 bg-indigo-500/10' : 'hover:bg-accent'
                  )}
                >
                  <span className={cn('truncate text-[11px] font-medium flex-1', isHidden && 'opacity-45 line-through')}>
                    {label}
                  </span>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onReorderElementById(layer.id, 'forward');
                      }}
                      className="rounded p-0.5 hover:bg-muted"
                      title="Bring Forward"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onReorderElementById(layer.id, 'backward');
                      }}
                      className="rounded p-0.5 hover:bg-muted"
                      title="Send Backward"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onUpdateElementById(layer.id, { visible: isHidden });
                      }}
                      className="rounded p-0.5 hover:bg-muted"
                      title={isHidden ? 'Show object' : 'Hide object'}
                    >
                      {isHidden ? <EyeOff className="h-3 w-3 text-amber-500" /> : <Eye className="h-3 w-3" />}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onUpdateElementById(layer.id, { locked: !layer.locked });
                      }}
                      className="rounded p-0.5 hover:bg-muted"
                      title={layer.locked ? 'Unlock' : 'Lock'}
                    >
                      {layer.locked ? <Lock className="h-3 w-3 text-rose-500" /> : <LockOpen className="h-3 w-3 opacity-60" />}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {panelTab === 'props' && (
        <>
          <div className="flex items-center justify-between border-b pb-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {element ? `${element.type} Style` : 'Slide Setup'}
            </h3>
            {element && (
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 text-destructive"
                onClick={onDeleteElement}
                title="Delete element"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>

          {!element && slide && (
            <div className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="font-medium text-muted-foreground">Slide Layout</label>
                <select
                  value={slide.layout}
                  onChange={(e) => onSetLayout(e.target.value as SlideLayoutType)}
                  className="h-8 w-full rounded-lg border bg-background px-2 text-xs"
                >
                  {PPT_LAYOUT_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-medium text-muted-foreground">
                  Quick Designs ({DECK_THEMES.length})
                </label>
                <div className="grid grid-cols-5 gap-1.5">
                  {DECK_THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onApplyTheme(t.id)}
                      title={`${t.name} — ${t.description}`}
                      className={`h-7 rounded-md border flex items-center justify-center transition-transform hover:scale-105 ${
                        themeId === t.id ? 'ring-2 ring-[#D24726]' : ''
                      }`}
                      style={{
                        background: t.bgGradientEnd
                          ? `linear-gradient(135deg, ${t.bg}, ${t.bgGradientEnd})`
                          : t.bg,
                      }}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: t.accentColor }}
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {element && (
            <div className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="text-[10px] text-muted-foreground">X</span>
                  <Input
                    type="number"
                    value={Math.round(element.x)}
                    onChange={(e) => onUpdateElement({ x: Number(e.target.value) })}
                    className="h-7 text-xs"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[10px] text-muted-foreground">Y</span>
                  <Input
                    type="number"
                    value={Math.round(element.y)}
                    onChange={(e) => onUpdateElement({ y: Number(e.target.value) })}
                    className="h-7 text-xs"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[10px] text-muted-foreground">Width</span>
                  <Input
                    type="number"
                    value={Math.round(element.width)}
                    onChange={(e) => onUpdateElement({ width: Math.max(20, Number(e.target.value)) })}
                    className="h-7 text-xs"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[10px] text-muted-foreground">Height</span>
                  <Input
                    type="number"
                    value={Math.round(element.height)}
                    onChange={(e) => onUpdateElement({ height: Math.max(16, Number(e.target.value)) })}
                    className="h-7 text-xs"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="text-[10px] text-muted-foreground">Opacity</span>
                  <Input
                    type="number"
                    step={0.1}
                    min={0.1}
                    max={1}
                    value={element.opacity ?? 1}
                    onChange={(e) =>
                      onUpdateElement({ opacity: Math.min(1, Math.max(0.1, Number(e.target.value))) })
                    }
                    className="h-7 text-xs"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[10px] text-muted-foreground">Rotate°</span>
                  <Input
                    type="number"
                    value={Math.round(element.rotation ?? 0)}
                    onChange={(e) => onUpdateElement({ rotation: Number(e.target.value) })}
                    className="h-7 text-xs"
                  />
                </label>
              </div>

              {/* Flip & Arrange */}
              <div className="space-y-1.5">
                <div className="grid grid-cols-4 gap-1">
                  <Button
                    variant="outline"
                    size="xs"
                    onClick={() => onReorderElement('front')}
                    title="Bring to Front"
                  >
                    <ArrowUpToLine className="h-3 w-3" />
                  </Button>
                  <Button
                    variant="outline"
                    size="xs"
                    onClick={() => onReorderElement('back')}
                    title="Send to Back"
                  >
                    <ArrowDownToLine className="h-3 w-3" />
                  </Button>
                  <Button
                    variant={element.flipX ? 'secondary' : 'outline'}
                    size="xs"
                    onClick={() => onUpdateElement({ flipX: !element.flipX })}
                    title="Flip Horizontal"
                  >
                    <FlipHorizontal2 className="h-3 w-3" />
                  </Button>
                  <Button
                    variant={element.flipY ? 'secondary' : 'outline'}
                    size="xs"
                    onClick={() => onUpdateElement({ flipY: !element.flipY })}
                    title="Flip Vertical"
                  >
                    <FlipVertical2 className="h-3 w-3" />
                  </Button>
                </div>
              </div>

              {/* Effects (Shadow / Glow / Brutal) */}
              <div className="space-y-1.5 border-t pt-2.5">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Effects
                </span>
                <div className="grid grid-cols-4 gap-1">
                  {[
                    { label: 'None', apply: { shadowColor: undefined, shadowBlur: 0, shadowOffsetX: 0, shadowOffsetY: 0 } },
                    { label: 'Soft', apply: { shadowColor: 'rgba(15,23,42,0.28)', shadowBlur: 14, shadowOffsetX: 4, shadowOffsetY: 6 } },
                    { label: 'Hard', apply: { shadowColor: '#0A0A0A', shadowBlur: 0, shadowOffsetX: 6, shadowOffsetY: 6 } },
                    { label: 'Glow', apply: { shadowColor: '#6366F1', shadowBlur: 18, shadowOffsetX: 0, shadowOffsetY: 0 } },
                  ].map((fx) => (
                    <Button
                      key={fx.label}
                      variant="outline"
                      size="xs"
                      className="text-[10px] h-6"
                      onClick={() => onUpdateElement(fx.apply)}
                    >
                      {fx.label}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Slide Element Entrance Animation */}
              <div className="space-y-1.5 border-t pt-2.5">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Entrance Animation
                </span>
                <div className="flex items-center gap-1.5">
                  <select
                    value={element.entranceAnimation || 'none'}
                    onChange={(e) =>
                      onUpdateElement({
                        entranceAnimation: e.target.value as
                          | 'none'
                          | 'fadeIn'
                          | 'popIn'
                          | 'slideUp'
                          | 'slideLeft'
                          | 'zoomBounce',
                      })
                    }
                    className="h-7 flex-1 rounded border bg-background px-1.5 text-[11px]"
                  >
                    <option value="none">None</option>
                    <option value="fadeIn">Fade In</option>
                    <option value="popIn">Pop Bounce</option>
                    <option value="slideUp">Slide Up</option>
                    <option value="slideLeft">Slide Left</option>
                    <option value="zoomBounce">Zoom Spring</option>
                  </select>
                  <select
                    value={element.animationDelayMs ?? 0}
                    onChange={(e) => onUpdateElement({ animationDelayMs: Number(e.target.value) })}
                    title="Animation Delay"
                    className="h-7 w-16 rounded border bg-background px-1 text-[11px]"
                  >
                    <option value={0}>0ms</option>
                    <option value={150}>150ms</option>
                    <option value={300}>300ms</option>
                    <option value={450}>450ms</option>
                    <option value={650}>650ms</option>
                  </select>
                </div>
              </div>

              {/* Type-specific settings */}
              {element.type === 'text' && (
                <div className="space-y-2 border-t pt-2.5">
                  <div className="flex items-center justify-between">
                    <span>Text Color</span>
                    <input
                      type="color"
                      value={(element as TextElement).color}
                      onChange={(e) => onUpdateElement({ color: e.target.value })}
                      className="h-6 w-8 rounded border p-0.5 cursor-pointer"
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Background</span>
                    <div className="flex items-center gap-1">
                      <input
                        type="color"
                        value={(element as TextElement).backgroundColor || '#ffffff'}
                        onChange={(e) => onUpdateElement({ backgroundColor: e.target.value })}
                        className="h-6 w-8 rounded border p-0.5 cursor-pointer"
                      />
                      {(element as TextElement).backgroundColor && (
                        <Button
                          variant="ghost"
                          size="xs"
                          onClick={() => onUpdateElement({ backgroundColor: undefined })}
                        >
                          Clear
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {element.type === 'shape' && (
                <div className="space-y-2 border-t pt-2.5">
                  <div className="flex items-center justify-between">
                    <span>Fill</span>
                    <input
                      type="color"
                      value={(element as ShapeElement).fill}
                      onChange={(e) => onUpdateElement({ fill: e.target.value })}
                      className="h-6 w-8 rounded border p-0.5 cursor-pointer"
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Border</span>
                    <input
                      type="color"
                      value={
                        (element as ShapeElement).stroke === 'transparent'
                          ? '#000000'
                          : (element as ShapeElement).stroke
                      }
                      onChange={(e) => onUpdateElement({ stroke: e.target.value })}
                      className="h-6 w-8 rounded border p-0.5 cursor-pointer"
                    />
                  </div>
                  <label className="flex items-center justify-between gap-2">
                    <span>Border Width</span>
                    <Input
                      type="number"
                      min={0}
                      max={16}
                      value={(element as ShapeElement).strokeWidth}
                      onChange={(e) => onUpdateElement({ strokeWidth: Number(e.target.value) })}
                      className="h-7 w-16 text-xs"
                    />
                  </label>
                </div>
              )}

              {element.type === 'chart' && (
                <div className="border-t pt-2.5">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full gap-1.5"
                    onClick={() => onEditChart(element as ChartElement)}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit Chart Data
                  </Button>
                </div>
              )}

              {element.type === 'table' && (
                <div className="border-t pt-2.5">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full gap-1.5"
                    onClick={() => onEditTable(element as TableElement)}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit Table Cells
                  </Button>
                </div>
              )}

              {/* Accessibility Alt Text */}
              <div className="space-y-1 border-t pt-2.5">
                <span className="text-[10px] text-muted-foreground">Alt Text</span>
                <Input
                  value={element.altText || ''}
                  onChange={(e) => onUpdateElement({ altText: e.target.value })}
                  placeholder="Accessibility description..."
                  className="h-7 text-xs"
                />
              </div>
            </div>
          )}
        </>
      )}
    </aside>
  );
}
