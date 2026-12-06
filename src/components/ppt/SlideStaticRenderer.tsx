'use client';

import React from 'react';
import { getSlideDimensions } from '@/lib/slide-layouts';
import { getDeckTheme } from '@/lib/themes';
import type { Slide, SlideElement } from '@/types/documents';
import { SlideChartRenderer } from './SlideChartRenderer';

interface SlideStaticRendererProps {
  slide: Slide;
  themeId: string;
  aspectRatio?: '16:9' | '4:3' | '1:1' | '9:16';
  scale: number;
  interactiveCharts?: boolean;
  compact?: boolean;
}

function renderStaticShape(el: Extract<SlideElement, { type: 'shape' }>, bodyFont: string) {
  if (el.shapeType === 'circle') {
    return (
      <div
        className="flex h-full w-full items-center justify-center rounded-full"
        style={{
          backgroundColor: el.fill,
          border: el.strokeWidth ? `${el.strokeWidth}px solid ${el.stroke}` : undefined,
          color: el.textColor,
          fontSize: el.fontSize,
          fontFamily: bodyFont,
          fontWeight: 700,
        }}
      >
        {el.text}
      </div>
    );
  }
  if (el.shapeType === 'triangle') {
    return (
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full">
        <polygon
          points="50,2 98,98 2,98"
          fill={el.fill}
          stroke={el.stroke}
          strokeWidth={el.strokeWidth}
        />
      </svg>
    );
  }
  if (el.shapeType === 'star') {
    return (
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full">
        <polygon
          points="50,4 63,36 98,38 71,60 80,94 50,75 20,94 29,60 2,38 37,36"
          fill={el.fill}
          stroke={el.stroke}
          strokeWidth={el.strokeWidth}
        />
      </svg>
    );
  }
  if (el.shapeType === 'arrowRight') {
    return (
      <svg viewBox="0 0 100 60" preserveAspectRatio="none" className="h-full w-full">
        <polygon
          points="0,18 65,18 65,4 100,30 65,56 65,42 0,42"
          fill={el.fill}
          stroke={el.stroke}
          strokeWidth={el.strokeWidth}
        />
      </svg>
    );
  }
  if (el.shapeType === 'diamond') {
    return (
      <div className="relative flex h-full w-full items-center justify-center">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full">
          <polygon
            points="50,2 98,50 50,98 2,50"
            fill={el.fill}
            stroke={el.stroke}
            strokeWidth={el.strokeWidth}
          />
        </svg>
        {el.text && (
          <span
            className="absolute inset-0 flex items-center justify-center px-3 text-center leading-tight"
            style={{ color: el.textColor || '#FFFFFF', fontSize: el.fontSize || 13 }}
          >
            {el.text}
          </span>
        )}
      </div>
    );
  }
  if (el.shapeType === 'arrowDown') {
    return (
      <svg viewBox="0 0 60 100" preserveAspectRatio="none" className="h-full w-full">
        <polygon
          points="18,0 42,0 42,65 56,65 30,100 4,65 18,65"
          fill={el.fill}
          stroke={el.stroke}
          strokeWidth={el.strokeWidth}
        />
      </svg>
    );
  }
  if (el.shapeType === 'line') {
    return (
      <div className="flex h-full w-full items-center">
        <div
          className="w-full"
          style={{ height: Math.max(2, el.strokeWidth || 3), backgroundColor: el.fill }}
        />
      </div>
    );
  }
  return (
    <div
      className="flex h-full w-full items-center justify-center p-2 text-center whitespace-pre-wrap"
      style={{
        backgroundColor: el.fill,
        borderRadius:
          el.shapeType === 'pill'
            ? 9999
            : el.shapeType === 'roundRect'
              ? el.cornerRadius ?? 10
              : 0,
        border: el.strokeWidth ? `${el.strokeWidth}px solid ${el.stroke}` : undefined,
        color: el.textColor || '#FFFFFF',
        fontSize: el.fontSize || 15,
        fontFamily: bodyFont,
        fontWeight: el.shapeType === 'pill' ? 700 : 500,
      }}
    >
      {el.text}
    </div>
  );
}

