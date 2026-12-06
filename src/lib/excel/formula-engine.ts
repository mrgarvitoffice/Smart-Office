import { DetailedCellError, HyperFormula, type Sheets } from 'hyperformula';
import { indexToCol, parseCellRef, parseRange, toCellRef } from '@/lib/cell-utils';
import type {
  CellFormat,
  ChartDataPoint,
  ConditionalRule,
  SheetDocument,
  SheetTab,
} from '@/types/documents';

export type EvaluatedCellMap = Record<string, string | number | boolean | null>;

export function evaluateWorkbook(doc: SheetDocument): Record<string, EvaluatedCellMap> {
  const sheetsInput: Sheets = {};
  const boundsBySheet = new Map<string, { maxRow: number; maxCol: number }>();

  for (const tab of doc.sheets) {
    let maxRow = 0;
    let maxCol = 0;
    for (const ref of Object.keys(tab.cells)) {
      const pos = parseCellRef(ref);
      if (!pos) continue;
      if (pos.row > maxRow) maxRow = pos.row;
      if (pos.col > maxCol) maxCol = pos.col;
    }
    boundsBySheet.set(tab.id, { maxRow, maxCol });

    const matrix: (string | number | null)[][] = Array.from({ length: maxRow + 1 }, () =>
      Array.from({ length: maxCol + 1 }, () => null)
    );

    for (const [ref, cell] of Object.entries(tab.cells)) {
      const pos = parseCellRef(ref);
      if (!pos) continue;
      const raw = cell.raw ?? '';
      if (raw === '') {
        matrix[pos.row][pos.col] = null;
      } else if (raw.startsWith('=')) {
        matrix[pos.row][pos.col] = raw;
      } else {
        const asNum = Number(raw);
        matrix[pos.row][pos.col] = !Number.isNaN(asNum) && raw.trim() !== '' ? asNum : raw;
      }
    }
    sheetsInput[tab.name] = matrix;
  }

  const hf = HyperFormula.buildFromSheets(sheetsInput, { licenseKey: 'gpl-v3' });
  const results: Record<string, EvaluatedCellMap> = {};

  try {
    doc.sheets.forEach((tab) => {
      const sheetIdx = hf.getSheetId(tab.name);
      const map: EvaluatedCellMap = {};
      if (sheetIdx !== undefined) {
        for (const ref of Object.keys(tab.cells)) {
          const pos = parseCellRef(ref);
          if (!pos) continue;
          const val = hf.getCellValue({ sheet: sheetIdx, row: pos.row, col: pos.col });
          if (val instanceof DetailedCellError) {
            map[ref] = val.value || '#ERROR!';
          } else {
            map[ref] = val as string | number | boolean | null;
          }
        }
      }
      results[tab.id] = map;
    });
  } finally {
    hf.destroy();
  }

  return results;
}

export function formatCellDisplay(
  evaluated: string | number | boolean | null | undefined,
  raw: string | undefined,
  format?: CellFormat
): string {
  if (evaluated === undefined || evaluated === null || evaluated === '') {
    return raw && !raw.startsWith('=') ? raw : '';
  }
  if (typeof evaluated === 'boolean') return evaluated ? 'TRUE' : 'FALSE';
  if (typeof evaluated === 'string') return evaluated;

  const nf = format?.numberFormat || 'general';
  const decimals = format?.decimals ?? (nf === 'currency' || nf === 'number' ? 2 : 1);

  if (nf === 'currency') {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: Math.abs(evaluated % 1) < 1e-6 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(evaluated);
  }
  if (nf === 'percent') {
    return `${(evaluated * 100).toFixed(decimals)}%`;
  }
  if (nf === 'number') {
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(evaluated);
  }
  if (Number.isInteger(evaluated)) return String(evaluated);
  return String(Math.round(evaluated * 10000) / 10000);
}

