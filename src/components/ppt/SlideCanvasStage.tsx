'use client';

import React, { useEffect, useRef, useState } from 'react';
import Konva from 'konva';
import {
  Arrow,
  Ellipse,
  Group,
  Image as KonvaImage,
  Layer,
  Line,
  Rect,
  RegularPolygon,
  Stage,
  Star,
  Text as KonvaText,
  Transformer,
} from 'react-konva';
import { getSlideDimensions } from '@/lib/slide-layouts';
import { getDeckTheme } from '@/lib/themes';
import type {
  ChartElement,
  ImageElement,
  ShapeElement,
  Slide,
  SlideElement,
  TableElement,
  TextElement,
} from '@/types/documents';
import { SlideChartRenderer } from './SlideChartRenderer';

interface SlideCanvasStageProps {
  slide: Slide;
  themeId: string;
  aspectRatio: '16:9' | '4:3' | '1:1' | '9:16';
  zoom: number; // 0 means auto-fit
  showGrid: boolean;
  selectedElementIds: string[];
  aiTouchedIds: string[];
  recentHighlightIds: string[];
  onSelectElements: (ids: string[]) => void;
  onUpdateElement: (elementId: string, patch: Partial<SlideElement>) => void;
  onEditChart?: (el: ChartElement) => void;
  onEditTable?: (el: TableElement) => void;
}

function LoadedKonvaImage({
  element,
}: {
  element: ImageElement;
}) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setFailed(false);
    const image = new window.Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      if (active) setImg(image);
    };
    image.onerror = () => {
      // Retry without crossOrigin for external hosts without CORS headers
      const fallback = new window.Image();
      fallback.onload = () => {
        if (active) setImg(fallback);
      };
      fallback.onerror = () => {
        if (active) {
          setImg(null);
          setFailed(true);
        }
      };
      fallback.src = element.src;
    };
    image.src = element.src;
    return () => {
      active = false;
    };
  }, [element.src]);

  if (failed || !img) {
    return (
      <Group>
        <Rect
          width={element.width}
          height={element.height}
          fill="#E2E8F0"
          cornerRadius={element.cornerRadius ?? 8}
          stroke="#94A3B8"
          strokeWidth={1}
        />
        <KonvaText
          width={element.width}
          height={element.height}
          text={failed ? `Image unavailable\n${element.alt || ''}` : 'Loading visual...'}
          align="center"
          verticalAlign="middle"
          fontSize={14}
          fill="#475569"
          padding={12}
        />
      </Group>
    );
  }

  return (
    <Group
      clipFunc={(ctx) => {
        const r = element.cornerRadius ?? 8;
        const w = element.width;
        const h = element.height;
        ctx.beginPath();
        ctx.moveTo(r, 0);
        ctx.lineTo(w - r, 0);
        ctx.quadraticCurveTo(w, 0, w, r);
        ctx.lineTo(w, h - r);
        ctx.quadraticCurveTo(w, h, w - r, h);
        ctx.lineTo(r, h);
        ctx.quadraticCurveTo(0, h, 0, h - r);
        ctx.lineTo(0, r);
        ctx.quadraticCurveTo(0, 0, r, 0);
        ctx.closePath();
      }}
    >
      <KonvaImage image={img} width={element.width} height={element.height} />
    </Group>
  );
}

