import type { OfficeCommand } from '@/types/commands';
import type {
  ChartDataPoint,
  DeckDocument,
  ShapeKind,
  SlideLayoutType,
  SlideTransition,
} from '@/types/documents';

export interface JarvisToolDefinition {
  name: string;
  description: string;
  parameters: {
    type: 'object';
    properties: Record<string, unknown>;
    required?: string[];
  };
}

export const DECK_JARVIS_TOOLS: JarvisToolDefinition[] = [
  {
    name: 'deck_build_presentation',
    description:
      'PREFERRED for creating a full multi-slide presentation (all N requested slides in ONE atomic call). Pick a modern themeId and pass an array of N varied slides (title, bento-grid, kpi-stats, flowchart, comparison, timeline, chart, table, image-text, quote).',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Presentation title' },
        themeId: {
          type: 'string',
          description:
            'Design theme ID from all 82 designs: core themes (modern-slate, midnight-navy, coral-startup, emerald-forest, obsidian-gold, royal-indigo, executive-ivory, cyber-neon, aurora-glass, neo-brutal, comic-pop, swiss-poster, y2k-chrome, dark-luxe, bento-soft, sunset-grain, bauhaus-pop, retro-terminal, paper-collage, mesh-dark) or Awwwards 50 color palettes (aw-01-metallic-chic through aw-50-lively-soothing, e.g. aw-02-deep-vintage, aw-08-gradient-pop, aw-14-artsy-creative, aw-26-youthful-fun, aw-47-glamorous-fashion).',
        },
        slides: {
          type: 'array',
          description: 'Complete array of ALL requested slides (must match user requested slide count)',
          items: {
            type: 'object',
            properties: {
              layout: {
                type: 'string',
                enum: [
                  'title',
                  'bento-grid',
                  'kpi-stats',
                  'timeline',
                  'flowchart',
                  'comparison',
                  'two-column',
                  'image-text',
                  'chart',
                  'table',
                  'quote',
                  'title-content',
                  'section-header',
                ],
              },
              title: { type: 'string' },
              subtitle: { type: 'string' },
              leftColumn: { type: 'string' },
              rightColumn: { type: 'string' },
              imageQuery: { type: 'string' },
              cards: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    metric: { type: 'string' },
                    title: { type: 'string' },
                    body: { type: 'string' },
                  },
                },
              },
              tableRows: {
                type: 'array',
                items: { type: 'array', items: { type: 'string' } },
              },
              chartTitle: { type: 'string' },
              chartType: { type: 'string', enum: ['bar', 'line', 'pie', 'area'] },
              chartData: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    label: { type: 'string' },
                    value: { type: 'number' },
                  },
                },
              },
              transition: { type: 'string', enum: ['none', 'fade', 'slide', 'push', 'wipe', 'zoom', 'morph'] },
              speakerNotes: { type: 'string' },
            },
            required: ['layout', 'title'],
          },
        },
      },
      required: ['title', 'themeId', 'slides'],
    },
  },
  {
    name: 'deck_rename',
    description: 'Rename the presentation deck title.',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'New presentation title' },
      },
      required: ['title'],
    },
  },
  {
    name: 'deck_apply_theme',
    description:
      'Apply any of the 82 presentation & Awwwards designs (modern-slate, midnight-navy, coral-startup, aurora-glass, neo-brutal, comic-pop, dark-luxe, swiss-poster, aw-01-metallic-chic ... aw-50-lively-soothing).',
    parameters: {
      type: 'object',
      properties: {
        themeId: {
          type: 'string',
          description:
            'Theme ID (studio or Awwwards palette ID like aw-01-metallic-chic, aw-07-pixel-intensity, aw-47-glamorous-fashion).',
        },
        recolorExisting: { type: 'boolean' },
      },
      required: ['themeId'],
    },
  },
  {
    name: 'deck_create_slide',
    description:
      'Create a new visually rich slide on the 960x540 canvas. Choose varied modern layouts across a presentation: "title", "bento-grid" (4-card bento layout with cards[]), "kpi-stats" (3 metric cards with cards[]), "timeline" (4-stage roadmap with cards[]), "flowchart" (process/decision diagram with cards[]), "comparison" (leftColumn vs rightColumn), "two-column", "image-text", "chart", "table" (with tableRows[][]), "quote", "title-content", "section-header", or "blank".',
    parameters: {
      type: 'object',
      properties: {
        slideId: { type: 'string', description: 'Optional ID for the new slide (e.g. "s2")' },
        index: { type: 'number', description: '0-based insertion index (omit to append)' },
        layout: {
          type: 'string',
          enum: [
            'title',
            'bento-grid',
            'kpi-stats',
            'timeline',
            'flowchart',
            'comparison',
            'two-column',
            'image-text',
            'chart',
            'table',
            'quote',
            'title-content',
            'section-header',
            'blank',
          ],
        },
        title: { type: 'string' },
        subtitle: { type: 'string', description: 'Subtitle, quote context, bullet list, or takeaways' },
        leftColumn: { type: 'string', description: 'Required text for left column on two-column or comparison' },
        rightColumn: { type: 'string', description: 'Required text for right column on two-column or comparison' },
        cards: {
          type: 'array',
          description: 'Cards/nodes for bento-grid (4 items), kpi-stats (3 items), timeline (4 items), or flowchart (4 items).',
          items: {
            type: 'object',
            properties: {
              metric: { type: 'string', description: 'Short badge, number (e.g. "+68%"), or quarter label (e.g. "Q1")' },
              title: { type: 'string' },
              body: { type: 'string' },
            },
            required: ['title', 'body'],
          },
        },
        tableRows: {
          type: 'array',
          description: '2D table rows when layout is table',
          items: { type: 'array', items: { type: 'string' } },
        },
        imageQuery: { type: 'string', description: 'Visual query when layout is image-text or title' },
        chartTitle: { type: 'string', description: 'Chart title when layout is chart' },
        chartType: { type: 'string', enum: ['bar', 'line', 'pie', 'area'] },
        chartData: {
          type: 'array',
          description: 'Data points when layout is chart',
          items: {
            type: 'object',
            properties: {
              label: { type: 'string' },
              value: { type: 'number' },
            },
            required: ['label', 'value'],
          },
        },
        speakerNotes: { type: 'string' },
        transition: { type: 'string', enum: ['none', 'fade', 'slide', 'push', 'wipe', 'zoom', 'morph'] },
      },
      required: ['layout'],
    },
  },
  {
    name: 'deck_delete_slide',
    description: 'Delete a slide by its slideId.',
    parameters: {
      type: 'object',
      properties: {
        slideId: { type: 'string' },
      },
      required: ['slideId'],
    },
  },
  {
    name: 'deck_set_slide_layout',
    description: 'Replace an existing slide layout.',
    parameters: {
      type: 'object',
      properties: {
        slideId: { type: 'string' },
        layout: {
          type: 'string',
          enum: [
            'title',
            'bento-grid',
            'kpi-stats',
            'timeline',
            'flowchart',
            'comparison',
            'two-column',
            'image-text',
            'chart',
            'table',
            'quote',
            'title-content',
            'section-header',
            'blank',
          ],
        },
      },
      required: ['slideId', 'layout'],
    },
  },
  {
    name: 'deck_add_text_box',
    description:
      'Add a text box to a slide (canvas is 960x540; leave >= 44px margins, avoid overlapping existing elements).',
    parameters: {
      type: 'object',
      properties: {
        slideId: { type: 'string' },
        x: { type: 'number' },
        y: { type: 'number' },
        width: { type: 'number' },
        height: { type: 'number' },
        text: { type: 'string' },
        fontSize: { type: 'number' },
        fontWeight: { type: 'string', enum: ['normal', 'bold'] },
        color: { type: 'string' },
        align: { type: 'string', enum: ['left', 'center', 'right'] },
        backgroundColor: { type: 'string' },
      },
      required: ['slideId', 'x', 'y', 'width', 'height', 'text'],
    },
  },
  {
    name: 'deck_add_shape',
    description: 'Add a geometric shape or card background onto a slide.',
    parameters: {
      type: 'object',
      properties: {
        slideId: { type: 'string' },
        shapeType: {
          type: 'string',
          enum: [
            'rect',
            'roundRect',
            'pill',
            'diamond',
            'circle',
            'triangle',
            'arrowRight',
            'arrowDown',
            'star',
            'line',
          ],
        },
        x: { type: 'number' },
        y: { type: 'number' },
        width: { type: 'number' },
        height: { type: 'number' },
        fill: { type: 'string' },
        stroke: { type: 'string' },
        strokeWidth: { type: 'number' },
        cornerRadius: { type: 'number' },
        text: { type: 'string' },
        textColor: { type: 'string' },
        fontSize: { type: 'number' },
      },
      required: ['slideId', 'shapeType', 'x', 'y', 'width', 'height'],
    },
  },
  {
    name: 'deck_add_image',
    description:
      'Add an image visual to a slide using a descriptive search query (e.g., "doctor reviewing digital tablet hospital").',
    parameters: {
      type: 'object',
      properties: {
        slideId: { type: 'string' },
        query: { type: 'string', description: 'Descriptive visual query for the slide image' },
        alt: { type: 'string' },
        x: { type: 'number' },
        y: { type: 'number' },
        width: { type: 'number' },
        height: { type: 'number' },
        fit: { type: 'string', enum: ['cover', 'contain'] },
      },
      required: ['slideId', 'query', 'x', 'y', 'width', 'height'],
    },
  },
  {
    name: 'deck_add_chart',
    description: 'Add a data chart (bar, line, pie, or area) onto a slide.',
    parameters: {
      type: 'object',
      properties: {
        slideId: { type: 'string' },
        chartType: { type: 'string', enum: ['bar', 'line', 'pie', 'area'] },
        title: { type: 'string' },
        data: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              label: { type: 'string' },
              value: { type: 'number' },
              series2: { type: 'number' },
            },
            required: ['label', 'value'],
          },
        },
        seriesNames: { type: 'array', items: { type: 'string' } },
        x: { type: 'number' },
        y: { type: 'number' },
        width: { type: 'number' },
        height: { type: 'number' },
      },
      required: ['slideId', 'chartType', 'title', 'data', 'x', 'y', 'width', 'height'],
    },
  },
  {
    name: 'deck_add_table',
    description: 'Add a formatted table onto a slide.',
    parameters: {
      type: 'object',
      properties: {
        slideId: { type: 'string' },
        rows: {
          type: 'array',
          items: { type: 'array', items: { type: 'string' } },
        },
        headerRow: { type: 'boolean' },
        x: { type: 'number' },
        y: { type: 'number' },
        width: { type: 'number' },
        height: { type: 'number' },
      },
      required: ['slideId', 'rows', 'x', 'y', 'width', 'height'],
    },
  },
  {
    name: 'deck_update_element',
    description: 'Update properties of an existing element on a slide (text, fontSize, color, x, y, width, height, fill, etc.).',
    parameters: {
      type: 'object',
      properties: {
        slideId: { type: 'string' },
        elementId: { type: 'string' },
        patch: { type: 'object' },
      },
      required: ['slideId', 'elementId', 'patch'],
    },
  },
  {
    name: 'deck_delete_element',
    description: 'Remove an element from a slide.',
    parameters: {
      type: 'object',
      properties: {
        slideId: { type: 'string' },
        elementId: { type: 'string' },
      },
      required: ['slideId', 'elementId'],
    },
  },
  {
    name: 'deck_reorder_slides',
    description: 'Move a slide from one 0-based index to another.',
    parameters: {
      type: 'object',
      properties: {
        fromIndex: { type: 'number' },
        toIndex: { type: 'number' },
      },
      required: ['fromIndex', 'toIndex'],
    },
  },
  {
    name: 'deck_set_speaker_notes',
    description: 'Set presenter speaker notes for a slide.',
    parameters: {
      type: 'object',
      properties: {
        slideId: { type: 'string' },
        notes: { type: 'string' },
      },
      required: ['slideId', 'notes'],
    },
  },
];

