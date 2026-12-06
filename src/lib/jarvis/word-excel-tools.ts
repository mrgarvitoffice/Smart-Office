import type { OfficeCommand } from '@/types/commands';
import type { JarvisToolDefinition } from './tools';

export const DOC_JARVIS_TOOLS: JarvisToolDefinition[] = [
  {
    name: 'doc_rename',
    description: 'Rename the Word document title.',
    parameters: {
      type: 'object',
      properties: { title: { type: 'string' } },
      required: ['title'],
    },
  },
  {
    name: 'doc_insert_heading',
    description:
      'Append a styled heading (level 1, 2, or 3) to the Word document with optional alignment, color hex, and Google Font family.',
    parameters: {
      type: 'object',
      properties: {
        level: { type: 'number', enum: [1, 2, 3] },
        text: { type: 'string' },
        align: { type: 'string', enum: ['left', 'center', 'right'] },
        color: { type: 'string', description: 'Hex color e.g. "#1F3864" or "#E63946"' },
        fontFamily: {
          type: 'string',
          description: 'e.g. "Playfair Display", "Outfit", "Space Grotesk", "Bangers", "Plus Jakarta Sans", "Georgia"',
        },
      },
      required: ['level', 'text'],
    },
  },
  {
    name: 'doc_insert_paragraph',
    description: 'Append a styled paragraph with optional bold, italic, align, color, fontSize, and fontFamily.',
    parameters: {
      type: 'object',
      properties: {
        text: { type: 'string' },
        bold: { type: 'boolean' },
        italic: { type: 'boolean' },
        align: { type: 'string', enum: ['left', 'center', 'right', 'justify'] },
        color: { type: 'string' },
        fontSize: { type: 'string', description: 'CSS font size like "14px", "18px", "24px"' },
        fontFamily: { type: 'string' },
      },
      required: ['text'],
    },
  },
  {
    name: 'doc_insert_callout',
    description: 'Insert a visually emphasized callout / key highlight blockquote banner.',
    parameters: {
      type: 'object',
      properties: {
        text: { type: 'string' },
        italic: { type: 'boolean' },
      },
      required: ['text'],
    },
  },
  {
    name: 'doc_insert_divider',
    description: 'Insert a horizontal rule divider between major sections or pages.',
    parameters: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'doc_insert_list',
    description: 'Append a bullet or numbered list to the Word document.',
    parameters: {
      type: 'object',
      properties: {
        ordered: { type: 'boolean' },
        items: { type: 'array', items: { type: 'string' } },
      },
      required: ['items'],
    },
  },
  {
    name: 'doc_insert_table',
    description: 'Append a structured table with rows of strings to the Word document.',
    parameters: {
      type: 'object',
      properties: {
        rows: {
          type: 'array',
          items: { type: 'array', items: { type: 'string' } },
        },
        headerRow: { type: 'boolean' },
      },
      required: ['rows'],
    },
  },
  {
    name: 'doc_insert_image',
    description: 'Insert an image into the Word document from a query or URL.',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string' },
        alt: { type: 'string' },
      },
      required: ['query'],
    },
  },
  {
    name: 'doc_replace_text',
    description: 'Find and replace text inside the Word document (e.g. rewriting a selected phrase or section).',
    parameters: {
      type: 'object',
      properties: {
        search: { type: 'string' },
        replace: { type: 'string' },
        replaceAll: { type: 'boolean' },
      },
      required: ['search', 'replace'],
    },
  },
  {
    name: 'doc_set_page_layout',
    description: 'Update Word page layout settings (size, orientation, headerText, footerText, pageBorder, pageColor, watermark).',
    parameters: {
      type: 'object',
      properties: {
        size: { type: 'string', enum: ['A4', 'Letter'] },
        orientation: { type: 'string', enum: ['portrait', 'landscape'] },
        headerText: { type: 'string' },
        footerText: { type: 'string' },
        pageBorder: { type: 'string', enum: ['none', 'single', 'double'] },
        pageColor: { type: 'string', description: 'Hex background e.g. "#FFFFFF", "#FAF8F5", "#F0FDF4"' },
        watermark: { type: 'string' },
      },
    },
  },
];

