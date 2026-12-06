import { shiftFormulaRefs } from './formula-engine';

const FULL_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const SHORT_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const FULL_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const CYCLIC_LISTS = [FULL_DAYS, SHORT_DAYS, FULL_MONTHS, SHORT_MONTHS];

function matchCasing(template: string, canonical: string): string {
  if (template === template.toUpperCase()) return canonical.toUpperCase();
  if (template === template.toLowerCase()) return canonical.toLowerCase();
  if (template[0] === template[0].toUpperCase()) {
    return canonical[0].toUpperCase() + canonical.slice(1).toLowerCase();
  }
  return canonical;
}

function tryCyclicListExt(sourceVals: string[], stepOffset: number): string | null {
  if (sourceVals.length === 0) return null;
  const trimmed = sourceVals.map((v) => v.trim());
  if (trimmed.some((v) => !v)) return null;

  for (const list of CYCLIC_LISTS) {
    const indices = trimmed.map((val) =>
      list.findIndex((item) => item.toLowerCase() === val.toLowerCase())
    );
    if (indices.some((idx) => idx === -1)) continue;

    let step = 1;
    if (indices.length >= 2) {
      step = (indices[1] - indices[0] + list.length) % list.length;
      const consistent = indices.every((idx, i) => {
        if (i === 0) return true;
        return (idx - indices[i - 1] + list.length) % list.length === step;
      });
      if (!consistent) continue;
    }

    const lastIdx = indices[indices.length - 1];
    const nextIdx = (lastIdx + step * stepOffset) % list.length;
    return matchCasing(trimmed[trimmed.length - 1], list[nextIdx]);
  }
  return null;
}

function tryNumberedPrefixExt(sourceVals: string[], stepOffset: number): string | null {
  if (sourceVals.length === 0) return null;
  const trimmed = sourceVals.map((v) => v.trim());

  // Quarter progression Q1..Q4 wrapping
  const qMatches = trimmed.map((v) => /^([qQ])([1-4])$/.exec(v));
  if (qMatches.every(Boolean)) {
    const nums = qMatches.map((m) => Number(m![2]));
    const step = nums.length >= 2 ? nums[1] - nums[0] : 1;
    const prefix = qMatches[nums.length - 1]![1];
    const nextNum = ((((nums[nums.length - 1] - 1 + step * stepOffset) % 4) + 4) % 4) + 1;
    return `${prefix}${nextNum}`;
  }

  // Generic "<Prefix><Number>" e.g. "Week 1", "Day 1", "Task 01"
  const numMatches = trimmed.map((v) => /^(.*?)(\d+)$/.exec(v));
  if (numMatches.every((m) => m && m[1].trim().length > 0)) {
    const prefixes = numMatches.map((m) => m![1]);
    if (!prefixes.every((p) => p === prefixes[0])) return null;
    const nums = numMatches.map((m) => Number(m![2]));
    const step = nums.length >= 2 ? nums[1] - nums[0] : 1;
    if (
      nums.length >= 2 &&
      !nums.every((n, i) => i === 0 || n - nums[i - 1] === step)
    ) {
      return null;
    }
    const nextNum = nums[nums.length - 1] + step * stepOffset;
    return `${prefixes[0]}${nextNum}`;
  }

  return null;
}

/**
 * Generates an AutoFill cell value along a single row/column axis
 * supporting formulas, cyclic weekdays/months, numbered text, and numeric series.
 */
export function computeAutoFillValue(params: {
  sourceRaws: string[];
  stepOffset: number; // 1-based offset past the last selected source cell
  axisDeltaRow: number; // row delta relative to wrapped source cell (for formula shifting)
  axisDeltaCol: number; // col delta relative to wrapped source cell (for formula shifting)
}): string | number {
  const { sourceRaws, stepOffset, axisDeltaRow, axisDeltaCol } = params;
  const count = sourceRaws.length;
  if (count === 0) return '';

  const wrappedIdx = (stepOffset - 1) % count;
  const wrappedRaw = sourceRaws[wrappedIdx] ?? '';

  // 1. Formulas: shift cell coordinates cleanly
  if (wrappedRaw.startsWith('=')) {
    return shiftFormulaRefs(wrappedRaw, axisDeltaRow, axisDeltaCol);
  }

  // 2. Pure numbers: arithmetic progression
  const nums = sourceRaws.map((raw) =>
    raw.trim() !== '' && !Number.isNaN(Number(raw)) ? Number(raw) : NaN
  );
  if (nums.every((n) => !Number.isNaN(n))) {
    const step = nums.length >= 2 ? nums[nums.length - 1] - nums[nums.length - 2] : 1;
    return nums[nums.length - 1] + step * stepOffset;
  }

  // 3. Cyclic weekday / month series (Mon..Sun, Monday..Sunday, Jan..Dec, January..December)
  const cyclic = tryCyclicListExt(sourceRaws, stepOffset);
  if (cyclic !== null) return cyclic;

  // 4. Quarter / Numbered label progression (Q1..Q4, Week 1..)
  const numbered = tryNumberedPrefixExt(sourceRaws, stepOffset);
  if (numbered !== null) return numbered;

  // 5. Fallback repeat
  return wrappedRaw;
}
