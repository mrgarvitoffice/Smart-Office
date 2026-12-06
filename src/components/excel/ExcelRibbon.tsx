'use client';

import React, { useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  AreaChart,
  ArrowDownAZ,
  ArrowUpZA,
  BarChart2,
  BarChart3,
  Bold,
  Calculator,
  Copy,
  DollarSign,
  Download,
  Filter,
  Flame,
  Grid,
  Italic,
  LayoutGrid,
  LineChart,
  ListChecks,
  Minus,
  PaintBucket,
  Paintbrush,
  Percent,
  PieChart,
  Plus,
  Redo2,
  Search,
  Sigma,
  Snowflake,
  Table2,
  Target,
  Underline,
  Undo2,
  WrapText,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { CellFormat } from '@/types/documents';

export type ExcelRibbonTab = 'home' | 'insert' | 'data' | 'view';

interface ExcelRibbonProps {
  activeFormat?: CellFormat;
  hasFreezePane: boolean;
  showGridlines: boolean;
  showKpiStrip: boolean;
  showFormulas?: boolean;
  formatPainterActive?: boolean;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onFormatRange: (format: CellFormat) => void;
  onToggleFormatPainter: () => void;
  onInsertRow: () => void;
  onDeleteRow: () => void;
  onInsertCol: () => void;
  onDeleteCol: () => void;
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
  onToggleKpiStrip: () => void;
  onToggleShowFormulas: () => void;
  onOpenFindReplace: () => void;
  onExportCsv: () => void;
  onExportJson: () => void;
}

export function ExcelRibbon({
  activeFormat,
  hasFreezePane,
  showGridlines,
  showKpiStrip,
  showFormulas = false,
  formatPainterActive = false,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onFormatRange,
  onToggleFormatPainter,
  onInsertRow,
  onDeleteRow,
  onInsertCol,
  onDeleteCol,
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
  onToggleKpiStrip,
  onToggleShowFormulas,
  onOpenFindReplace,
  onExportCsv,
  onExportJson,
}: ExcelRibbonProps) {
  const [tab, setTab] = useState<ExcelRibbonTab>('home');

  return (
    <div className="hidden md:block border-b bg-card select-none">
      <div className="flex items-center justify-between border-b px-2 sm:px-3 h-8">
        <div className="flex items-center gap-0.5 sm:gap-1 overflow-x-auto">
          {(['home', 'insert', 'data', 'view'] as ExcelRibbonTab[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={cn(
                'relative h-8 shrink-0 px-2.5 sm:px-3 text-xs font-medium capitalize transition-colors',
                tab === t
                  ? 'text-[#217346] dark:text-emerald-400 after:absolute after:inset-x-1 after:bottom-0 after:h-0.5 after:bg-[#217346] dark:after:bg-emerald-400 after:rounded-full'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="flex min-h-[46px] flex-nowrap overflow-x-auto md:flex-wrap items-center gap-1.5 px-3 py-1.5">
        {tab === 'home' && (
          <>
            <div className="flex items-center gap-0.5 border-r pr-2">
              <Button variant="ghost" size="xs" disabled={!canUndo} onClick={onUndo} title="Undo">
                <Undo2 className="h-3.5 w-3.5" />
              </Button>
              <Button variant="ghost" size="xs" disabled={!canRedo} onClick={onRedo} title="Redo">
                <Redo2 className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant={formatPainterActive ? 'secondary' : 'ghost'}
                size="xs"
                onClick={onToggleFormatPainter}
                title="Format Painter — click then select target cell"
                className={cn(formatPainterActive && 'text-[#217346] ring-1 ring-[#217346]/40')}
              >
                <Paintbrush className="h-3.5 w-3.5" />
              </Button>
            </div>

            {/* Font */}
            <div className="flex items-center gap-0.5 border-r pr-2">
              <Button
                variant={activeFormat?.bold ? 'secondary' : 'ghost'}
                size="xs"
                onClick={() => onFormatRange({ bold: !activeFormat?.bold })}
                title="Bold"
              >
                <Bold className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant={activeFormat?.italic ? 'secondary' : 'ghost'}
                size="xs"
                onClick={() => onFormatRange({ italic: !activeFormat?.italic })}
                title="Italic"
              >
                <Italic className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant={activeFormat?.underline ? 'secondary' : 'ghost'}
                size="xs"
                onClick={() => onFormatRange({ underline: !activeFormat?.underline })}
                title="Underline"
              >
                <Underline className="h-3.5 w-3.5" />
              </Button>

              <label className="flex items-center gap-1 ml-1 text-[10px] text-muted-foreground">
                <span>Fill</span>
                <input
                  type="color"
                  value={activeFormat?.bgColor || '#ffffff'}
                  onChange={(e) => onFormatRange({ bgColor: e.target.value })}
                  className="h-5 w-5 cursor-pointer rounded border p-0"
                />
              </label>

              <label className="flex items-center gap-1 ml-1 text-[10px] text-muted-foreground">
                <span>Text</span>
                <input
                  type="color"
                  value={activeFormat?.color || '#0f172a'}
                  onChange={(e) => onFormatRange({ color: e.target.value })}
                  className="h-5 w-5 cursor-pointer rounded border p-0"
                />
              </label>
            </div>

            {/* Alignment */}
            <div className="flex items-center gap-0.5 border-r pr-2">
              <Button
                variant={activeFormat?.align === 'left' ? 'secondary' : 'ghost'}
                size="xs"
                onClick={() => onFormatRange({ align: 'left' })}
              >
                <AlignLeft className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant={activeFormat?.align === 'center' ? 'secondary' : 'ghost'}
                size="xs"
                onClick={() => onFormatRange({ align: 'center' })}
              >
                <AlignCenter className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant={activeFormat?.align === 'right' ? 'secondary' : 'ghost'}
                size="xs"
                onClick={() => onFormatRange({ align: 'right' })}
                title="Align Right"
              >
                <AlignRight className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant={activeFormat?.wrapText ? 'secondary' : 'ghost'}
                size="xs"
                onClick={() => onFormatRange({ wrapText: !activeFormat?.wrapText })}
                title="Wrap Text"
              >
                <WrapText className="h-3.5 w-3.5" />
              </Button>
              <select
                value={activeFormat?.border || 'none'}
                onChange={(e) =>
                  onFormatRange({
                    border: e.target.value as NonNullable<CellFormat['border']>,
                  })
                }
                title="Cell Borders"
                className="h-6 rounded border bg-background px-1 text-[11px]"
              >
                <option value="none">No Border</option>
                <option value="all">All Borders</option>
                <option value="bottom">Bottom Border</option>
                <option value="outer">Outer Box</option>
              </select>
            </div>

            {/* Number Format */}
            <div className="flex items-center gap-1 border-r pr-2">
              <Button
                variant={activeFormat?.numberFormat === 'currency' ? 'secondary' : 'ghost'}
                size="xs"
                onClick={() => onFormatRange({ numberFormat: 'currency' })}
                title="Currency ($)"
              >
                <DollarSign className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant={activeFormat?.numberFormat === 'percent' ? 'secondary' : 'ghost'}
                size="xs"
                onClick={() => onFormatRange({ numberFormat: 'percent' })}
                title="Percentage (%)"
              >
                <Percent className="h-3.5 w-3.5" />
              </Button>
              <select
                value={activeFormat?.numberFormat || 'general'}
                onChange={(e) =>
                  onFormatRange({
                    numberFormat: e.target.value as CellFormat['numberFormat'],
                  })
                }
                className="h-7 rounded-md border bg-background px-1.5 text-xs"
              >
                <option value="general">General</option>
                <option value="number">Number</option>
                <option value="currency">Currency</option>
                <option value="percent">Percent</option>
              </select>
            </div>

            <Button variant="outline" size="xs" onClick={onAutoSum} className="gap-1">
              <Sigma className="h-3.5 w-3.5 text-[#217346]" />
              AutoSum
            </Button>

            <Button
              variant="outline"
              size="xs"
              onClick={onApplyTablePreset}
              className="gap-1"
              title="Format selected range as styled table"
            >
              <PaintBucket className="h-3.5 w-3.5 text-[#217346]" />
              Table Style
            </Button>

            <div className="flex items-center gap-0.5 border-l pl-2">
              <Button variant="outline" size="xs" onClick={onInsertRow} title="Insert Row">
                <Plus className="h-3 w-3 mr-0.5 text-[#217346]" />
                Row
              </Button>
              <Button variant="outline" size="xs" onClick={onDeleteRow} title="Delete Row">
                <Minus className="h-3 w-3 mr-0.5 text-rose-500" />
                Row
              </Button>
              <Button variant="outline" size="xs" onClick={onInsertCol} title="Insert Column">
                <Plus className="h-3 w-3 mr-0.5 text-[#217346]" />
                Col
              </Button>
              <Button variant="outline" size="xs" onClick={onDeleteCol} title="Delete Column">
                <Minus className="h-3 w-3 mr-0.5 text-rose-500" />
                Col
              </Button>
              <Button variant="ghost" size="xs" onClick={onOpenFindReplace} title="Find & Replace (Ctrl+F)">
                <Search className="h-3.5 w-3.5" />
              </Button>
            </div>
          </>
        )}

        {tab === 'insert' && (
          <>
            <Button variant="outline" size="xs" onClick={() => onInsertChart('bar')} className="gap-1">
              <BarChart3 className="h-3.5 w-3.5" />
              Bar Chart
            </Button>
            <Button variant="outline" size="xs" onClick={() => onInsertChart('line')} className="gap-1">
              <LineChart className="h-3.5 w-3.5" />
              Line Chart
            </Button>
            <Button variant="outline" size="xs" onClick={() => onInsertChart('area')} className="gap-1">
              <AreaChart className="h-3.5 w-3.5" />
              Area Chart
            </Button>
            <Button variant="outline" size="xs" onClick={() => onInsertChart('pie')} className="gap-1">
              <PieChart className="h-3.5 w-3.5" />
              Pie Chart
            </Button>
            <div className="flex items-center gap-1 border-l pl-2">
              <Button variant="outline" size="xs" onClick={onAddSheet} className="gap-1">
                <Plus className="h-3.5 w-3.5" />
                New Sheet
              </Button>
              <Button variant="outline" size="xs" onClick={onDuplicateSheet} className="gap-1">
                <Copy className="h-3.5 w-3.5" />
                Duplicate Sheet
              </Button>
            </div>
          </>
        )}

        {tab === 'data' && (
          <>
            <Button variant="outline" size="xs" onClick={() => onSort('asc')} className="gap-1">
              <ArrowDownAZ className="h-3.5 w-3.5" />
              Sort A → Z
            </Button>
            <Button variant="outline" size="xs" onClick={() => onSort('desc')} className="gap-1">
              <ArrowUpZA className="h-3.5 w-3.5" />
              Sort Z → A
            </Button>
            <Button
              variant="outline"
              size="xs"
              onClick={onQuickHighlightPositive}
              className="gap-1"
            >
              Highlight &gt; 0
            </Button>
            <Button
              variant="outline"
              size="xs"
              onClick={onApplyDataBars}
              className="gap-1 text-[#217346] dark:text-emerald-400"
            >
              <BarChart2 className="h-3.5 w-3.5" />
              Data Bars
            </Button>
            <Button
              variant="outline"
              size="xs"
              onClick={onApplyColorScale}
              className="gap-1 text-amber-600 dark:text-amber-400"
              title="3-Color Heatmap Scale"
            >
              <Flame className="h-3.5 w-3.5" />
              Color Scale
            </Button>
            <Button variant="outline" size="xs" onClick={onRemoveDuplicates} className="gap-1" title="Remove Duplicate Rows">
              <Filter className="h-3.5 w-3.5" />
              Remove Dupes
            </Button>
            <Button variant="outline" size="xs" onClick={onOpenValidation} className="gap-1" title="Dropdown List Validation">
              <ListChecks className="h-3.5 w-3.5" />
              Dropdown List
            </Button>
            <Button
              variant="outline"
              size="xs"
              onClick={onOpenGoalSeek}
              className="gap-1 text-indigo-600 dark:text-indigo-400"
              title="What-If Goal Seek Solver"
            >
              <Target className="h-3.5 w-3.5" />
              Goal Seek
            </Button>
            <Button variant="outline" size="xs" onClick={onCreatePivot} className="gap-1">
              <Table2 className="h-3.5 w-3.5" />
              Pivot Summary
            </Button>
          </>
        )}

        {tab === 'view' && (
          <>
            <Button
              variant={hasFreezePane ? 'secondary' : 'outline'}
              size="xs"
              onClick={onToggleFreezeTopRow}
              className="gap-1"
            >
              <Snowflake className="h-3.5 w-3.5" />
              {hasFreezePane ? 'Unfreeze Top Row' : 'Freeze Top Row'}
            </Button>
            <Button
              variant={showGridlines ? 'secondary' : 'outline'}
              size="xs"
              onClick={onToggleGridlines}
              className="gap-1"
            >
              <Grid className="h-3.5 w-3.5" />
              Gridlines
            </Button>
            <Button
              variant={showKpiStrip ? 'secondary' : 'outline'}
              size="xs"
              onClick={onToggleKpiStrip}
              className="gap-1"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              KPI Bar
            </Button>
            <Button
              variant={showFormulas ? 'secondary' : 'outline'}
              size="xs"
              onClick={onToggleShowFormulas}
              className="gap-1"
              title="Show Formulas (Ctrl+`)"
            >
              <Calculator className="h-3.5 w-3.5" />
              Show Formulas
            </Button>
            <div className="flex items-center gap-1 border-l pl-2">
              <Button variant="outline" size="xs" onClick={onExportCsv} className="gap-1">
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </Button>
              <Button variant="outline" size="xs" onClick={onExportJson} className="gap-1">
                <Download className="h-3.5 w-3.5" />
                Export JSON
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