export const SHEET_JARVIS_TOOLS: JarvisToolDefinition[] = [
  {
    name: 'sheet_rename',
    description: 'Rename the Excel workbook title.',
    parameters: {
      type: 'object',
      properties: { title: { type: 'string' } },
      required: ['title'],
    },
  },
  {
    name: 'sheet_set_cell',
    description: 'Set a single cell value or formula (e.g. cell="B6", raw="=SUM(B2:B5)").',
    parameters: {
      type: 'object',
      properties: {
        sheetId: { type: 'string' },
        cell: { type: 'string' },
        raw: { type: 'string' },
        bold: { type: 'boolean' },
        numberFormat: { type: 'string', enum: ['general', 'currency', 'percent', 'number', 'date'] },
        bgColor: { type: 'string' },
        color: { type: 'string' },
        align: { type: 'string', enum: ['left', 'center', 'right'] },
      },
      required: ['cell', 'raw'],
    },
  },
  {
    name: 'sheet_set_range',
    description:
      'Populate a 2D block of rows starting at startCell (e.g. "A1"). Use real formulas like "=SUM(B2:B5)" or "=B2*C2" wherever calculations belong!',
    parameters: {
      type: 'object',
      properties: {
        sheetId: { type: 'string' },
        startCell: { type: 'string' },
        values: {
          type: 'array',
          items: { type: 'array', items: { type: ['string', 'number'] } },
        },
      },
      required: ['startCell', 'values'],
    },
  },
  {
    name: 'sheet_format_range',
    description: 'Format a cell range like "A1:D1" (bold, bgColor, color, numberFormat, align).',
    parameters: {
      type: 'object',
      properties: {
        sheetId: { type: 'string' },
        range: { type: 'string' },
        bold: { type: 'boolean' },
        italic: { type: 'boolean' },
        bgColor: { type: 'string' },
        color: { type: 'string' },
        align: { type: 'string', enum: ['left', 'center', 'right'] },
        numberFormat: { type: 'string', enum: ['general', 'currency', 'percent', 'number', 'date'] },
      },
      required: ['range'],
    },
  },
  {
    name: 'sheet_add_sheet',
    description: 'Add a new worksheet tab.',
    parameters: {
      type: 'object',
      properties: { name: { type: 'string' } },
      required: ['name'],
    },
  },
  {
    name: 'sheet_insert_chart',
    description: 'Insert a Recharts visualization linked to a spreadsheet range (e.g. "A1:C5").',
    parameters: {
      type: 'object',
      properties: {
        sheetId: { type: 'string' },
        chartType: { type: 'string', enum: ['bar', 'line', 'pie', 'area'] },
        title: { type: 'string' },
        dataRange: { type: 'string' },
      },
      required: ['chartType', 'title', 'dataRange'],
    },
  },
  {
    name: 'sheet_sort_range',
    description: 'Sort a cell range by a 0-based relative column index.',
    parameters: {
      type: 'object',
      properties: {
        range: { type: 'string' },
        columnIndex: { type: 'number' },
        direction: { type: 'string', enum: ['asc', 'desc'] },
        hasHeader: { type: 'boolean' },
      },
      required: ['range', 'columnIndex', 'direction'],
    },
  },
  {
    name: 'sheet_add_conditional_rule',
    description: 'Add a conditional formatting rule (gt, lt, eq, contains, bar data-bars, or colorScale 3-color heatmap).',
    parameters: {
      type: 'object',
      properties: {
        range: { type: 'string' },
        operator: { type: 'string', enum: ['gt', 'lt', 'eq', 'contains', 'bar', 'colorScale'] },
        value: { type: 'string' },
        bgColor: { type: 'string' },
        textColor: { type: 'string' },
      },
      required: ['range', 'operator', 'value', 'bgColor', 'textColor'],
    },
  },
  {
    name: 'sheet_add_validation',
    description: 'Add a cell dropdown list validation rule to a range (e.g. "B2:B20", values=["To do","Doing","Done"]).',
    parameters: {
      type: 'object',
      properties: {
        range: { type: 'string' },
        values: { type: 'array', items: { type: 'string' } },
      },
      required: ['range', 'values'],
    },
  },
  {
    name: 'sheet_set_tab_color',
    description: 'Set an accent tab color on the active Excel worksheet tab (e.g. "#1F4E78", "#2E7D32", "#E63946").',
    parameters: {
      type: 'object',
      properties: {
        sheetId: { type: 'string' },
        color: { type: 'string' },
      },
      required: ['color'],
    },
  },
];

