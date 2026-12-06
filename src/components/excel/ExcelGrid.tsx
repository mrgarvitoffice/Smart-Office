'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { SlideChartRenderer } from '@/components/ppt/SlideChartRenderer';
import { indexToCol, normalizeRange, parseRange, toCellRef } from '@/lib/cell-utils';
import { computeAutoFillValue } from '@/lib/excel/autofill';
import {
  evaluateConditionalStyle,
  extractChartSeriesFromSheet,
  formatCellDisplay,
  type EvaluatedCellMap,
} from '@/lib/excel/formula-engine';
import { cn } from '@/lib/utils';
import type { CellFormat, ChartElement, SheetTab } from '@/types/documents';

const DEFAULT_ROWS = 50;
const DEFAULT_COLS = 18; // A-R
const DEFAULT_COL_W = 104;
const ROW_HEIGHT = 28;

interface ExcelGridProps {
  sheet: SheetTab;
  evaluated: EvaluatedCellMap;
  activeCell: { row: number; col: number };
  selectionEnd: { row: number; col: number };
  showGridlines: boolean;
  aiTouchedIds: string[];
  formatPainterFormat?: CellFormat | null;
  onApplyFormatPainter?: (rangeStr: string) => void;
  onSelectCell: (start: { row: number; col: number }, end?: { row: number; col: number }) => void;
  onSetCell: (cellRef: string, raw: string) => void;
  onSetRangeValues: (startCell: string, values: (string | number)[][]) => void;
  onResizeColumn: (colIndex: number, width: number) => void;
  onDeleteChart: (chartId: string) => void;
}