export function evaluateConditionalStyle(
  ref: string,
  evaluated: string | number | boolean | null | undefined,
  rules: ConditionalRule[]
): { bgColor?: string; textColor?: string } {
  const pos = parseCellRef(ref);
  if (!pos || rules.length === 0) return {};

  for (const rule of rules) {
    const bounds = parseRange(rule.range);
    if (!bounds) continue;
    if (
      pos.row < bounds.startRow ||
      pos.row > bounds.endRow ||
      pos.col < bounds.startCol ||
      pos.col > bounds.endCol
    ) {
      continue;
    }

    if (rule.operator === 'bar' || rule.operator === 'colorScale') {
      continue;
    }

    const valStr = evaluated === null || evaluated === undefined ? '' : String(evaluated);
    const valNum = Number(valStr);
    const targetNum = Number(rule.value);

    let matched = false;
    if (rule.operator === 'gt' && !Number.isNaN(valNum) && !Number.isNaN(targetNum)) {
      matched = valNum > targetNum;
    } else if (rule.operator === 'lt' && !Number.isNaN(valNum) && !Number.isNaN(targetNum)) {
      matched = valNum < targetNum;
    } else if (rule.operator === 'eq') {
      matched = valStr.toLowerCase() === rule.value.toLowerCase();
    } else if (rule.operator === 'contains') {
      matched = valStr.toLowerCase().includes(rule.value.toLowerCase());
    }

    if (matched) {
      return { bgColor: rule.bgColor, textColor: rule.textColor };
    }
  }
  return {};
}

export function extractChartSeriesFromSheet(
  tab: SheetTab,
  evaluated: EvaluatedCellMap,
  dataRange: string
): { data: ChartDataPoint[]; seriesNames: string[] } {
  const bounds = parseRange(dataRange);
  if (!bounds) return { data: [], seriesNames: [] };

  const firstHeader = tab.cells[toCellRef(bounds.startRow, bounds.startCol)]?.raw || '';
  const secondHeader =
    bounds.endCol > bounds.startCol
      ? tab.cells[toCellRef(bounds.startRow, bounds.startCol + 1)]?.raw || 'Value'
      : 'Value';
  const thirdHeader =
    bounds.endCol > bounds.startCol + 1
      ? tab.cells[toCellRef(bounds.startRow, bounds.startCol + 2)]?.raw || 'Series 2'
      : undefined;

  const hasHeader = Number.isNaN(
    Number(evaluated[toCellRef(bounds.startRow, bounds.startCol + 1)] ?? secondHeader)
  );
  const startRow = hasHeader ? bounds.startRow + 1 : bounds.startRow;

  const data: ChartDataPoint[] = [];
  for (let r = startRow; r <= bounds.endRow; r++) {
    const labelRef = toCellRef(r, bounds.startCol);
    const labelVal = evaluated[labelRef] ?? tab.cells[labelRef]?.raw ?? `Row ${r + 1}`;
    const v1Ref = toCellRef(r, Math.min(bounds.endCol, bounds.startCol + 1));
    const v1Raw = evaluated[v1Ref] ?? tab.cells[v1Ref]?.raw ?? 0;
    const v1 = typeof v1Raw === 'number' ? v1Raw : Number(String(v1Raw).replace(/[^0-9.-]/g, '')) || 0;

    let v2: number | undefined;
    if (bounds.endCol >= bounds.startCol + 2) {
      const v2Ref = toCellRef(r, bounds.startCol + 2);
      const v2Raw = evaluated[v2Ref] ?? tab.cells[v2Ref]?.raw ?? 0;
      v2 = typeof v2Raw === 'number' ? v2Raw : Number(String(v2Raw).replace(/[^0-9.-]/g, '')) || 0;
    }

    if (String(labelVal).trim() === '' && v1 === 0) continue;
    data.push({
      label: String(labelVal),
      value: v1,
      ...(v2 !== undefined ? { series2: v2 } : {}),
    });
  }

  return {
    data,
    seriesNames: thirdHeader ? [secondHeader || firstHeader, thirdHeader] : [secondHeader || 'Value'],
  };
}

export function shiftFormulaRefs(formula: string, rowDelta: number, colDelta: number): string {
  if (!formula.startsWith('=')) return formula;
  return formula.replace(/(\$?)([A-Za-z]+)(\$?)(\d+)/g, (_, colLock, colStr, rowLock, rowStr) => {
    const pos = parseCellRef(`${colStr}${rowStr}`);
    if (!pos) return `${colLock}${colStr}${rowLock}${rowStr}`;
    const nextCol = colLock ? pos.col : Math.max(0, pos.col + colDelta);
    const nextRow = rowLock ? pos.row : Math.max(0, pos.row + rowDelta);
    return `${colLock}${indexToCol(nextCol)}${rowLock}${nextRow + 1}`;
  });
}