export async function toolCallToDocCommand(
  name: string,
  args: Record<string, unknown>,
  resolveImageUrl: (q: string, themeId: string) => Promise<string>
): Promise<{ command: OfficeCommand; label: string } | null> {
  switch (name) {
    case 'doc_rename':
      return {
        command: { type: 'doc.rename', payload: { title: String(args.title || 'Document') } },
        label: `Renaming document to "${String(args.title || '')}"`,
      };
    case 'doc_insert_heading':
      return {
        command: {
          type: 'doc.insertHeading',
          payload: {
            level: (args.level === 2 || args.level === 3 ? args.level : 1) as 1 | 2 | 3,
            text: String(args.text || ''),
            ...(args.align === 'left' || args.align === 'center' || args.align === 'right'
              ? { align: args.align }
              : {}),
            ...(typeof args.color === 'string' ? { color: args.color } : {}),
            ...(typeof args.fontFamily === 'string' ? { fontFamily: args.fontFamily } : {}),
          },
        },
        label: `Inserting H${String(args.level || 1)}: "${String(args.text || '').slice(0, 32)}"`,
      };
    case 'doc_insert_paragraph':
      return {
        command: {
          type: 'doc.insertParagraph',
          payload: {
            text: String(args.text || ''),
            bold: Boolean(args.bold),
            italic: Boolean(args.italic),
            align: args.align as 'left' | 'center' | 'right' | 'justify' | undefined,
            ...(typeof args.color === 'string' ? { color: args.color } : {}),
            ...(typeof args.fontSize === 'string' ? { fontSize: args.fontSize } : {}),
            ...(typeof args.fontFamily === 'string' ? { fontFamily: args.fontFamily } : {}),
          },
        },
        label: `Writing paragraph: "${String(args.text || '').slice(0, 34)}..."`,
      };
    case 'doc_insert_callout':
      return {
        command: {
          type: 'doc.insertCallout',
          payload: { text: String(args.text || ''), italic: args.italic !== false },
        },
        label: 'Inserting highlight callout',
      };
    case 'doc_insert_divider':
      return {
        command: { type: 'doc.insertDivider' },
        label: 'Inserting section divider',
      };
    case 'doc_insert_list':
      return {
        command: {
          type: 'doc.insertList',
          payload: {
            ordered: Boolean(args.ordered),
            items: Array.isArray(args.items) ? args.items.map(String) : [],
          },
        },
        label: `Adding ${args.ordered ? 'numbered' : 'bullet'} list`,
      };
    case 'doc_insert_table':
      return {
        command: {
          type: 'doc.insertTable',
          payload: {
            rows: Array.isArray(args.rows)
              ? (args.rows as unknown[]).map((r) =>
                  Array.isArray(r)
                    ? r.map((c) => String(c ?? ''))
                    : r && typeof r === 'object'
                      ? Object.values(r as Record<string, unknown>).map((c) => String(c ?? ''))
                      : [String(r ?? '')]
                )
              : [['Column 1', 'Column 2']],
            headerRow: args.headerRow !== false,
          },
        },
        label: 'Inserting table',
      };
    case 'doc_insert_image': {
      const q = String(args.query || args.alt || 'document illustration');
      const src = await resolveImageUrl(q, 'modern-slate');
      return {
        command: {
          type: 'doc.insertImage',
          payload: { src, alt: String(args.alt || q) },
        },
        label: `Inserting visual for "${q.slice(0, 28)}"`,
      };
    }
    case 'doc_replace_text':
      return {
        command: {
          type: 'doc.replaceText',
          payload: {
            search: String(args.search || ''),
            replace: String(args.replace || ''),
            replaceAll: args.replaceAll !== false,
          },
        },
        label: `Replacing "${String(args.search || '').slice(0, 24)}"`,
      };
    case 'doc_set_page_layout':
      return {
        command: {
          type: 'doc.setPageLayout',
          payload: {
            ...(args.size === 'A4' || args.size === 'Letter' ? { size: args.size } : {}),
            ...(args.orientation === 'portrait' || args.orientation === 'landscape'
              ? { orientation: args.orientation }
              : {}),
            ...(typeof args.headerText === 'string' ? { headerText: args.headerText } : {}),
            ...(typeof args.footerText === 'string' ? { footerText: args.footerText } : {}),
            ...(args.pageBorder === 'none' ||
            args.pageBorder === 'single' ||
            args.pageBorder === 'double'
              ? { pageBorder: args.pageBorder }
              : {}),
            ...(typeof args.pageColor === 'string' ? { pageColor: args.pageColor } : {}),
            ...(typeof args.watermark === 'string' ? { watermark: args.watermark } : {}),
          },
        },
        label: 'Updating page layout',
      };
    default:
      return null;
  }
}