export function ExcelGrid({
  sheet,
  evaluated,
  activeCell,
  selectionEnd,
  showGridlines,
  aiTouchedIds,
  formatPainterFormat,
  onApplyFormatPainter,
  onSelectCell,
  onSetCell,
  onSetRangeValues,
  onResizeColumn,
  onDeleteChart,
}: ExcelGridProps) {
  const [editingCell, setEditingCell] = useState<{ row: number; col: number } | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [isSelecting, setIsSelecting] = useState(false);
  const [isAutoFilling, setIsAutoFilling] = useState(false);
  const [autoFillTarget, setAutoFillTarget] = useState<{ row: number; col: number } | null>(null);

  const resizingRef = useRef<{ col: number; startX: number; startW: number } | null>(null);

  const selBounds = useMemo(() => {
    return {
      startRow: Math.min(activeCell.row, selectionEnd.row),
      endRow: Math.max(activeCell.row, selectionEnd.row),
      startCol: Math.min(activeCell.col, selectionEnd.col),
      endCol: Math.max(activeCell.col, selectionEnd.col),
    };
  }, [activeCell, selectionEnd]);

  useEffect(() => {
    const onMouseUp = () => {
      if (isAutoFilling && autoFillTarget) {
        if (autoFillTarget.row > selBounds.endRow) {
          // Vertical AutoFill Down
          const rowsToFill = autoFillTarget.row - selBounds.endRow;
          const srcHeight = selBounds.endRow - selBounds.startRow + 1;
          const values: (string | number)[][] = [];
          for (let r = 1; r <= rowsToFill; r++) {
            const rowVals: (string | number)[] = [];
            for (let c = selBounds.startCol; c <= selBounds.endCol; c++) {
              const sourceRaws: string[] = [];
              for (let sr = selBounds.startRow; sr <= selBounds.endRow; sr++) {
                sourceRaws.push(sheet.cells[toCellRef(sr, c)]?.raw ?? '');
              }
              const srcRow = selBounds.startRow + ((r - 1) % srcHeight);
              rowVals.push(
                computeAutoFillValue({
                  sourceRaws,
                  stepOffset: r,
                  axisDeltaRow: selBounds.endRow + r - srcRow,
                  axisDeltaCol: 0,
                })
              );
            }
            values.push(rowVals);
          }
          onSetRangeValues(toCellRef(selBounds.endRow + 1, selBounds.startCol), values);
          onSelectCell(
            { row: selBounds.startRow, col: selBounds.startCol },
            { row: autoFillTarget.row, col: selBounds.endCol }
          );
        } else if (autoFillTarget.col > selBounds.endCol) {
          // Horizontal AutoFill Right
          const colsToFill = autoFillTarget.col - selBounds.endCol;
          const srcWidth = selBounds.endCol - selBounds.startCol + 1;
          const values: (string | number)[][] = [];
          for (let r = selBounds.startRow; r <= selBounds.endRow; r++) {
            const sourceRaws: string[] = [];
            for (let sc = selBounds.startCol; sc <= selBounds.endCol; sc++) {
              sourceRaws.push(sheet.cells[toCellRef(r, sc)]?.raw ?? '');
            }
            const rowVals: (string | number)[] = [];
            for (let c = 1; c <= colsToFill; c++) {
              const srcCol = selBounds.startCol + ((c - 1) % srcWidth);
              rowVals.push(
                computeAutoFillValue({
                  sourceRaws,
                  stepOffset: c,
                  axisDeltaRow: 0,
                  axisDeltaCol: selBounds.endCol + c - srcCol,
                })
              );
            }
            values.push(rowVals);
          }
          onSetRangeValues(toCellRef(selBounds.startRow, selBounds.endCol + 1), values);
          onSelectCell(
            { row: selBounds.startRow, col: selBounds.startCol },
            { row: selBounds.endRow, col: autoFillTarget.col }
          );
        }
      }
      if (isSelecting && formatPainterFormat && onApplyFormatPainter) {
        onApplyFormatPainter(normalizeRange(activeCell, selectionEnd));
      }
      setIsSelecting(false);
      setIsAutoFilling(false);
      setAutoFillTarget(null);
      resizingRef.current = null;
    };

    const onMouseMove = (e: MouseEvent) => {
      if (resizingRef.current) {
        const delta = e.clientX - resizingRef.current.startX;
        const nextW = Math.max(48, Math.min(420, resizingRef.current.startW + delta));
        onResizeColumn(resizingRef.current.col, nextW);
      }
    };

    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('mousemove', onMouseMove);
    return () => {
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('mousemove', onMouseMove);
    };
  }, [
    isSelecting,
    formatPainterFormat,
    onApplyFormatPainter,
    activeCell,
    selectionEnd,
    isAutoFilling,
    autoFillTarget,
    selBounds,
    sheet.cells,
    onSetRangeValues,
    onResizeColumn,
    onSelectCell,
  ]);

  const startEditing = (row: number, col: number, initialChar?: string) => {
    const ref = toCellRef(row, col);
    setEditingCell({ row, col });
    setEditDraft(initialChar !== undefined ? initialChar : sheet.cells[ref]?.raw ?? '');
  };

  const commitEditing = (move?: 'down' | 'right') => {
    if (!editingCell) return;
    const ref = toCellRef(editingCell.row, editingCell.col);
    if ((sheet.cells[ref]?.raw ?? '') !== editDraft) {
      onSetCell(ref, editDraft);
    }
    const r = editingCell.row;
    const c = editingCell.col;
    setEditingCell(null);
    if (move === 'down') {
      const nextPos = { row: Math.min(DEFAULT_ROWS - 1, r + 1), col: c };
      onSelectCell(nextPos, nextPos);
    } else if (move === 'right') {
      const nextPos = { row: r, col: Math.min(DEFAULT_COLS - 1, c + 1) };
      onSelectCell(nextPos, nextPos);
    }
  };

  // Keyboard navigation when grid is focused
  const handleGridKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (editingCell) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
      const bounds = parseRange(normalizeRange(activeCell, selectionEnd));
      if (!bounds) return;
      const lines: string[] = [];
      for (let r = bounds.startRow; r <= bounds.endRow; r++) {
        const cols: string[] = [];
        for (let c = bounds.startCol; c <= bounds.endCol; c++) {
          cols.push(String(evaluated[toCellRef(r, c)] ?? sheet.cells[toCellRef(r, c)]?.raw ?? ''));
        }
        lines.push(cols.join('\t'));
      }
      void navigator.clipboard?.writeText(lines.join('\n'));
      return;
    }

    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      for (let r = selBounds.startRow; r <= selBounds.endRow; r++) {
        for (let c = selBounds.startCol; c <= selBounds.endCol; c++) {
          onSetCell(toCellRef(r, c), '');
        }
      }
      return;
    }

    if (e.key === 'Enter' || e.key === 'F2') {
      e.preventDefault();
      startEditing(activeCell.row, activeCell.col);
      return;
    }

    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.key)) {
      e.preventDefault();
      const dr = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
      const dc =
        e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' || e.key === 'Tab' ? 1 : 0;
      const next = {
        row: Math.max(0, Math.min(DEFAULT_ROWS - 1, activeCell.row + dr)),
        col: Math.max(0, Math.min(DEFAULT_COLS - 1, activeCell.col + dc)),
      };
      onSelectCell(next, e.shiftKey ? selectionEnd : next);
      return;
    }

    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      startEditing(activeCell.row, activeCell.col, e.key);
    }
  };

  const freezeTop = (sheet.freezePane?.row ?? 0) > 0;

  return (
    <div
      tabIndex={0}
      onKeyDown={handleGridKeyDown}
      onPaste={(e) => {
        if (editingCell) return;
        const text = e.clipboardData.getData('text/plain');
        if (!text) return;
        e.preventDefault();
        const rows = text.split(/\r?\n/).filter((l, idx, arr) => idx < arr.length - 1 || l !== '');
        const values = rows.map((r) => r.split('\t'));
        if (values.length > 0) {
          onSetRangeValues(toCellRef(activeCell.row, activeCell.col), values);
        }
      }}
      className="relative flex-1 overflow-auto bg-background outline-none select-none"
    >
      <table className="border-collapse table-fixed text-xs">
        <thead className="sticky top-0 z-20">
          <tr>
            <th className="sticky left-0 z-30 h-7 w-11 border-b border-r bg-muted text-center text-[11px] font-medium text-muted-foreground" />
            {Array.from({ length: DEFAULT_COLS }, (_, cIdx) => {
              const colW = sheet.colWidths[cIdx] ?? DEFAULT_COL_W;
              const isColSelected = cIdx >= selBounds.startCol && cIdx <= selBounds.endCol;
              return (
                <th
                  key={cIdx}
                  style={{ width: colW, minWidth: colW }}
                  className={cn(
                    'relative h-7 border-b border-r bg-muted text-center text-[11px] font-semibold',
                    isColSelected ? 'bg-[#217346]/15 text-[#217346] dark:text-emerald-400' : 'text-muted-foreground'
                  )}
                >
                  {indexToCol(cIdx)}
                  <div
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      resizingRef.current = {
                        col: cIdx,
                        startX: e.clientX,
                        startW: colW,
                      };
                    }}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      let maxLen = 4;
                      for (let rr = 0; rr < DEFAULT_ROWS; rr++) {
                        const rRef = toCellRef(rr, cIdx);
                        const c = sheet.cells[rRef];
                        const txt = formatCellDisplay(evaluated[rRef], c?.raw, c?.format);
                        if (txt.length > maxLen) maxLen = txt.length;
                      }
                      onResizeColumn(cIdx, Math.min(300, Math.max(72, Math.round(maxLen * 7.5 + 24))));
                    }}
                    title="Drag to resize • Double-click to AutoFit"
                    className="absolute right-0 top-0 h-full w-1.5 cursor-col-resize hover:bg-[#217346]/50"
                  />
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: DEFAULT_ROWS }, (_, rIdx) => {
            const isRowFrozen = freezeTop && rIdx === 0;
            const isRowSelected = rIdx >= selBounds.startRow && rIdx <= selBounds.endRow;
            let rowHasWrap = false;
            for (let cc = 0; cc < DEFAULT_COLS; cc++) {
              if (sheet.cells[toCellRef(rIdx, cc)]?.format?.wrapText) {
                rowHasWrap = true;
                break;
              }
            }
            return (
              <tr
                key={rIdx}
                style={{ height: rowHasWrap ? undefined : ROW_HEIGHT, minHeight: ROW_HEIGHT }}
                className={isRowFrozen ? 'sticky top-7 z-10 shadow-sm' : undefined}
              >
                <td
                  className={cn(
                    'sticky left-0 z-10 w-11 border-b border-r bg-muted text-center text-[11px] font-medium',
                    isRowSelected ? 'bg-[#217346]/15 text-[#217346] dark:text-emerald-400' : 'text-muted-foreground'
                  )}
                >
                  {rIdx + 1}
                </td>

                {Array.from({ length: DEFAULT_COLS }, (_, cIdx) => {
                  const ref = toCellRef(rIdx, cIdx);
                  const cell = sheet.cells[ref];
                  const evalVal = evaluated[ref];
                  const fmt = cell?.format;
                  const cond = evaluateConditionalStyle(ref, evalVal, sheet.conditionalRules);
                  const display =
                    sheet.showFormulas && cell?.raw?.startsWith('=')
                      ? cell.raw
                      : formatCellDisplay(evalVal, cell?.raw, fmt);

                  // Optional Data Bar & 3-Color Heatmap calculation
                  let dataBarPct: number | null = null;
                  let heatmapBg: string | undefined;
                  if (typeof evalVal === 'number' && sheet.conditionalRules.length > 0) {
                    const barRule =
                      evalVal > 0
                        ? sheet.conditionalRules.find((rule) => {
                            if (rule.operator !== 'bar') return false;
                            const b = parseRange(rule.range);
                            return (
                              b &&
                              rIdx >= b.startRow &&
                              rIdx <= b.endRow &&
                              cIdx >= b.startCol &&
                              cIdx <= b.endCol
                            );
                          })
                        : undefined;
                    if (barRule) {
                      const b = parseRange(barRule.range)!;
                      let maxVal = evalVal;
                      for (let rr = b.startRow; rr <= b.endRow; rr++) {
                        for (let cc = b.startCol; cc <= b.endCol; cc++) {
                          const v = evaluated[toCellRef(rr, cc)];
                          if (typeof v === 'number' && v > maxVal) maxVal = v;
                        }
                      }
                      dataBarPct = Math.max(
                        4,
                        Math.min(100, Math.round((evalVal / Math.max(1, maxVal)) * 100))
                      );
                    }

                    const scaleRule = sheet.conditionalRules.find((rule) => {
                      if (rule.operator !== 'colorScale') return false;
                      const b = parseRange(rule.range);
                      return (
                        b &&
                        rIdx >= b.startRow &&
                        rIdx <= b.endRow &&
                        cIdx >= b.startCol &&
                        cIdx <= b.endCol
                      );
                    });
                    if (scaleRule) {
                      const b = parseRange(scaleRule.range)!;
                      let minVal = evalVal;
                      let maxVal = evalVal;
                      for (let rr = b.startRow; rr <= b.endRow; rr++) {
                        for (let cc = b.startCol; cc <= b.endCol; cc++) {
                          const v = evaluated[toCellRef(rr, cc)];
                          if (typeof v === 'number') {
                            if (v < minVal) minVal = v;
                            if (v > maxVal) maxVal = v;
                          }
                        }
                      }
                      const ratio = maxVal === minVal ? 0.5 : (evalVal - minVal) / (maxVal - minVal);
                      const lerp = (a: number, c: number, t: number) => Math.round(a + (c - a) * t);
                      if (ratio < 0.5) {
                        const t = ratio * 2;
                        heatmapBg = `rgb(${lerp(252, 253, t)}, ${lerp(165, 224, t)}, ${lerp(165, 71, t)})`;
                      } else {
                        const t = (ratio - 0.5) * 2;
                        heatmapBg = `rgb(${lerp(253, 134, t)}, ${lerp(224, 239, t)}, ${lerp(71, 172, t)})`;
                      }
                    }
                  }

                  const validationRule = (sheet.validations || []).find((v) => {
                    const b = parseRange(v.range);
                    return (
                      b &&
                      rIdx >= b.startRow &&
                      rIdx <= b.endRow &&
                      cIdx >= b.startCol &&
                      cIdx <= b.endCol
                    );
                  });

                  const isPrimary = activeCell.row === rIdx && activeCell.col === cIdx;
                  const isInSel =
                    rIdx >= selBounds.startRow &&
                    rIdx <= selBounds.endRow &&
                    cIdx >= selBounds.startCol &&
                    cIdx <= selBounds.endCol;
                  const isBottomRightHandle =
                    rIdx === selBounds.endRow && cIdx === selBounds.endCol;
                  const isEditing = editingCell?.row === rIdx && editingCell?.col === cIdx;
                  const isAITouched = aiTouchedIds.includes(ref);
                  const isInAutoFillPreview =
                    isAutoFilling &&
                    autoFillTarget &&
                    ((autoFillTarget.row > selBounds.endRow &&
                      rIdx > selBounds.endRow &&
                      rIdx <= autoFillTarget.row &&
                      cIdx >= selBounds.startCol &&
                      cIdx <= selBounds.endCol) ||
                      (autoFillTarget.col > selBounds.endCol &&
                        cIdx > selBounds.endCol &&
                        cIdx <= autoFillTarget.col &&
                        rIdx >= selBounds.startRow &&
                        rIdx <= selBounds.endRow));

                  const isNumericDisplay =
                    typeof evalVal === 'number' ||
                    (cell?.raw && !cell.raw.startsWith('=') && !Number.isNaN(Number(cell.raw)));

                  return (
                    <td
                      key={cIdx}
                      onMouseDown={(e) => {
                        if (editingCell && (editingCell.row !== rIdx || editingCell.col !== cIdx)) {
                          commitEditing();
                        }
                        if (e.shiftKey) {
                          onSelectCell(activeCell, { row: rIdx, col: cIdx });
                        } else {
                          onSelectCell({ row: rIdx, col: cIdx }, { row: rIdx, col: cIdx });
                          setIsSelecting(true);
                        }
                      }}
                      onMouseEnter={() => {
                        if (isSelecting) {
                          onSelectCell(activeCell, { row: rIdx, col: cIdx });
                        } else if (isAutoFilling) {
                          setAutoFillTarget({ row: rIdx, col: cIdx });
                        }
                      }}
                      onDoubleClick={() => startEditing(rIdx, cIdx)}
                      style={{
                        backgroundColor:
                          heatmapBg ||
                          cond.bgColor ||
                          fmt?.bgColor ||
                          (isRowFrozen ? 'hsl(var(--card))' : undefined),
                        color: heatmapBg ? '#0f172a' : cond.textColor || fmt?.color,
                        fontWeight: fmt?.bold ? 700 : undefined,
                        fontStyle: fmt?.italic ? 'italic' : undefined,
                        textDecoration: fmt?.underline ? 'underline' : undefined,
                        textAlign: fmt?.align || (isNumericDisplay ? 'right' : 'left'),
                        borderTop:
                          fmt?.border === 'all' ||
                          (fmt?.border === 'outer' &&
                            (rIdx === 0 ||
                              sheet.cells[toCellRef(rIdx - 1, cIdx)]?.format?.border !== 'outer'))
                            ? '1.5px solid hsl(var(--foreground) / 0.65)'
                            : undefined,
                        borderBottom:
                          fmt?.border === 'all' ||
                          fmt?.border === 'bottom' ||
                          (fmt?.border === 'outer' &&
                            sheet.cells[toCellRef(rIdx + 1, cIdx)]?.format?.border !== 'outer')
                            ? '1.5px solid hsl(var(--foreground) / 0.65)'
                            : undefined,
                        borderLeft:
                          fmt?.border === 'all' ||
                          (fmt?.border === 'outer' &&
                            (cIdx === 0 ||
                              sheet.cells[toCellRef(rIdx, cIdx - 1)]?.format?.border !== 'outer'))
                            ? '1.5px solid hsl(var(--foreground) / 0.65)'
                            : undefined,
                        borderRight:
                          fmt?.border === 'all' ||
                          (fmt?.border === 'outer' &&
                            sheet.cells[toCellRef(rIdx, cIdx + 1)]?.format?.border !== 'outer')
                            ? '1.5px solid hsl(var(--foreground) / 0.65)'
                            : undefined,
                      }}
                      className={cn(
                        'relative px-1.5 py-0.5 cursor-cell',
                        fmt?.wrapText ? 'whitespace-pre-wrap break-words leading-tight py-1' : 'truncate',
                        showGridlines ? 'border-b border-r border-border/70' : '',
                        isInSel && !isPrimary && 'bg-[#217346]/10',
                        isInAutoFillPreview && 'bg-[#217346]/20 ring-1 ring-inset ring-dashed ring-[#217346]',
                        isPrimary && 'ring-2 ring-inset ring-[#217346] z-[5]',
                        isAITouched && 'ring-1 ring-inset ring-indigo-500 bg-indigo-500/5',
                        formatPainterFormat && 'cursor-copy'
                      )}
                    >
                      {dataBarPct !== null && !isEditing && (
                        <div
                          className="pointer-events-none absolute inset-y-0.5 left-0.5 rounded-sm bg-emerald-500/20"
                          style={{ width: `${Math.max(4, dataBarPct - 4)}%` }}
                        />
                      )}
                      {isEditing ? (
                        <input
                          autoFocus
                          value={editDraft}
                          onChange={(e) => setEditDraft(e.target.value)}
                          onBlur={() => commitEditing()}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              commitEditing('down');
                            } else if (e.key === 'Tab') {
                              e.preventDefault();
                              commitEditing('right');
                            } else if (e.key === 'Escape') {
                              setEditingCell(null);
                            }
                          }}
                          className="absolute inset-0 h-full w-full bg-background px-1.5 text-xs text-foreground outline-none ring-2 ring-[#217346]"
                        />
                      ) : (
                        <div className="flex items-center justify-between gap-1">
                          <span className={cn('flex-1', !fmt?.wrapText && 'truncate')}>{display}</span>
                          {validationRule && validationRule.values.length > 0 && isPrimary && (
                            <select
                              aria-label={`Select value for ${ref}`}
                              value={cell?.raw ?? ''}
                              onMouseDown={(e) => e.stopPropagation()}
                              onChange={(e) => {
                                if (e.target.value) onSetCell(ref, e.target.value);
                              }}
                              className="h-5 max-w-[84px] rounded border bg-background px-1 text-[10px] text-foreground shadow-sm outline-none"
                            >
                              <option value="">▼</option>
                              {validationRule.values.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          )}
                        </div>
                      )}

                      {isBottomRightHandle && !isEditing && (
                        <div
                          onMouseDown={(e) => {
                            e.stopPropagation();
                            setIsAutoFilling(true);
                          }}
                          title="Drag down to AutoFill"
                          className="absolute -bottom-1 -right-1 z-20 h-2.5 w-2.5 cursor-crosshair rounded-xs border border-white bg-[#217346]"
                        />
                      )}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>

      {/* Embedded Live Recharts Cards */}
      {sheet.charts.map((chart) => {
        const extracted = extractChartSeriesFromSheet(sheet, evaluated, chart.dataRange);
        const chartEl: ChartElement = {
          id: chart.id,
          type: 'chart',
          chartType: chart.type,
          title: chart.title,
          data: extracted.data,
          seriesNames: extracted.seriesNames,
          showLegend: true,
          x: 0,
          y: 0,
          width: chart.width,
          height: chart.height,
          backgroundColor: 'hsl(var(--card))',
          textColor: 'hsl(var(--foreground))',
        };

        return (
          <div
            key={chart.id}
            style={{
              left: chart.x,
              top: chart.y,
              width: chart.width,
              height: chart.height,
            }}
            className="absolute z-10 flex flex-col rounded-xl border bg-card shadow-lg overflow-hidden"
          >
            <div className="flex items-center justify-between border-b bg-muted/50 px-3 py-1.5 text-[11px]">
              <span className="font-semibold truncate">
                {chart.title} ({chart.dataRange})
              </span>
              <button
                type="button"
                onClick={() => onDeleteChart(chart.id)}
                className="rounded p-0.5 text-muted-foreground hover:text-destructive"
                title="Remove chart"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="flex-1 min-h-0">
              <SlideChartRenderer element={chartEl} animate={false} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