export interface ToolCallExecutionContext {
  slideIdMap: Map<string, string>;
  latestSlideId?: string;
  activeSlideId?: string;
  doc: DeckDocument;
  resolveImageUrl: (query: string, themeId: string) => Promise<string>;
}

function normalizeMultiline(val: unknown): string | undefined {
  if (typeof val !== 'string') return undefined;
  return val.replace(/\\n/g, '\n');
}

function resolveTargetSlideId(
  rawId: unknown,
  ctx: ToolCallExecutionContext
): string {
  if (typeof rawId === 'string') {
    if (rawId === 'current' && ctx.activeSlideId) return ctx.activeSlideId;
    if (ctx.slideIdMap.has(rawId)) return ctx.slideIdMap.get(rawId)!;
    const found = ctx.doc.slides.find((s) => s.id === rawId);
    if (found) return found.id;
    // Allow 1-based slide number string like "slide_3" or "3"
    const numMatch = /(\d+)$/.exec(rawId);
    if (numMatch) {
      const idx = parseInt(numMatch[1], 10) - 1;
      if (ctx.doc.slides[idx]) return ctx.doc.slides[idx].id;
    }
  }
  return ctx.latestSlideId || ctx.activeSlideId || ctx.doc.slides[0]?.id || '';
}

function normalizeLayoutName(raw: unknown): SlideLayoutType {
  const s = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  const map: Record<string, SlideLayoutType> = {
    title: 'title',
    cover: 'title',
    hero: 'title',
    'bento-grid': 'bento-grid',
    bento: 'bento-grid',
    grid: 'bento-grid',
    cards: 'bento-grid',
    'kpi-stats': 'kpi-stats',
    kpi: 'kpi-stats',
    metrics: 'kpi-stats',
    stats: 'kpi-stats',
    timeline: 'timeline',
    roadmap: 'timeline',
    flowchart: 'flowchart',
    process: 'flowchart',
    workflow: 'flowchart',
    diagram: 'flowchart',
    comparison: 'comparison',
    compare: 'comparison',
    'two-column': 'two-column',
    columns: 'two-column',
    'image-text': 'image-text',
    image: 'image-text',
    chart: 'chart',
    graph: 'chart',
    data: 'chart',
    table: 'table',
    quote: 'quote',
    closing: 'quote',
    'title-content': 'title-content',
    bullets: 'title-content',
    content: 'title-content',
    'section-header': 'section-header',
    section: 'section-header',
    blank: 'blank',
  };
  return map[s] || 'title-content';
}