function renderKonvaShape(el: ShapeElement, bodyFont: string) {
  const w = el.width;
  const h = el.height;

  switch (el.shapeType) {
    case 'circle':
      return (
        <Group>
          <Ellipse
            x={w / 2}
            y={h / 2}
            radiusX={Math.max(4, w / 2)}
            radiusY={Math.max(4, h / 2)}
            fill={el.fill}
            stroke={el.stroke}
            strokeWidth={el.strokeWidth}
          />
          {el.text && (
            <KonvaText
              width={w}
              height={h}
              text={el.text}
              fill={el.textColor || '#FFFFFF'}
              fontSize={el.fontSize || 15}
              fontFamily={bodyFont}
              fontStyle="bold"
              align="center"
              verticalAlign="middle"
              padding={8}
            />
          )}
        </Group>
      );

    case 'triangle':
      return (
        <Group>
          <RegularPolygon
            x={w / 2}
            y={h * 0.62}
            sides={3}
            radius={Math.min(w, h) * 0.54}
            scaleX={w / Math.max(1, Math.min(w, h))}
            scaleY={h / Math.max(1, Math.min(w, h))}
            fill={el.fill}
            stroke={el.stroke}
            strokeWidth={el.strokeWidth}
          />
        </Group>
      );

    case 'star':
      return (
        <Star
          x={w / 2}
          y={h / 2}
          numPoints={5}
          innerRadius={Math.min(w, h) * 0.22}
          outerRadius={Math.min(w, h) * 0.48}
          fill={el.fill}
          stroke={el.stroke}
          strokeWidth={el.strokeWidth}
        />
      );

    case 'diamond':
      return (
        <Group>
          <RegularPolygon
            x={w / 2}
            y={h / 2}
            sides={4}
            radius={Math.min(w, h) * 0.5}
            scaleX={w / Math.max(1, Math.min(w, h))}
            scaleY={h / Math.max(1, Math.min(w, h))}
            fill={el.fill}
            stroke={el.stroke}
            strokeWidth={el.strokeWidth}
          />
          {el.text && (
            <KonvaText
              width={w}
              height={h}
              text={el.text}
              fill={el.textColor || '#FFFFFF'}
              fontSize={el.fontSize || 13}
              align="center"
              verticalAlign="middle"
              padding={12}
            />
          )}
        </Group>
      );

    case 'arrowRight':
      return (
        <Arrow
          points={[4, h / 2, Math.max(12, w - 8), h / 2]}
          pointerLength={Math.min(28, w * 0.25)}
          pointerWidth={Math.min(28, h * 0.6)}
          fill={el.fill}
          stroke={el.fill}
          strokeWidth={Math.max(4, h * 0.22)}
        />
      );

    case 'arrowDown':
      return (
        <Arrow
          points={[w / 2, 4, w / 2, Math.max(12, h - 8)]}
          pointerLength={Math.min(28, h * 0.25)}
          pointerWidth={Math.min(28, w * 0.6)}
          fill={el.fill}
          stroke={el.fill}
          strokeWidth={Math.max(4, w * 0.22)}
        />
      );

    case 'line':
      return (
        <Line
          points={[0, h / 2, w, h / 2]}
          stroke={el.fill}
          strokeWidth={Math.max(2, el.strokeWidth || 3)}
          hitStrokeWidth={16}
        />
      );

    case 'pill':
    case 'roundRect':
    case 'rect':
    default:
      return (
        <Group>
          <Rect
            width={w}
            height={h}
            fill={el.fill}
            stroke={el.stroke}
            strokeWidth={el.strokeWidth}
            cornerRadius={
              el.shapeType === 'pill'
                ? Math.min(w, h) / 2
                : el.shapeType === 'roundRect'
                  ? el.cornerRadius ?? 10
                  : 0
            }
          />
          {el.text && (
            <KonvaText
              width={w}
              height={h}
              text={el.text}
              fill={el.textColor || '#FFFFFF'}
              fontSize={el.fontSize || 15}
              fontFamily={bodyFont}
              fontStyle={el.shapeType === 'pill' ? 'bold' : 'normal'}
              align="center"
              verticalAlign="middle"
              padding={10}
            />
          )}
        </Group>
      );
  }
}

function renderKonvaTable(el: TableElement, themeBorder: string) {
  const rowCount = Math.max(1, el.rows.length);
  const colCount = Math.max(1, el.rows[0]?.length || 1);
  const rowH = el.height / rowCount;
  const colW = el.width / colCount;

  return (
    <Group>
      <Rect
        width={el.width}
        height={el.height}
        fill={el.cellBg || '#FFFFFF'}
        stroke={el.borderColor || themeBorder}
        strokeWidth={1}
      />
      {el.rows.map((row, rIdx) =>
        row.map((cellText, cIdx) => {
          const isHeader = rIdx === 0 && (el.headerRow ?? true);
          const bg = isHeader
            ? el.headerBg || '#2563EB'
            : rIdx % 2 === 1
              ? el.altRowBg || '#F8FAFC'
              : el.cellBg || '#FFFFFF';
          const fg = isHeader ? el.headerColor || '#FFFFFF' : el.textColor || '#1E293B';
          return (
            <Group key={`${rIdx}-${cIdx}`} x={cIdx * colW} y={rIdx * rowH}>
              <Rect
                width={colW}
                height={rowH}
                fill={bg}
                stroke={el.borderColor || themeBorder}
                strokeWidth={0.75}
              />
              <KonvaText
                width={colW}
                height={rowH}
                text={cellText}
                fill={fg}
                fontSize={el.fontSize ?? 13}
                fontStyle={isHeader ? 'bold' : 'normal'}
                verticalAlign="middle"
                padding={6}
                ellipsis
              />
            </Group>
          );
        })
      )}
    </Group>
  );
}

