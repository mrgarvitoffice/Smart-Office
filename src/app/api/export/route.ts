import {
  AlignmentType,
  Document as DocxDocument,
  Footer,
  Header,
  HeadingLevel,
  Packer,
  PageBreak,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import { jsPDF } from 'jspdf';
import PptxGenJS from 'pptxgenjs';
import * as XLSX from 'xlsx';
import { parseCellRef } from '@/lib/cell-utils';
import { evaluateWorkbook, formatCellDisplay } from '@/lib/excel/formula-engine';
import { getDeckTheme } from '@/lib/themes';
import type {
  DeckDocument,
  DocDocument,
  SheetDocument,
  SmartDocument,
} from '@/types/documents';

export const runtime = 'nodejs';

function hex6(color: string | undefined, fallback = '0F172A'): string {
  if (!color || color === 'transparent') return fallback;
  const cleaned = color.replace('#', '').trim();
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) return cleaned.toUpperCase();
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    return cleaned
      .split('')
      .map((c) => c + c)
      .join('')
      .toUpperCase();
  }
  return fallback;
}

async function exportPptx(deck: DeckDocument): Promise<Buffer> {
  const pptx = new PptxGenJS();
  pptx.title = deck.title;
  pptx.layout = deck.aspectRatio === '4:3' ? 'LAYOUT_4x3' : 'LAYOUT_16x9';
  const theme = getDeckTheme(deck.themeId);

  for (const slide of deck.slides) {
    const s = pptx.addSlide();
    const bgHex = hex6(slide.background?.color || theme.bg, 'FFFFFF');
    s.background = { color: bgHex };

    if (slide.speakerNotes) {
      s.addNotes(slide.speakerNotes);
    }

    const sorted = [...slide.elements].sort((a, b) => (a.zIndex ?? 0) - (b.zIndex ?? 0));
    for (const el of sorted) {
      const x = el.x / 96;
      const y = el.y / 96;
      const w = Math.max(0.2, el.width / 96);
      const h = Math.max(0.15, el.height / 96);

      if (el.type === 'text') {
        s.addText(el.text, {
          x,
          y,
          w,
          h,
          fontFace: el.fontFamily || 'Arial',
          fontSize: Math.max(9, Math.round(el.fontSize * 0.75)),
          bold: el.fontWeight === 'bold',
          italic: el.fontStyle === 'italic',
          underline: el.textDecoration === 'underline' ? { style: 'sng' } : undefined,
          color: hex6(el.color, hex6(theme.bodyColor)),
          align: el.align || 'left',
          valign: el.verticalAlign || 'top',
          fill: el.backgroundColor ? { color: hex6(el.backgroundColor) } : undefined,
          margin: 0.06,
        });
      } else if (el.type === 'shape') {
        const shapeMap: Record<string, PptxGenJS.SHAPE_NAME> = {
          rect: pptx.ShapeType.rect,
          roundRect: pptx.ShapeType.roundRect,
          pill: pptx.ShapeType.roundRect,
          diamond: pptx.ShapeType.diamond,
          circle: pptx.ShapeType.ellipse,
          triangle: pptx.ShapeType.triangle,
          arrowRight: pptx.ShapeType.rightArrow,
          arrowDown: pptx.ShapeType.downArrow,
          star: pptx.ShapeType.star5,
          line: pptx.ShapeType.line,
        };
        const shapeName = shapeMap[el.shapeType] || pptx.ShapeType.rect;
        s.addShape(shapeName, {
          x,
          y,
          w,
          h,
          fill:
            el.fill && el.fill !== 'transparent'
              ? { color: hex6(el.fill) }
              : undefined,
          line:
            el.stroke && el.stroke !== 'transparent' && el.strokeWidth > 0
              ? { color: hex6(el.stroke), width: el.strokeWidth }
              : el.shapeType === 'line'
                ? { color: hex6(el.fill), width: 2 }
                : undefined,
        });
        if (el.text) {
          s.addText(el.text, {
            x,
            y,
            w,
            h,
            align: 'center',
            valign: 'middle',
            color: hex6(el.textColor, 'FFFFFF'),
            fontSize: Math.round((el.fontSize || 15) * 0.75),
          });
        }
      } else if (el.type === 'image') {
        try {
          if (el.src.startsWith('data:image/png') || el.src.startsWith('data:image/jpeg')) {
            s.addImage({ data: el.src, x, y, w, h });
          } else if (el.src.startsWith('http://') || el.src.startsWith('https://')) {
            s.addImage({ path: el.src, x, y, w, h });
          } else {
            s.addShape(pptx.ShapeType.roundRect, {
              x,
              y,
              w,
              h,
              fill: { color: hex6(theme.surface) },
              line: { color: hex6(theme.borderColor), width: 1 },
            });
            s.addText(el.alt || 'Visual', {
              x,
              y,
              w,
              h,
              align: 'center',
              valign: 'middle',
              color: hex6(theme.titleColor),
              fontSize: 13,
            });
          }
        } catch {
          // Graceful fallback if remote image fetch fails
        }
      } else if (el.type === 'chart') {
        const chartMap: Record<string, PptxGenJS.CHART_NAME> = {
          bar: pptx.ChartType.bar,
          line: pptx.ChartType.line,
          pie: pptx.ChartType.pie,
          area: pptx.ChartType.area,
        };
        const labels = el.data.map((d) => d.label);
        const series: { name: string; labels: string[]; values: number[] }[] = [
          {
            name: el.seriesNames?.[0] || 'Value',
            labels,
            values: el.data.map((d) => d.value),
          },
        ];
        if (el.data.some((d) => typeof d.series2 === 'number')) {
          series.push({
            name: el.seriesNames?.[1] || 'Series 2',
            labels,
            values: el.data.map((d) => d.series2 ?? 0),
          });
        }
        s.addChart(chartMap[el.chartType] || pptx.ChartType.bar, series, {
          x,
          y,
          w,
          h,
          showTitle: Boolean(el.title),
          title: el.title,
          showLegend: el.showLegend ?? true,
          chartColors: (el.colors || theme.chartPalette).map((c) => hex6(c)),
        });
      } else if (el.type === 'table') {
        const tableRows: PptxGenJS.TableRow[] = el.rows.map((row, rIdx) =>
          row.map((cell) => ({
            text: cell,
            options: {
              fill: {
                color:
                  rIdx === 0 && (el.headerRow ?? true)
                    ? hex6(el.headerBg || theme.accentColor)
                    : rIdx % 2 === 1
                      ? hex6(el.altRowBg || theme.surface)
                      : hex6(el.cellBg || theme.bg),
              },
              color:
                rIdx === 0 && (el.headerRow ?? true)
                  ? hex6(el.headerColor, 'FFFFFF')
                  : hex6(el.textColor || theme.bodyColor),
              bold: rIdx === 0 && (el.headerRow ?? true),
              fontSize: Math.round((el.fontSize || 14) * 0.75),
            },
          }))
        );
        s.addTable(tableRows, { x, y, w, h });
      }
    }
  }

  const out = await pptx.write({ outputType: 'nodebuffer' });
  return Buffer.isBuffer(out) ? out : Buffer.from(out as Uint8Array);
}

