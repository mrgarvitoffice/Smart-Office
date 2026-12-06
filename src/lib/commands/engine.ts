import { parseCellRef, parseRange, toCellRef } from '@/lib/cell-utils';
import { createId } from '@/lib/id';
import { buildElementsForLayout } from '@/lib/slide-layouts';
import { getDeckTheme } from '@/lib/themes';
import type { DeckCommand, DocCommand, OfficeCommand, SheetCommand } from '@/types/commands';
import type {
  DeckDocument,
  DocDocument,
  SheetDocument,
  SheetTab,
  Slide,
  SlideElement,
  SmartDocument,
} from '@/types/documents';

export interface CommandApplyResult {
  document: SmartDocument;
  affectedIds: string[];
  createdSlideId?: string;
  createdElementId?: string;
  activeSheetId?: string;
}

function getNextZIndex(elements: SlideElement[]): number {
  if (elements.length === 0) return 1;
  return Math.max(...elements.map((e) => e.zIndex ?? 0)) + 1;
}

function recolorElementForTheme(
  el: SlideElement,
  oldTheme: ReturnType<typeof getDeckTheme>,
  newTheme: ReturnType<typeof getDeckTheme>
): SlideElement {
  if (el.type === 'text') {
    const isTitleLike = el.fontSize >= 28 || el.color.toLowerCase() === oldTheme.titleColor.toLowerCase();
    const isMuted = el.color.toLowerCase() === oldTheme.mutedColor.toLowerCase();
    return {
      ...el,
      fontFamily: isTitleLike ? newTheme.fontTitle : newTheme.fontBody,
      color: isTitleLike
        ? newTheme.titleColor
        : isMuted
          ? newTheme.mutedColor
          : newTheme.bodyColor,
    };
  }
  if (el.type === 'shape') {
    const wasAccent = el.fill.toLowerCase() === oldTheme.accentColor.toLowerCase();
    const wasSurface = el.fill.toLowerCase() === oldTheme.surface.toLowerCase();
    const wasBorder = el.fill.toLowerCase() === oldTheme.borderColor.toLowerCase();
    return {
      ...el,
      fill: wasAccent
        ? newTheme.accentColor
        : wasSurface
          ? newTheme.surface
          : wasBorder
            ? newTheme.borderColor
            : el.fill,
      stroke:
        el.stroke.toLowerCase() === oldTheme.borderColor.toLowerCase()
          ? newTheme.borderColor
          : el.stroke,
      textColor: wasAccent
        ? newTheme.accentColor.toLowerCase() === '#ffffff'
          ? '#09090B'
          : '#FFFFFF'
        : el.textColor
          ? newTheme.titleColor
          : el.textColor,
    };
  }
  if (el.type === 'chart') {
    return {
      ...el,
      colors: newTheme.chartPalette,
      backgroundColor: newTheme.surface,
      textColor: newTheme.titleColor,
    };
  }
  if (el.type === 'table') {
    return {
      ...el,
      headerBg: newTheme.accentColor,
      headerColor: '#FFFFFF',
      cellBg: newTheme.bg,
      altRowBg: newTheme.surface,
      textColor: newTheme.bodyColor,
      borderColor: newTheme.borderColor,
    };
  }
  return el;
}

