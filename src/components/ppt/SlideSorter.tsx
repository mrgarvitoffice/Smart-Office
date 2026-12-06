'use client';

import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { Slide, SlideLayoutType } from '@/types/documents';
import { SlideStaticRenderer } from './SlideStaticRenderer';

interface SlideSorterProps {
  slides: Slide[];
  themeId: string;
  aspectRatio: '16:9' | '4:3' | '1:1' | '9:16';
  activeSlideId: string | null;
  aiTouchedIds: string[];
  onSelectSlide: (slideId: string) => void;
  onAddSlide: (layout?: SlideLayoutType) => void;
  onDuplicateSlide: (slideId: string) => void;
  onDeleteSlide: (slideId: string) => void;
  onToggleHideSlide: (slideId: string) => void;
  onReorderSlides: (fromIndex: number, toIndex: number) => void;
}

export function SlideSorter({
  slides,
  themeId,
  aspectRatio,
  activeSlideId,
  aiTouchedIds,
  onSelectSlide,
  onAddSlide,
  onDuplicateSlide,
  onDeleteSlide,
  onToggleHideSlide,
  onReorderSlides,
}: SlideSorterProps) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  return (
    <aside className="hidden md:flex h-full w-44 xl:w-52 shrink-0 flex-col border-r bg-card select-none">
      <div className="flex items-center justify-between border-b px-3 py-2">
        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Slides ({slides.length})
        </span>
        <Button
          variant="ghost"
          size="xs"
          onClick={() => onAddSlide('title-content')}
          className="h-6 gap-1 px-2 text-xs"
          title="Add new slide"
        >
          <Plus className="h-3.5 w-3.5" />
          New
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5">
        {slides.map((slide, idx) => {
          const isActive = slide.id === activeSlideId;
          const isAI = aiTouchedIds.includes(slide.id);

          return (
            <div
              key={slide.id}
              draggable
              onDragStart={() => setDragIndex(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIndex !== null && dragIndex !== idx) {
                  onReorderSlides(dragIndex, idx);
                }
                setDragIndex(null);
              }}
              onClick={() => onSelectSlide(slide.id)}
              className={cn(
                'group relative rounded-xl border p-1.5 transition-all cursor-pointer',
                isActive
                  ? 'border-[#D24726] bg-[#D24726]/5 ring-2 ring-[#D24726]/25'
                  : 'border-border hover:border-muted-foreground/50 bg-background/60',
                slide.hidden && 'opacity-55',
                isAI && !isActive && 'ring-1 ring-indigo-500/50'
              )}
            >
              <div className="mb-1 flex items-center justify-between px-0.5 text-[10px]">
                <span className={cn('font-semibold flex items-center gap-1', isActive ? 'text-[#D24726]' : 'text-muted-foreground')}>
                  {idx + 1}
                  {slide.hidden && (
                    <span className="rounded bg-muted px-1 text-[8px] uppercase">Skip</span>
                  )}
                </span>
                <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleHideSlide(slide.id);
                    }}
                    className="rounded p-0.5 hover:bg-accent"
                    title={slide.hidden ? 'Unhide slide' : 'Hide slide during presentation'}
                  >
                    {slide.hidden ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                  </button>
                  {idx > 0 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onReorderSlides(idx, idx - 1);
                      }}
                      className="rounded p-0.5 hover:bg-accent"
                      title="Move slide up"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                  )}
                  {idx < slides.length - 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onReorderSlides(idx, idx + 1);
                      }}
                      className="rounded p-0.5 hover:bg-accent"
                      title="Move slide down"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDuplicateSlide(slide.id);
                    }}
                    className="rounded p-0.5 hover:bg-accent"
                    title="Duplicate slide"
                  >
                    <Copy className="h-3 w-3" />
                  </button>
                  {slides.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteSlide(slide.id);
                      }}
                      className="rounded p-0.5 hover:bg-destructive/15 hover:text-destructive"
                      title="Delete slide"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>

              <div className="overflow-hidden rounded-md border bg-white shadow-sm pointer-events-none flex justify-center">
                <SlideStaticRenderer
                  slide={slide}
                  themeId={themeId}
                  aspectRatio={aspectRatio}
                  scale={0.145}
                  compact
                />
              </div>

              {isAI && (
                <span className="absolute right-2 bottom-2 inline-flex items-center gap-0.5 rounded-full bg-indigo-600 px-1.5 py-0.5 text-[9px] font-medium text-white shadow">
                  <Sparkles className="h-2.5 w-2.5" />
                  AI
                </span>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
}