export async function toolCallToDeckCommand(
  name: string,
  args: Record<string, unknown>,
  ctx: ToolCallExecutionContext
): Promise<{ command: OfficeCommand; label: string } | null> {
  switch (name) {
    case 'deck_build_presentation': {
      const themeId = typeof args.themeId === 'string' && args.themeId ? args.themeId : 'aurora-glass';
      const title = typeof args.title === 'string' && args.title ? args.title : 'Presentation';
      const rawSlides = Array.isArray(args.slides) ? (args.slides as Record<string, unknown>[]) : [];
      const builtSlides = await Promise.all(
        rawSlides.map(async (s) => {
          let imageSrc: string | undefined;
          if (typeof s.imageQuery === 'string' && s.imageQuery.trim()) {
            imageSrc = await ctx.resolveImageUrl(s.imageQuery.trim(), themeId);
          }
          const cards = Array.isArray(s.cards)
            ? (s.cards as { title?: unknown; body?: unknown; metric?: unknown }[]).map((c) => ({
                title: String(c.title || 'Highlight'),
                body: String(c.body || ''),
                metric: c.metric !== undefined ? String(c.metric) : undefined,
              }))
            : undefined;
          const tableRows = Array.isArray(s.tableRows)
            ? (s.tableRows as unknown[][]).map((r) =>
                Array.isArray(r) ? r.map((cell) => String(cell ?? '')) : [String(r ?? '')]
              )
            : undefined;
          return {
            layout: normalizeLayoutName(s.layout),
            title: normalizeMultiline(s.title),
            subtitle: normalizeMultiline(s.subtitle),
            leftColumn: normalizeMultiline(s.leftColumn),
            rightColumn: normalizeMultiline(s.rightColumn),
            cards,
            tableRows,
            imageSrc,
            imageAlt: typeof s.imageQuery === 'string' ? s.imageQuery : undefined,
            chartTitle: typeof s.chartTitle === 'string' ? s.chartTitle : undefined,
            chartType: (
              s.chartType === 'line' ||
              s.chartType === 'pie' ||
              s.chartType === 'area' ||
              s.chartType === 'bar'
                ? s.chartType
                : undefined
            ) as 'bar' | 'line' | 'pie' | 'area' | undefined,
            chartData: Array.isArray(s.chartData) ? (s.chartData as ChartDataPoint[]) : undefined,
            speakerNotes: normalizeMultiline(s.speakerNotes),
            transition: (s.transition as SlideTransition) || 'fade',
          };
        })
      );
      if (builtSlides.length === 0) return null;
      return {
        command: {
          type: 'deck.replaceSlides',
          payload: {
            title,
            themeId,
            slides: builtSlides,
          },
        },
        label: `Built ${builtSlides.length}-slide deck "${title}" (${themeId})`,
      };
    }

    case 'deck_rename':
      return {
        command: { type: 'deck.rename', payload: { title: String(args.title || 'Presentation') } },
        label: `Renaming deck to "${String(args.title || '')}"`,
      };

    case 'deck_apply_theme':
      return {
        command: {
          type: 'deck.applyTheme',
          payload: {
            themeId: String(args.themeId || 'modern-slate'),
            recolorExisting: args.recolorExisting !== false,
          },
        },
        label: `Applying ${String(args.themeId || 'modern-slate')} theme`,
      };

    case 'deck_create_slide': {
      const requestedId = typeof args.slideId === 'string' && args.slideId ? args.slideId : undefined;
      const realId = requestedId || `slide_ai_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      if (requestedId) {
        ctx.slideIdMap.set(requestedId, realId);
      }
      ctx.latestSlideId = realId;
      let imageSrc: string | undefined;
      if (typeof args.imageQuery === 'string' && args.imageQuery.trim()) {
        imageSrc = await ctx.resolveImageUrl(args.imageQuery.trim(), ctx.doc.themeId);
      }
      const cards = Array.isArray(args.cards)
        ? (args.cards as { title?: unknown; body?: unknown; metric?: unknown }[]).map((c) => ({
            title: String(c.title || 'Highlight'),
            body: String(c.body || ''),
            metric: c.metric !== undefined ? String(c.metric) : undefined,
          }))
        : undefined;
      const tableRows = Array.isArray(args.tableRows)
        ? (args.tableRows as unknown[][]).map((r) =>
            Array.isArray(r) ? r.map((cell) => String(cell ?? '')) : [String(r ?? '')]
          )
        : undefined;
      return {
        command: {
          type: 'deck.createSlide',
          payload: {
            slideId: realId,
            index: typeof args.index === 'number' ? args.index : undefined,
            layout: normalizeLayoutName(args.layout),
            title: normalizeMultiline(args.title),
            subtitle: normalizeMultiline(args.subtitle),
            leftColumn: normalizeMultiline(args.leftColumn),
            rightColumn: normalizeMultiline(args.rightColumn),
            cards,
            tableRows,
            imageSrc,
            imageAlt: typeof args.imageQuery === 'string' ? args.imageQuery : undefined,
            chartTitle: typeof args.chartTitle === 'string' ? args.chartTitle : undefined,
            chartType:
              args.chartType === 'line' ||
              args.chartType === 'pie' ||
              args.chartType === 'area' ||
              args.chartType === 'bar'
                ? args.chartType
                : undefined,
            chartData: Array.isArray(args.chartData)
              ? (args.chartData as ChartDataPoint[])
              : undefined,
            speakerNotes: normalizeMultiline(args.speakerNotes),
            transition: (args.transition as SlideTransition) || 'fade',
          },
        },
        label: `Creating slide${args.title ? `: ${String(args.title).slice(0, 40)}` : ''}`,
      };
    }

    case 'deck_delete_slide': {
      const slideId = resolveTargetSlideId(args.slideId, ctx);
      return {
        command: { type: 'deck.deleteSlide', payload: { slideId } },
        label: 'Deleting slide',
      };
    }

    case 'deck_set_slide_layout': {
      const slideId = resolveTargetSlideId(args.slideId, ctx);
      return {
        command: {
          type: 'deck.setSlideLayout',
          payload: { slideId, layout: (args.layout as SlideLayoutType) || 'title-content' },
        },
        label: `Updating slide layout to ${String(args.layout)}`,
      };
    }

    case 'deck_add_text_box': {
      const slideId = resolveTargetSlideId(args.slideId, ctx);
      return {
        command: {
          type: 'deck.addTextBox',
          payload: {
            slideId,
            x: Number(args.x ?? 60),
            y: Number(args.y ?? 120),
            width: Number(args.width ?? 420),
            height: Number(args.height ?? 160),
            text: normalizeMultiline(args.text ?? '') ?? '',
            fontSize: typeof args.fontSize === 'number' ? args.fontSize : undefined,
            fontWeight: args.fontWeight === 'bold' ? 'bold' : 'normal',
            color: typeof args.color === 'string' ? args.color : undefined,
            align: (args.align as 'left' | 'center' | 'right') || 'left',
            backgroundColor:
              typeof args.backgroundColor === 'string' ? args.backgroundColor : undefined,
          },
        },
        label: `Adding text: "${String(args.text || '').slice(0, 32)}..."`,
      };
    }

    case 'deck_add_shape': {
      const slideId = resolveTargetSlideId(args.slideId, ctx);
      return {
        command: {
          type: 'deck.addShape',
          payload: {
            slideId,
            shapeType: (args.shapeType as ShapeKind) || 'roundRect',
            x: Number(args.x ?? 100),
            y: Number(args.y ?? 140),
            width: Number(args.width ?? 220),
            height: Number(args.height ?? 120),
            fill: typeof args.fill === 'string' ? args.fill : undefined,
            stroke: typeof args.stroke === 'string' ? args.stroke : undefined,
            strokeWidth: typeof args.strokeWidth === 'number' ? args.strokeWidth : undefined,
            cornerRadius: typeof args.cornerRadius === 'number' ? args.cornerRadius : undefined,
            text: typeof args.text === 'string' ? args.text : undefined,
            textColor: typeof args.textColor === 'string' ? args.textColor : undefined,
            fontSize: typeof args.fontSize === 'number' ? args.fontSize : undefined,
          },
        },
        label: `Adding ${String(args.shapeType || 'shape')}`,
      };
    }

    case 'deck_add_image': {
      const slideId = resolveTargetSlideId(args.slideId, ctx);
      const query = String(args.query || args.alt || 'presentation visual');
      const src =
        typeof args.src === 'string' && args.src.startsWith('http')
          ? args.src
          : await ctx.resolveImageUrl(query, ctx.doc.themeId);
      return {
        command: {
          type: 'deck.addImage',
          payload: {
            slideId,
            src,
            alt: String(args.alt || query),
            x: Number(args.x ?? 500),
            y: Number(args.y ?? 120),
            width: Number(args.width ?? 400),
            height: Number(args.height ?? 340),
            fit: args.fit === 'contain' ? 'contain' : 'cover',
          },
        },
        label: `Adding visual for "${query.slice(0, 30)}"`,
      };
    }

    case 'deck_add_chart': {
      const slideId = resolveTargetSlideId(args.slideId, ctx);
      const data = Array.isArray(args.data)
        ? (args.data as ChartDataPoint[])
        : [
            { label: 'Q1', value: 25 },
            { label: 'Q2', value: 45 },
            { label: 'Q3', value: 78 },
          ];
      return {
        command: {
          type: 'deck.addChart',
          payload: {
            slideId,
            chartType: (args.chartType as 'bar' | 'line' | 'pie' | 'area') || 'bar',
            title: String(args.title || 'Chart'),
            data,
            seriesNames: Array.isArray(args.seriesNames)
              ? (args.seriesNames as string[])
              : undefined,
            x: Number(args.x ?? 60),
            y: Number(args.y ?? 120),
            width: Number(args.width ?? 540),
            height: Number(args.height ?? 350),
          },
        },
        label: `Creating ${String(args.chartType || 'bar')} chart: ${String(args.title || '')}`,
      };
    }

    case 'deck_add_table': {
      const slideId = resolveTargetSlideId(args.slideId, ctx);
      const rows = Array.isArray(args.rows)
        ? (args.rows as string[][]).map((r) => r.map((c) => String(c)))
        : [['Header', 'Value'], ['Item', '100']];
      return {
        command: {
          type: 'deck.addTable',
          payload: {
            slideId,
            rows,
            headerRow: args.headerRow !== false,
            x: Number(args.x ?? 60),
            y: Number(args.y ?? 130),
            width: Number(args.width ?? 820),
            height: Number(args.height ?? 300),
          },
        },
        label: 'Inserting structured table',
      };
    }

    case 'deck_update_element': {
      const slideId = resolveTargetSlideId(args.slideId, ctx);
      const elementId = String(args.elementId || '');
      const rawPatch = (args.patch as Record<string, unknown>) || {};
      const patch =
        typeof rawPatch.text === 'string'
          ? { ...rawPatch, text: normalizeMultiline(rawPatch.text) }
          : rawPatch;
      return {
        command: {
          type: 'deck.updateElement',
          payload: { slideId, elementId, patch },
        },
        label: 'Updating slide element',
      };
    }

    case 'deck_delete_element': {
      const slideId = resolveTargetSlideId(args.slideId, ctx);
      return {
        command: {
          type: 'deck.deleteElement',
          payload: { slideId, elementId: String(args.elementId || '') },
        },
        label: 'Removing slide element',
      };
    }

    case 'deck_reorder_slides':
      return {
        command: {
          type: 'deck.reorderSlides',
          payload: {
            fromIndex: Number(args.fromIndex ?? 0),
            toIndex: Number(args.toIndex ?? 0),
          },
        },
        label: 'Reordering slides',
      };

    case 'deck_set_speaker_notes': {
      const slideId = resolveTargetSlideId(args.slideId, ctx);
      return {
        command: {
          type: 'deck.setSpeakerNotes',
          payload: { slideId, notes: normalizeMultiline(args.notes) ?? '' },
        },
        label: 'Adding speaker notes',
      };
    }

    default:
      return null;
  }
}
