import type {
  DeckDocument,
  DocDocument,
  SelectionContext,
  SheetDocument,
  SmartDocument,
} from '@/types/documents';

export function buildCompactSnapshot(
  doc: SmartDocument,
  selection?: SelectionContext
): Record<string, unknown> {
  if (doc.type === 'ppt') {
    const deck = doc as DeckDocument;
    return {
      id: deck.id,
      type: 'ppt',
      title: deck.title,
      themeId: deck.themeId,
      aspectRatio: deck.aspectRatio,
      slideCount: deck.slides.length,
      selection: selection
        ? {
            activeSlideId: selection.activeSlideId,
            activeSlideIndex: selection.activeSlideIndex,
            selectedElementIds: selection.selectedElementIds,
          }
        : undefined,
      slides: deck.slides.map((s, idx) => ({
        index: idx + 1,
        id: s.id,
        layout: s.layout,
        transition: s.transition,
        speakerNotes: s.speakerNotes ? s.speakerNotes.slice(0, 120) : '',
        elements: s.elements.map((el) => {
          const base = {
            id: el.id,
            type: el.type,
            x: Math.round(el.x),
            y: Math.round(el.y),
            w: Math.round(el.width),
            h: Math.round(el.height),
          };
          if (el.type === 'text') {
            return {
              ...base,
              text: el.text.slice(0, 180),
              fontSize: el.fontSize,
              fontWeight: el.fontWeight,
              color: el.color,
            };
          }
          if (el.type === 'shape') {
            return { ...base, shapeType: el.shapeType, fill: el.fill, text: el.text };
          }
          if (el.type === 'image') {
            return { ...base, alt: el.alt, src: el.src.slice(0, 80) };
          }
          if (el.type === 'chart') {
            return { ...base, chartType: el.chartType, title: el.title, points: el.data.length };
          }
          return { ...base, rows: el.rows.length, cols: el.rows[0]?.length ?? 0 };
        }),
      })),
    };
  }

  if (doc.type === 'word') {
    const word = doc as DocDocument;
    return {
      id: word.id,
      type: 'word',
      title: word.title,
      pageLayout: word.pageLayout,
      selection: selection?.selectedText ? { selectedText: selection.selectedText } : undefined,
      content: word.content,
    };
  }

  const sheetDoc = doc as SheetDocument;
  return {
    id: sheetDoc.id,
    type: 'excel',
    title: sheetDoc.title,
    activeSheetId: sheetDoc.activeSheetId,
    selection: selection
      ? {
          activeSheetId: selection.activeSheetId,
          selectedRange: selection.selectedRange,
        }
      : undefined,
    sheets: sheetDoc.sheets.map((tab) => {
      const entries = Object.entries(tab.cells).slice(0, 160);
      const compactCells: Record<string, string> = {};
      for (const [ref, cell] of entries) {
        compactCells[ref] = cell.raw;
      }
      return {
        id: tab.id,
        name: tab.name,
        cellCount: Object.keys(tab.cells).length,
        cells: compactCells,
        charts: tab.charts,
      };
    }),
  };
}
