import { createDocumentByType } from '@/lib/templates';
import { saveDocumentToDB } from '@/lib/storage/db';
import type { AppModuleType, SmartDocument } from '@/types/documents';

export type SmartIntentTarget = AppModuleType | 'image';

export interface ResolvedPromptIntent {
  target: SmartIntentTarget;
  title: string;
  imageStyle?: string;
}

const PPT_STRONG_RE =
  /\b(ppt|pptx|powerpoint|presentation|presentations|slide\s*deck|pitch\s*deck|pitch\s*style|keynote\s*style|keynote|\d+[-\s]*slides?)\b/i;
const EXCEL_STRONG_RE =
  /\b(excel|xlsx|spreadsheet|workbook|csv|vlookup|xlookup|pivot\s*table|goal\s*seek)\b/i;
const WORD_STRONG_RE =
  /\b(ms\s*word|word\s+doc(?:ument)?|docx|editorial\s+doc|formal\s+letter|cover\s+letter|leave\s+application)\b/i;
const IMAGE_STRONG_RE =
  /^\s*(?:create|generate|make|draw|paint|sketch|render|design|show)\s+(?:a|an|me|some)?\s*(?:\w+\s+){0,2}(?:image|photo|photograph|picture|pic|illustration|artwork|painting|wallpaper|portrait|logo|icon|cartoon|avatar|3d\s*render|sticker)\b/i;

const PPT_KEYWORDS = [
  'ppt',
  'pptx',
  'powerpoint',
  'presentation',
  'presentations',
  'slide',
  'slides',
  'deck',
  'decks',
  'pitch',
  'keynote',
  'showcase',
  'webinar',
  'seminar',
  'storyboard',
];

const EXCEL_KEYWORDS = [
  'excel',
  'sheet',
  'sheets',
  'spreadsheet',
  'workbook',
  'xlsx',
  'csv',
  'cell',
  'cells',
  'column',
  'columns',
  'row',
  'rows',
  'formula',
  'formulas',
  'vlookup',
  'xlookup',
  'pivot',
  'budget',
  'tracker',
  'expense',
  'expenses',
  'revenue',
  'sales',
  'profit',
  'loss',
  'margin',
  'balance',
  'calculator',
  'calculate',
  'compute',
  'ledger',
  'inventory',
  'stock',
  'invoice',
  'invoices',
  'bill',
  'bills',
  'billing',
  'receipt',
  'receipts',
  'tax',
  'gst',
  'vat',
  'subtotal',
  'total',
  'totals',
  'sum',
  'average',
  'avg',
  'percentage',
  'percent',
  'discount',
  'rate',
  'rates',
  'qty',
  'quantity',
  'price',
  'prices',
  'pricing',
  'amount',
  'amounts',
  'cost',
  'costs',
  'emi',
  'sip',
  'loan',
  'interest',
  'roi',
  'payroll',
  'salary',
  'wages',
  'attendance',
  'timetable',
  'roster',
  'marksheet',
  'marks',
  'grade',
  'grades',
  'gpa',
  'scores',
  'timesheet',
  'order',
  'orders',
  'customer',
  'customers',
  'random',
  'values',
  'dataset',
  'cashflow',
  'forecast',
  'heatmap',
  'finance',
  'financial',
];

const WORD_KEYWORDS = [
  'word',
  'doc',
  'docx',
  'document',
  'editorial',
  'report',
  'essay',
  'proposal',
  'memo',
  'memorandum',
  'letter',
  'application',
  'resume',
  'cv',
  'article',
  'blog',
  'story',
  'poem',
  'script',
  'minutes',
  'notes',
  'summary',
  'summarize',
  'outline',
  'guide',
  'manual',
  'handbook',
  'sop',
  'syllabus',
  'policy',
  'contract',
  'agreement',
  'nda',
  'whitepaper',
  'newsletter',
  'magazine',
  'flyer',
  'brochure',
  'invitation',
  'certificate',
  'checklist',
  'journal',
  'speech',
  'announcement',
  'paragraph',
  'email',
  'biography',
  'narrative',
];

const IMAGE_KEYWORDS = [
  'image',
  'images',
  'photo',
  'photos',
  'photograph',
  'picture',
  'pictures',
  'pic',
  'pics',
  'illustration',
  'drawing',
  'draw',
  'sketch',
  'artwork',
  'art',
  'painting',
  'paint',
  'wallpaper',
  'portrait',
  'avatar',
  'logo',
  'icon',
  'cartoon',
  'anime',
  'sticker',
  'thumbnail',
  'render',
];