function applyDeckCommand(doc: DeckDocument, cmd: DeckCommand): CommandApplyResult {
  const theme = getDeckTheme(doc.themeId);
  const now = Date.now();

  switch (cmd.type) {
    case 'deck.rename': {
      return {
        document: { ...doc, title: cmd.payload.title.trim() || 'Untitled Presentation', updatedAt: now },
        affectedIds: [doc.id],
      };
    }

    case 'deck.createSlide': {
      const slideId = cmd.payload.slideId || createId('slide');
      const layout = cmd.payload.layout || 'title-content';
      const elements = buildElementsForLayout(
        layout,
        theme,
        cmd.payload.title,
        cmd.payload.subtitle,
        {
          leftColumn: cmd.payload.leftColumn,
          rightColumn: cmd.payload.rightColumn,
          cards: cmd.payload.cards,
          tableRows: cmd.payload.tableRows,
          imageSrc: cmd.payload.imageSrc,
          imageAlt: cmd.payload.imageAlt,
          chartTitle: cmd.payload.chartTitle,
          chartType: cmd.payload.chartType,
          chartData: cmd.payload.chartData,
        }
      );
      const newSlide: Slide = {
        id: slideId,
        layout,
        background: cmd.payload.background,
        transition: cmd.payload.transition || 'fade',
        speakerNotes: cmd.payload.speakerNotes || '',
        elements,
      };
      const slides = [...doc.slides];
      const insertAt =
        typeof cmd.payload.index === 'number'
          ? Math.max(0, Math.min(cmd.payload.index, slides.length))
          : slides.length;
      slides.splice(insertAt, 0, newSlide);
      return {
        document: { ...doc, slides, updatedAt: now },
        affectedIds: [slideId, ...elements.map((e) => e.id)],
        createdSlideId: slideId,
      };
    }

    case 'deck.deleteSlide': {
      if (doc.slides.length <= 1) {
        return { document: doc, affectedIds: [] };
      }
      const slides = doc.slides.filter((s) => s.id !== cmd.payload.slideId);
      return {
        document: { ...doc, slides, updatedAt: now },
        affectedIds: [cmd.payload.slideId],
      };
    }

    case 'deck.duplicateSlide': {
      const idx = doc.slides.findIndex((s) => s.id === cmd.payload.slideId);
      if (idx === -1) return { document: doc, affectedIds: [] };
      const source = doc.slides[idx];
      const newSlideId = cmd.payload.newSlideId || createId('slide');
      const cloned: Slide = {
        ...structuredClone(source),
        id: newSlideId,
        elements: source.elements.map((el) => ({ ...structuredClone(el), id: createId('el') })),
      };
      const slides = [...doc.slides];
      slides.splice(idx + 1, 0, cloned);
      return {
        document: { ...doc, slides, updatedAt: now },
        affectedIds: [newSlideId],
        createdSlideId: newSlideId,
      };
    }

    case 'deck.setSlideLayout': {
      const slides = doc.slides.map((slide) => {
        if (slide.id !== cmd.payload.slideId) return slide;
        const textEls = slide.elements.filter(
          (e): e is Extract<SlideElement, { type: 'text' }> => e.type === 'text'
        );
        const existingTitle = textEls[0]?.text;
        const existingBody =
          textEls
            .slice(1)
            .map((t) => t.text)
            .filter(Boolean)
            .join('\n') || undefined;
        const elements = buildElementsForLayout(
          cmd.payload.layout,
          theme,
          existingTitle,
          existingBody
        );
        return { ...slide, layout: cmd.payload.layout, elements };
      });
      return {
        document: { ...doc, slides, updatedAt: now },
        affectedIds: [cmd.payload.slideId],
      };
    }

    case 'deck.setSlideBackground': {
      const slides = doc.slides.map((slide) =>
        slide.id === cmd.payload.slideId ? { ...slide, background: cmd.payload.background } : slide
      );
      return {
        document: { ...doc, slides, updatedAt: now },
        affectedIds: [cmd.payload.slideId],
      };
    }

    case 'deck.setSlideTransition': {
      const slides = doc.slides.map((slide) =>
        slide.id === cmd.payload.slideId ? { ...slide, transition: cmd.payload.transition } : slide
      );
      return {
        document: { ...doc, slides, updatedAt: now },
        affectedIds: [cmd.payload.slideId],
      };
    }

    case 'deck.addTextBox': {
      const elementId = cmd.payload.elementId || createId('el');
      const slides = doc.slides.map((slide) => {
        if (slide.id !== cmd.payload.slideId) return slide;
        const el: SlideElement = {
          id: elementId,
          type: 'text',
          x: cmd.payload.x,
          y: cmd.payload.y,
          width: cmd.payload.width,
          height: cmd.payload.height,
          text: cmd.payload.text,
          fontSize: cmd.payload.fontSize ?? 20,
          fontFamily: cmd.payload.fontFamily ?? theme.fontBody,
          fontWeight: cmd.payload.fontWeight ?? 'normal',
          fontStyle: cmd.payload.fontStyle ?? 'normal',
          textDecoration: cmd.payload.textDecoration ?? 'none',
          color: cmd.payload.color ?? theme.bodyColor,
          align: cmd.payload.align ?? 'left',
          verticalAlign: cmd.payload.verticalAlign ?? 'top',
          backgroundColor: cmd.payload.backgroundColor,
          padding: cmd.payload.padding ?? 8,
          bulletList: cmd.payload.bulletList,
          lineHeight: 1.4,
          zIndex: getNextZIndex(slide.elements),
        };
        return { ...slide, elements: [...slide.elements, el] };
      });
      return {
        document: { ...doc, slides, updatedAt: now },
        affectedIds: [cmd.payload.slideId, elementId],
        createdElementId: elementId,
      };
    }

    case 'deck.addShape': {
      const elementId = cmd.payload.elementId || createId('el');
      const slides = doc.slides.map((slide) => {
        if (slide.id !== cmd.payload.slideId) return slide;
        const el: SlideElement = {
          id: elementId,
          type: 'shape',
          shapeType: cmd.payload.shapeType,
          x: cmd.payload.x,
          y: cmd.payload.y,
          width: cmd.payload.width,
          height: cmd.payload.height,
          fill: cmd.payload.fill ?? theme.accentColor,
          stroke: cmd.payload.stroke ?? theme.borderColor,
          strokeWidth: cmd.payload.strokeWidth ?? 0,
          cornerRadius: cmd.payload.cornerRadius ?? 10,
          text: cmd.payload.text,
          textColor: cmd.payload.textColor ?? '#FFFFFF',
          fontSize: cmd.payload.fontSize ?? 16,
          zIndex: getNextZIndex(slide.elements),
        };
        return { ...slide, elements: [...slide.elements, el] };
      });
      return {
        document: { ...doc, slides, updatedAt: now },
        affectedIds: [cmd.payload.slideId, elementId],
        createdElementId: elementId,
      };
    }

    case 'deck.addImage': {
      const elementId = cmd.payload.elementId || createId('el');
      const slides = doc.slides.map((slide) => {
        if (slide.id !== cmd.payload.slideId) return slide;
        const el: SlideElement = {
          id: elementId,
          type: 'image',
          src: cmd.payload.src,
          alt: cmd.payload.alt || 'Slide visual',
          x: cmd.payload.x,
          y: cmd.payload.y,
          width: cmd.payload.width,
          height: cmd.payload.height,
          fit: cmd.payload.fit ?? 'cover',
          cornerRadius: cmd.payload.cornerRadius ?? 10,
          zIndex: getNextZIndex(slide.elements),
        };
        return { ...slide, elements: [...slide.elements, el] };
      });
      return {
        document: { ...doc, slides, updatedAt: now },
        affectedIds: [cmd.payload.slideId, elementId],
        createdElementId: elementId,
      };
    }

    case 'deck.addChart': {
      const elementId = cmd.payload.elementId || createId('el');
      const slides = doc.slides.map((slide) => {
        if (slide.id !== cmd.payload.slideId) return slide;
        const el: SlideElement = {
          id: elementId,
          type: 'chart',
          chartType: cmd.payload.chartType,
          title: cmd.payload.title,
          data: cmd.payload.data,
          seriesNames: cmd.payload.seriesNames,
          colors: cmd.payload.colors ?? theme.chartPalette,
          showLegend: cmd.payload.showLegend ?? true,
          backgroundColor: theme.surface,
          textColor: theme.titleColor,
          x: cmd.payload.x,
          y: cmd.payload.y,
          width: cmd.payload.width,
          height: cmd.payload.height,
          zIndex: getNextZIndex(slide.elements),
        };
        return { ...slide, elements: [...slide.elements, el] };
      });
      return {
        document: { ...doc, slides, updatedAt: now },
        affectedIds: [cmd.payload.slideId, elementId],
        createdElementId: elementId,
      };
    }

    case 'deck.addTable': {
      const elementId = cmd.payload.elementId || createId('el');
      const slides = doc.slides.map((slide) => {
        if (slide.id !== cmd.payload.slideId) return slide;
        const el: SlideElement = {
          id: elementId,
          type: 'table',
          rows: cmd.payload.rows,
          headerRow: cmd.payload.headerRow ?? true,
          headerBg: theme.accentColor,
          headerColor: '#FFFFFF',
          cellBg: theme.bg,
          altRowBg: theme.surface,
          textColor: theme.bodyColor,
          borderColor: theme.borderColor,
          fontSize: cmd.payload.fontSize ?? 14,
          x: cmd.payload.x,
          y: cmd.payload.y,
          width: cmd.payload.width,
          height: cmd.payload.height,
          zIndex: getNextZIndex(slide.elements),
        };
        return { ...slide, elements: [...slide.elements, el] };
      });
      return {
        document: { ...doc, slides, updatedAt: now },
        affectedIds: [cmd.payload.slideId, elementId],
        createdElementId: elementId,
      };
    }

    case 'deck.updateElement': {
      const slides = doc.slides.map((slide) => {
        if (slide.id !== cmd.payload.slideId) return slide;
        return {
          ...slide,
          elements: slide.elements.map((el) =>
            el.id === cmd.payload.elementId
              ? ({ ...el, ...cmd.payload.patch } as SlideElement)
              : el
          ),
        };
      });
      return {
        document: { ...doc, slides, updatedAt: now },
        affectedIds: [cmd.payload.slideId, cmd.payload.elementId],
      };
    }

    case 'deck.deleteElement': {
      const slides = doc.slides.map((slide) => {
        if (slide.id !== cmd.payload.slideId) return slide;
        return {
          ...slide,
          elements: slide.elements.filter((el) => el.id !== cmd.payload.elementId),
        };
      });
      return {
        document: { ...doc, slides, updatedAt: now },
        affectedIds: [cmd.payload.slideId, cmd.payload.elementId],
      };
    }

    case 'deck.reorderElement': {
      const slides = doc.slides.map((slide) => {
        if (slide.id !== cmd.payload.slideId) return slide;
        const sorted = [...slide.elements].sort((a, b) => (a.zIndex ?? 0) - (b.zIndex ?? 0));
        const idx = sorted.findIndex((e) => e.id === cmd.payload.elementId);
        if (idx === -1) return slide;
        const [item] = sorted.splice(idx, 1);
        if (cmd.payload.direction === 'front') sorted.push(item);
        else if (cmd.payload.direction === 'back') sorted.unshift(item);
        else if (cmd.payload.direction === 'forward') sorted.splice(Math.min(sorted.length, idx + 1), 0, item);
        else sorted.splice(Math.max(0, idx - 1), 0, item);
        return {
          ...slide,
          elements: sorted.map((el, i) => ({ ...el, zIndex: i + 1 })),
        };
      });
      return {
        document: { ...doc, slides, updatedAt: now },
        affectedIds: [cmd.payload.slideId, cmd.payload.elementId],
      };
    }

    case 'deck.reorderSlides': {
      const slides = [...doc.slides];
      const { fromIndex, toIndex } = cmd.payload;
      if (
        fromIndex < 0 ||
        fromIndex >= slides.length ||
        toIndex < 0 ||
        toIndex >= slides.length
      ) {
        return { document: doc, affectedIds: [] };
      }
      const [moved] = slides.splice(fromIndex, 1);
      slides.splice(toIndex, 0, moved);
      return {
        document: { ...doc, slides, updatedAt: now },
        affectedIds: [moved.id],
      };
    }

    case 'deck.applyTheme': {
      const oldTheme = getDeckTheme(doc.themeId);
      const newTheme = getDeckTheme(cmd.payload.themeId);
      const recolor = cmd.payload.recolorExisting ?? true;
      const slides = recolor
        ? doc.slides.map((slide) => ({
            ...slide,
            background: undefined,
            elements: slide.elements.map((el) => recolorElementForTheme(el, oldTheme, newTheme)),
          }))
        : doc.slides;
      return {
        document: { ...doc, themeId: newTheme.id, slides, updatedAt: now },
        affectedIds: slides.map((s) => s.id),
      };
    }

    case 'deck.setSpeakerNotes': {
      const slides = doc.slides.map((slide) =>
        slide.id === cmd.payload.slideId ? { ...slide, speakerNotes: cmd.payload.notes } : slide
      );
      return {
        document: { ...doc, slides, updatedAt: now },
        affectedIds: [cmd.payload.slideId],
      };
    }

    case 'deck.toggleHideSlide': {
      const slides = doc.slides.map((slide) =>
        slide.id === cmd.payload.slideId ? { ...slide, hidden: !slide.hidden } : slide
      );
      return {
        document: { ...doc, slides, updatedAt: now },
        affectedIds: [cmd.payload.slideId],
      };
    }

    case 'deck.setAspectRatio':
      return {
        document: { ...doc, aspectRatio: cmd.payload.aspectRatio, updatedAt: now },
        affectedIds: [doc.id],
      };

    case 'deck.replaceSlides': {
      const targetTheme = cmd.payload.themeId ? getDeckTheme(cmd.payload.themeId) : theme;
      const newSlides: Slide[] = cmd.payload.slides.map((s) => {
        const slideId = createId('slide');
        const layout = s.layout || 'title-content';
        const elements = buildElementsForLayout(layout, targetTheme, s.title, s.subtitle, {
          leftColumn: s.leftColumn,
          rightColumn: s.rightColumn,
          cards: s.cards,
          tableRows: s.tableRows,
          imageSrc: s.imageSrc,
          imageAlt: s.imageAlt,
          chartTitle: s.chartTitle,
          chartType: s.chartType,
          chartData: s.chartData,
        });
        return {
          id: slideId,
          layout,
          transition: s.transition || 'fade',
          speakerNotes: s.speakerNotes || '',
          elements,
        };
      });
      if (newSlides.length === 0) return { document: doc, affectedIds: [] };
      return {
        document: {
          ...doc,
          title: cmd.payload.title?.trim() || doc.title,
          themeId: targetTheme.id,
          slides: newSlides,
          updatedAt: now,
        },
        affectedIds: newSlides.map((s) => s.id),
        createdSlideId: newSlides[0].id,
      };
    }
  }
}