export function SlideStaticRenderer({
  slide,
  themeId,
  aspectRatio = '16:9',
  scale,
  interactiveCharts = false,
  compact = false,
}: SlideStaticRendererProps) {
  const theme = getDeckTheme(themeId);
  const dims = getSlideDimensions(aspectRatio);
  const logicalW = dims.width;
  const logicalH = dims.height;

  const bgStyle: React.CSSProperties =
    slide.background?.type === 'gradient'
      ? {
          background: `linear-gradient(${slide.background.gradientAngle ?? 135}deg, ${slide.background.color}, ${
            slide.background.gradientEnd || theme.bgGradientEnd || theme.bgSecondary
          })`,
        }
      : !slide.background && theme.bgGradientEnd
        ? {
            background: `linear-gradient(135deg, ${theme.bg}, ${theme.bgGradientEnd})`,
          }
        : {
            backgroundColor: slide.background?.color || theme.bg,
          };

  const sorted = [...slide.elements]
    .filter((el) => el.visible !== false)
    .sort((a, b) => (a.zIndex ?? 0) - (b.zIndex ?? 0));

  return (
    <div
      style={{
        width: logicalW * scale,
        height: logicalH * scale,
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      <div
        style={{
          width: logicalW,
          height: logicalH,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
          position: 'relative',
          ...bgStyle,
        }}
      >
        {theme.gridPattern && (
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage: `linear-gradient(${theme.borderColor}26 1px, transparent 1px), linear-gradient(90deg, ${theme.borderColor}26 1px, transparent 1px)`,
              backgroundSize: '40px 40px',
            }}
          />
        )}
        {theme.scanlines && (
          <div
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(0,255,140,0.18) 3px, rgba(0,255,140,0.18) 4px)',
            }}
          />
        )}
        {sorted.map((el) => {
          const shadowStyle =
            el.shadowColor
              ? `${el.shadowOffsetX ?? 4}px ${el.shadowOffsetY ?? 4}px ${el.shadowBlur ?? 8}px ${el.shadowColor}`
              : theme.hardShadow && el.type === 'shape' && el.shapeType === 'roundRect'
                ? `6px 6px 0px ${theme.borderColor}`
                : undefined;
          const flips = [
            el.rotation ? `rotate(${el.rotation}deg)` : '',
            el.flipX ? 'scaleX(-1)' : '',
            el.flipY ? 'scaleY(-1)' : '',
          ]
            .filter(Boolean)
            .join(' ');
          const animClass =
            !compact && el.entranceAnimation && el.entranceAnimation !== 'none'
              ? `anim-${el.entranceAnimation}`
              : !compact && theme.hardShadow && el.type === 'shape' && el.shapeType === 'roundRect'
                ? 'anim-popIn'
                : undefined;
          return (
          <div
            key={el.id}
            className={animClass}
            style={{
              position: 'absolute',
              left: el.x,
              top: el.y,
              width: el.width,
              height: el.height,
              transform: flips || undefined,
              opacity: el.opacity ?? 1,
              boxShadow: shadowStyle,
              animationDelay: !compact && el.animationDelayMs ? `${el.animationDelayMs}ms` : undefined,
              borderRadius: el.type === 'shape' && el.shapeType === 'roundRect' ? el.cornerRadius ?? 10 : undefined,
            }}
          >
            {el.type === 'text' && (
              <div
                className="flex h-full w-full overflow-hidden whitespace-pre-wrap break-words"
                style={{
                  fontSize: el.fontSize,
                  fontFamily: el.fontFamily,
                  fontWeight: el.fontWeight,
                  fontStyle: el.fontStyle,
                  textDecoration: el.textDecoration,
                  color: el.color,
                  textAlign: el.align,
                  backgroundColor: el.backgroundColor,
                  padding: el.padding ?? 8,
                  lineHeight: el.lineHeight ?? 1.4,
                  alignItems:
                    el.verticalAlign === 'middle'
                      ? 'center'
                      : el.verticalAlign === 'bottom'
                        ? 'flex-end'
                        : 'flex-start',
                  justifyContent:
                    el.align === 'center'
                      ? 'center'
                      : el.align === 'right'
                        ? 'flex-end'
                        : 'flex-start',
                }}
              >
                <span className="w-full">{el.text}</span>
              </div>
            )}

            {el.type === 'shape' && renderStaticShape(el, theme.fontBody)}

            {el.type === 'image' && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={el.src}
                alt={el.alt || ''}
                className="h-full w-full"
                style={{
                  objectFit: el.fit,
                  borderRadius: el.cornerRadius ?? 8,
                }}
              />
            )}

            {el.type === 'chart' && (
              <SlideChartRenderer
                element={el}
                animate={interactiveCharts}
                compact={compact}
              />
            )}

            {el.type === 'table' && (
              <table
                className="h-full w-full border-collapse text-left overflow-hidden"
                style={{ fontSize: el.fontSize ?? 14 }}
              >
                <tbody>
                  {el.rows.map((row, rIdx) => (
                    <tr key={rIdx}>
                      {row.map((cell, cIdx) => {
                        const isHeader = rIdx === 0 && (el.headerRow ?? true);
                        return (
                          <td
                            key={cIdx}
                            className="border px-2.5 py-1.5"
                            style={{
                              borderColor: el.borderColor || theme.borderColor,
                              backgroundColor: isHeader
                                ? el.headerBg || theme.accentColor
                                : rIdx % 2 === 1
                                  ? el.altRowBg || theme.surface
                                  : el.cellBg || theme.bg,
                              color: isHeader ? el.headerColor || '#FFFFFF' : el.textColor || theme.bodyColor,
                              fontWeight: isHeader ? 600 : 400,
                            }}
                          >
                            {cell}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          );
        })}
      </div>
    </div>
  );
}
