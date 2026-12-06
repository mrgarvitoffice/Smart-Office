import { evaluateWorkbook } from '@/lib/excel/formula-engine';
import { checkContrastRatio } from '@/lib/jarvis/safety';
import { getSlideDimensions } from '@/lib/slide-layouts';
import { getDeckTheme } from '@/lib/themes';
import type {
  DeckDocument,
  DocDocument,
  SheetDocument,
  SmartDocument,
} from '@/types/documents';

export interface ValidationIssue {
  severity: 'warning' | 'error';
  location: string;
  message: string;
}

export function validateDocument(doc: SmartDocument): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (doc.type === 'ppt') {
    const deck = doc as DeckDocument;
    const { width: slideW, height: slideH } = getSlideDimensions(deck.aspectRatio);
    const theme = getDeckTheme(deck.themeId);
    deck.slides.forEach((slide, idx) => {
      const label = `Slide ${idx + 1}`;
      if (slide.elements.length === 0) {
        issues.push({ severity: 'warning', location: label, message: 'Slide is empty.' });
      }
      for (const el of slide.elements) {
        if (el.x < 0 || el.y < 0 || el.x + el.width > slideW || el.y + el.height > slideH) {
          issues.push({
            severity: 'warning',
            location: label,
            message: `A ${el.type} element extends outside canvas bounds.`,
          });
        }
        if (el.type === 'text' && /click to add/i.test(el.text)) {
          issues.push({
            severity: 'warning',
            location: label,
            message: 'Contains unedited placeholder text.',
          });
        }
        if (el.type === 'text' && el.color) {
          const slideBg = el.backgroundColor || slide.background?.color || theme.bg;
          const ratio = checkContrastRatio(el.color, slideBg);
          if (ratio < 3.0) {
            issues.push({
              severity: 'warning',
              location: label,
              message: `Low text readability contrast (${ratio}:1) against background.`,
            });
          }
        }
      }
    });
    return issues;
  }

  if (doc.type === 'word') {
    const word = doc as DocDocument;
    const nodes = (word.content?.content as Record<string, unknown>[]) || [];
    if (nodes.length === 0) {
      issues.push({ severity: 'warning', location: 'Document', message: 'Document has no content.' });
    }
    return issues;
  }

  const sheetDoc = doc as SheetDocument;
  const evaluated = evaluateWorkbook(sheetDoc);
  for (const tab of sheetDoc.sheets) {
    const evalMap = evaluated[tab.id] || {};
    for (const [ref, val] of Object.entries(evalMap)) {
      if (typeof val === 'string' && val.startsWith('#')) {
        issues.push({
          severity: 'error',
          location: `${tab.name}!${ref}`,
          message: `Formula evaluation error: ${val}`,
        });
      }
    }
  }
  return issues;
}
