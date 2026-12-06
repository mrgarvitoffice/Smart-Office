'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eraser,
  Grid3x3,
  Highlighter,
  MousePointer2,
  Pen,
  StickyNote,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getSlideDimensions } from '@/lib/slide-layouts';
import { cn } from '@/lib/utils';
import type { DeckDocument } from '@/types/documents';
import { SlideStaticRenderer } from './SlideStaticRenderer';

interface PresentModeProps {
  deck: DeckDocument;
  initialSlideIndex: number;
  onExit: () => void;
}

type ToolMode = 'pointer' | 'laser' | 'pen';

export function PresentMode({ deck, initialSlideIndex, onExit }: PresentModeProps) {
  const visibleSlides = useMemo(() => {
    const shown = deck.slides.filter((s) => !s.hidden);
    return shown.length > 0 ? shown : deck.slides;
  }, [deck.slides]);

  const initialSlide = deck.slides[initialSlideIndex];
  const startIdx = initialSlide
    ? Math.max(0, visibleSlides.findIndex((s) => s.id === initialSlide.id))
    : 0;

  const [index, setIndex] = useState(startIdx);
  const [showNotes, setShowNotes] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const [screenPause, setScreenPause] = useState<'none' | 'black' | 'white'>('none');
  const [tool, setTool] = useState<ToolMode>('pointer');
  const [strokes, setStrokes] = useState<string[]>([]);
  const [currentStroke, setCurrentStroke] = useState<string>('');
  const [laserPos, setLaserPos] = useState<{ x: number; y: number } | null>(null);
  const [scale, setScale] = useState(1);
  const [animKey, setAnimKey] = useState(0);

  const drawingRef = useRef(false);
  const stageContainerRef = useRef<HTMLDivElement | null>(null);

  const dims = getSlideDimensions(deck.aspectRatio);
  const logicalW = dims.width;
  const logicalH = dims.height;

  useEffect(() => {
    const compute = () => {
      const vw = window.innerWidth - 48;
      const vh = window.innerHeight - 72;
      setScale(Math.min(vw / logicalW, vh / logicalH));
    };
    compute();
    window.addEventListener('resize', compute);
    return () => window.removeEventListener('resize', compute);
  }, [logicalW, logicalH]);

  const goTo = (nextIdx: number) => {
    if (nextIdx < 0 || nextIdx >= visibleSlides.length) return;
    setIndex(nextIdx);
    setAnimKey((k) => k + 1);
    setStrokes([]);
    setShowGrid(false);
    setScreenPause('none');
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (screenPause !== 'none') setScreenPause('none');
        else if (showGrid) setShowGrid(false);
        else onExit();
      } else if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        setIndex((i) => {
          const next = Math.min(visibleSlides.length - 1, i + 1);
          if (next !== i) {
            setAnimKey((k) => k + 1);
            setStrokes([]);
          }
          return next;
        });
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setIndex((i) => {
          const prev = Math.max(0, i - 1);
          if (prev !== i) {
            setAnimKey((k) => k + 1);
            setStrokes([]);
          }
          return prev;
        });
      } else if (e.key.toLowerCase() === 'b') {
        setScreenPause((p) => (p === 'black' ? 'none' : 'black'));
      } else if (e.key.toLowerCase() === 'w') {
        setScreenPause((p) => (p === 'white' ? 'none' : 'white'));
      } else if (e.key.toLowerCase() === 'l') {
        setTool((t) => (t === 'laser' ? 'pointer' : 'laser'));
      } else if (e.key.toLowerCase() === 'p') {
        setTool((t) => (t === 'pen' ? 'pointer' : 'pen'));
      } else if (e.key.toLowerCase() === 'g') {
        setShowGrid((g) => !g);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [visibleSlides.length, onExit, screenPause, showGrid]);

  const slide = visibleSlides[index];
  if (!slide) return null;

  const transitionClass =
    slide.transition === 'zoom'
      ? 'animate-in zoom-in-95 fade-in duration-300'
      : slide.transition === 'slide' || slide.transition === 'push'
        ? 'animate-in slide-in-from-right-8 fade-in duration-300'
        : slide.transition === 'wipe'
          ? 'animate-in slide-in-from-left-4 fade-in duration-500'
          : slide.transition === 'morph'
            ? 'animate-in fade-in zoom-in-[0.98] duration-500'
            : slide.transition === 'fade'
              ? 'animate-in fade-in duration-300'
              : '';

  const getRelPoint = (e: React.MouseEvent) => {
    const rect = stageContainerRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: Math.round((e.clientX - rect.left) / Math.max(0.05, scale)),
      y: Math.round((e.clientY - rect.top) / Math.max(0.05, scale)),
    };
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-zinc-950 text-white select-none">
      {/* Main Presentation Stage */}
      <div
        ref={stageContainerRef}
        key={animKey}
        onMouseMove={(e) => {
          if (tool === 'laser') {
            setLaserPos(getRelPoint(e));
          } else if (tool === 'pen' && drawingRef.current) {
            const pt = getRelPoint(e);
            setCurrentStroke((prev) => `${prev} L ${pt.x} ${pt.y}`);
          }
        }}
        onMouseLeave={() => {
          setLaserPos(null);
          drawingRef.current = false;
        }}
        onMouseDown={(e) => {
          if (tool === 'pen') {
            const pt = getRelPoint(e);
            drawingRef.current = true;
            setCurrentStroke(`M ${pt.x} ${pt.y}`);
          }
        }}
        onMouseUp={() => {
          if (tool === 'pen' && drawingRef.current) {
            drawingRef.current = false;
            if (currentStroke) {
              setStrokes((prev) => [...prev, currentStroke]);
              setCurrentStroke('');
            }
          }
        }}
        className={cn(
          'relative rounded-xl overflow-hidden shadow-2xl',
          transitionClass,
          tool === 'laser' ? 'cursor-none' : tool === 'pen' ? 'cursor-crosshair' : ''
        )}
      >
        <SlideStaticRenderer
          slide={slide}
          themeId={deck.themeId}
          aspectRatio={deck.aspectRatio}
          scale={scale}
          interactiveCharts
        />

        {/* Ink & Laser Overlay */}
        <svg
          viewBox={`0 0 ${logicalW} ${logicalH}`}
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          {strokes.map((d, i) => (
            <path
              key={i}
              d={d}
              fill="none"
              stroke="#EF4444"
              strokeWidth={4}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
          {currentStroke && (
            <path
              d={currentStroke}
              fill="none"
              stroke="#EF4444"
              strokeWidth={4}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
          {tool === 'laser' && laserPos && (
            <g>
              <circle cx={laserPos.x} cy={laserPos.y} r={14} fill="rgba(239,68,68,0.28)" />
              <circle cx={laserPos.x} cy={laserPos.y} r={6} fill="#EF4444" />
            </g>
          )}
        </svg>
      </div>

      {/* Black / White Screen Overlay */}
      {screenPause !== 'none' && (
        <div
          onClick={() => setScreenPause('none')}
          className={cn(
            'fixed inset-0 z-40 flex items-center justify-center cursor-pointer',
            screenPause === 'black' ? 'bg-black text-zinc-600' : 'bg-white text-zinc-400'
          )}
        >
          <span className="text-xs">Click or press B/W/Esc to resume</span>
        </div>
      )}

      {/* Slide Navigator Grid Overlay */}
      {showGrid && (
        <div className="fixed inset-0 z-40 overflow-auto bg-zinc-950/95 p-8">
          <div className="mx-auto max-w-6xl space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">All Slides ({visibleSlides.length})</span>
              <Button size="xs" variant="ghost" onClick={() => setShowGrid(false)} className="text-white">
                <X className="h-4 w-4" />
              </Button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {visibleSlides.map((vs, idx) => (
                <button
                  key={vs.id}
                  type="button"
                  onClick={() => goTo(idx)}
                  className={cn(
                    'rounded-xl border p-2 text-left transition-all hover:scale-[1.02]',
                    idx === index ? 'border-indigo-500 ring-2 ring-indigo-500' : 'border-white/15'
                  )}
                >
                  <div className="text-[11px] font-medium text-zinc-400 mb-1">Slide {idx + 1}</div>
                  <div className="overflow-hidden rounded-lg pointer-events-none flex justify-center">
                    <SlideStaticRenderer
                      slide={vs}
                      themeId={deck.themeId}
                      aspectRatio={deck.aspectRatio}
                      scale={0.22}
                      compact
                    />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Bottom Presenter HUD */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 flex items-center gap-1 rounded-full border border-white/15 bg-zinc-900/90 px-3 py-1.5 backdrop-blur-md shadow-xl">
        <Button
          variant="ghost"
          size="xs"
          disabled={index === 0}
          onClick={() => goTo(index - 1)}
          className="text-white hover:bg-white/10"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="text-xs font-medium px-2 tabular-nums">
          {index + 1} / {visibleSlides.length}
        </span>
        <Button
          variant="ghost"
          size="xs"
          disabled={index === visibleSlides.length - 1}
          onClick={() => goTo(index + 1)}
          className="text-white hover:bg-white/10"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>

        <div className="h-4 w-px bg-white/15 mx-1" />

        <Button
          variant={tool === 'pointer' ? 'secondary' : 'ghost'}
          size="xs"
          onClick={() => setTool('pointer')}
          className="h-7 w-7 p-0 text-white"
          title="Pointer"
        >
          <MousePointer2 className="h-3.5 w-3.5" />
        </Button>
        <Button
          variant={tool === 'laser' ? 'secondary' : 'ghost'}
          size="xs"
          onClick={() => setTool((t) => (t === 'laser' ? 'pointer' : 'laser'))}
          className="h-7 w-7 p-0 text-white"
          title="Laser Pointer (L)"
        >
          <Highlighter className="h-3.5 w-3.5 text-red-400" />
        </Button>
        <Button
          variant={tool === 'pen' ? 'secondary' : 'ghost'}
          size="xs"
          onClick={() => setTool((t) => (t === 'pen' ? 'pointer' : 'pen'))}
          className="h-7 w-7 p-0 text-white"
          title="Pen Annotator (P)"
        >
          <Pen className="h-3.5 w-3.5" />
        </Button>
        {strokes.length > 0 && (
          <Button
            variant="ghost"
            size="xs"
            onClick={() => setStrokes([])}
            className="h-7 w-7 p-0 text-white hover:bg-white/10"
            title="Erase ink"
          >
            <Eraser className="h-3.5 w-3.5" />
          </Button>
        )}

        <div className="h-4 w-px bg-white/15 mx-1" />

        <Button
          variant="ghost"
          size="xs"
          onClick={() => setShowGrid(!showGrid)}
          className="text-white hover:bg-white/10 gap-1"
          title="Slide Navigator (G)"
        >
          <Grid3x3 className="h-3.5 w-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="xs"
          onClick={() => setShowNotes(!showNotes)}
          className="text-white hover:bg-white/10 gap-1"
        >
          <StickyNote className="h-3.5 w-3.5" />
          Notes
        </Button>
        <Button
          variant="ghost"
          size="xs"
          onClick={onExit}
          className="text-white hover:bg-white/10 gap-1"
        >
          <X className="h-3.5 w-3.5" />
          Exit
        </Button>
      </div>

      {showNotes && (
        <div className="fixed bottom-16 left-1/2 -translate-x-1/2 z-40 w-[90vw] max-w-2xl rounded-xl border border-white/15 bg-zinc-900/95 p-4 text-xs text-zinc-200 shadow-2xl">
          <p className="font-semibold text-zinc-400 mb-1">Speaker Notes</p>
          <p className="whitespace-pre-wrap leading-relaxed">
            {slide.speakerNotes || 'No speaker notes for this slide.'}
          </p>
        </div>
      )}
    </div>
  );
}