function tiptapInlineRuns(content: Record<string, unknown>[] | undefined): TextRun[] {
  if (!Array.isArray(content)) return [];
  const runs: TextRun[] = [];
  for (const node of content) {
    if (node.type === 'text' && typeof node.text === 'string') {
      const marks = (node.marks as { type: string; attrs?: Record<string, unknown> }[]) || [];
      const bold = marks.some((m) => m.type === 'bold');
      const italic = marks.some((m) => m.type === 'italic');
      const underline = marks.some((m) => m.type === 'underline');
      const strike = marks.some((m) => m.type === 'strike');
      const textStyle = marks.find((m) => m.type === 'textStyle')?.attrs;
      const color =
        typeof textStyle?.color === 'string' ? hex6(textStyle.color) : undefined;
      runs.push(
        new TextRun({
          text: node.text,
          bold,
          italics: italic,
          underline: underline ? {} : undefined,
          strike,
          color,
        })
      );
    } else if (node.type === 'hardBreak') {
      runs.push(new TextRun({ break: 1 }));
    }
  }
  return runs;
}

async function exportDocx(doc: DocDocument): Promise<Buffer> {
  const nodes = ((doc.content?.content as Record<string, unknown>[]) || []) as Record<
    string,
    unknown
  >[];
  const children: (Paragraph | Table)[] = [];

  const alignMap: Record<string, (typeof AlignmentType)[keyof typeof AlignmentType]> = {
    left: AlignmentType.LEFT,
    center: AlignmentType.CENTER,
    right: AlignmentType.RIGHT,
    justify: AlignmentType.JUSTIFIED,
  };

  for (const node of nodes) {
    const attrs = (node.attrs as Record<string, unknown>) || {};
    const alignment = typeof attrs.textAlign === 'string' ? alignMap[attrs.textAlign] : undefined;

    if (node.type === 'heading') {
      const lvl = attrs.level === 2 ? HeadingLevel.HEADING_2 : attrs.level === 3 ? HeadingLevel.HEADING_3 : HeadingLevel.HEADING_1;
      children.push(
        new Paragraph({
          heading: lvl,
          alignment,
          children: tiptapInlineRuns(node.content as Record<string, unknown>[]),
        })
      );
    } else if (node.type === 'paragraph') {
      children.push(
        new Paragraph({
          alignment,
          children: tiptapInlineRuns(node.content as Record<string, unknown>[]),
        })
      );
    } else if (node.type === 'bulletList' || node.type === 'orderedList') {
      const items = (node.content as Record<string, unknown>[]) || [];
      items.forEach((li, idx) => {
        const innerPara = ((li.content as Record<string, unknown>[]) || [])[0];
        const runs = tiptapInlineRuns(innerPara?.content as Record<string, unknown>[]);
        children.push(
          new Paragraph({
            bullet: node.type === 'bulletList' ? { level: 0 } : undefined,
            children:
              node.type === 'orderedList'
                ? [new TextRun({ text: `${idx + 1}. ` }), ...runs]
                : runs,
          })
        );
      });
    } else if (node.type === 'blockquote') {
      const inner = ((node.content as Record<string, unknown>[]) || [])[0];
      children.push(
        new Paragraph({
          indent: { left: 480 },
          children: tiptapInlineRuns(inner?.content as Record<string, unknown>[]),
        })
      );
    } else if (node.type === 'horizontalRule') {
      children.push(new Paragraph({ children: [new PageBreak()] }));
    } else if (node.type === 'table') {
      const trNodes = (node.content as Record<string, unknown>[]) || [];
      const rows = trNodes.map((tr) => {
        const cellNodes = (tr.content as Record<string, unknown>[]) || [];
        return new TableRow({
          children: cellNodes.map((cell) => {
            const para = ((cell.content as Record<string, unknown>[]) || [])[0];
            return new TableCell({
              width: { size: Math.floor(100 / Math.max(1, cellNodes.length)), type: WidthType.PERCENTAGE },
              children: [
                new Paragraph({
                  children: tiptapInlineRuns(para?.content as Record<string, unknown>[]),
                }),
              ],
            });
          }),
        });
      });
      if (rows.length > 0) {
        children.push(new Table({ rows, width: { size: 100, type: WidthType.PERCENTAGE } }));
      }
    }
  }

  const docx = new DocxDocument({
    sections: [
      {
        headers: doc.pageLayout.headerText
          ? {
              default: new Header({
                children: [new Paragraph({ children: [new TextRun(doc.pageLayout.headerText)] })],
              }),
            }
          : undefined,
        footers: doc.pageLayout.footerText
          ? {
              default: new Footer({
                children: [new Paragraph({ children: [new TextRun(doc.pageLayout.footerText)] })],
              }),
            }
          : undefined,
        children:
          children.length > 0
            ? children
            : [new Paragraph({ children: [new TextRun(doc.title)] })],
      },
    ],
  });

  return Packer.toBuffer(docx);
}