export default function SlideCanvasStage({
  slide,
  themeId,
  aspectRatio,
  zoom,
  showGrid,
  selectedElementIds,
  aiTouchedIds,
  recentHighlightIds,
  onSelectElements,
  onUpdateElement,
  onEditChart,
  onEditTable,
}: SlideCanvasStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<Konva.Stage | null>(null);
  const transformerRef = useRef<Konva.Transformer | null>(null);

  const [fitScale, setFitScale] = useState(0.75);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [textDraft, setTextDraft] = useState('');
  const [snapGuideX, setSnapGuideX] = useState<number | null>(null);
  const [snapGuideY, setSnapGuideY] = useState<number | null>(null);
  const [fontsTick, setFontsTick] = useState(0);

  const dims = getSlideDimensions(aspectRatio);
  const logicalW = dims.width;
  const logicalH = dims.height;
  const scale = zoom > 0 ? zoom : fitScale;
  const theme = getDeckTheme(themeId);

  // Ensure Google Fonts used on the slide load before Konva measures & draws text
  useEffect(() => {
    if (typeof document === 'undefined' || !('fonts' in document)) return;
    const families = new Set<string>([theme.fontTitle, theme.fontBody]);
    slide.elements.forEach((el) => {
      if (el.type === 'text' && el.fontFamily) families.add(el.fontFamily);
    });
    const loaders: Promise<FontFace[]>[] = [];
    families.forEach((fam) => {
      loaders.push(document.fonts.load(`400 24px "${fam}"`).catch(() => []));
      loaders.push(document.fonts.load(`700 24px "${fam}"`).catch(() => []));
    });
    void Promise.all([document.fonts.ready, ...loaders]).then(() => {
      setFontsTick((t) => t + 1);
      stageRef.current?.batchDraw();
    });
  }, [slide.elements, theme.fontTitle, theme.fontBody]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const compute = () => {
      const availW = Math.max(320, el.clientWidth - 48);
      const availH = Math.max(220, el.clientHeight - 40);
      const next = Math.min(availW / logicalW, availH / logicalH, 1.25);
      setFitScale(Math.max(0.32, next));
    };
    compute();
    const ro = new ResizeObserver(compute);
    ro.observe(el);
    return () => ro.disconnect();
  }, [logicalW, logicalH]);

  // Attach Konva Transformer to selected node(s)
  useEffect(() => {
    const tr = transformerRef.current;
    const stage = stageRef.current;
    if (!tr || !stage) return;

    if (editingTextId) {
      tr.nodes([]);
      tr.getLayer()?.batchDraw();
      return;
    }

    const nodes = selectedElementIds
      .map((id) => stage.findOne(`#${id}`))
      .filter((n): n is Konva.Node => Boolean(n));
    tr.nodes(nodes);
    tr.getLayer()?.batchDraw();
  }, [selectedElementIds, slide.elements, editingTextId, scale, fontsTick]);

  // Cancel text editing when switching slides
  useEffect(() => {
    setEditingTextId(null);
  }, [slide.id]);

  const sortedElements = [...slide.elements]
    .filter((e) => e.visible !== false)
    .sort((a, b) => (a.zIndex ?? 0) - (b.zIndex ?? 0));

  const startEditingText = (el: TextElement | ShapeElement) => {
    setEditingTextId(el.id);
    setTextDraft(el.type === 'text' ? el.text : el.text || '');
  };

  const commitTextEdit = () => {
    if (!editingTextId) return;
    onUpdateElement(editingTextId, { text: textDraft } as Partial<SlideElement>);
    setEditingTextId(null);
  };

  const editingElement = editingTextId
    ? (slide.elements.find((e) => e.id === editingTextId) as
        | TextElement
        | ShapeElement
        | undefined)
    : undefined;

  const bgIsGradient =
    slide.background?.type === 'gradient' ||
    (!slide.background && Boolean(theme.bgGradientEnd));
  const bgColor = slide.background?.color || theme.bg;
  const bgEnd = slide.background?.gradientEnd || theme.bgGradientEnd || theme.bgSecondary;

  return (
    <div
      ref={containerRef}
      className="relative flex flex-1 items-center justify-center overflow-auto bg-muted/40 p-5"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onSelectElements([]);
          if (editingTextId) commitTextEdit();
        }
      }}
    >
      <div
        className="relative rounded-lg shadow-2xl ring-1 ring-black/10 dark:ring-white/10"
        style={{
          width: logicalW * scale,
          height: logicalH * scale,
        }}
      >
        <Stage
          ref={stageRef}
          width={logicalW * scale}
          height={logicalH * scale}
          scaleX={scale}
          scaleY={scale}
          onMouseDown={(e) => {
            if (e.target === e.target.getStage() || e.target.name() === 'slide-bg') {
              onSelectElements([]);
              if (editingTextId) commitTextEdit();
            }
          }}
        >
          <Layer>
            {/* Slide Background */}
            {bgIsGradient ? (
              <Rect
                name="slide-bg"
                x={0}
                y={0}
                width={logicalW}
                height={logicalH}
                fillLinearGradientStartPoint={{ x: 0, y: 0 }}
                fillLinearGradientEndPoint={{ x: logicalW, y: logicalH }}
                fillLinearGradientColorStops={[0, bgColor, 1, bgEnd]}
              />
            ) : (
              <Rect
                name="slide-bg"
                x={0}
                y={0}
                width={logicalW}
                height={logicalH}
                fill={bgColor}
              />
            )}

            {/* Theme Pattern Grid / Alignment Grid */}
            {(showGrid || theme.gridPattern) &&
              Array.from({ length: Math.floor(logicalW / 40) - 1 }, (_, i) => (
                <Line
                  key={`vg-${i}`}
                  points={[(i + 1) * 40, 0, (i + 1) * 40, logicalH]}
                  stroke={
                    theme.gridPattern
                      ? `${theme.borderColor}44`
                      : theme.isDark
                        ? 'rgba(255,255,255,0.06)'
                        : 'rgba(15,23,42,0.06)'
                  }
                  strokeWidth={1}
                  listening={false}
                />
              ))}
            {(showGrid || theme.gridPattern) &&
              Array.from({ length: Math.floor(logicalH / 40) - 1 }, (_, i) => (
                <Line
                  key={`hg-${i}`}
                  points={[0, (i + 1) * 40, logicalW, (i + 1) * 40]}
                  stroke={
                    theme.gridPattern
                      ? `${theme.borderColor}44`
                      : theme.isDark
                        ? 'rgba(255,255,255,0.06)'
                        : 'rgba(15,23,42,0.06)'
                  }
                  strokeWidth={1}
                  listening={false}
                />
              ))}

            {/* Elements */}
            {sortedElements.map((el) => {
              const isRecentAI = recentHighlightIds.includes(el.id);
              const isTouchedAI = aiTouchedIds.includes(el.id);
              const isBeingEdited = editingTextId === el.id;

              return (
                <Group
                  key={el.id}
                  id={el.id}
                  x={el.x}
                  y={el.y}
                  width={el.width}
                  height={el.height}
                  rotation={el.rotation ?? 0}
                  scaleX={el.flipX ? -1 : 1}
                  scaleY={el.flipY ? -1 : 1}
                  offsetX={el.flipX ? el.width : 0}
                  offsetY={el.flipY ? el.height : 0}
                  shadowColor={
                    el.shadowColor ||
                    (theme.hardShadow && el.type === 'shape' && el.shapeType === 'roundRect'
                      ? theme.borderColor
                      : undefined)
                  }
                  shadowBlur={el.shadowColor ? el.shadowBlur ?? 8 : 0}
                  shadowOffsetX={
                    el.shadowColor
                      ? el.shadowOffsetX ?? 4
                      : theme.hardShadow && el.type === 'shape' && el.shapeType === 'roundRect'
                        ? 6
                        : 0
                  }
                  shadowOffsetY={
                    el.shadowColor
                      ? el.shadowOffsetY ?? 4
                      : theme.hardShadow && el.type === 'shape' && el.shapeType === 'roundRect'
                        ? 6
                        : 0
                  }
                  opacity={el.opacity ?? 1}
                  draggable={!el.locked && !isBeingEdited}
                  onMouseDown={(e) => {
                    e.cancelBubble = true;
                    if (e.evt.shiftKey) {
                      if (selectedElementIds.includes(el.id)) {
                        onSelectElements(selectedElementIds.filter((id) => id !== el.id));
                      } else {
                        onSelectElements([...selectedElementIds, el.id]);
                      }
                    } else {
                      onSelectElements([el.id]);
                    }
                  }}
                  onDblClick={(e) => {
                    e.cancelBubble = true;
                    if (el.type === 'text' || el.type === 'shape') {
                      startEditingText(el);
                    } else if (el.type === 'chart' && onEditChart) {
                      onEditChart(el);
                    } else if (el.type === 'table' && onEditTable) {
                      onEditTable(el);
                    }
                  }}
                  onDragMove={(e) => {
                    if (e.evt.altKey) {
                      setSnapGuideX(null);
                      setSnapGuideY(null);
                      return;
                    }
                    const node = e.target;
                    const nx = node.x();
                    const ny = node.y();
                    const threshold = 6 / Math.max(0.25, scale);

                    const xTargets = [0, 48, logicalW / 2, logicalW - 48, logicalW];
                    const yTargets = [0, 48, logicalH / 2, logicalH - 48, logicalH];
                    for (const other of sortedElements) {
                      if (other.id === el.id) continue;
                      xTargets.push(other.x, other.x + other.width / 2, other.x + other.width);
                      yTargets.push(other.y, other.y + other.height / 2, other.y + other.height);
                    }

                    const myXAnchors = [
                      { offset: 0, val: nx },
                      { offset: el.width / 2, val: nx + el.width / 2 },
                      { offset: el.width, val: nx + el.width },
                    ];
                    let bestSnapX: number | null = null;
                    let snappedPosX = nx;
                    let minDx = threshold;
                    for (const anch of myXAnchors) {
                      for (const targetX of xTargets) {
                        const d = Math.abs(anch.val - targetX);
                        if (d < minDx) {
                          minDx = d;
                          bestSnapX = targetX;
                          snappedPosX = targetX - anch.offset;
                        }
                      }
                    }
                    if (bestSnapX !== null) node.x(snappedPosX);
                    setSnapGuideX(bestSnapX);

                    const myYAnchors = [
                      { offset: 0, val: ny },
                      { offset: el.height / 2, val: ny + el.height / 2 },
                      { offset: el.height, val: ny + el.height },
                    ];
                    let bestSnapY: number | null = null;
                    let snappedPosY = ny;
                    let minDy = threshold;
                    for (const anch of myYAnchors) {
                      for (const targetY of yTargets) {
                        const d = Math.abs(anch.val - targetY);
                        if (d < minDy) {
                          minDy = d;
                          bestSnapY = targetY;
                          snappedPosY = targetY - anch.offset;
                        }
                      }
                    }
                    if (bestSnapY !== null) node.y(snappedPosY);
                    setSnapGuideY(bestSnapY);
                  }}
                  onDragEnd={(e) => {
                    setSnapGuideX(null);
                    setSnapGuideY(null);
                    onUpdateElement(el.id, {
                      x: Math.round(e.target.x()),
                      y: Math.round(e.target.y()),
                    });
                  }}
                  onTransformEnd={(e) => {
                    const node = e.target;
                    const sx = node.scaleX();
                    const sy = node.scaleY();
                    node.scaleX(1);
                    node.scaleY(1);
                    onUpdateElement(el.id, {
                      x: Math.round(node.x()),
                      y: Math.round(node.y()),
                      width: Math.max(24, Math.round(el.width * sx)),
                      height: Math.max(16, Math.round(el.height * sy)),
                      rotation: Math.round(node.rotation()),
                    });
                  }}
                >
                  {el.type === 'text' && (
                    <Group>
                      <Rect
                        width={el.width}
                        height={el.height}
                        fill={el.backgroundColor || 'transparent'}
                        cornerRadius={6}
                      />
                      {!isBeingEdited && (
                        <KonvaText
                          width={el.width}
                          height={el.height}
                          text={el.text}
                          fontSize={el.fontSize}
                          fontFamily={el.fontFamily}
                          fontStyle={`${el.fontWeight === 'bold' ? 'bold ' : ''}${
                            el.fontStyle === 'italic' ? 'italic' : ''
                          }`.trim() || 'normal'}
                          textDecoration={el.textDecoration === 'underline' ? 'underline' : ''}
                          fill={el.color}
                          align={el.align}
                          verticalAlign={el.verticalAlign}
                          lineHeight={el.lineHeight ?? 1.4}
                          padding={el.padding ?? 8}
                          wrap="word"
                        />
                      )}
                    </Group>
                  )}

                  {el.type === 'shape' && renderKonvaShape(el, theme.fontBody)}

                  {el.type === 'image' && <LoadedKonvaImage element={el} />}

                  {el.type === 'table' && renderKonvaTable(el, theme.borderColor)}

                  {el.type === 'chart' && (
                    <Rect
                      width={el.width}
                      height={el.height}
                      fill="rgba(0,0,0,0.001)"
                      cornerRadius={12}
                    />
                  )}

                  {(isRecentAI || isTouchedAI) && (
                    <Rect
                      width={el.width}
                      height={el.height}
                      stroke="#6366F1"
                      strokeWidth={isRecentAI ? 2.5 : 1.5}
                      dash={isRecentAI ? undefined : [6, 4]}
                      cornerRadius={8}
                      shadowColor="#6366F1"
                      shadowBlur={isRecentAI ? 12 : 0}
                      listening={false}
                    />
                  )}
                </Group>
              );
            })}

            {/* Snap Center Guides */}
            {snapGuideX !== null && (
              <Line
                points={[snapGuideX, 0, snapGuideX, logicalH]}
                stroke="#EC4899"
                strokeWidth={1}
                dash={[4, 4]}
                listening={false}
              />
            )}
            {snapGuideY !== null && (
              <Line
                points={[0, snapGuideY, logicalW, snapGuideY]}
                stroke="#EC4899"
                strokeWidth={1}
                dash={[4, 4]}
                listening={false}
              />
            )}

            <Transformer
              ref={transformerRef}
              rotateEnabled
              borderStroke="#6366F1"
              anchorStroke="#6366F1"
              anchorFill="#FFFFFF"
              anchorSize={8}
              boundBoxFunc={(oldBox, newBox) => {
                if (newBox.width < 20 || newBox.height < 14) return oldBox;
                return newBox;
              }}
            />
          </Layer>
        </Stage>

        {/* Hybrid Recharts Overlay Layer (non-interactive pass-through so Konva handles drag & resize) */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {sortedElements
            .filter((e): e is ChartElement => e.type === 'chart')
            .map((chartEl) => (
              <div
                key={chartEl.id}
                style={{
                  position: 'absolute',
                  left: chartEl.x * scale,
                  top: chartEl.y * scale,
                  width: chartEl.width * scale,
                  height: chartEl.height * scale,
                  transform: chartEl.rotation ? `rotate(${chartEl.rotation}deg)` : undefined,
                  transformOrigin: 'top left',
                }}
              >
                <SlideChartRenderer element={chartEl} animate={false} />
              </div>
            ))}
        </div>

        {/* Inline Double-Click Text Editor Overlay */}
        {editingElement && (
          <textarea
            autoFocus
            value={textDraft}
            onChange={(e) => setTextDraft(e.target.value)}
            onBlur={commitTextEdit}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                commitTextEdit();
              }
            }}
            style={{
              position: 'absolute',
              left: editingElement.x * scale,
              top: editingElement.y * scale,
              width: editingElement.width * scale,
              height: editingElement.height * scale,
              fontSize:
                (editingElement.type === 'text'
                  ? editingElement.fontSize
                  : editingElement.fontSize || 15) * scale,
              fontFamily: editingElement.type === 'text' ? editingElement.fontFamily : 'Inter',
              fontWeight: editingElement.type === 'text' ? editingElement.fontWeight : 'normal',
              fontStyle: editingElement.type === 'text' ? editingElement.fontStyle : 'normal',
              color:
                editingElement.type === 'text'
                  ? editingElement.color
                  : editingElement.textColor || '#FFFFFF',
              textAlign: editingElement.type === 'text' ? editingElement.align : 'center',
              lineHeight: editingElement.type === 'text' ? editingElement.lineHeight ?? 1.4 : 1.3,
              padding: (editingElement.type === 'text' ? editingElement.padding ?? 8 : 8) * scale,
            }}
            className="z-20 resize-none rounded-md border-2 border-indigo-500 bg-transparent outline-none shadow-lg"
          />
        )}
      </div>
    </div>
  );
}
