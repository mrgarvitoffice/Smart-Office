export function colToIndex(col: string): number {
  let result = 0;
  const upper = col.toUpperCase();
  for (let i = 0; i < upper.length; i++) {
    result = result * 26 + (upper.charCodeAt(i) - 64);
  }
  return result - 1;
}

export function indexToCol(index: number): string {
  let result = '';
  let n = index;
  while (n >= 0) {
    result = String.fromCharCode((n % 26) + 65) + result;
    n = Math.floor(n / 26) - 1;
  }
  return result;
}

export function parseCellRef(ref: string): { row: number; col: number } | null {
  const match = /^([A-Za-z]+)(\d+)$/.exec(ref.trim());
  if (!match) return null;
  const col = colToIndex(match[1]);
  const row = parseInt(match[2], 10) - 1;
  if (row < 0 || col < 0) return null;
  return { row, col };
}

export function toCellRef(row: number, col: number): string {
  return `${indexToCol(col)}${row + 1}`;
}

export function parseRange(range: string): {
  startRow: number;
  startCol: number;
  endRow: number;
  endCol: number;
} | null {
  const parts = range.split(':').map((p) => p.trim());
  if (parts.length === 1) {
    const p = parseCellRef(parts[0]);
    if (!p) return null;
    return { startRow: p.row, startCol: p.col, endRow: p.row, endCol: p.col };
  }
  if (parts.length === 2) {
    const start = parseCellRef(parts[0]);
    const end = parseCellRef(parts[1]);
    if (!start || !end) return null;
    return {
      startRow: Math.min(start.row, end.row),
      startCol: Math.min(start.col, end.col),
      endRow: Math.max(start.row, end.row),
      endCol: Math.max(start.col, end.col),
    };
  }
  return null;
}

export function normalizeRange(a: { row: number; col: number }, b: { row: number; col: number }): string {
  const sr = Math.min(a.row, b.row);
  const sc = Math.min(a.col, b.col);
  const er = Math.max(a.row, b.row);
  const ec = Math.max(a.col, b.col);
  if (sr === er && sc === ec) return toCellRef(sr, sc);
  return `${toCellRef(sr, sc)}:${toCellRef(er, ec)}`;
}