function extractPlainTextFromTipTap(node: Record<string, unknown>): string {
  if (typeof node.text === 'string') return node.text;
  if (Array.isArray(node.content)) {
    return (node.content as Record<string, unknown>[])
      .map(extractPlainTextFromTipTap)
      .filter(Boolean)
      .join(node.type === 'doc' ? '\n' : ' ');
  }
  return '';
}

function appendTipTapNode(
  doc: DocDocument,
  newNode: Record<string, unknown>
): Record<string, unknown> {
  const rawExisting = (doc.content && Array.isArray(doc.content.content)
    ? doc.content.content
    : []) as Record<string, unknown>[];
  // Remove the default blank-doc starter placeholder when real content is appended
  const existing = rawExisting.filter((node) => {
    const txt = extractPlainTextFromTipTap(node).trim();
    return (
      txt !== 'Start typing here or ask Jarvis to draft, format, or summarize.' &&
      txt !== 'Start typing here or ask Office AI to draft, format, or summarize.' &&
      !(rawExisting.length <= 2 && node.type === 'heading' && txt === 'Untitled Document')
    );
  });
  return {
    type: 'doc',
    content: [...existing, newNode],
  };
}

function replaceTextInNode(
  node: Record<string, unknown>,
  search: string,
  replace: string,
  replaceAll: boolean,
  state: { replaced: boolean }
): Record<string, unknown> {
  if (typeof node.text === 'string') {
    if (!replaceAll && state.replaced) return node;
    if (node.text.includes(search)) {
      const nextText = replaceAll
        ? node.text.split(search).join(replace)
        : node.text.replace(search, replace);
      state.replaced = true;
      return { ...node, text: nextText };
    }
    return node;
  }
  if (Array.isArray(node.content)) {
    return {
      ...node,
      content: (node.content as Record<string, unknown>[]).map((child) =>
        replaceTextInNode(child, search, replace, replaceAll, state)
      ),
    };
  }
  return node;
}

