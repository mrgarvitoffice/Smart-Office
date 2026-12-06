'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Copy, Palette, Plus, Search, Target, X } from 'lucide-react';
import { JarvisCommandBar } from '@/components/jarvis/JarvisCommandBar';
import { JarvisPanel } from '@/components/jarvis/JarvisPanel';
import { JarvisThinkingOverlay } from '@/components/jarvis/JarvisThinkingOverlay';
import { AppHeader } from '@/components/shared/AppHeader';
import { Button } from '@/components/ui/button';
import { normalizeRange, parseCellRef, parseRange, toCellRef } from '@/lib/cell-utils';
import { evaluateWorkbook, formatCellDisplay } from '@/lib/excel/formula-engine';
import { cn } from '@/lib/utils';
import { useOfficeStore } from '@/store/office-store';
import type { CellFormat, SheetDocument } from '@/types/documents';
import { ExcelGrid } from './ExcelGrid';
import { ExcelRibbon } from './ExcelRibbon';
import { MobileExcelStudioDock, MobileExcelTopBar } from './MobileExcelStudio';

const SHEET_TAB_COLORS = ['#217346', '#2563EB', '#D97706', '#DC2626', '#7C3AED'];

interface ExcelEditorProps {
  docId: string;
  onExecuteAIPrompt?: (prompt: string, signal: AbortSignal) => Promise<string>;
}