function exportXlsx(workbook: SheetDocument): Buffer {
  const wb = XLSX.utils.book_new();
  const evaluated = evaluateWorkbook(workbook);

  for (const tab of workbook.sheets) {
    const ws: XLSX.WorkSheet = {};
    let maxRow = 0;
    let maxCol = 0;
    const evalMap = evaluated[tab.id] || {};

    for (const [ref, cell] of Object.entries(tab.cells)) {
      const pos = parseCellRef(ref);
      if (!pos) continue;
      if (pos.row > maxRow) maxRow = pos.row;
      if (pos.col > maxCol) maxCol = pos.col;

      const evalVal = evalMap[ref];
      if (cell.raw.startsWith('=')) {
        ws[ref] = {
          t: typeof evalVal === 'number' ? 'n' : 's',
          v: evalVal ?? '',
          f: cell.raw.slice(1),
        };
      } else {
        const asNum = Number(cell.raw);
        if (!Number.isNaN(asNum) && cell.raw.trim() !== '') {
          ws[ref] = { t: 'n', v: asNum };
        } else {
          ws[ref] = { t: 's', v: cell.raw };
        }
      }
    }

    ws['!ref'] = XLSX.utils.encode_range({
      s: { r: 0, c: 0 },
      e: { r: maxRow, c: maxCol },
    });
    XLSX.utils.book_append_sheet(wb, ws, tab.name.slice(0, 31));
  }

  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
}

