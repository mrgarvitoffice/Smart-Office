'use client';

import React, { useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  AreaChart,
  ArrowDownAZ,
  ArrowUpAZ,
  BarChart3,
  Bold,
  Calculator,
  Copy,
  Download,
  Filter,
  Grid,
  Italic,
  LineChart,
  ListChecks,
  PaintBucket,
  PieChart,
  Plus,
  Redo2,
  Search,
  Sigma,
  Snowflake,
  Sparkles,
  Table2,
  Target,
  Trash2,
  Underline,
  Undo2,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { CellFormat } from '@/types/documents';

type MobileExcelSheet = 'none' | 'format' | 'data' | 'insert';

interface MobileExcelStudioProps {
  activeFormat?: CellFormat;
  showGridlines: boolean;
  showFindBar: boolean;
  jarvisOpen: boolean;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onFormatRange: (patch: Partial<CellFormat>) => void;
  onInsertRow: () => void;
  onInsertColumn: () => void;
  onDeleteColumn: () => void;
  onAutoSum: () => void;
  onInsertChart: (chartType: 'bar' | 'line' | 'pie' | 'area') => void;
  onAddSheet: () => void;
  onDuplicateSheet: () => void;
  onSort: (dir: 'asc' | 'desc') => void;
  onQuickHighlightPositive: () => void;
  onApplyDataBars: () => void;
  onApplyColorScale: () => void;
  onRemoveDuplicates: () => void;
  onOpenValidation: () => void;
  onOpenGoalSeek: () => void;
  onApplyTablePreset: () => void;
  onCreatePivot: () => void;
  onToggleFreezeTopRow: () => void;
  onToggleGridlines: () => void;
  onToggleShowFormulas: () => void;
  onOpenFindReplace: () => void;
  onExportCsv: () => void;
  onExportJson: () => void;
  onToggleJarvis: (open: boolean) => void;
}

export function MobileExcelTopBar({
  activeFormat,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onFormatRange,
  onAutoSum,
  onOpenValidation,
}: Pick<
  MobileExcelStudioProps,
  'activeFormat' | 'canUndo' | 'canRedo' | 'onUndo' | 'onRedo' | 'onFormatRange' | 'onAutoSum' | 'onOpenValidation'
>) {
  return (
    <div className="flex md:hidden items-center gap-1 border-b bg-card px-2 py-1.5 overflow-x-auto text-xs shrink-0">
      <Button type="button" variant="ghost" size="icon" className="h-7 w-7 shrink-0" disabled={!canUndo} onClick={onUndo}>
        <Undo2 className="h-3.5 w-3.5" />
      </Button>
      <Button type="button" variant="ghost" size="icon" className="h-7 w-7 shrink-0" disabled={!canRedo} onClick={onRedo}>
        <Redo2 className="h-3.5 w-3.5" />
      </Button>
      <Button
        type="button"
        variant={activeFormat?.bold ? 'secondary' : 'outline'}
        size="icon"
        className="h-7 w-7 shrink-0"
        onClick={() => onFormatRange({ bold: !activeFormat?.bold })}
      >
        <Bold className="h-3.5 w-3.5" />
      </Button>
      <Button
        type="button"
        variant={activeFormat?.numberFormat === 'currency' ? 'secondary' : 'outline'}
        size="xs"
        onClick={() =>
          onFormatRange({ numberFormat: activeFormat?.numberFormat === 'currency' ? 'general' : 'currency' })
        }
        className="h-7 shrink-0 font-mono"
      >
        $
      </Button>
      <Button
        type="button"
        variant={activeFormat?.numberFormat === 'percent' ? 'secondary' : 'outline'}
        size="xs"
        onClick={() =>
          onFormatRange({ numberFormat: activeFormat?.numberFormat === 'percent' ? 'general' : 'percent' })
        }
        className="h-7 shrink-0 font-mono"
      >
        %
      </Button>
      <Button type="button" variant="outline" size="xs" onClick={onAutoSum} className="h-7 shrink-0 gap-1">
        <Calculator className="h-3.5 w-3.5 text-[#217346]" />
        SUM
      </Button>
      <Button
        type="button"
        variant="outline"
        size="xs"
        onClick={onOpenValidation}
        className="h-7 shrink-0 gap-1 border-emerald-500/35 text-emerald-700 dark:text-emerald-300"
      >
        <ListChecks className="h-3.5 w-3.5" />
        Dropdown
      </Button>
    </div>
  );
}

export function MobileExcelStudioDock({
  activeFormat,
  showGridlines,
  showFindBar,
  jarvisOpen,
  onFormatRange,
  onInsertRow,
  onInsertColumn,
  onDeleteColumn,
  onAutoSum,
  onInsertChart,
  onAddSheet,
  onDuplicateSheet,
  onSort,
  onQuickHighlightPositive,
  onApplyDataBars,
  onApplyColorScale,
  onRemoveDuplicates,
  onOpenValidation,
  onOpenGoalSeek,
  onApplyTablePreset,
  onCreatePivot,
  onToggleFreezeTopRow,
  onToggleGridlines,
  onToggleShowFormulas,
  onOpenFindReplace,
  onExportCsv,
  onExportJson,
  onToggleJarvis,
}: MobileExcelStudioProps) {
  const [sheet, setSheet] = useState<MobileExcelSheet>('none');

  const openSheet = (target: MobileExcelSheet) => {
    onToggleJarvis(false);
    setSheet((prev) => (prev === target ? 'none' : target));
  };

  return (
    <div className="md:hidden">
      {/* Format Sheet */}
      {sheet === 'format' && (
        <div className="fixed inset-x-0 bottom-12 top-[34vh] z-30 flex flex-col rounded-t-2xl border-t bg-card shadow-2xl p-3.5 space-y-3 overflow-y-auto animate-fade-up">
          <div className="flex items-center justify-between border-b pb-2">
            <span className="text-xs font-semibold flex items-center gap-1.5">
              <PaintBucket className="h-4 w-4 text-[#217346]" />
              Format Cells &amp; Sheet View
            </span>
            <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => setSheet('none')}>
              <X className="h-4 w-4" />
            </Button>
          </div>

          <div className="grid grid-cols-6 gap-1.5">
            <Button type="button" variant={activeFormat?.bold ? 'secondary' : 'outline'} size="sm" onClick={() => onFormatRange({ bold: !activeFormat?.bold })} className="h-9">
              <Bold className="h-4 w-4" />
            </Button>
            <Button type="button" variant={activeFormat?.italic ? 'secondary' : 'outline'} size="sm" onClick={() => onFormatRange({ italic: !activeFormat?.italic })} className="h-9">
              <Italic className="h-4 w-4" />
            </Button>
            <Button type="button" variant={activeFormat?.underline ? 'secondary' : 'outline'} size="sm" onClick={() => onFormatRange({ underline: !activeFormat?.underline })} className="h-9">
              <Underline className="h-4 w-4" />
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => onFormatRange({ align: 'left' })} className="h-9">
              <AlignLeft className="h-4 w-4" />
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => onFormatRange({ align: 'center' })} className="h-9">
              <AlignCenter className="h-4 w-4" />
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => onFormatRange({ align: 'right' })} className="h-9">
              <AlignRight className="h-4 w-4" />
            </Button>
          </div>

          <div className="grid grid-cols-3 gap-2 text-xs">
            <Button type="button" variant={activeFormat?.numberFormat === 'currency' ? 'secondary' : 'outline'} onClick={() => onFormatRange({ numberFormat: 'currency' })} className="h-9 font-mono">
              $ Currency
            </Button>
            <Button type="button" variant={activeFormat?.numberFormat === 'percent' ? 'secondary' : 'outline'} onClick={() => onFormatRange({ numberFormat: 'percent' })} className="h-9 font-mono">
              % Percent
            </Button>
            <Button type="button" variant={activeFormat?.numberFormat === 'number' ? 'secondary' : 'outline'} onClick={() => onFormatRange({ numberFormat: 'number' })} className="h-9 font-mono">
              , Number
            </Button>
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold uppercase text-muted-foreground">Fill Swatches</span>
            <div className="flex flex-wrap gap-2">
              {[
                { label: 'Clear', bg: undefined, fg: undefined },
                { label: 'Input Yellow', bg: '#FFF2CC', fg: '#0F172A' },
                { label: 'Navy Header', bg: '#1F4E78', fg: '#FFFFFF' },
                { label: 'Emerald Header', bg: '#217346', fg: '#FFFFFF' },
                { label: 'Mint Soft', bg: '#DCFCE7', fg: '#166534' },
                { label: 'Alert Red', bg: '#FEE2E2', fg: '#991B1B' },
              ].map((sw) => (
                <button
                  key={sw.label}
                  type="button"
                  onClick={() => onFormatRange({ bgColor: sw.bg, color: sw.fg })}
                  className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium"
                >
                  <span
                    className="h-3 w-3 rounded-full border"
                    style={{ backgroundColor: sw.bg || '#FFFFFF' }}
                  />
                  {sw.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs pt-1">
            <Button type="button" variant="outline" onClick={onApplyTablePreset} className="h-9 justify-start gap-2">
              <Table2 className="h-3.5 w-3.5 text-[#217346]" />
              Table Header Style
            </Button>
            <Button type="button" variant="outline" onClick={onToggleFreezeTopRow} className="h-9 justify-start gap-2">
              <Snowflake className="h-3.5 w-3.5 text-sky-500" />
              Freeze Top Row
            </Button>
            <Button type="button" variant={showGridlines ? 'secondary' : 'outline'} onClick={onToggleGridlines} className="h-9 justify-start gap-2">
              <Grid className="h-3.5 w-3.5" />
              Gridlines
            </Button>
            <Button type="button" variant="outline" onClick={onToggleShowFormulas} className="h-9 justify-start gap-2">
              <Sigma className="h-3.5 w-3.5" />
              Show Formulas
            </Button>
          </div>
        </div>
      )}

      {/* Data & Formulas Sheet */}
      {sheet === 'data' && (
        <div className="fixed inset-x-0 bottom-12 top-[30vh] z-30 flex flex-col rounded-t-2xl border-t bg-card shadow-2xl p-3.5 space-y-3 overflow-y-auto animate-fade-up">
          <div className="flex items-center justify-between border-b pb-2">
            <span className="text-xs font-semibold flex items-center gap-1.5">
              <Calculator className="h-4 w-4 text-[#217346]" />
              Formulas, Validation &amp; Structure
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
                onAutoSum();
                setSheet('none');
              }}
              className="h-10 justify-start gap-2"
            >
              <Calculator className="h-4 w-4 text-[#217346]" />
              AutoSum (=SUM)
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setSheet('none');
                onOpenValidation();
              }}
              className="h-10 justify-start gap-2 border-emerald-500/35 text-emerald-700 dark:text-emerald-300"
            >
              <ListChecks className="h-4 w-4" />
              Dropdown Validation
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setSheet('none');
                onOpenGoalSeek();
              }}
              className="h-10 justify-start gap-2 border-indigo-500/35 text-indigo-600 dark:text-indigo-300"
            >
              <Target className="h-4 w-4" />
              Goal Seek (What-If)
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                onCreatePivot();
                setSheet('none');
              }}
              className="h-10 justify-start gap-2"
            >
              <Table2 className="h-4 w-4" />
              Pivot Summary
            </Button>
            <Button type="button" variant="outline" onClick={() => onSort('asc')} className="h-9 justify-start gap-2">
              <ArrowDownAZ className="h-4 w-4" />
              Sort A → Z
            </Button>
            <Button type="button" variant="outline" onClick={() => onSort('desc')} className="h-9 justify-start gap-2">
              <ArrowUpAZ className="h-4 w-4" />
              Sort Z → A
            </Button>
            <Button type="button" variant="outline" onClick={onApplyDataBars} className="h-9 justify-start gap-2">
              <BarChart3 className="h-4 w-4 text-sky-500" />
              Data Bars
            </Button>
            <Button type="button" variant="outline" onClick={onApplyColorScale} className="h-9 justify-start gap-2">
              <Filter className="h-4 w-4 text-amber-500" />
              Color Heatmap
            </Button>
            <Button type="button" variant="outline" onClick={onQuickHighlightPositive} className="h-9 justify-start gap-2">
              <Plus className="h-4 w-4 text-emerald-500" />
              Highlight &gt; 0
            </Button>
            <Button type="button" variant="outline" onClick={onRemoveDuplicates} className="h-9 justify-start gap-2">
              <Trash2 className="h-4 w-4 text-rose-500" />
              Remove Duplicates
            </Button>
          </div>

          <div className="grid grid-cols-3 gap-1.5 pt-1 text-xs">
            <Button type="button" variant="outline" size="sm" onClick={onInsertRow} className="h-9 gap-1">
              <Plus className="h-3.5 w-3.5" />
              + Row
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={onInsertColumn} className="h-9 gap-1">
              <Plus className="h-3.5 w-3.5" />
              + Col
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={onDeleteColumn} className="h-9 gap-1 text-destructive">
              <Trash2 className="h-3.5 w-3.5" />
              Del Col
            </Button>
          </div>
        </div>
      )}

      {/* + Insert & Charts Sheet */}
      {sheet === 'insert' && (
        <div className="fixed inset-x-0 bottom-12 top-[36vh] z-30 flex flex-col rounded-t-2xl border-t bg-card shadow-2xl p-3.5 space-y-3 overflow-y-auto animate-fade-up">
          <div className="flex items-center justify-between border-b pb-2">
            <span className="text-xs font-semibold flex items-center gap-1.5">
              <BarChart3 className="h-4 w-4 text-[#217346]" />
              Charts, Sheets &amp; Export
            </span>
            <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => setSheet('none')}>
              <X className="h-4 w-4" />
            </Button>
          </div>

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
                onClick={() => {
                  onInsertChart(type);
                  setSheet('none');
                }}
                className="h-11 flex-col gap-0.5 text-[10px]"
              >
                <Icon className="h-4 w-4 text-[#217346]" />
                {label}
              </Button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                onAddSheet();
                setSheet('none');
              }}
              className="h-9 justify-start gap-2"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Sheet Tab
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                onDuplicateSheet();
                setSheet('none');
              }}
              className="h-9 justify-start gap-2"
            >
              <Copy className="h-3.5 w-3.5" />
              Duplicate Sheet
            </Button>
            <Button
              type="button"
              variant={showFindBar ? 'secondary' : 'outline'}
              onClick={() => {
                onOpenFindReplace();
                setSheet('none');
              }}
              className="h-9 justify-start gap-2"
            >
              <Search className="h-3.5 w-3.5" />
              Find &amp; Replace
            </Button>
            <div className="grid grid-cols-2 gap-1.5">
              <Button type="button" variant="outline" onClick={onExportCsv} className="h-9 gap-1 text-[11px]">
                <Download className="h-3.5 w-3.5" />
                CSV
              </Button>
              <Button type="button" variant="outline" onClick={onExportJson} className="h-9 gap-1 text-[11px]">
                <Download className="h-3.5 w-3.5" />
                JSON
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Native Mobile Excel App Bar */}
      <nav
        aria-label="Mobile Excel controls"
        className="flex shrink-0 items-center justify-around border-t bg-card/95 backdrop-blur-md px-1 py-1.5 text-[10px] font-medium z-20"
      >
        <button
          type="button"
          onClick={() => openSheet('format')}
          className={cn(
            'flex flex-col items-center gap-0.5 rounded-lg px-2.5 py-1',
            sheet === 'format' ? 'text-[#217346] bg-[#217346]/10' : 'text-muted-foreground'
          )}
        >
          <PaintBucket className="h-4 w-4" />
          <span>Format</span>
        </button>

        <button
          type="button"
          onClick={() => openSheet('data')}
          className={cn(
            'flex flex-col items-center gap-0.5 rounded-lg px-2.5 py-1',
            sheet === 'data' ? 'text-[#217346] bg-[#217346]/10' : 'text-muted-foreground'
          )}
        >
          <Calculator className="h-4 w-4" />
          <span>Data</span>
        </button>

        <button
          type="button"
          onClick={() => openSheet('insert')}
          className={cn(
            'flex flex-col items-center gap-0.5 rounded-lg px-2.5 py-1',
            sheet === 'insert' ? 'text-[#217346] bg-[#217346]/10' : 'text-muted-foreground'
          )}
        >
          <Plus className="h-4 w-4" />
          <span>Insert</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setSheet('none');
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
    </div>
  );
}