function applyDocCommand(doc: DocDocument, cmd: DocCommand): CommandApplyResult {
  const now = Date.now();

  switch (cmd.type) {
    case 'doc.rename':
      return {
        document: { ...doc, title: cmd.payload.title.trim() || 'Untitled Document', updatedAt: now },
        affectedIds: [doc.id],
      };

    case 'doc.setContent': {
      const preview =
        cmd.payload.plainTextPreview ?? extractPlainTextFromTipTap(cmd.payload.content).slice(0, 260);
      return {
        document: {
          ...doc,
          content: cmd.payload.content,
          plainTextPreview: preview,
          updatedAt: now,
        },
        affectedIds: [doc.id],
      };
    }

    case 'doc.insertHeading': {
      const marks: Record<string, unknown>[] = [];
      if (cmd.payload.color || cmd.payload.fontFamily) {
        marks.push({
          type: 'textStyle',
          attrs: {
            ...(cmd.payload.color ? { color: cmd.payload.color } : {}),
            ...(cmd.payload.fontFamily ? { fontFamily: cmd.payload.fontFamily } : {}),
          },
        });
      }
      const node = {
        type: 'heading',
        attrs: {
          level: cmd.payload.level,
          ...(cmd.payload.align ? { textAlign: cmd.payload.align } : {}),
        },
        content: [
          {
            type: 'text',
            text: cmd.payload.text,
            ...(marks.length ? { marks } : {}),
          },
        ],
      };
      const nextContent = appendTipTapNode(doc, node);
      return {
        document: {
          ...doc,
          content: nextContent,
          plainTextPreview: extractPlainTextFromTipTap(nextContent).slice(0, 260),
          updatedAt: now,
        },
        affectedIds: [doc.id],
      };
    }

    case 'doc.insertParagraph': {
      const marks: Record<string, unknown>[] = [];
      if (cmd.payload.bold) marks.push({ type: 'bold' });
      if (cmd.payload.italic) marks.push({ type: 'italic' });
      if (cmd.payload.color || cmd.payload.fontSize || cmd.payload.fontFamily) {
        marks.push({
          type: 'textStyle',
          attrs: {
            ...(cmd.payload.color ? { color: cmd.payload.color } : {}),
            ...(cmd.payload.fontSize ? { fontSize: cmd.payload.fontSize } : {}),
            ...(cmd.payload.fontFamily ? { fontFamily: cmd.payload.fontFamily } : {}),
          },
        });
      }
      const node = {
        type: 'paragraph',
        attrs: cmd.payload.align ? { textAlign: cmd.payload.align } : undefined,
        content: cmd.payload.text
          ? [{ type: 'text', text: cmd.payload.text, ...(marks.length ? { marks } : {}) }]
          : [],
      };
      const nextContent = appendTipTapNode(doc, node);
      return {
        document: {
          ...doc,
          content: nextContent,
          plainTextPreview: extractPlainTextFromTipTap(nextContent).slice(0, 260),
          updatedAt: now,
        },
        affectedIds: [doc.id],
      };
    }

    case 'doc.insertCallout': {
      const node = {
        type: 'blockquote',
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: cmd.payload.text,
                ...(cmd.payload.italic ? { marks: [{ type: 'italic' }] } : {}),
              },
            ],
          },
        ],
      };
      const nextContent = appendTipTapNode(doc, node);
      return {
        document: {
          ...doc,
          content: nextContent,
          plainTextPreview: extractPlainTextFromTipTap(nextContent).slice(0, 260),
          updatedAt: now,
        },
        affectedIds: [doc.id],
      };
    }

    case 'doc.insertDivider': {
      const nextContent = appendTipTapNode(doc, { type: 'horizontalRule' });
      return {
        document: {
          ...doc,
          content: nextContent,
          updatedAt: now,
        },
        affectedIds: [doc.id],
      };
    }

    case 'doc.insertList': {
      const listType = cmd.payload.ordered ? 'orderedList' : 'bulletList';
      const node = {
        type: listType,
        content: cmd.payload.items.map((item) => ({
          type: 'listItem',
          content: [{ type: 'paragraph', content: [{ type: 'text', text: item }] }],
        })),
      };
      const nextContent = appendTipTapNode(doc, node);
      return {
        document: {
          ...doc,
          content: nextContent,
          plainTextPreview: extractPlainTextFromTipTap(nextContent).slice(0, 260),
          updatedAt: now,
        },
        affectedIds: [doc.id],
      };
    }

    case 'doc.insertTable': {
      const rawRows = Array.isArray(cmd.payload.rows) && cmd.payload.rows.length > 0
        ? cmd.payload.rows
        : [['Column 1', 'Column 2']];
      const maxCols = Math.max(1, ...rawRows.map((r) => r.length));
      const normalizedRows = rawRows.map((r) =>
        Array.from({ length: maxCols }, (_, i) => String(r[i] ?? ''))
      );
      const node = {
        type: 'table',
        content: normalizedRows.map((row, rowIdx) => ({
          type: 'tableRow',
          content: row.map((cell) => ({
            type: rowIdx === 0 && (cmd.payload.headerRow ?? true) ? 'tableHeader' : 'tableCell',
            attrs: { colspan: 1, rowspan: 1 },
            content: [{ type: 'paragraph', content: cell ? [{ type: 'text', text: cell }] : [] }],
          })),
        })),
      };
      const nextContent = appendTipTapNode(doc, node);
      return {
        document: {
          ...doc,
          content: nextContent,
          plainTextPreview: extractPlainTextFromTipTap(nextContent).slice(0, 260),
          updatedAt: now,
        },
        affectedIds: [doc.id],
      };
    }

    case 'doc.insertImage': {
      const node = {
        type: 'image',
        attrs: { src: cmd.payload.src, alt: cmd.payload.alt || '' },
      };
      const nextContent = appendTipTapNode(doc, node);
      return {
        document: { ...doc, content: nextContent, updatedAt: now },
        affectedIds: [doc.id],
      };
    }

    case 'doc.replaceText': {
      const state = { replaced: false };
      const nextContent = replaceTextInNode(
        doc.content,
        cmd.payload.search,
        cmd.payload.replace,
        cmd.payload.replaceAll ?? true,
        state
      );
      return {
        document: {
          ...doc,
          content: nextContent,
          plainTextPreview: extractPlainTextFromTipTap(nextContent).slice(0, 260),
          updatedAt: now,
        },
        affectedIds: [doc.id],
      };
    }

    case 'doc.applyStyle': {
      // Applied through TipTap or paragraph-level styling fallback
      const existing = (doc.content && Array.isArray(doc.content.content)
        ? doc.content.content
        : []) as Record<string, unknown>[];
      const nextNodes = existing.map((node) => {
        const text = extractPlainTextFromTipTap(node);
        if (cmd.payload.targetText && !text.includes(cmd.payload.targetText)) return node;
        return {
          ...node,
          attrs: {
            ...(node.attrs as Record<string, unknown> | undefined),
            ...(cmd.payload.align ? { textAlign: cmd.payload.align } : {}),
          },
        };
      });
      return {
        document: {
          ...doc,
          content: { type: 'doc', content: nextNodes },
          updatedAt: now,
        },
        affectedIds: [doc.id],
      };
    }

    case 'doc.setPageLayout':
      return {
        document: {
          ...doc,
          pageLayout: {
            ...doc.pageLayout,
            ...cmd.payload,
            margins: {
              ...doc.pageLayout.margins,
              ...(cmd.payload.margins || {}),
            },
          },
          updatedAt: now,
        },
        affectedIds: [doc.id],
      };

    case 'doc.addComment': {
      const commentId = createId('cmt');
      const existing = doc.comments || [];
      return {
        document: {
          ...doc,
          comments: [
            ...existing,
            {
              id: commentId,
              quote: cmd.payload.quote || 'Document note',
              text: cmd.payload.text,
              author: cmd.payload.author || 'You',
              createdAt: now,
            },
          ],
          updatedAt: now,
        },
        affectedIds: [commentId],
      };
    }

    case 'doc.resolveComment':
      return {
        document: {
          ...doc,
          comments: (doc.comments || []).map((c) =>
            c.id === cmd.payload.commentId ? { ...c, resolved: !c.resolved } : c
          ),
          updatedAt: now,
        },
        affectedIds: [cmd.payload.commentId],
      };

    case 'doc.deleteComment':
      return {
        document: {
          ...doc,
          comments: (doc.comments || []).filter((c) => c.id !== cmd.payload.commentId),
          updatedAt: now,
        },
        affectedIds: [cmd.payload.commentId],
      };

    case 'doc.toggleTrackChanges':
      return {
        document: {
          ...doc,
          trackChanges:
            cmd.payload?.enabled !== undefined ? cmd.payload.enabled : !doc.trackChanges,
          updatedAt: now,
        },
        affectedIds: [doc.id],
      };
  }
}