function exportPdf(doc: SmartDocument): Buffer {
  if (doc.type === 'ppt') {
    const pdf = new jsPDF({ orientation: 'landscape', unit: 'pt', format: [960, 540] });
    const theme = getDeckTheme(doc.themeId);

    doc.slides.forEach((slide, idx) => {
      if (idx > 0) pdf.addPage([960, 540], 'landscape');
      const bg = slide.background?.color || theme.bg;
      pdf.setFillColor(bg);
      pdf.rect(0, 0, 960, 540, 'F');

      const sorted = [...slide.elements].sort((a, b) => (a.zIndex ?? 0) - (b.zIndex ?? 0));
      for (const el of sorted) {
        if (el.type === 'shape' && el.fill && el.fill !== 'transparent') {
          pdf.setFillColor(el.fill);
          pdf.rect(el.x, el.y, el.width, el.height, 'F');
        } else if (el.type === 'text') {
          pdf.setTextColor(el.color || theme.bodyColor);
          pdf.setFontSize(Math.max(10, el.fontSize));
          const lines = pdf.splitTextToSize(el.text, Math.max(40, el.width - 16));
          pdf.text(lines, el.x + 8, el.y + el.fontSize + 4);
        } else if (el.type === 'table') {
          let y = el.y;
          const rowH = el.height / Math.max(1, el.rows.length);
          const colW = el.width / Math.max(1, el.rows[0]?.length || 1);
          el.rows.forEach((row) => {
            row.forEach((cell, cIdx) => {
              pdf.setDrawColor('#CBD5E1');
              pdf.rect(el.x + cIdx * colW, y, colW, rowH);
              pdf.setFontSize(12);
              pdf.setTextColor(theme.bodyColor);
              pdf.text(String(cell).slice(0, 32), el.x + cIdx * colW + 6, y + 18);
            });
            y += rowH;
          });
        } else if (el.type === 'chart') {
          pdf.setDrawColor(theme.borderColor);
          pdf.rect(el.x, el.y, el.width, el.height);
          pdf.setTextColor(theme.titleColor);
          pdf.setFontSize(14);
          pdf.text(`${el.title} (${el.chartType} chart)`, el.x + 12, el.y + 24);
          el.data.forEach((pt, i) => {
            pdf.setFontSize(11);
            pdf.text(`• ${pt.label}: ${pt.value}`, el.x + 16, el.y + 48 + i * 18);
          });
        }
      }
    });

    return Buffer.from(pdf.output('arraybuffer'));
  }

  if (doc.type === 'word') {
    const pdf = new jsPDF({
      orientation: doc.pageLayout.orientation,
      unit: 'pt',
      format: doc.pageLayout.size.toLowerCase() as 'a4' | 'letter',
    });
    let y = 64;
    const maxW = doc.pageLayout.orientation === 'portrait' ? 480 : 700;
    const nodes = (doc.content?.content as Record<string, unknown>[]) || [];
    pdf.setFontSize(18);
    pdf.text(doc.title, 56, y);
    y += 28;
    for (const node of nodes) {
      const text = JSON.stringify(node)
        .replace(/<[^>]+>/g, '')
        .slice(0, 400);
      const plain = Array.isArray(node.content)
        ? (node.content as { text?: string }[]).map((c) => c.text || '').join('')
        : text;
      if (!plain) continue;
      pdf.setFontSize(node.type === 'heading' ? 15 : 11);
      const lines = pdf.splitTextToSize(plain, maxW);
      if (y + lines.length * 16 > 760) {
        pdf.addPage();
        y = 56;
      }
      pdf.text(lines, 56, y);
      y += lines.length * 16 + 8;
    }
    return Buffer.from(pdf.output('arraybuffer'));
  }

  // Excel PDF
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const evaluated = evaluateWorkbook(doc);
  const tab = doc.sheets.find((s) => s.id === doc.activeSheetId) || doc.sheets[0];
  pdf.setFontSize(14);
  pdf.text(`${doc.title} — ${tab.name}`, 40, 42);
  let y = 72;
  const evalMap = evaluated[tab.id] || {};
  for (let r = 0; r < 25; r++) {
    let rowHasVal = false;
    for (let c = 0; c < 8; c++) {
      const ref = `${String.fromCharCode(65 + c)}${r + 1}`;
      const cell = tab.cells[ref];
      if (cell) {
        rowHasVal = true;
        const txt = formatCellDisplay(evalMap[ref], cell.raw, cell.format);
        pdf.setFontSize(10);
        pdf.text(txt.slice(0, 18), 40 + c * 92, y);
      }
    }
    if (rowHasVal) y += 20;
    if (y > 540) break;
  }
  return Buffer.from(pdf.output('arraybuffer'));
}

export async function POST(req: Request) {
  try {
    const { document, format } = (await req.json()) as {
      document: SmartDocument;
      format: 'pptx' | 'docx' | 'xlsx' | 'pdf';
    };

    const safeTitle = (document.title || 'smart-office-export')
      .replace(/[^a-zA-Z0-9._ -]/g, '')
      .trim() || 'export';

    let buf: Buffer;
    let contentType: string;

    if (format === 'pptx' && document.type === 'ppt') {
      buf = await exportPptx(document);
      contentType = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
    } else if (format === 'docx' && document.type === 'word') {
      buf = await exportDocx(document);
      contentType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    } else if (format === 'xlsx' && document.type === 'excel') {
      buf = exportXlsx(document);
      contentType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    } else if (format === 'pdf') {
      buf = exportPdf(document);
      contentType = 'application/pdf';
    } else {
      return Response.json({ error: 'Unsupported document/format combination' }, { status: 400 });
    }

    return new Response(new Uint8Array(buf), {
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="${safeTitle}.${format}"`,
      },
    });
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : 'Export failed' },
      { status: 500 }
    );
  }
}