function countMatches(lower: string, words: string[]): number {
  let count = 0;
  for (const kw of words) {
    if (new RegExp(`\\b${kw}\\b`, 'i').test(lower)) count += 1;
  }
  return count;
}

export function detectTargetIntent(prompt: string): SmartIntentTarget {
  const lower = prompt.trim().toLowerCase();
  if (!lower) return 'ppt';

  const hasPptStrong = PPT_STRONG_RE.test(lower);
  const hasExcelStrong = EXCEL_STRONG_RE.test(lower);
  const hasWordStrong = WORD_STRONG_RE.test(lower);
  const hasImageStrong = IMAGE_STRONG_RE.test(lower);

  if (hasPptStrong && !hasExcelStrong && !hasWordStrong) return 'ppt';
  if (hasExcelStrong && !hasPptStrong && !hasWordStrong) return 'excel';
  if (hasWordStrong && !hasPptStrong && !hasExcelStrong) return 'word';
  if (hasImageStrong && !hasPptStrong && !hasExcelStrong && !hasWordStrong) return 'image';

  let pptScore = countMatches(lower, PPT_KEYWORDS);
  let excelScore = countMatches(lower, EXCEL_KEYWORDS);
  let wordScore = countMatches(lower, WORD_KEYWORDS);
  let imageScore = countMatches(lower, IMAGE_KEYWORDS);

  // Boost tabular / numeric / billing / dataset requests cleanly into Excel
  if (
    /\b\d+\s+(?:customer|client|student|employee|staff|item|product|order|row|entry|entries|transaction|day|week|month|year)s?\b/i.test(
      lower
    ) &&
    /\b(?:bill|total|amount|price|rate|qty|quantity|random|values|data|list|sales|marks|score|salary|fee|order)\b/i.test(
      lower
    )
  ) {
    excelScore += 3;
  }
  if (/\b(?:random\s+(?:values|numbers|data|entries)|dummy\s+data|grand\s+total|with\s+formulas?|customer\s+bill|restaurant\s+bill|resturant\s+bill|price\s+list)\b/i.test(lower)) {
    excelScore += 3;
  }

  // Boost prose/letter/writing prompts cleanly into Word
  if (
    /\b(?:write|draft|compose)\s+(?:a|an|me|the)?\s*(?:\w+\s+){0,3}(?:essay|letter|email|application|story|poem|report|article|blog|speech|contract|policy|notice|proposal|resume|summary|notes|guide|paragraph)\b/i.test(
      lower
    )
  ) {
    wordScore += 3;
  }

  // Boost pure visual generation when not tied to deck/doc/table
  if (
    /\b(?:draw|paint|sketch|illustrate|wallpaper|logo|cartoon|portrait|photograph|picture\s+of|image\s+of)\b/i.test(
      lower
    ) &&
    pptScore === 0 &&
    excelScore === 0 &&
    wordScore === 0
  ) {
    imageScore += 3;
  }

  if (
    imageScore > pptScore &&
    imageScore > excelScore &&
    imageScore > wordScore &&
    imageScore > 0
  ) {
    return 'image';
  }
  if (excelScore > pptScore && excelScore >= wordScore && excelScore > 0) {
    return 'excel';
  }
  if (wordScore > pptScore && wordScore > excelScore && wordScore > 0) {
    return 'word';
  }
  if (pptScore > 0) {
    return 'ppt';
  }

  return 'ppt';
}

export function detectTargetModule(prompt: string): AppModuleType {
  const target = detectTargetIntent(prompt);
  return target === 'image' ? 'ppt' : target;
}

