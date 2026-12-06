import JSZip from 'jszip';
import mammoth from 'mammoth';
import * as XLSX from 'xlsx';
import { toCellRef } from '@/lib/cell-utils';
import { createId } from '@/lib/id';
import { buildElementsForLayout } from '@/lib/slide-layouts';
import { getDeckTheme } from '@/lib/themes';
import type { DeckDocument, DocDocument, SheetDocument, Slide } from '@/types/documents';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    if (!file) {
      return Response.json({ error: 'No file provided' }, { status: 400 });
    }

    const name = file.name;
    const ext = name.split('.').pop()?.toLowerCase() || '';
    const baseTitle = name.replace(/\.[^.]+$/, '') || 'Imported File';
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const now = Date.now();

    if (ext === 'docx') {
      const { value: rawText } = await mammoth.extractRawText({ buffer });
      const paragraphs = rawText
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);

      const contentNodes =
        paragraphs.length > 0
          ? paragraphs.map((p, idx) =>
              idx === 0
                ? { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: p }] }
                : { type: 'paragraph', content: [{ type: 'text', text: p }] }
            )
          : [{ type: 'paragraph', content: [{ type: 'text', text: '' }] }];

      const doc: DocDocument = {
        id: createId('doc'),
        type: 'word',
        title: baseTitle,
        createdAt: now,
        updatedAt: now,
        content: { type: 'doc', content: contentNodes },
        plainTextPreview: rawText.slice(0, 260),
        pageLayout: {
          size: 'A4',
          orientation: 'portrait',
          margins: { top: 72, right: 72, bottom: 72, left: 72 },
          headerText: baseTitle,
          footerText: 'Imported via Smart Office',
          showPageNumbers: true,
        },
      };
      return Response.json({ document: doc });
    }

    if (ext === 'xlsx' || ext === 'xls' || ext === 'csv') {
      const wb = XLSX.read(buffer, { type: 'buffer', cellFormula: true });
      const sheets = wb.SheetNames.map((sheetName) => {
        const ws = wb.Sheets[sheetName];
        const cells: Record<string, { raw: string }> = {};
        if (ws && ws['!ref']) {
          const range = XLSX.utils.decode_range(ws['!ref']);
          for (let r = range.s.r; r <= range.e.r; r++) {
            for (let c = range.s.c; c <= range.e.c; c++) {
              const addr = XLSX.utils.encode_cell({ r, c });
              const cellObj = ws[addr];
              if (!cellObj) continue;
              const raw = cellObj.f
                ? `=${cellObj.f}`
                : cellObj.v !== undefined
                  ? String(cellObj.v)
                  : '';
              if (raw !== '') {
                cells[toCellRef(r, c)] = { raw };
              }
            }
          }
        }
        return {
          id: createId('sheet'),
          name: sheetName,
          cells,
          colWidths: {},
          rowHeights: {},
          charts: [],
          conditionalRules: [],
        };
      });

      const doc: SheetDocument = {
        id: createId('xls'),
        type: 'excel',
        title: baseTitle,
        createdAt: now,
        updatedAt: now,
        activeSheetId: sheets[0]?.id || createId('sheet'),
        sheets:
          sheets.length > 0
            ? sheets
            : [
                {
                  id: createId('sheet'),
                  name: 'Sheet1',
                  cells: {},
                  colWidths: {},
                  rowHeights: {},
                  charts: [],
                  conditionalRules: [],
                },
              ],
      };
      return Response.json({ document: doc });
    }

    if (ext === 'pptx') {
      const zip = await JSZip.loadAsync(buffer);
      const slidePaths = Object.keys(zip.files)
        .filter((p) => /^ppt\/slides\/slide\d+\.xml$/.test(p))
        .sort((a, b) => {
          const na = parseInt(/slide(\d+)/.exec(a)?.[1] || '0', 10);
          const nb = parseInt(/slide(\d+)/.exec(b)?.[1] || '0', 10);
          return na - nb;
        });

      const theme = getDeckTheme('modern-slate');
      const slides: Slide[] = [];

      for (let i = 0; i < slidePaths.length; i++) {
        const xml = await zip.files[slidePaths[i]].async('text');
        const matches = Array.from(xml.matchAll(/<a:t>([\s\S]*?)<\/a:t>/g)).map((m) =>
          m[1]
            .replace(/&amp;/g, '&')
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .trim()
        );
        const title = matches[0] || `Slide ${i + 1}`;
        const body = matches.slice(1).join('\n');
        slides.push({
          id: createId('slide'),
          layout: i === 0 ? 'title' : 'title-content',
          transition: 'fade',
          speakerNotes: '',
          elements: buildElementsForLayout(
            i === 0 ? 'title' : 'title-content',
            theme,
            title,
            body || undefined
          ),
        });
      }

      const doc: DeckDocument = {
        id: createId('ppt'),
        type: 'ppt',
        title: baseTitle,
        createdAt: now,
        updatedAt: now,
        themeId: theme.id,
        aspectRatio: '16:9',
        slides:
          slides.length > 0
            ? slides
            : [
                {
                  id: createId('slide'),
                  layout: 'title',
                  transition: 'fade',
                  speakerNotes: '',
                  elements: buildElementsForLayout('title', theme, baseTitle, ''),
                },
              ],
      };
      return Response.json({ document: doc });
    }

    return Response.json(
      { error: 'Unsupported file type. Upload .pptx, .docx, .xlsx, or .csv.' },
      { status: 400 }
    );
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : 'Import failed' },
      { status: 500 }
    );
  }
}