export function toolCallToSheetCommand(
  name: string,
  args: Record<string, unknown>
): { command: OfficeCommand; label: string } | null {
  switch (name) {
    case 'sheet_rename':
      return {
        command: { type: 'sheet.rename', payload: { title: String(args.title || 'Workbook') } },
        label: `Renaming workbook to "${String(args.title || '')}"`,
      };
    case 'sheet_set_cell':
      return {
        command: {
          type: 'sheet.setCell',
          payload: {
            sheetId: typeof args.sheetId === 'string' ? args.sheetId : undefined,
            cell: String(args.cell || 'A1'),
            raw: String(args.raw ?? ''),
            format: {
              ...(typeof args.bold === 'boolean' ? { bold: args.bold } : {}),
              ...(typeof args.bgColor === 'string' ? { bgColor: args.bgColor } : {}),
              ...(typeof args.color === 'string' ? { color: args.color } : {}),
              ...(typeof args.align === 'string'
                ? { align: args.align as 'left' | 'center' | 'right' }
                : {}),
              ...(typeof args.numberFormat === 'string'
                ? {
                    numberFormat: args.numberFormat as
                      | 'general'
                      | 'currency'
                      | 'percent'
                      | 'number'
                      | 'date',
                  }
                : {}),
            },
          },
        },
        label: `Setting ${String(args.cell || 'A1')} = ${String(args.raw ?? '')}`,
      };
    case 'sheet_set_range':
      return {
        command: {
          type: 'sheet.setRange',
          payload: {
            sheetId: typeof args.sheetId === 'string' ? args.sheetId : undefined,
            startCell: String(args.startCell || 'A1'),
            values: Array.isArray(args.values)
              ? (args.values as (string | number)[][])
              : [[]],
          },
        },
        label: `Filling data starting at ${String(args.startCell || 'A1')}`,
      };
    case 'sheet_format_range':
      return {
        command: {
          type: 'sheet.formatRange',
          payload: {
            sheetId: typeof args.sheetId === 'string' ? args.sheetId : undefined,
            range: String(args.range || 'A1'),
            format: {
              ...(typeof args.bold === 'boolean' ? { bold: args.bold } : {}),
              ...(typeof args.italic === 'boolean' ? { italic: args.italic } : {}),
              ...(typeof args.bgColor === 'string' ? { bgColor: args.bgColor } : {}),
              ...(typeof args.color === 'string' ? { color: args.color } : {}),
              ...(typeof args.align === 'string'
                ? { align: args.align as 'left' | 'center' | 'right' }
                : {}),
              ...(typeof args.numberFormat === 'string'
                ? {
                    numberFormat: args.numberFormat as
                      | 'general'
                      | 'currency'
                      | 'percent'
                      | 'number'
                      | 'date',
                  }
                : {}),
            },
          },
        },
        label: `Formatting range ${String(args.range || 'A1')}`,
      };
    case 'sheet_add_sheet':
      return {
        command: {
          type: 'sheet.addSheet',
          payload: { name: String(args.name || 'NewSheet') },
        },
        label: `Adding sheet "${String(args.name || 'NewSheet')}"`,
      };
    case 'sheet_insert_chart':
      return {
        command: {
          type: 'sheet.insertChart',
          payload: {
            sheetId: typeof args.sheetId === 'string' ? args.sheetId : undefined,
            chartType: (args.chartType as 'bar' | 'line' | 'pie' | 'area') || 'bar',
            title: String(args.title || 'Chart'),
            dataRange: String(args.dataRange || 'A1:B5'),
          },
        },
        label: `Inserting ${String(args.chartType || 'bar')} chart`,
      };
    case 'sheet_sort_range':
      return {
        command: {
          type: 'sheet.sortRange',
          payload: {
            range: String(args.range || 'A1:D10'),
            columnIndex: Number(args.columnIndex ?? 0),
            direction: args.direction === 'desc' ? 'desc' : 'asc',
            hasHeader: args.hasHeader !== false,
          },
        },
        label: `Sorting ${String(args.range || '')}`,
      };
    case 'sheet_add_conditional_rule':
      return {
        command: {
          type: 'sheet.addConditionalRule',
          payload: {
            range: String(args.range || 'B2:B10'),
            operator:
              (args.operator as 'gt' | 'lt' | 'eq' | 'contains' | 'bar' | 'colorScale') || 'gt',
            value: String(args.value ?? '0'),
            bgColor: String(args.bgColor || '#DCFCE7'),
            textColor: String(args.textColor || '#166534'),
          },
        },
        label: `Adding conditional format on ${String(args.range || '')}`,
      };
    case 'sheet_add_validation':
      return {
        command: {
          type: 'sheet.addValidation',
          payload: {
            range: String(args.range || 'B2:B20'),
            values: Array.isArray(args.values) ? args.values.map(String) : ['Pending', 'Done'],
          },
        },
        label: `Adding dropdown list on ${String(args.range || '')}`,
      };
    case 'sheet_set_tab_color':
      return {
        command: {
          type: 'sheet.setTabColor',
          payload: {
            sheetId: typeof args.sheetId === 'string' ? args.sheetId : 'active',
            color: String(args.color || '#1F4E78'),
          },
        },
        label: 'Setting sheet tab color',
      };
    default:
      return null;
  }
}