export function ExcelEditor({ docId, onExecuteAIPrompt }: ExcelEditorProps) {
  const activeDoc = useOfficeStore((s) => s.activeDoc);
  const loadingDoc = useOfficeStore((s) => s.loadingDoc);
  const loadDocument = useOfficeStore((s) => s.loadDocument);
  const dispatchCommand = useOfficeStore((s) => s.dispatchCommand);
  const undo = useOfficeStore((s) => s.undo);
  const redo = useOfficeStore((s) => s.redo);
  const undoStack = useOfficeStore((s) => s.undoStack);
  const redoStack = useOfficeStore((s) => s.redoStack);
  const jarvisOpen = useOfficeStore((s) => s.jarvisOpen);
  const setJarvisOpen = useOfficeStore((s) => s.setJarvisOpen);
  const setPendingPrompt = useOfficeStore((s) => s.setPendingPrompt);
  const aiTouchedIds = useOfficeStore((s) => s.aiTouchedIds);
  const setActiveSheetId = useOfficeStore((s) => s.setActiveSheetId);
  const setSelectedRange = useOfficeStore((s) => s.setSelectedRange);
  const beginBatch = useOfficeStore((s) => s.beginBatch);
  const commitBatch = useOfficeStore((s) => s.commitBatch);

  const [activeCell, setActiveCell] = useState({ row: 0, col: 0 });
  const [selectionEnd, setSelectionEnd] = useState({ row: 0, col: 0 });
  const [formulaDraft, setFormulaDraft] = useState('');
  const [nameBoxDraft, setNameBoxDraft] = useState('A1');
  const [showGridlines, setShowGridlines] = useState(true);
  const [showKpiStrip, setShowKpiStrip] = useState(true);
  const [formatPainterFormat, setFormatPainterFormat] = useState<CellFormat | null>(null);

  const [showFindBar, setShowFindBar] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [replaceQuery, setReplaceQuery] = useState('');
  const [findFeedback, setFindFeedback] = useState('');

  const [showGoalSeek, setShowGoalSeek] = useState(false);
  const [goalFormulaCell, setGoalFormulaCell] = useState('B6');
  const [goalTargetVal, setGoalTargetVal] = useState('');
  const [goalChangeCell, setGoalChangeCell] = useState('B5');
  const [goalStatus, setGoalStatus] = useState('');

  const [showValidationModal, setShowValidationModal] = useState(false);
  const [validationRange, setValidationRange] = useState('C2:C10');
  const [validationOptions, setValidationOptions] = useState('Pending, Approved, Needs Review');

  useEffect(() => {
    if (docId) void loadDocument(docId);
  }, [docId, loadDocument]);

  const workbook = activeDoc?.type === 'excel' ? (activeDoc as SheetDocument) : null;
  const currentSheet = useMemo(() => {
    if (!workbook) return null;
    return (
      workbook.sheets.find((s) => s.id === workbook.activeSheetId) || workbook.sheets[0] || null
    );
  }, [workbook]);

  const evaluatedWorkbook = useMemo(() => {
    if (!workbook) return {};
    return evaluateWorkbook(workbook);
  }, [workbook]);

  const activeRef = toCellRef(activeCell.row, activeCell.col);
  const selectionRangeStr = normalizeRange(activeCell, selectionEnd);

  const sheetEvaluated = useMemo(() => {
    if (!currentSheet) return {};
    return evaluatedWorkbook[currentSheet.id] || {};
  }, [currentSheet, evaluatedWorkbook]);

  const selectionStats = useMemo(() => {
    if (!currentSheet) {
      return { cellCount: 0, formulaCount: 0, numCount: 0, sum: 0, avg: 0 };
    }
    const bounds = parseRange(selectionRangeStr);
    const nums: number[] = [];
    if (bounds) {
      for (let r = bounds.startRow; r <= bounds.endRow; r++) {
        for (let c = bounds.startCol; c <= bounds.endCol; c++) {
          const val = sheetEvaluated[toCellRef(r, c)];
          if (typeof val === 'number' && !Number.isNaN(val)) nums.push(val);
        }
      }
    }
    const allCells = Object.values(currentSheet.cells);
    const formulaCount = allCells.filter((c) => c.raw?.startsWith('=')).length;
    const sum = nums.reduce((a, b) => a + b, 0);
    const avg = nums.length ? sum / nums.length : 0;
    return {
      cellCount: allCells.length,
      formulaCount,
      numCount: nums.length,
      sum,
      avg,
    };
  }, [currentSheet, selectionRangeStr, sheetEvaluated]);

  useEffect(() => {
    if (!currentSheet) return;
    setFormulaDraft(currentSheet.cells[activeRef]?.raw ?? '');
  }, [activeRef, currentSheet]);

  useEffect(() => {
    setNameBoxDraft(selectionRangeStr);
  }, [selectionRangeStr]);

  const handleSelect = useCallback(
    (start: { row: number; col: number }, end?: { row: number; col: number }) => {
      setActiveCell(start);
      const nextEnd = end ?? start;
      setSelectionEnd(nextEnd);
      setSelectedRange(normalizeRange(start, nextEnd));
    },
    [setSelectedRange]
  );

  const handleFillDirection = useCallback(
    (dir: 'down' | 'right') => {
      if (!currentSheet) return;
      const bounds = parseRange(selectionRangeStr);
      if (!bounds) return;

      beginBatch(dir === 'down' ? 'Fill Down (Ctrl+D)' : 'Fill Right (Ctrl+R)', 'user');
      if (dir === 'down') {
        const startR =
          bounds.startRow === bounds.endRow ? Math.max(0, bounds.startRow - 1) : bounds.startRow;
        const endR = bounds.endRow;
        for (let c = bounds.startCol; c <= bounds.endCol; c++) {
          const srcRaw = currentSheet.cells[toCellRef(startR, c)]?.raw ?? '';
          for (let r = startR + 1; r <= endR; r++) {
            dispatchCommand(
              {
                type: 'sheet.setCell',
                payload: { sheetId: currentSheet.id, cell: toCellRef(r, c), raw: srcRaw },
              },
              'user',
              'Fill down'
            );
          }
        }
      } else {
        const startC =
          bounds.startCol === bounds.endCol ? Math.max(0, bounds.startCol - 1) : bounds.startCol;
        const endC = bounds.endCol;
        for (let r = bounds.startRow; r <= bounds.endRow; r++) {
          const srcRaw = currentSheet.cells[toCellRef(r, startC)]?.raw ?? '';
          for (let c = startC + 1; c <= endC; c++) {
            dispatchCommand(
              {
                type: 'sheet.setCell',
                payload: { sheetId: currentSheet.id, cell: toCellRef(r, c), raw: srcRaw },
              },
              'user',
              'Fill right'
            );
          }
        }
      }
      commitBatch();
    },
    [beginBatch, commitBatch, currentSheet, dispatchCommand, selectionRangeStr]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!currentSheet) return;
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;

      const key = e.key.toLowerCase();
      if (key === 'f' || key === 'h') {
        e.preventDefault();
        setShowFindBar(true);
        return;
      }
      if (e.key === '`' || e.code === 'Backquote') {
        e.preventDefault();
        dispatchCommand(
          { type: 'sheet.toggleShowFormulas', payload: { sheetId: currentSheet.id } },
          'user',
          'Toggle show formulas'
        );
        return;
      }

      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (key === 'd') {
        e.preventDefault();
        handleFillDirection('down');
      } else if (key === 'r') {
        e.preventDefault();
        handleFillDirection('right');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentSheet, dispatchCommand, handleFillDirection]);

  if (loadingDoc || !workbook || !currentSheet) {
    return (
      <div className="flex h-[100dvh] md:h-screen flex-col overflow-hidden bg-background">
        <AppHeader moduleType="excel" onRename={() => {}} />
        <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
          Loading workbook...
        </div>
      </div>
    );
  }

  const activeFormat = currentSheet.cells[activeRef]?.format;

  const commitFormulaBar = () => {
    const prevRaw = currentSheet.cells[activeRef]?.raw ?? '';
    if (formulaDraft !== prevRaw) {
      dispatchCommand(
        {
          type: 'sheet.setCell',
          payload: { sheetId: currentSheet.id, cell: activeRef, raw: formulaDraft },
        },
        'user',
        `Edit ${activeRef}`
      );
    }
  };

  const handleAutoSum = () => {
    const bounds = parseRange(selectionRangeStr);
    if (!bounds) return;
    if (bounds.startRow === bounds.endRow && bounds.startCol === bounds.endCol) {
      if (bounds.startRow > 0) {
        const colLetter = toCellRef(0, bounds.startCol).replace(/\d+/, '');
        const formula = `=SUM(${colLetter}1:${colLetter}${bounds.startRow})`;
        dispatchCommand(
          {
            type: 'sheet.setFormula',
            payload: { sheetId: currentSheet.id, cell: activeRef, formula },
          },
          'user',
          'AutoSum'
        );
      }
      return;
    }
    const targetRef = toCellRef(bounds.endRow + 1, bounds.startCol);
    const colStart = toCellRef(bounds.startRow, bounds.startCol);
    const colEnd = toCellRef(bounds.endRow, bounds.startCol);
    dispatchCommand(
      {
        type: 'sheet.setFormula',
        payload: {
          sheetId: currentSheet.id,
          cell: targetRef,
          formula: `=SUM(${colStart}:${colEnd})`,
        },
      },
      'user',
      'AutoSum range'
    );
  };

  const commitNameBox = () => {
    const cleaned = nameBoxDraft.trim().toUpperCase();
    const bounds = parseRange(cleaned);
    if (bounds) {
      handleSelect(
        { row: bounds.startRow, col: bounds.startCol },
        { row: bounds.endRow, col: bounds.endCol }
      );
      return;
    }
    const single = parseCellRef(cleaned);
    if (single) {
      handleSelect(single, single);
    } else {
      setNameBoxDraft(selectionRangeStr);
    }
  };

  const handleFindNext = () => {
    const q = findQuery.trim().toLowerCase();
    if (!q) return;
    const entries: { row: number; col: number; ref: string }[] = [];
    for (const [ref, cell] of Object.entries(currentSheet.cells)) {
      const pos = parseCellRef(ref);
      if (!pos) continue;
      const disp = formatCellDisplay(sheetEvaluated[ref], cell.raw, cell.format);
      if ((cell.raw || '').toLowerCase().includes(q) || disp.toLowerCase().includes(q)) {
        entries.push({ ...pos, ref });
      }
    }
    entries.sort((a, b) => (a.row !== b.row ? a.row - b.row : a.col - b.col));
    if (entries.length === 0) {
      setFindFeedback('No matches found');
      return;
    }
    const next =
      entries.find(
        (m) => m.row > activeCell.row || (m.row === activeCell.row && m.col > activeCell.col)
      ) || entries[0];
    handleSelect({ row: next.row, col: next.col }, { row: next.row, col: next.col });
    setFindFeedback(`${entries.length} match${entries.length === 1 ? '' : 'es'} • Selected ${next.ref}`);
  };

  const handleReplaceAll = () => {
    const q = findQuery.trim();
    if (!q) return;
    const lowerQ = q.toLowerCase();
    let count = 0;
    beginBatch(`Replace all "${q}"`, 'user');
    for (const [ref, cell] of Object.entries(currentSheet.cells)) {
      if (cell.raw && cell.raw.toLowerCase().includes(lowerQ)) {
        const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
        const nextRaw = cell.raw.replace(regex, replaceQuery);
        dispatchCommand(
          { type: 'sheet.setCell', payload: { sheetId: currentSheet.id, cell: ref, raw: nextRaw } },
          'user',
          `Replace ${ref}`
        );
        count++;
      }
    }
    commitBatch();
    setFindFeedback(`Replaced ${count} cell${count === 1 ? '' : 's'}`);
  };

  const handleRunGoalSeek = () => {
    const fRef = goalFormulaCell.trim().toUpperCase();
    const cRef = goalChangeCell.trim().toUpperCase();
    const target = Number(goalTargetVal);
    if (!parseCellRef(fRef) || !parseCellRef(cRef) || Number.isNaN(target)) {
      setGoalStatus('Enter valid cell references (e.g. B6, B5) and a numeric target.');
      return;
    }

    const evalCandidate = (x: number): number | null => {
      const cloned = structuredClone(workbook);
      const s = cloned.sheets.find((tab) => tab.id === currentSheet.id) || cloned.sheets[0];
      const existing = s.cells[cRef];
      s.cells[cRef] = { raw: String(x), format: existing?.format };
      const res = evaluateWorkbook(cloned);
      const val = res[s.id]?.[fRef];
      return typeof val === 'number' && Number.isFinite(val) ? val : null;
    };

    const startRaw = Number(sheetEvaluated[cRef] ?? currentSheet.cells[cRef]?.raw ?? 0);
    let x0 = Number.isFinite(startRaw) ? startRaw : 0;
    let x1 = x0 === 0 ? 100 : x0 * 1.15;
    let y0 = evalCandidate(x0);
    let y1 = evalCandidate(x1);
    if (y0 === null || y1 === null) {
      setGoalStatus(`Formula cell ${fRef} did not evaluate to a number.`);
      return;
    }

    let bestX = x0;
    let bestErr = Math.abs(y0 - target);
    if (Math.abs(y1 - target) < bestErr) {
      bestX = x1;
      bestErr = Math.abs(y1 - target);
    }

    for (let iter = 0; iter < 40 && bestErr > 0.001; iter++) {
      const denom = y1 - y0;
      if (Math.abs(denom) < 1e-12) break;
      const nextX = Math.max(-1e9, Math.min(1e9, x1 - ((y1 - target) * (x1 - x0)) / denom));
      const nextY = evalCandidate(nextX);
      if (nextY === null) break;
      const err = Math.abs(nextY - target);
      if (err < bestErr) {
        bestErr = err;
        bestX = nextX;
      }
      x0 = x1;
      y0 = y1;
      x1 = nextX;
      y1 = nextY;
    }

    if (bestErr > Math.max(0.05, Math.abs(target) * 1e-4)) {
      const probes = [-1e6, -1e4, -100, 0, 100, 1e4, 1e6];
      let low: number | null = null;
      let high: number | null = null;
      let prevX = probes[0];
      let prevY = evalCandidate(prevX);
      for (let i = 1; i < probes.length; i++) {
        const px = probes[i];
        const py = evalCandidate(px);
        if (prevY !== null && py !== null) {
          if ((prevY - target) * (py - target) <= 0) {
            low = prevX;
            high = px;
            break;
          }
        }
        prevX = px;
        prevY = py;
      }
      if (low !== null && high !== null) {
        let l = low;
        let h = high;
        let yLow = (evalCandidate(l) ?? 0) - target;
        for (let iter = 0; iter < 50; iter++) {
          const mid: number = (l + h) / 2;
          const yMid = (evalCandidate(mid) ?? 0) - target;
          if (Math.abs(yMid) < bestErr) {
            bestErr = Math.abs(yMid);
            bestX = mid;
          }
          if (Math.abs(yMid) < 1e-4) break;
          if (yLow * yMid <= 0) {
            h = mid;
          } else {
            l = mid;
            yLow = yMid;
          }
        }
      }
    }

    const rounded = Number(bestX.toFixed(4));
    const verifiedY = evalCandidate(rounded);
    if (verifiedY === null || bestErr > Math.max(5, Math.abs(target) * 0.05)) {
      setGoalStatus(
        `Could not converge ${fRef} -> ${target} by varying ${cRef}. Closest value: ${rounded} (gave ${verifiedY?.toFixed(2) ?? 'N/A'}).`
      );
      return;
    }

    dispatchCommand(
      {
        type: 'sheet.setCell',
        payload: { sheetId: currentSheet.id, cell: cRef, raw: String(rounded) },
      },
      'user',
      `Goal Seek ${fRef}=${target}`
    );
    setGoalStatus(
      `Solved! Set ${cRef} = ${rounded} so ${fRef} = ${verifiedY.toLocaleString(undefined, { maximumFractionDigits: 2 })}`
    );
  };

  const handleExportCsv = () => {
    let maxR = 0;
    let maxC = 0;
    for (const ref of Object.keys(currentSheet.cells)) {
      const p = parseCellRef(ref);
      if (p) {
        if (p.row > maxR) maxR = p.row;
        if (p.col > maxC) maxC = p.col;
      }
    }
    const rows: string[] = [];
    for (let r = 0; r <= maxR; r++) {
      const cols: string[] = [];
      for (let c = 0; c <= maxC; c++) {
        const ref = toCellRef(r, c);
        const cell = currentSheet.cells[ref];
        const val = sheetEvaluated[ref] ?? cell?.raw ?? '';
        const str = String(val);
        cols.push(/[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str);
      }
      rows.push(cols.join(','));
    }
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${workbook.title.replace(/\s+/g, '_')}-${currentSheet.name}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    let maxR = 0;
    let maxC = 0;
    for (const ref of Object.keys(currentSheet.cells)) {
      const p = parseCellRef(ref);
      if (p) {
        if (p.row > maxR) maxR = p.row;
        if (p.col > maxC) maxC = p.col;
      }
    }
    const headers: string[] = [];
    for (let c = 0; c <= maxC; c++) {
      headers.push(String(sheetEvaluated[toCellRef(0, c)] ?? `col_${c + 1}`));
    }
    const records: Record<string, unknown>[] = [];
    for (let r = 1; r <= maxR; r++) {
      const rowObj: Record<string, unknown> = {};
      let hasData = false;
      for (let c = 0; c <= maxC; c++) {
        const val = sheetEvaluated[toCellRef(r, c)] ?? currentSheet.cells[toCellRef(r, c)]?.raw ?? null;
        if (val !== null && val !== '') hasData = true;
        rowObj[headers[c] || `col_${c + 1}`] = val;
      }
      if (hasData) records.push(rowObj);
    }
    const blob = new Blob([JSON.stringify(records, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${workbook.title.replace(/\s+/g, '_')}-${currentSheet.name}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex h-[100dvh] md:h-screen flex-col overflow-hidden bg-background">
      <AppHeader
        moduleType="excel"
        onRename={(title) =>
          dispatchCommand({ type: 'sheet.rename', payload: { title } }, 'user', 'Rename workbook')
        }
      />

      <MobileExcelTopBar
        activeFormat={activeFormat}
        canUndo={undoStack.length > 0}
        canRedo={redoStack.length > 0}
        onUndo={undo}
        onRedo={redo}
        onFormatRange={(format) =>
          dispatchCommand(
            {
              type: 'sheet.formatRange',
              payload: { sheetId: currentSheet.id, range: selectionRangeStr, format },
            },
            'user',
            'Format cells'
          )
        }
        onAutoSum={handleAutoSum}
        onOpenValidation={() => {
          setValidationRange(selectionRangeStr);
          setShowValidationModal(true);
        }}
      />

      <ExcelRibbon
        activeFormat={activeFormat}
        hasFreezePane={(currentSheet.freezePane?.row ?? 0) > 0}
        showGridlines={showGridlines}
        showKpiStrip={showKpiStrip}
        showFormulas={Boolean(currentSheet.showFormulas)}
        formatPainterActive={Boolean(formatPainterFormat)}
        canUndo={undoStack.length > 0}
        canRedo={redoStack.length > 0}
        onUndo={undo}
        onRedo={redo}
        onFormatRange={(format) =>
          dispatchCommand(
            {
              type: 'sheet.formatRange',
              payload: { sheetId: currentSheet.id, range: selectionRangeStr, format },
            },
            'user',
            'Format cells'
          )
        }
        onToggleFormatPainter={() => {
          if (formatPainterFormat) {
            setFormatPainterFormat(null);
          } else {
            setFormatPainterFormat({ ...(activeFormat || {}) });
          }
        }}
        onInsertRow={() =>
          dispatchCommand(
            { type: 'sheet.insertRow', payload: { sheetId: currentSheet.id, rowIndex: activeCell.row } },
            'user',
            `Insert row ${activeCell.row + 1}`
          )
        }
        onDeleteRow={() =>
          dispatchCommand(
            { type: 'sheet.deleteRow', payload: { sheetId: currentSheet.id, rowIndex: activeCell.row } },
            'user',
            `Delete row ${activeCell.row + 1}`
          )
        }
        onInsertCol={() =>
          dispatchCommand(
            { type: 'sheet.insertCol', payload: { sheetId: currentSheet.id, colIndex: activeCell.col } },
            'user',
            'Insert column'
          )
        }
        onDeleteCol={() =>
          dispatchCommand(
            { type: 'sheet.deleteCol', payload: { sheetId: currentSheet.id, colIndex: activeCell.col } },
            'user',
            'Delete column'
          )
        }
        onAutoSum={handleAutoSum}
        onInsertChart={(chartType) => {
          const dataRange =
            selectionRangeStr.includes(':') ? selectionRangeStr : 'A1:C5';
          dispatchCommand(
            {
              type: 'sheet.insertChart',
              payload: {
                sheetId: currentSheet.id,
                chartType,
                title: `${chartType.toUpperCase()} Chart`,
                dataRange,
              },
            },
            'user',
            `Insert ${chartType} chart`
          );
        }}
        onAddSheet={() =>
          dispatchCommand(
            {
              type: 'sheet.addSheet',
              payload: { name: `Sheet${workbook.sheets.length + 1}` },
            },
            'user',
            'Add sheet'
          )
        }
        onDuplicateSheet={() =>
          dispatchCommand(
            { type: 'sheet.duplicateSheet', payload: { sheetId: currentSheet.id } },
            'user',
            `Duplicate ${currentSheet.name}`
          )
        }
        onSort={(direction) => {
          const range = selectionRangeStr.includes(':') ? selectionRangeStr : 'A1:D10';
          dispatchCommand(
            {
              type: 'sheet.sortRange',
              payload: {
                sheetId: currentSheet.id,
                range,
                columnIndex: 0,
                direction,
                hasHeader: true,
              },
            },
            'user',
            `Sort ${direction}`
          );
        }}
        onQuickHighlightPositive={() =>
          dispatchCommand(
            {
              type: 'sheet.addConditionalRule',
              payload: {
                sheetId: currentSheet.id,
                range: selectionRangeStr,
                operator: 'gt',
                value: '0',
                bgColor: '#DCFCE7',
                textColor: '#166534',
              },
            },
            'user',
            'Conditional highlight > 0'
          )
        }
        onApplyDataBars={() =>
          dispatchCommand(
            {
              type: 'sheet.addConditionalRule',
              payload: {
                sheetId: currentSheet.id,
                range: selectionRangeStr.includes(':') ? selectionRangeStr : 'B2:B15',
                operator: 'bar',
                value: '0',
                bgColor: '#DCFCE7',
                textColor: '#166534',
              },
            },
            'user',
            'Apply visual data bars'
          )
        }
        onApplyColorScale={() =>
          dispatchCommand(
            {
              type: 'sheet.addConditionalRule',
              payload: {
                sheetId: currentSheet.id,
                range: selectionRangeStr.includes(':') ? selectionRangeStr : 'B2:D10',
                operator: 'colorScale',
                value: '0',
                bgColor: '#86efac',
                textColor: '#0f172a',
              },
            },
            'user',
            'Apply heatmap color scale'
          )
        }
        onRemoveDuplicates={() =>
          dispatchCommand(
            {
              type: 'sheet.removeDuplicates',
              payload: {
                sheetId: currentSheet.id,
                range: selectionRangeStr.includes(':') ? selectionRangeStr : 'A1:F25',
              },
            },
            'user',
            'Remove duplicate rows'
          )
        }
        onOpenValidation={() => {
          setValidationRange(selectionRangeStr);
          setShowValidationModal(true);
        }}
        onOpenGoalSeek={() => {
          setGoalFormulaCell(activeRef);
          setGoalTargetVal('');
          setGoalStatus('');
          setShowGoalSeek(true);
        }}
        onApplyTablePreset={() => {
          const bounds = parseRange(selectionRangeStr.includes(':') ? selectionRangeStr : 'A1:D6');
          if (!bounds) return;
          const headerRange = `${toCellRef(bounds.startRow, bounds.startCol)}:${toCellRef(bounds.startRow, bounds.endCol)}`;
          dispatchCommand(
            {
              type: 'sheet.formatRange',
              payload: {
                sheetId: currentSheet.id,
                range: headerRange,
                format: { bold: true, bgColor: '#217346', color: '#FFFFFF' },
              },
            },
            'user',
            'Style table header'
          );
        }}
        onCreatePivot={() => {
          const range = selectionRangeStr.includes(':') ? selectionRangeStr : 'A1:C5';
          dispatchCommand(
            {
              type: 'sheet.createPivot',
              payload: {
                sourceSheetId: currentSheet.id,
                sourceRange: range,
                rowFieldCol: 0,
                valueFieldCol: 1,
                agg: 'sum',
              },
            },
            'user',
            'Create Pivot Summary'
          );
        }}
        onToggleFreezeTopRow={() =>
          dispatchCommand(
            {
              type: 'sheet.setFreezePane',
              payload: {
                sheetId: currentSheet.id,
                row: (currentSheet.freezePane?.row ?? 0) > 0 ? 0 : 1,
                col: 0,
              },
            },
            'user',
            'Toggle freeze top row'
          )
        }
        onToggleGridlines={() => setShowGridlines(!showGridlines)}
        onToggleKpiStrip={() => setShowKpiStrip(!showKpiStrip)}
        onToggleShowFormulas={() =>
          dispatchCommand(
            { type: 'sheet.toggleShowFormulas', payload: { sheetId: currentSheet.id } },
            'user',
            'Toggle show formulas'
          )
        }
        onOpenFindReplace={() => setShowFindBar((prev) => !prev)}
        onExportCsv={handleExportCsv}
        onExportJson={handleExportJson}
      />

      {showFindBar && (
        <div className="flex flex-wrap items-center gap-2 border-b bg-muted/40 px-3 py-1.5 text-xs">
          <Search className="h-3.5 w-3.5 text-muted-foreground" />
          <input
            value={findQuery}
            onChange={(e) => setFindQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleFindNext();
            }}
            placeholder="Find text or value..."
            className="h-6 w-40 rounded border bg-background px-2 outline-none"
          />
          <input
            value={replaceQuery}
            onChange={(e) => setReplaceQuery(e.target.value)}
            placeholder="Replace with..."
            className="h-6 w-40 rounded border bg-background px-2 outline-none"
          />
          <Button size="xs" variant="outline" onClick={handleFindNext}>
            Find Next
          </Button>
          <Button size="xs" variant="outline" onClick={handleReplaceAll}>
            Replace All
          </Button>
          {findFeedback && (
            <span className="text-[11px] text-[#217346] dark:text-emerald-400">{findFeedback}</span>
          )}
          <Button size="xs" variant="ghost" onClick={() => setShowFindBar(false)} className="ml-auto">
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}

      {showKpiStrip && selectionStats.cellCount > 0 && (
        <div className="flex h-7 shrink-0 items-center gap-3 border-b bg-muted/30 px-3 text-[11px] text-muted-foreground overflow-x-auto">
          <span className="font-medium text-foreground">{selectionStats.cellCount} cells</span>
          <span>•</span>
          <span>{selectionStats.formulaCount} live formulas</span>
          {selectionStats.numCount > 0 && (
            <>
              <span>•</span>
              <span className="font-mono text-[#217346] dark:text-emerald-400">
                Sum: {selectionStats.sum.toLocaleString(undefined, { maximumFractionDigits: 2 })}
              </span>
              <span>•</span>
              <span className="font-mono">
                Avg: {selectionStats.avg.toLocaleString(undefined, { maximumFractionDigits: 2 })}
              </span>
            </>
          )}
        </div>
      )}

      {/* Formula Bar with Editable Name Box */}
      <div className="flex h-8 shrink-0 items-center gap-2 border-b bg-card px-2.5 text-xs">
        <input
          aria-label="Name Box"
          value={nameBoxDraft}
          onChange={(e) => setNameBoxDraft(e.target.value)}
          onBlur={commitNameBox}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              commitNameBox();
            }
          }}
          title="Type cell or range (e.g. B6 or A1:C5) and press Enter"
          className="h-6 w-16 sm:w-24 rounded border bg-muted/50 px-1.5 text-center font-mono text-[11px] font-semibold outline-none focus:bg-background focus:ring-1 focus:ring-[#217346]"
        />
        <span className="font-serif italic text-muted-foreground font-semibold px-1">fx</span>
        <input
          value={formulaDraft}
          onChange={(e) => setFormulaDraft(e.target.value)}
          onBlur={commitFormulaBar}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              commitFormulaBar();
            }
          }}
          placeholder="Enter value or formula (e.g. =SUM(B2:B5))"
          className="h-6 flex-1 rounded border bg-background px-2 font-mono text-xs outline-none focus:ring-1 focus:ring-[#217346]"
        />
      </div>

      <div className="flex flex-1 min-h-0 overflow-hidden">
        <div className="relative flex flex-1 min-w-0 flex-col overflow-hidden">
          <JarvisThinkingOverlay moduleType="excel" />
          <ExcelGrid
            sheet={currentSheet}
            evaluated={sheetEvaluated}
            activeCell={activeCell}
            selectionEnd={selectionEnd}
            showGridlines={showGridlines}
            aiTouchedIds={aiTouchedIds}
            formatPainterFormat={formatPainterFormat}
            onApplyFormatPainter={(targetRange) => {
              if (!formatPainterFormat) return;
              dispatchCommand(
                {
                  type: 'sheet.formatRange',
                  payload: { sheetId: currentSheet.id, range: targetRange, format: formatPainterFormat },
                },
                'user',
                'Paint cell format'
              );
              setFormatPainterFormat(null);
            }}
            onSelectCell={handleSelect}
            onSetCell={(cell, raw) =>
              dispatchCommand(
                {
                  type: 'sheet.setCell',
                  payload: { sheetId: currentSheet.id, cell, raw },
                },
                'user',
                `Set ${cell}`
              )
            }
            onSetRangeValues={(startCell, values) =>
              dispatchCommand(
                {
                  type: 'sheet.setRange',
                  payload: { sheetId: currentSheet.id, startCell, values },
                },
                'user',
                'Fill range'
              )
            }
            onResizeColumn={(colIndex, width) =>
              dispatchCommand(
                {
                  type: 'sheet.setColumnWidth',
                  payload: { sheetId: currentSheet.id, colIndex, width },
                },
                'user',
                'Resize column',
                { skipHistory: true }
              )
            }
            onDeleteChart={(chartId) =>
              dispatchCommand(
                {
                  type: 'sheet.deleteChart',
                  payload: { sheetId: currentSheet.id, chartId },
                },
                'user',
                'Delete chart'
              )
            }
          />

          {!jarvisOpen && (
            <div className="hidden md:block pointer-events-none absolute bottom-12 left-1/2 -translate-x-1/2 z-20 w-[min(480px,90%)]">
              <div className="pointer-events-auto">
                <JarvisCommandBar
                  variant="floating"
                  placeholder="Ask Office AI for formulas, metrics, or charts..."
                  onSubmit={(prompt) => {
                    setPendingPrompt({ docId, prompt });
                    setJarvisOpen(true);
                  }}
                />
              </div>
            </div>
          )}

          {/* Bottom Sheet Tabs Bar */}
          <div className="flex h-8 shrink-0 items-center justify-between border-t bg-card px-2 text-xs select-none">
            <div className="flex items-center gap-1 overflow-x-auto">
              {workbook.sheets.map((tab) => {
                const active = tab.id === currentSheet.id;
                return (
                  <div
                    key={tab.id}
                    style={{
                      borderTopColor: tab.tabColor || undefined,
                      borderTopWidth: tab.tabColor ? 3 : undefined,
                    }}
                    className={cn(
                      'group flex items-center gap-1.5 rounded-t-md border px-3 py-1 cursor-pointer transition-colors',
                      active
                        ? 'border-b-transparent bg-background font-semibold text-[#217346] dark:text-emerald-400'
                        : 'bg-muted/40 text-muted-foreground hover:bg-accent'
                    )}
                    onClick={() => {
                      dispatchCommand(
                        { type: 'sheet.setActiveSheet', payload: { sheetId: tab.id } },
                        'user',
                        'Switch sheet',
                        { skipHistory: true }
                      );
                      setActiveSheetId(tab.id);
                    }}
                  >
                    <span>{tab.name}</span>
                    {active && (
                      <>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            const idx = tab.tabColor ? SHEET_TAB_COLORS.indexOf(tab.tabColor) : -1;
                            const nextColor =
                              idx === SHEET_TAB_COLORS.length - 1
                                ? undefined
                                : SHEET_TAB_COLORS[idx + 1];
                            dispatchCommand(
                              {
                                type: 'sheet.setTabColor',
                                payload: { sheetId: tab.id, color: nextColor },
                              },
                              'user',
                              'Set sheet tab color'
                            );
                          }}
                          className="opacity-60 hover:opacity-100 hover:text-foreground"
                          title="Cycle tab color"
                        >
                          <Palette className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            dispatchCommand(
                              { type: 'sheet.duplicateSheet', payload: { sheetId: tab.id } },
                              'user',
                              `Duplicate ${tab.name}`
                            );
                          }}
                          className="opacity-60 hover:opacity-100 hover:text-foreground"
                          title="Duplicate sheet"
                        >
                          <Copy className="h-3 w-3" />
                        </button>
                      </>
                    )}
                    {workbook.sheets.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          dispatchCommand(
                            { type: 'sheet.deleteSheet', payload: { sheetId: tab.id } },
                            'user',
                            'Delete sheet'
                          );
                        }}
                        className="opacity-0 group-hover:opacity-100 hover:text-destructive"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                );
              })}

              <button
                type="button"
                onClick={() =>
                  dispatchCommand(
                    {
                      type: 'sheet.addSheet',
                      payload: { name: `Sheet${workbook.sheets.length + 1}` },
                    },
                    'user',
                    'Add sheet'
                  )
                }
                className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                title="Add sheet"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <span className="text-[11px] text-muted-foreground hidden sm:inline">
              {selectionStats.numCount > 1
                ? `Count: ${selectionStats.numCount} • Sum: ${selectionStats.sum.toLocaleString(undefined, { maximumFractionDigits: 2 })} • Avg: ${selectionStats.avg.toLocaleString(undefined, { maximumFractionDigits: 2 })}`
                : 'Ready'}
            </span>
          </div>
        </div>

        <JarvisPanel docId={docId} onExecutePrompt={onExecuteAIPrompt} />
      </div>

      <MobileExcelStudioDock
        activeFormat={activeFormat}
        showGridlines={showGridlines}
        showFindBar={showFindBar}
        jarvisOpen={jarvisOpen}
        canUndo={undoStack.length > 0}
        canRedo={redoStack.length > 0}
        onUndo={undo}
        onRedo={redo}
        onFormatRange={(format) =>
          dispatchCommand(
            {
              type: 'sheet.formatRange',
              payload: { sheetId: currentSheet.id, range: selectionRangeStr, format },
            },
            'user',
            'Format cells'
          )
        }
        onInsertRow={() =>
          dispatchCommand(
            { type: 'sheet.insertRow', payload: { sheetId: currentSheet.id, rowIndex: activeCell.row } },
            'user',
            `Insert row ${activeCell.row + 1}`
          )
        }
        onInsertColumn={() =>
          dispatchCommand(
            { type: 'sheet.insertCol', payload: { sheetId: currentSheet.id, colIndex: activeCell.col } },
            'user',
            'Insert column'
          )
        }
        onDeleteColumn={() =>
          dispatchCommand(
            { type: 'sheet.deleteCol', payload: { sheetId: currentSheet.id, colIndex: activeCell.col } },
            'user',
            'Delete column'
          )
        }
        onAutoSum={handleAutoSum}
        onInsertChart={(chartType) => {
          const dataRange = selectionRangeStr.includes(':') ? selectionRangeStr : 'A1:C5';
          dispatchCommand(
            {
              type: 'sheet.insertChart',
              payload: {
                sheetId: currentSheet.id,
                chartType,
                title: `${chartType.toUpperCase()} Chart`,
                dataRange,
              },
            },
            'user',
            `Insert ${chartType} chart`
          );
        }}
        onAddSheet={() =>
          dispatchCommand(
            { type: 'sheet.addSheet', payload: { name: `Sheet${workbook.sheets.length + 1}` } },
            'user',
            'Add sheet'
          )
        }
        onDuplicateSheet={() =>
          dispatchCommand(
            { type: 'sheet.duplicateSheet', payload: { sheetId: currentSheet.id } },
            'user',
            `Duplicate ${currentSheet.name}`
          )
        }
        onSort={(direction) => {
          const range = selectionRangeStr.includes(':') ? selectionRangeStr : 'A1:D10';
          dispatchCommand(
            {
              type: 'sheet.sortRange',
              payload: { sheetId: currentSheet.id, range, columnIndex: 0, direction, hasHeader: true },
            },
            'user',
            `Sort ${direction}`
          );
        }}
        onQuickHighlightPositive={() =>
          dispatchCommand(
            {
              type: 'sheet.addConditionalRule',
              payload: {
                sheetId: currentSheet.id,
                range: selectionRangeStr,
                operator: 'gt',
                value: '0',
                bgColor: '#DCFCE7',
                textColor: '#166534',
              },
            },
            'user',
            'Conditional highlight > 0'
          )
        }
        onApplyDataBars={() =>
          dispatchCommand(
            {
              type: 'sheet.addConditionalRule',
              payload: {
                sheetId: currentSheet.id,
                range: selectionRangeStr.includes(':') ? selectionRangeStr : 'B2:B15',
                operator: 'bar',
                value: '0',
                bgColor: '#DCFCE7',
                textColor: '#166534',
              },
            },
            'user',
            'Apply visual data bars'
          )
        }
        onApplyColorScale={() =>
          dispatchCommand(
            {
              type: 'sheet.addConditionalRule',
              payload: {
                sheetId: currentSheet.id,
                range: selectionRangeStr.includes(':') ? selectionRangeStr : 'B2:D10',
                operator: 'colorScale',
                value: '0',
                bgColor: '#86efac',
                textColor: '#0f172a',
              },
            },
            'user',
            'Apply heatmap color scale'
          )
        }
        onRemoveDuplicates={() =>
          dispatchCommand(
            {
              type: 'sheet.removeDuplicates',
              payload: {
                sheetId: currentSheet.id,
                range: selectionRangeStr.includes(':') ? selectionRangeStr : 'A1:F25',
              },
            },
            'user',
            'Remove duplicate rows'
          )
        }
        onOpenValidation={() => {
          setValidationRange(selectionRangeStr);
          setShowValidationModal(true);
        }}
        onOpenGoalSeek={() => {
          setGoalFormulaCell(activeRef);
          setGoalTargetVal('');
          setGoalStatus('');
          setShowGoalSeek(true);
        }}
        onApplyTablePreset={() => {
          const bounds = parseRange(selectionRangeStr.includes(':') ? selectionRangeStr : 'A1:D6');
          if (!bounds) return;
          const headerRange = `${toCellRef(bounds.startRow, bounds.startCol)}:${toCellRef(bounds.startRow, bounds.endCol)}`;
          dispatchCommand(
            {
              type: 'sheet.formatRange',
              payload: {
                sheetId: currentSheet.id,
                range: headerRange,
                format: { bold: true, bgColor: '#217346', color: '#FFFFFF' },
              },
            },
            'user',
            'Style table header'
          );
        }}
        onCreatePivot={() => {
          const range = selectionRangeStr.includes(':') ? selectionRangeStr : 'A1:C5';
          dispatchCommand(
            {
              type: 'sheet.createPivot',
              payload: {
                sourceSheetId: currentSheet.id,
                sourceRange: range,
                rowFieldCol: 0,
                valueFieldCol: 1,
                agg: 'sum',
              },
            },
            'user',
            'Create Pivot Summary'
          );
        }}
        onToggleFreezeTopRow={() =>
          dispatchCommand(
            {
              type: 'sheet.setFreezePane',
              payload: {
                sheetId: currentSheet.id,
                row: (currentSheet.freezePane?.row ?? 0) > 0 ? 0 : 1,
                col: 0,
              },
            },
            'user',
            'Toggle freeze top row'
          )
        }
        onToggleGridlines={() => setShowGridlines(!showGridlines)}
        onToggleShowFormulas={() =>
          dispatchCommand(
            { type: 'sheet.toggleShowFormulas', payload: { sheetId: currentSheet.id } },
            'user',
            'Toggle show formulas'
          )
        }
        onOpenFindReplace={() => setShowFindBar((prev) => !prev)}
        onExportCsv={handleExportCsv}
        onExportJson={handleExportJson}
        onToggleJarvis={setJarvisOpen}
      />

      {/* What-If Goal Seek Modal */}
      {showGoalSeek && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => setShowGoalSeek(false)}
        >
          <div
            className="w-full sm:max-w-sm rounded-t-2xl sm:rounded-xl border bg-card p-5 shadow-2xl space-y-3.5 max-h-[88dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="flex items-center gap-1.5 text-sm font-semibold">
                <Target className="h-4 w-4 text-indigo-500" />
                What-If Goal Seek
              </h3>
              <button
                type="button"
                onClick={() => setShowGoalSeek(false)}
                className="rounded p-1 hover:bg-accent"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2.5 text-xs">
              <label className="block space-y-1">
                <span className="text-muted-foreground font-medium">Set formula cell:</span>
                <input
                  value={goalFormulaCell}
                  onChange={(e) => setGoalFormulaCell(e.target.value)}
                  placeholder="e.g. B6"
                  className="h-8 w-full rounded border bg-background px-2 font-mono uppercase outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-muted-foreground font-medium">To target numeric value:</span>
                <input
                  type="number"
                  value={goalTargetVal}
                  onChange={(e) => setGoalTargetVal(e.target.value)}
                  placeholder="e.g. 520000"
                  className="h-8 w-full rounded border bg-background px-2 font-mono outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-muted-foreground font-medium">By changing input cell:</span>
                <input
                  value={goalChangeCell}
                  onChange={(e) => setGoalChangeCell(e.target.value)}
                  placeholder="e.g. B5"
                  className="h-8 w-full rounded border bg-background px-2 font-mono uppercase outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </label>
              {goalStatus && (
                <div className="rounded-md border bg-muted/40 p-2 text-[11px] leading-relaxed">
                  {goalStatus}
                </div>
              )}
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <Button variant="outline" size="xs" onClick={() => setShowGoalSeek(false)}>
                Close
              </Button>
              <Button
                size="xs"
                onClick={handleRunGoalSeek}
                className="bg-indigo-600 hover:bg-indigo-700 text-white"
              >
                Solve Target
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Dropdown List Data Validation Modal */}
      {showValidationModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => setShowValidationModal(false)}
        >
          <div
            className="w-full sm:max-w-sm rounded-t-2xl sm:rounded-xl border bg-card p-5 shadow-2xl space-y-3.5 max-h-[88dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="text-sm font-semibold">Cell Dropdown List Validation</h3>
              <button
                type="button"
                onClick={() => setShowValidationModal(false)}
                className="rounded p-1 hover:bg-accent"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2.5 text-xs">
              <label className="block space-y-1">
                <span className="text-muted-foreground font-medium">Target cell or range:</span>
                <input
                  value={validationRange}
                  onChange={(e) => setValidationRange(e.target.value)}
                  className="h-8 w-full rounded border bg-background px-2 font-mono uppercase outline-none"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-muted-foreground font-medium">Allowed choices (comma-separated):</span>
                <input
                  value={validationOptions}
                  onChange={(e) => setValidationOptions(e.target.value)}
                  className="h-8 w-full rounded border bg-background px-2 outline-none"
                />
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <Button variant="outline" size="xs" onClick={() => setShowValidationModal(false)}>
                Cancel
              </Button>
              <Button
                size="xs"
                onClick={() => {
                  const opts = validationOptions
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean);
                  if (opts.length > 0 && validationRange.trim()) {
                    dispatchCommand(
                      {
                        type: 'sheet.addValidation',
                        payload: {
                          sheetId: currentSheet.id,
                          range: validationRange.trim().toUpperCase(),
                          values: opts,
                        },
                      },
                      'user',
                      'Add cell dropdown list'
                    );
                    setShowValidationModal(false);
                  }
                }}
              >
                Apply Dropdown
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