function updateActiveSheet(
  doc: SheetDocument,
  targetSheetId: string | undefined,
  updater: (sheet: SheetTab) => SheetTab
): SheetDocument {
  const id = targetSheetId || doc.activeSheetId;
  return {
    ...doc,
    updatedAt: Date.now(),
    sheets: doc.sheets.map((s) => (s.id === id ? updater(s) : s)),
  };
}

function applySheetCommand(doc: SheetDocument, cmd: SheetCommand): CommandApplyResult {
  const now = Date.now();

  switch (cmd.type) {
    case 'sheet.rename':
      return {
        document: { ...doc, title: cmd.payload.title.trim() || 'Untitled Workbook', updatedAt: now },
        affectedIds: [doc.id],
      };

    case 'sheet.setCell': {
      const ref = cmd.payload.cell.toUpperCase();
      const next = updateActiveSheet(doc, cmd.payload.sheetId, (sheet) => {
        const prev = sheet.cells[ref];
        const nextCells = { ...sheet.cells };
        if (!cmd.payload.raw && !cmd.payload.format && !prev?.format) {
          delete nextCells[ref];
        } else {
          nextCells[ref] = {
            raw: cmd.payload.raw,
            format: cmd.payload.format ? { ...prev?.format, ...cmd.payload.format } : prev?.format,
          };
        }
        return { ...sheet, cells: nextCells };
      });
      return { document: next, affectedIds: [ref] };
    }

    case 'sheet.setRange': {
      const start = parseCellRef(cmd.payload.startCell);
      if (!start) return { document: doc, affectedIds: [] };
      const touched: string[] = [];
      const next = updateActiveSheet(doc, cmd.payload.sheetId, (sheet) => {
        const nextCells = { ...sheet.cells };
        cmd.payload.values.forEach((rowVals, rOffset) => {
          rowVals.forEach((val, cOffset) => {
            const ref = toCellRef(start.row + rOffset, start.col + cOffset);
            touched.push(ref);
            const prev = nextCells[ref];
            nextCells[ref] = {
              raw: String(val ?? ''),
              format: cmd.payload.format ? { ...prev?.format, ...cmd.payload.format } : prev?.format,
            };
          });
        });
        return { ...sheet, cells: nextCells };
      });
      return { document: next, affectedIds: touched };
    }

    case 'sheet.setFormula': {
      const ref = cmd.payload.cell.toUpperCase();
      const formula = cmd.payload.formula.startsWith('=')
        ? cmd.payload.formula
        : `=${cmd.payload.formula}`;
      const next = updateActiveSheet(doc, cmd.payload.sheetId, (sheet) => ({
        ...sheet,
        cells: {
          ...sheet.cells,
          [ref]: { ...sheet.cells[ref], raw: formula },
        },
      }));
      return { document: next, affectedIds: [ref] };
    }

    case 'sheet.formatRange': {
      const bounds = parseRange(cmd.payload.range);
      if (!bounds) return { document: doc, affectedIds: [] };
      const touched: string[] = [];
      const next = updateActiveSheet(doc, cmd.payload.sheetId, (sheet) => {
        const nextCells = { ...sheet.cells };
        for (let r = bounds.startRow; r <= bounds.endRow; r++) {
          for (let c = bounds.startCol; c <= bounds.endCol; c++) {
            const ref = toCellRef(r, c);
            touched.push(ref);
            const prev = nextCells[ref] ?? { raw: '' };
            nextCells[ref] = {
              ...prev,
              format: { ...prev.format, ...cmd.payload.format },
            };
          }
        }
        return { ...sheet, cells: nextCells };
      });
      return { document: next, affectedIds: touched };
    }

    case 'sheet.addSheet': {
      const sheetId = cmd.payload.sheetId || createId('sheet');
      const newTab: SheetTab = {
        id: sheetId,
        name: cmd.payload.name || `Sheet${doc.sheets.length + 1}`,
        cells: {},
        colWidths: {},
        rowHeights: {},
        charts: [],
        conditionalRules: [],
      };
      return {
        document: {
          ...doc,
          activeSheetId: sheetId,
          sheets: [...doc.sheets, newTab],
          updatedAt: now,
        },
        affectedIds: [sheetId],
        activeSheetId: sheetId,
      };
    }

    case 'sheet.renameSheet':
      return {
        document: {
          ...doc,
          updatedAt: now,
          sheets: doc.sheets.map((s) =>
            s.id === cmd.payload.sheetId ? { ...s, name: cmd.payload.name } : s
          ),
        },
        affectedIds: [cmd.payload.sheetId],
      };

    case 'sheet.deleteSheet': {
      if (doc.sheets.length <= 1) return { document: doc, affectedIds: [] };
      const sheets = doc.sheets.filter((s) => s.id !== cmd.payload.sheetId);
      const activeSheetId =
        doc.activeSheetId === cmd.payload.sheetId ? sheets[0].id : doc.activeSheetId;
      return {
        document: { ...doc, sheets, activeSheetId, updatedAt: now },
        affectedIds: [cmd.payload.sheetId],
        activeSheetId,
      };
    }

    case 'sheet.setActiveSheet':
      return {
        document: { ...doc, activeSheetId: cmd.payload.sheetId, updatedAt: now },
        affectedIds: [cmd.payload.sheetId],
        activeSheetId: cmd.payload.sheetId,
      };

    case 'sheet.insertChart': {
      const chartId = cmd.payload.chartId || createId('chart');
      const next = updateActiveSheet(doc, cmd.payload.sheetId, (sheet) => ({
        ...sheet,
        charts: [
          ...sheet.charts,
          {
            id: chartId,
            type: cmd.payload.chartType,
            title: cmd.payload.title,
            dataRange: cmd.payload.dataRange,
            x: cmd.payload.x ?? 420,
            y: cmd.payload.y ?? 60,
            width: cmd.payload.width ?? 420,
            height: cmd.payload.height ?? 280,
          },
        ],
      }));
      return { document: next, affectedIds: [chartId] };
    }

    case 'sheet.deleteChart': {
      const next = updateActiveSheet(doc, cmd.payload.sheetId, (sheet) => ({
        ...sheet,
        charts: sheet.charts.filter((c) => c.id !== cmd.payload.chartId),
      }));
      return { document: next, affectedIds: [cmd.payload.chartId] };
    }

    case 'sheet.sortRange': {
      const bounds = parseRange(cmd.payload.range);
      if (!bounds) return { document: doc, affectedIds: [] };
      const next = updateActiveSheet(doc, cmd.payload.sheetId, (sheet) => {
        const startRow = cmd.payload.hasHeader ? bounds.startRow + 1 : bounds.startRow;
        const rows: { cells: (typeof sheet.cells[string] | undefined)[] }[] = [];
        for (let r = startRow; r <= bounds.endRow; r++) {
          const rowCells = [];
          for (let c = bounds.startCol; c <= bounds.endCol; c++) {
            rowCells.push(sheet.cells[toCellRef(r, c)]);
          }
          rows.push({ cells: rowCells });
        }
        const relCol = Math.max(0, Math.min(bounds.endCol - bounds.startCol, cmd.payload.columnIndex));
        rows.sort((a, b) => {
          const av = a.cells[relCol]?.raw ?? '';
          const bv = b.cells[relCol]?.raw ?? '';
          const an = Number(av);
          const bn = Number(bv);
          let cmp = 0;
          if (!Number.isNaN(an) && !Number.isNaN(bn) && av !== '' && bv !== '') {
            cmp = an - bn;
          } else {
            cmp = av.localeCompare(bv);
          }
          return cmd.payload.direction === 'asc' ? cmp : -cmp;
        });
        const nextCells = { ...sheet.cells };
        rows.forEach((rowObj, idx) => {
          const r = startRow + idx;
          rowObj.cells.forEach((cellData, cOffset) => {
            const ref = toCellRef(r, bounds.startCol + cOffset);
            if (cellData) nextCells[ref] = cellData;
            else delete nextCells[ref];
          });
        });
        return { ...sheet, cells: nextCells };
      });
      return { document: next, affectedIds: [cmd.payload.range] };
    }

    case 'sheet.filterRange': {
      const next = updateActiveSheet(doc, cmd.payload.sheetId, (sheet) => {
        const filters = { ...(sheet.filters || {}) };
        if (cmd.payload.allowedValues === null) {
          delete filters[cmd.payload.colIndex];
        } else {
          filters[cmd.payload.colIndex] = cmd.payload.allowedValues;
        }
        return { ...sheet, filters };
      });
      return { document: next, affectedIds: [doc.activeSheetId] };
    }

    case 'sheet.setFreezePane': {
      const next = updateActiveSheet(doc, cmd.payload.sheetId, (sheet) => ({
        ...sheet,
        freezePane: { row: cmd.payload.row, col: cmd.payload.col },
      }));
      return { document: next, affectedIds: [doc.activeSheetId] };
    }

    case 'sheet.setColumnWidth': {
      const next = updateActiveSheet(doc, cmd.payload.sheetId, (sheet) => ({
        ...sheet,
        colWidths: { ...sheet.colWidths, [cmd.payload.colIndex]: cmd.payload.width },
      }));
      return { document: next, affectedIds: [`col_${cmd.payload.colIndex}`] };
    }

    case 'sheet.setRowHeight': {
      const next = updateActiveSheet(doc, cmd.payload.sheetId, (sheet) => ({
        ...sheet,
        rowHeights: { ...sheet.rowHeights, [cmd.payload.rowIndex]: cmd.payload.height },
      }));
      return { document: next, affectedIds: [`row_${cmd.payload.rowIndex}`] };
    }

    case 'sheet.addConditionalRule': {
      const ruleId = createId('rule');
      const next = updateActiveSheet(doc, cmd.payload.sheetId, (sheet) => ({
        ...sheet,
        conditionalRules: [
          ...sheet.conditionalRules,
          {
            id: ruleId,
            range: cmd.payload.range,
            operator: cmd.payload.operator,
            value: cmd.payload.value,
            bgColor: cmd.payload.bgColor,
            textColor: cmd.payload.textColor,
          },
        ],
      }));
      return { document: next, affectedIds: [ruleId] };
    }

    case 'sheet.createPivot': {
      const sourceSheet =
        doc.sheets.find((s) => s.id === (cmd.payload.sourceSheetId || doc.activeSheetId)) ||
        doc.sheets[0];
      const bounds = parseRange(cmd.payload.sourceRange);
      if (!bounds || !sourceSheet) return { document: doc, affectedIds: [] };
      const groups = new Map<string, number[]>();
      for (let r = bounds.startRow + 1; r <= bounds.endRow; r++) {
        const key = sourceSheet.cells[toCellRef(r, bounds.startCol + cmd.payload.rowFieldCol)]?.raw || '(Blank)';
        const rawVal = sourceSheet.cells[toCellRef(r, bounds.startCol + cmd.payload.valueFieldCol)]?.raw || '0';
        const num = Number(rawVal.replace(/[^0-9.-]/g, ''));
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key)!.push(Number.isNaN(num) ? 0 : num);
      }
      const newSheetId = createId('sheet');
      const cells: SheetTab['cells'] = {
        A1: { raw: 'Group', format: { bold: true, bgColor: '#E2E8F0' } },
        B1: { raw: cmd.payload.agg.toUpperCase(), format: { bold: true, bgColor: '#E2E8F0' } },
      };
      let rowIdx = 1;
      groups.forEach((vals, key) => {
        const aggVal =
          cmd.payload.agg === 'count'
            ? vals.length
            : cmd.payload.agg === 'avg'
              ? vals.reduce((a, b) => a + b, 0) / Math.max(1, vals.length)
              : vals.reduce((a, b) => a + b, 0);
        cells[toCellRef(rowIdx, 0)] = { raw: key };
        cells[toCellRef(rowIdx, 1)] = { raw: String(Math.round(aggVal * 100) / 100) };
        rowIdx++;
      });
      const pivotSheet: SheetTab = {
        id: newSheetId,
        name: cmd.payload.targetSheetName || `Pivot_${sourceSheet.name}`,
        cells,
        colWidths: { 0: 180, 1: 140 },
        rowHeights: {},
        charts: [],
        conditionalRules: [],
      };
      return {
        document: {
          ...doc,
          activeSheetId: newSheetId,
          sheets: [...doc.sheets, pivotSheet],
          updatedAt: now,
        },
        affectedIds: [newSheetId],
        activeSheetId: newSheetId,
      };
    }

    case 'sheet.insertRow': {
      const targetRow = cmd.payload.rowIndex;
      const next = updateActiveSheet(doc, cmd.payload.sheetId, (sheet) => {
        const nextCells: SheetTab['cells'] = {};
        Object.entries(sheet.cells).forEach(([ref, val]) => {
          const p = parseCellRef(ref);
          if (!p) return;
          const destRow = p.row >= targetRow ? p.row + 1 : p.row;
          nextCells[toCellRef(destRow, p.col)] = val;
        });
        return { ...sheet, cells: nextCells };
      });
      return { document: next, affectedIds: [doc.activeSheetId] };
    }

    case 'sheet.deleteRow': {
      const targetRow = cmd.payload.rowIndex;
      const next = updateActiveSheet(doc, cmd.payload.sheetId, (sheet) => {
        const nextCells: SheetTab['cells'] = {};
        Object.entries(sheet.cells).forEach(([ref, val]) => {
          const p = parseCellRef(ref);
          if (!p || p.row === targetRow) return;
          const destRow = p.row > targetRow ? p.row - 1 : p.row;
          nextCells[toCellRef(destRow, p.col)] = val;
        });
        return { ...sheet, cells: nextCells };
      });
      return { document: next, affectedIds: [doc.activeSheetId] };
    }

    case 'sheet.insertCol': {
      const targetCol = cmd.payload.colIndex;
      const next = updateActiveSheet(doc, cmd.payload.sheetId, (sheet) => {
        const nextCells: SheetTab['cells'] = {};
        Object.entries(sheet.cells).forEach(([ref, val]) => {
          const p = parseCellRef(ref);
          if (!p) return;
          const destCol = p.col >= targetCol ? p.col + 1 : p.col;
          nextCells[toCellRef(p.row, destCol)] = val;
        });
        return { ...sheet, cells: nextCells };
      });
      return { document: next, affectedIds: [doc.activeSheetId] };
    }

    case 'sheet.deleteCol': {
      const targetCol = cmd.payload.colIndex;
      const next = updateActiveSheet(doc, cmd.payload.sheetId, (sheet) => {
        const nextCells: SheetTab['cells'] = {};
        Object.entries(sheet.cells).forEach(([ref, val]) => {
          const p = parseCellRef(ref);
          if (!p || p.col === targetCol) return;
          const destCol = p.col > targetCol ? p.col - 1 : p.col;
          nextCells[toCellRef(p.row, destCol)] = val;
        });
        return { ...sheet, cells: nextCells };
      });
      return { document: next, affectedIds: [doc.activeSheetId] };
    }

    case 'sheet.duplicateSheet': {
      const src = doc.sheets.find((s) => s.id === cmd.payload.sheetId);
      if (!src) return { document: doc, affectedIds: [] };
      const dupId = createId('sheet');
      const dup: SheetTab = {
        ...structuredClone(src),
        id: dupId,
        name: `${src.name} (Copy)`,
      };
      return {
        document: {
          ...doc,
          activeSheetId: dupId,
          sheets: [...doc.sheets, dup],
          updatedAt: now,
        },
        affectedIds: [dupId],
        activeSheetId: dupId,
      };
    }

    case 'sheet.setTabColor': {
      const targetId =
        cmd.payload.sheetId && cmd.payload.sheetId !== 'active'
          ? cmd.payload.sheetId
          : doc.activeSheetId || doc.sheets[0]?.id;
      return {
        document: {
          ...doc,
          updatedAt: now,
          sheets: doc.sheets.map((s) =>
            s.id === targetId ? { ...s, tabColor: cmd.payload.color } : s
          ),
        },
        affectedIds: targetId ? [targetId] : [],
      };
    }

    case 'sheet.toggleShowFormulas': {
      const next = updateActiveSheet(doc, cmd.payload.sheetId, (sheet) => ({
        ...sheet,
        showFormulas: !sheet.showFormulas,
      }));
      return { document: next, affectedIds: [doc.activeSheetId] };
    }

    case 'sheet.removeDuplicates': {
      const bounds = parseRange(cmd.payload.range);
      if (!bounds) return { document: doc, affectedIds: [] };
      const next = updateActiveSheet(doc, cmd.payload.sheetId, (sheet) => {
        const seen = new Set<string>();
        const kept: (typeof sheet.cells[string] | undefined)[][] = [];
        for (let r = bounds.startRow; r <= bounds.endRow; r++) {
          const rowCells: (typeof sheet.cells[string] | undefined)[] = [];
          const keyParts: string[] = [];
          for (let c = bounds.startCol; c <= bounds.endCol; c++) {
            const cell = sheet.cells[toCellRef(r, c)];
            rowCells.push(cell);
            keyParts.push((cell?.raw || '').trim());
          }
          const sig = keyParts.join('|');
          if (!seen.has(sig) || sig.replace(/\|/g, '') === '') {
            seen.add(sig);
            kept.push(rowCells);
          }
        }
        const nextCells = { ...sheet.cells };
        for (let r = bounds.startRow; r <= bounds.endRow; r++) {
          const rowIdx = r - bounds.startRow;
          for (let c = bounds.startCol; c <= bounds.endCol; c++) {
            const ref = toCellRef(r, c);
            if (rowIdx < kept.length && kept[rowIdx][c - bounds.startCol]) {
              nextCells[ref] = kept[rowIdx][c - bounds.startCol]!;
            } else {
              delete nextCells[ref];
            }
          }
        }
        return { ...sheet, cells: nextCells };
      });
      return { document: next, affectedIds: [cmd.payload.range] };
    }

    case 'sheet.addValidation': {
      const valId = createId('val');
      const next = updateActiveSheet(doc, cmd.payload.sheetId, (sheet) => ({
        ...sheet,
        validations: [
          ...(sheet.validations || []),
          { id: valId, range: cmd.payload.range, values: cmd.payload.values },
        ],
      }));
      return { document: next, affectedIds: [valId] };
    }
  }
}

export function applyCommand(doc: SmartDocument, command: OfficeCommand): CommandApplyResult {
  if (doc.type === 'ppt' && command.type.startsWith('deck.')) {
    return applyDeckCommand(doc, command as DeckCommand);
  }
  if (doc.type === 'word' && command.type.startsWith('doc.')) {
    return applyDocCommand(doc, command as DocCommand);
  }
  if (doc.type === 'excel' && command.type.startsWith('sheet.')) {
    return applySheetCommand(doc, command as SheetCommand);
  }
  return { document: doc, affectedIds: [] };
}