export function extractTitleFromPrompt(prompt: string, target: SmartIntentTarget): string {
  const explicitlyNamedMatch =
    /(?:create|make|build|write|draft|generate|draw)\s+(?:a|an|me)?\s*(?:\d+[-\s]*slide\s+)?[^.?!\n]*?\b(?:ppt|powerpoint|presentation|deck|spreadsheet|budget|sheet|word doc|document|report|proposal|image|picture|photo|illustration|logo)\s+(?:on|about|for|of)\s+["']?([^"'\n.!?]{3,55})["']?/i.exec(
      prompt
    ) || /\b(?:on|about|of)\s+["']?([^"'\n.!?]{3,55})["']?/i.exec(prompt);

  if (explicitlyNamedMatch && explicitlyNamedMatch[1]) {
    const cleaned = explicitlyNamedMatch[1]
      .trim()
      .replace(/^(?:the|a|an|on|about|for|of)\s+/i, '')
      .replace(/\s+(?:take|with|using)\s+(?:random\s+values|formulas?|clean|investors|executives|students|dark|light|midnight).*$/i, '')
      .replace(/\s+/g, ' ');
    if (cleaned.length >= 3) {
      return cleaned
        .split(' ')
        .slice(0, 7)
        .map((w) => (w.length > 2 ? w[0].toUpperCase() + w.slice(1) : w))
        .join(' ');
    }
  }

  // Derive concise title from leading prompt clause when no "on/about/of" marker was given
  const compact = prompt
    .replace(/^(?:please\s+|can\s+you\s+|could\s+you\s+)?(?:create|make|build|generate|write|draft|draw|prepare)\s+(?:a|an|me|the)?\s*/i, '')
    .replace(/\b(?:take\s+random\s+values|using\s+random\s+values|random\s+values)\b/gi, '')
    .replace(/[^\w\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (compact.length >= 4) {
    const words = compact.split(' ').slice(0, 6);
    return words.map((w) => (w.length > 1 ? w[0].toUpperCase() + w.slice(1) : w)).join(' ');
  }

  if (target === 'ppt') return 'AI Generated Presentation';
  if (target === 'excel') return 'AI Generated Workbook';
  if (target === 'image') return 'AI Generated Image';
  return 'AI Generated Document';
}

export async function resolvePromptIntentWithAI(prompt: string): Promise<ResolvedPromptIntent> {
  const trimmed = prompt.trim();
  const localTarget = detectTargetIntent(trimmed);
  const localTitle = extractTitleFromPrompt(trimmed, localTarget);

  // Instant fast-path when user explicitly states the target app/output
  const lower = trimmed.toLowerCase();
  const explicitHitCount =
    (PPT_STRONG_RE.test(lower) ? 1 : 0) +
    (EXCEL_STRONG_RE.test(lower) ? 1 : 0) +
    (WORD_STRONG_RE.test(lower) ? 1 : 0) +
    (IMAGE_STRONG_RE.test(lower) ? 1 : 0);

  if (explicitHitCount === 1) {
    return { target: localTarget, title: localTitle };
  }

  try {
    const res = await fetch('/api/intent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: trimmed }),
      signal: AbortSignal.timeout(4000),
    });
    if (res.ok) {
      const data = (await res.json()) as Partial<ResolvedPromptIntent>;
      if (
        data.target === 'excel' ||
        data.target === 'word' ||
        data.target === 'ppt' ||
        data.target === 'image'
      ) {
        return {
          target: data.target,
          title:
            typeof data.title === 'string' && data.title.trim().length >= 2
              ? data.title.trim()
              : extractTitleFromPrompt(trimmed, data.target),
          imageStyle: typeof data.imageStyle === 'string' ? data.imageStyle : undefined,
        };
      }
    }
  } catch {
    // Fallback cleanly to deterministic heuristics below
  }

  return { target: localTarget, title: localTitle };
}

export function detectCrossAppConversion(
  prompt: string,
  currentModule: AppModuleType
): AppModuleType | null {
  if (prompt.includes('SOURCE_DOCUMENT_DATA') || prompt.includes('Convert from this open')) {
    return null;
  }
  const head = prompt.slice(0, 240).toLowerCase();
  const asksConversion =
    /(turn|convert|summarize|transform|export|make|create|generate)\b/.test(head) &&
    /(into|to|from this|as a)\b/.test(head);
  if (!asksConversion) return null;

  if (currentModule !== 'ppt' && /\b(ppt|powerpoint|presentation|slides?|deck)\b/.test(head)) {
    return 'ppt';
  }
  if (currentModule !== 'word' && /\b(word|doc|document|report|memo|summary)\b/.test(head)) {
    return 'word';
  }
  if (
    currentModule !== 'excel' &&
    /\b(excel|sheet|spreadsheet|table|workbook|bill|invoice)\b/.test(head)
  ) {
    return 'excel';
  }
  return null;
}

export async function routePromptToNewDocument(
  prompt: string,
  explicitModule?: AppModuleType,
  precomputedTitle?: string
): Promise<{ doc: SmartDocument; route: string }> {
  const targetModule = explicitModule ?? detectTargetModule(prompt);
  const title = precomputedTitle || extractTitleFromPrompt(prompt, targetModule);
  const doc = createDocumentByType(targetModule, title);
  await saveDocumentToDB(doc);
  return {
    doc,
    route: `/${targetModule}/${doc.id}`,
  };
}
