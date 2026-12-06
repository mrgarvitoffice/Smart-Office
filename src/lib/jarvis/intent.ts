import { createDocumentByType } from '@/lib/templates';
import { saveDocumentToDB } from '@/lib/storage/db';
import type { AppModuleType, SmartDocument } from '@/types/documents';

export function detectTargetModule(prompt: string): AppModuleType {
  const lower = prompt.toLowerCase();

  const pptScore = [
    'ppt',
    'powerpoint',
    'presentation',
    'slide',
    'slides',
    'deck',
    'pitch',
    'keynote',
  ].filter((kw) => new RegExp(`\\b${kw}\\b`, 'i').test(lower)).length;

  const excelScore = [
    'excel',
    'sheet',
    'spreadsheet',
    'budget',
    'tracker',
    'workbook',
    'xlsx',
    'csv',
    'expenses',
    'revenue',
    'pivot',
    'formula',
    'calculator',
    'ledger',
    'inventory',
    'invoice',
  ].filter((kw) => new RegExp(`\\b${kw}\\b`, 'i').test(lower)).length;

  const wordScore = [
    'word',
    'doc',
    'document',
    'editorial',
    'report',
    'essay',
    'proposal',
    'memo',
    'letter',
    'article',
    'policy',
    'contract',
    'brief',
    'newsletter',
    'magazine',
    'resume',
    'certificate',
    'flyer',
    'poster',
    'journal',
  ].filter((kw) => new RegExp(`\\b${kw}\\b`, 'i').test(lower)).length;

  const hasExplicitWordDoc = /\b(word|doc|document|editorial|essay|report|letter|article|memo|proposal|resume|newsletter|magazine|certificate|flyer|poster)\b/i.test(lower);
  const hasExplicitSheet = /\b(excel|sheet|spreadsheet|workbook|xlsx|csv|tracker|budget|calculator|ledger|formula)\b/i.test(lower);

  if (hasExplicitWordDoc && !hasExplicitSheet && pptScore === 0) return 'word';
  if (hasExplicitSheet && !hasExplicitWordDoc && pptScore === 0) return 'excel';

  if (wordScore > pptScore && wordScore > excelScore && wordScore > 0) return 'word';
  if (excelScore > pptScore && excelScore > wordScore && excelScore > 0) return 'excel';
  if (wordScore > 0 && wordScore === excelScore && hasExplicitWordDoc && !hasExplicitSheet) return 'word';
  if (excelScore > pptScore && excelScore >= wordScore && excelScore > 0) return 'excel';
  return 'ppt';
}

export function extractTitleFromPrompt(prompt: string, module: AppModuleType): string {
  const match =
    /(?:create|make|build|write|draft)\s+(?:a|an)?\s*(?:\d+[-\s]*slide\s+)?[^.?!\n]*?\b(?:ppt|powerpoint|presentation|deck|spreadsheet|budget|sheet|word doc|document|report|proposal)\s+(?:on|about|for)\s+["']?([^"'\n.!?]{3,50})["']?/i.exec(
      prompt
    ) ||
    /\b(?:on|about)\s+["']?([^"'\n.!?]{3,50})["']?/i.exec(prompt);

  if (match && match[1]) {
    const cleaned = match[1]
      .trim()
      .replace(/^(?:the|a|an|on|about|for)\s+/i, '')
      .replace(/\s+(?:for|with|using|in)\s+(?:clean|investors|executives|students|dark|light|midnight).*$/i, '')
      .replace(/\s+/g, ' ');
    if (cleaned.length >= 3) {
      return cleaned
        .split(' ')
        .map((w) => (w.length > 2 ? w[0].toUpperCase() + w.slice(1) : w))
        .join(' ');
    }
  }

  if (module === 'ppt') return 'AI Generated Presentation';
  if (module === 'excel') return 'AI Generated Workbook';
  return 'AI Generated Document';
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
  if (currentModule !== 'excel' && /\b(excel|sheet|spreadsheet|table|workbook)\b/.test(head)) {
    return 'excel';
  }
  return null;
}

export async function routePromptToNewDocument(
  prompt: string,
  explicitModule?: AppModuleType
): Promise<{ doc: SmartDocument; route: string }> {
  const targetModule = explicitModule ?? detectTargetModule(prompt);
  const title = extractTitleFromPrompt(prompt, targetModule);
  const doc = createDocumentByType(targetModule, title);
  await saveDocumentToDB(doc);
  return {
    doc,
    route: `/${targetModule}/${doc.id}`,
  };
}
