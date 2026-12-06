import { createId } from '@/lib/id';
import { buildElementsForLayout } from '@/lib/slide-layouts';
import { getDeckTheme } from '@/lib/themes';
import type {
  AppModuleType,
  DeckDocument,
  DocDocument,
  SheetDocument,
  SmartDocument,
} from '@/types/documents';

export function createBlankDeck(title = 'Untitled Presentation', themeId = 'modern-slate'): DeckDocument {
  const now = Date.now();
  const theme = getDeckTheme(themeId);
  return {
    id: createId('ppt'),
    type: 'ppt',
    title,
    createdAt: now,
    updatedAt: now,
    themeId,
    aspectRatio: '16:9',
    slides: [
      {
        id: createId('slide'),
        layout: 'title',
        transition: 'fade',
        speakerNotes: '',
        elements: buildElementsForLayout('title', theme, title, 'Created with Smart Office'),
      },
    ],
  };
}

export function createBlankDoc(title = 'Untitled Document'): DocDocument {
  const now = Date.now();
  return {
    id: createId('doc'),
    type: 'word',
    title,
    createdAt: now,
    updatedAt: now,
    content: {
      type: 'doc',
      content: [
        {
          type: 'heading',
          attrs: { level: 1 },
          content: [{ type: 'text', text: title }],
        },
        {
          type: 'paragraph',
          content: [{ type: 'text', text: 'Start typing here or ask Office AI to draft, format, or summarize.' }],
        },
      ],
    },
    plainTextPreview: `${title} — Start typing here or ask Office AI to draft, format, or summarize.`,
    pageLayout: {
      size: 'A4',
      orientation: 'portrait',
      margins: { top: 72, right: 72, bottom: 72, left: 72 },
      headerText: title,
      footerText: 'Smart Office Document',
      showPageNumbers: true,
      pageBorder: 'none',
    },
  };
}

export function createBlankSheet(title = 'Untitled Workbook'): SheetDocument {
  const now = Date.now();
  const sheetId = createId('sheet');
  return {
    id: createId('xls'),
    type: 'excel',
    title,
    createdAt: now,
    updatedAt: now,
    activeSheetId: sheetId,
    sheets: [
      {
        id: sheetId,
        name: 'Sheet1',
        cells: {},
        colWidths: {},
        rowHeights: {},
        charts: [],
        conditionalRules: [],
      },
    ],
  };
}

export type TemplateCategory = 'School & College' | 'Business' | 'Finance' | 'Career & Office';

export interface OfficeTemplate {
  id: string;
  type: AppModuleType;
  category: TemplateCategory;
  title: string;
  subtitle: string;
  badge: string;
  themeColor: string;
  popular?: boolean;
  create: () => SmartDocument;
}

function p(
  text: string,
  opts?: {
    align?: 'left' | 'center' | 'right';
    bold?: boolean;
    italic?: boolean;
    color?: string;
    fontSize?: string;
    fontFamily?: string;
  }
) {
  const marks: Record<string, unknown>[] = [];
  if (opts?.bold) marks.push({ type: 'bold' });
  if (opts?.italic) marks.push({ type: 'italic' });
  if (opts?.color || opts?.fontSize || opts?.fontFamily) {
    marks.push({
      type: 'textStyle',
      attrs: {
        ...(opts?.color ? { color: opts.color } : {}),
        ...(opts?.fontSize ? { fontSize: opts.fontSize } : {}),
        ...(opts?.fontFamily ? { fontFamily: opts.fontFamily } : {}),
      },
    });
  }
  return {
    type: 'paragraph',
    ...(opts?.align ? { attrs: { textAlign: opts.align } } : {}),
    content: text
      ? [{ type: 'text', text, ...(marks.length ? { marks } : {}) }]
      : [],
  };
}

function h(
  level: 1 | 2 | 3,
  text: string,
  opts?: { align?: 'left' | 'center' | 'right'; color?: string; fontFamily?: string }
) {
  const marks: Record<string, unknown>[] = [];
  if (opts?.color || opts?.fontFamily) {
    marks.push({
      type: 'textStyle',
      attrs: {
        ...(opts?.color ? { color: opts.color } : {}),
        ...(opts?.fontFamily ? { fontFamily: opts.fontFamily } : {}),
      },
    });
  }
  return {
    type: 'heading',
    attrs: { level, ...(opts?.align ? { textAlign: opts.align } : {}) },
    content: [{ type: 'text', text, ...(marks.length ? { marks } : {}) }],
  };
}

function tableNode(rows: string[][], headerRow = true) {
  return {
    type: 'table',
    content: rows.map((row, rIdx) => ({
      type: 'tableRow',
      content: row.map((cell) => ({
        type: rIdx === 0 && headerRow ? 'tableHeader' : 'tableCell',
        attrs: { colspan: 1, rowspan: 1 },
        content: [{ type: 'paragraph', content: cell ? [{ type: 'text', text: cell }] : [] }],
      })),
    })),
  };
}

export const OFFICE_TEMPLATES: OfficeTemplate[] = [
  // ==========================================
  // SCHOOL & COLLEGE TEMPLATES
  // ==========================================
  {
    id: 'tpl-college-front-page',
    type: 'word',
    category: 'School & College',
    title: 'College / School Front Page',
    subtitle: 'Double-bordered academic cover sheet with student & faculty submission table',
    badge: 'Popular Cover',
    themeColor: '#1E3A8A',
    popular: true,
    create: () => {
      const now = Date.now();
      return {
        id: createId('doc'),
        type: 'word',
        title: 'College Assignment Front Page',
        createdAt: now,
        updatedAt: now,
        templateId: 'tpl-college-front-page',
        plainTextPreview:
          'University / College Project Report Front Page — Department, Topic Title, Submitted By, Roll No, Submitted To, and Academic Session.',
        content: {
          type: 'doc',
          content: [
            h(1, 'NATIONAL INSTITUTE OF TECHNOLOGY', {
              align: 'center',
              color: '#1E3A8A',
              fontFamily: 'Georgia',
            }),
            p('DEPARTMENT OF COMPUTER SCIENCE & ENGINEERING', {
              align: 'center',
              bold: true,
              color: '#475569',
              fontSize: '14px',
            }),
            p('Accredited Grade "A+" Institution • Academic Session 2026–2027', {
              align: 'center',
              italic: true,
              color: '#64748B',
              fontSize: '12px',
            }),
            p('', { align: 'center' }),
            p('A PROJECT / PRACTICAL ASSIGNMENT REPORT ON', {
              align: 'center',
              bold: true,
              color: '#334155',
              fontSize: '14px',
            }),
            h(2, '"AI-Assisted Smart Energy Forecasting System"', {
              align: 'center',
              color: '#0F172A',
              fontFamily: 'Georgia',
            }),
            p('Submitted in partial fulfillment of the requirements for the award of Bachelor of Technology (B.Tech)', {
              align: 'center',
              italic: true,
              color: '#475569',
              fontSize: '14px',
            }),
            p('', { align: 'center' }),
            tableNode(
              [
                ['Submitted By (Student Details)', 'Submitted To (Faculty Guide)'],
                ['Name: Aarav Sharma', 'Guide Name: Dr. Meera Verma'],
                ['Roll Number: 23CS1048', 'Designation: Associate Professor'],
                ['Semester / Section: VI Semester — Sec A', 'Department: Computer Science'],
                ['Course Code: CS-602 (Major Project)', 'Submission Date: December 2026'],
              ],
              true
            ),
            p('', { align: 'center' }),
            p('Student Signature: ______________________        Faculty Signature: ______________________', {
              align: 'center',
              bold: true,
              fontSize: '13px',
              color: '#1E293B',
            }),
          ],
        },
        pageLayout: {
          size: 'A4',
          orientation: 'portrait',
          margins: { top: 64, right: 64, bottom: 64, left: 64 },
          headerText: 'Academic Cover Page',
          footerText: 'Department of Computer Science & Engineering',
          showPageNumbers: false,
          pageBorder: 'double',
        },
      };
    },
  },
  {
    id: 'tpl-college-certificate-ppt',
    type: 'ppt',
    category: 'School & College',
    title: 'College Certificate (Framed PPT)',
    subtitle: 'Printable gold-framed Certificate of Achievement with crest & signatures',
    badge: 'Certificate',
    themeColor: '#B45309',
    popular: true,
    create: () => {
      const now = Date.now();
      const theme = getDeckTheme('executive-ivory');
      return {
        id: createId('ppt'),
        type: 'ppt',
        title: 'College Certificate of Achievement',
        createdAt: now,
        updatedAt: now,
        themeId: theme.id,
        aspectRatio: '16:9',
        templateId: 'tpl-college-certificate-ppt',
        slides: [
          {
            id: createId('slide'),
            layout: 'blank',
            transition: 'fade',
            speakerNotes: 'Customize recipient name, event/course title, and export as PDF or PPTX.',
            background: { type: 'solid', color: '#FAF8F5' },
            elements: [
              {
                id: createId('el'),
                type: 'shape',
                shapeType: 'rect',
                x: 24,
                y: 24,
                width: 912,
                height: 492,
                fill: 'transparent',
                stroke: '#92400E',
                strokeWidth: 4,
                zIndex: 1,
              },
              {
                id: createId('el'),
                type: 'shape',
                shapeType: 'rect',
                x: 34,
                y: 34,
                width: 892,
                height: 472,
                fill: 'transparent',
                stroke: '#D97706',
                strokeWidth: 1.5,
                zIndex: 2,
              },
              {
                id: createId('el'),
                type: 'shape',
                shapeType: 'star',
                x: 452,
                y: 52,
                width: 56,
                height: 56,
                fill: '#D97706',
                stroke: '#92400E',
                strokeWidth: 1,
                zIndex: 3,
              },
              {
                id: createId('el'),
                type: 'text',
                x: 80,
                y: 112,
                width: 800,
                height: 30,
                text: 'NATIONAL INSTITUTE OF TECHNOLOGY • ANNUAL TECH SYMPOSIUM',
                fontSize: 13,
                fontFamily: 'Plus Jakarta Sans',
                fontWeight: 'bold',
                fontStyle: 'normal',
                textDecoration: 'none',
                color: '#78350F',
                align: 'center',
                verticalAlign: 'middle',
                zIndex: 4,
              },
              {
                id: createId('el'),
                type: 'text',
                x: 80,
                y: 146,
                width: 800,
                height: 56,
                text: 'CERTIFICATE OF ACHIEVEMENT',
                fontSize: 36,
                fontFamily: 'Playfair Display',
                fontWeight: 'bold',
                fontStyle: 'normal',
                textDecoration: 'none',
                color: '#881337',
                align: 'center',
                verticalAlign: 'middle',
                zIndex: 5,
              },
              {
                id: createId('el'),
                type: 'text',
                x: 120,
                y: 210,
                width: 720,
                height: 28,
                text: 'This is proudly presented to',
                fontSize: 16,
                fontFamily: 'Playfair Display',
                fontStyle: 'italic',
                fontWeight: 'normal',
                textDecoration: 'none',
                color: '#57534E',
                align: 'center',
                verticalAlign: 'middle',
                zIndex: 6,
              },
              {
                id: createId('el'),
                type: 'text',
                x: 110,
                y: 244,
                width: 740,
                height: 58,
                text: 'Aarav Sharma',
                fontSize: 38,
                fontFamily: 'Playfair Display',
                fontWeight: 'bold',
                fontStyle: 'normal',
                textDecoration: 'underline',
                color: '#1C1917',
                align: 'center',
                verticalAlign: 'middle',
                zIndex: 7,
              },
              {
                id: createId('el'),
                type: 'text',
                x: 110,
                y: 312,
                width: 740,
                height: 70,
                text: 'for securing First Position in the Inter-College Hackathon & Research Showcase 2026 held at the Department of Computer Science.',
                fontSize: 16,
                fontFamily: 'Plus Jakarta Sans',
                fontWeight: 'normal',
                fontStyle: 'normal',
                textDecoration: 'none',
                color: '#3D3833',
                align: 'center',
                verticalAlign: 'top',
                lineHeight: 1.5,
                zIndex: 8,
              },
              {
                id: createId('el'),
                type: 'text',
                x: 96,
                y: 422,
                width: 240,
                height: 52,
                text: '______________________\nDr. Meera Verma\nFaculty Coordinator',
                fontSize: 13,
                fontFamily: 'Plus Jakarta Sans',
                fontWeight: 'bold',
                fontStyle: 'normal',
                textDecoration: 'none',
                color: '#1E1B18',
                align: 'center',
                verticalAlign: 'middle',
                zIndex: 9,
              },
              {
                id: createId('el'),
                type: 'text',
                x: 360,
                y: 422,
                width: 240,
                height: 52,
                text: 'December 6, 2026\nDate of Issue\nID: CERT-2026-048',
                fontSize: 12,
                fontFamily: 'Plus Jakarta Sans',
                fontWeight: 'normal',
                fontStyle: 'normal',
                textDecoration: 'none',
                color: '#78716C',
                align: 'center',
                verticalAlign: 'middle',
                zIndex: 10,
              },
              {
                id: createId('el'),
                type: 'text',
                x: 624,
                y: 422,
                width: 240,
                height: 52,
                text: '______________________\nProf. R. K. Nair\nDean / Principal',
                fontSize: 13,
                fontFamily: 'Plus Jakarta Sans',
                fontWeight: 'bold',
                fontStyle: 'normal',
                textDecoration: 'none',
                color: '#1E1B18',
                align: 'center',
                verticalAlign: 'middle',
                zIndex: 11,
              },
            ],
          },
        ],
      };
    },
  },
  {
    id: 'tpl-college-certificate-word',
    type: 'word',
    category: 'School & College',
    title: 'College Certificate (Word Landscape)',
    subtitle: 'Double-bordered Word certificate matching the same institution header',
    badge: 'Word Cert',
    themeColor: '#881337',
    popular: true,
    create: () => {
      const now = Date.now();
      return {
        id: createId('doc'),
        type: 'word',
        title: 'College Certificate of Merit',
        createdAt: now,
        updatedAt: now,
        templateId: 'tpl-college-certificate-word',
        plainTextPreview:
          'National Institute of Technology — Certificate of Merit & Participation awarded for Academic Excellence and Project Completion.',
        content: {
          type: 'doc',
          content: [
            h(1, 'NATIONAL INSTITUTE OF TECHNOLOGY', {
              align: 'center',
              color: '#1E3A8A',
              fontFamily: 'Georgia',
            }),
            p('DEPARTMENT OF COMPUTER SCIENCE & ENGINEERING', {
              align: 'center',
              bold: true,
              color: '#64748B',
              fontSize: '13px',
            }),
            p('', { align: 'center' }),
            h(1, 'CERTIFICATE OF COMPLETION', {
              align: 'center',
              color: '#881337',
              fontFamily: 'Georgia',
            }),
            p('This certificate is hereby awarded to', {
              align: 'center',
              italic: true,
              color: '#475569',
              fontSize: '16px',
            }),
            h(2, 'Aarav Sharma (Roll No. 23CS1048)', {
              align: 'center',
              color: '#0F172A',
              fontFamily: 'Georgia',
            }),
            p(
              'for successfully completing the B.Tech Minor Research Project & Practical Seminar in "AI-Assisted Smart Energy Forecasting" with Distinction during the Academic Session 2026–2027.',
              {
                align: 'center',
                color: '#334155',
                fontSize: '16px',
              }
            ),
            p('', { align: 'center' }),
            tableNode(
              [
                ['Project Guide', 'Head of Department', 'Principal / Dean'],
                ['Dr. Meera Verma', 'Prof. S. Kulkarni', 'Prof. R. K. Nair'],
                ['Signature: __________', 'Signature: __________', 'Signature: __________'],
              ],
              true
            ),
          ],
        },
        pageLayout: {
          size: 'A4',
          orientation: 'landscape',
          margins: { top: 64, right: 64, bottom: 64, left: 64 },
          headerText: 'Certificate ID: NIT-CSE-2026-048',
          footerText: 'Official Institutional Certificate • Verified',
          showPageNumbers: false,
          pageBorder: 'double',
        },
      };
    },
  },
  {
    id: 'tpl-student-marks-gpa',
    type: 'excel',
    category: 'School & College',
    title: 'Student Marks & GPA Sheet',
    subtitle: 'Live =SUM, =AVERAGE & =IF Grade formulas across subjects + Bar Chart',
    badge: 'Formulas',
    themeColor: '#2563EB',
    popular: true,
    create: () => {
      const now = Date.now();
      const sheetId = createId('sheet');
      return {
        id: createId('xls'),
        type: 'excel',
        title: 'Semester VI Grade & GPA Sheet',
        createdAt: now,
        updatedAt: now,
        templateId: 'tpl-student-marks-gpa',
        activeSheetId: sheetId,
        sheets: [
          {
            id: sheetId,
            name: 'Marks Card',
            cells: {
              A1: { raw: 'Subject', format: { bold: true, bgColor: '#1E3A8A', color: '#FFFFFF' } },
              B1: { raw: 'Mid-Term (30)', format: { bold: true, bgColor: '#1E3A8A', color: '#FFFFFF', align: 'right' } },
              C1: { raw: 'Final Exam (50)', format: { bold: true, bgColor: '#1E3A8A', color: '#FFFFFF', align: 'right' } },
              D1: { raw: 'Lab/Assign (20)', format: { bold: true, bgColor: '#1E3A8A', color: '#FFFFFF', align: 'right' } },
              E1: { raw: 'Total (100)', format: { bold: true, bgColor: '#1E3A8A', color: '#FFFFFF', align: 'right' } },
              F1: { raw: 'Grade', format: { bold: true, bgColor: '#1E3A8A', color: '#FFFFFF', align: 'center' } },

              A2: { raw: 'Data Structures' },
              B2: { raw: '26' },
              C2: { raw: '44' },
              D2: { raw: '19' },
              E2: { raw: '=SUM(B2:D2)', format: { bold: true } },
              F2: { raw: '=IF(E2>=85,"A+",IF(E2>=75,"A","B"))', format: { align: 'center', bold: true } },

              A3: { raw: 'Operating Systems' },
              B3: { raw: '24' },
              C3: { raw: '41' },
              D3: { raw: '18' },
              E3: { raw: '=SUM(B3:D3)', format: { bold: true } },
              F3: { raw: '=IF(E3>=85,"A+",IF(E3>=75,"A","B"))', format: { align: 'center', bold: true } },

              A4: { raw: 'Database Systems' },
              B4: { raw: '27' },
              C4: { raw: '46' },
              D4: { raw: '19' },
              E4: { raw: '=SUM(B4:D4)', format: { bold: true } },
              F4: { raw: '=IF(E4>=85,"A+",IF(E4>=75,"A","B"))', format: { align: 'center', bold: true } },

              A5: { raw: 'Machine Learning' },
              B5: { raw: '28' },
              C5: { raw: '45' },
              D5: { raw: '18' },
              E5: { raw: '=SUM(B5:D5)', format: { bold: true } },
              F5: { raw: '=IF(E5>=85,"A+",IF(E5>=75,"A","B"))', format: { align: 'center', bold: true } },

              A6: { raw: 'Computer Networks' },
              B6: { raw: '22' },
              C6: { raw: '38' },
              D6: { raw: '17' },
              E6: { raw: '=SUM(B6:D6)', format: { bold: true } },
              F6: { raw: '=IF(E6>=85,"A+",IF(E6>=75,"A","B"))', format: { align: 'center', bold: true } },

              A7: { raw: 'Average Score', format: { bold: true, bgColor: '#EFF6FF' } },
              B7: { raw: '=AVERAGE(B2:B6)', format: { bold: true, numberFormat: 'number', bgColor: '#EFF6FF' } },
              C7: { raw: '=AVERAGE(C2:C6)', format: { bold: true, numberFormat: 'number', bgColor: '#EFF6FF' } },
              D7: { raw: '=AVERAGE(D2:D6)', format: { bold: true, numberFormat: 'number', bgColor: '#EFF6FF' } },
              E7: { raw: '=AVERAGE(E2:E6)', format: { bold: true, numberFormat: 'number', bgColor: '#EFF6FF' } },
              F7: { raw: '=IF(E7>=85,"Distinction","First Class")', format: { bold: true, align: 'center', bgColor: '#EFF6FF' } },
            },
            colWidths: { 0: 170, 1: 110, 2: 115, 3: 115, 4: 100, 5: 100 },
            rowHeights: {},
            charts: [
              {
                id: createId('chart'),
                type: 'bar',
                title: 'Subject-Wise Mid-Term vs Final Marks',
                dataRange: 'A1:C6',
                x: 40,
                y: 235,
                width: 480,
                height: 250,
              },
            ],
            conditionalRules: [],
          },
        ],
      };
    },
  },
  {
    id: 'tpl-college-seminar-ppt',
    type: 'ppt',
    category: 'School & College',
    title: 'College Seminar / Science Deck',
    subtitle: 'Abstract, methodology, results bar chart, comparison table & conclusion',
    badge: '5 Slides',
    themeColor: '#0EA5E9',
    create: () => {
      const now = Date.now();
      const theme = getDeckTheme('modern-slate');
      return {
        id: createId('ppt'),
        type: 'ppt',
        title: 'Academic Seminar Presentation',
        createdAt: now,
        updatedAt: now,
        themeId: theme.id,
        aspectRatio: '16:9',
        templateId: 'tpl-college-seminar-ppt',
        slides: [
          {
            id: createId('slide'),
            layout: 'title',
            transition: 'fade',
            speakerNotes: 'Introduce topic, department, and presenter name.',
            elements: buildElementsForLayout(
              'title',
              theme,
              'Edge AI for Smart Campus Energy',
              'Seminar Presentation • Department of Computer Science • 2026'
            ),
          },
          {
            id: createId('slide'),
            layout: 'bento-grid',
            transition: 'push',
            speakerNotes: 'Summarize core thesis, challenge, and research objectives.',
            elements: buildElementsForLayout('bento-grid', theme, 'Research Motivation & Objectives', undefined, {
              cards: [
                {
                  metric: '62%',
                  title: 'HVAC & Lighting Peak Waste',
                  body: 'Legacy campus blocks run static schedules without real-time occupancy awareness.',
                },
                {
                  metric: '<50ms',
                  title: 'On-Device Edge Latency',
                  body: 'Quantized local inference predicts hourly load curves with zero cloud dependency.',
                },
                {
                  metric: '15 sec',
                  title: 'Live IoT Telemetry',
                  body: 'Continuous smart meter, solar inverter & thermal zone sampling.',
                },
                {
                  metric: '24.8%',
                  title: 'Verified kWh Reduction',
                  body: 'Tariff-aware battery dispatch cuts peak demand utility charges.',
                },
              ],
            }),
          },
          {
            id: createId('slide'),
            layout: 'flowchart',
            transition: 'wipe',
            speakerNotes: 'Explain end-to-end Edge AI control architecture.',
            elements: buildElementsForLayout('flowchart', theme, 'Proposed Edge AI Pipeline', undefined, {
              cards: [
                {
                  metric: 'Step 01',
                  title: 'Sensor Ingestion',
                  body: 'Aggregate smart meter & temperature telemetry via MQTT edge broker.',
                },
                {
                  metric: 'Step 02',
                  title: 'Demand Forecast',
                  body: 'Quantized LSTM predicts next 4-hour load and solar yield locally.',
                },
                {
                  metric: 'Step 03',
                  title: 'Policy Dispatch',
                  body: 'Optimize HVAC setpoints & battery discharge against peak tariffs.',
                },
                {
                  metric: 'Step 04',
                  title: 'Closed-Loop Audit',
                  body: 'Verify comfort bounds & log net kWh savings per campus wing.',
                },
              ],
            }),
          },
          {
            id: createId('slide'),
            layout: 'chart',
            transition: 'fade',
            speakerNotes: 'Discuss experimental results across benchmark buildings.',
            elements: buildElementsForLayout(
              'chart',
              theme,
              'Benchmark Energy Savings (%)',
              'Key Experimental Findings\n\n• Lab Block achieved 28% savings\n• Library HVAC optimized by 24%\n• Zero thermal comfort violations',
              {
                chartTitle: 'Energy Reduction by Campus Block (%)',
                chartData: [
                  { label: 'Admin', value: 19 },
                  { label: 'Library', value: 24 },
                  { label: 'Lab Block', value: 28 },
                  { label: 'Hostel', value: 22 },
                ],
              }
            ),
          },
          {
            id: createId('slide'),
            layout: 'title-content',
            transition: 'fade',
            speakerNotes: 'Summarize conclusion and future work.',
            elements: buildElementsForLayout(
              'title-content',
              theme,
              'Conclusion & Future Work',
              '• Lightweight edge inference cuts campus energy bills without cloud latency\n• Next step: Integrate rooftop solar inverter forecasting across 12 buildings\n• Thank you — Questions & Discussion'
            ),
          },
        ],
      };
    },
  },
  {
    id: 'tpl-formal-leave-letter',
    type: 'word',
    category: 'School & College',
    title: 'Formal Application / Leave Letter',
    subtitle: 'Official To/From, Subject & formal body ready for college or office',
    badge: 'Letter',
    themeColor: '#334155',
    create: () => {
      const now = Date.now();
      return {
        id: createId('doc'),
        type: 'word',
        title: 'Formal Leave Application Letter',
        createdAt: now,
        updatedAt: now,
        templateId: 'tpl-formal-leave-letter',
        plainTextPreview:
          'Formal Leave Application Letter addressed to Head of Department / Manager with dates and reason.',
        content: {
          type: 'doc',
          content: [
            p('December 6, 2026', { align: 'right', color: '#475569' }),
            p('To,', { bold: true }),
            p('The Head of Department / Principal'),
            p('Department of Computer Science, National Institute of Technology'),
            p(''),
            p('Subject: Application for Academic Leave from December 10 to December 12, 2026', {
              bold: true,
              color: '#1E3A8A',
            }),
            p(''),
            p('Respected Sir/Madam,'),
            p(
              'I am writing to respectfully request three days of leave from December 10 to December 12, 2026, as I have been invited to represent our department at the National Inter-University Innovation Finals in Bengaluru.'
            ),
            p(
              'I assure you that I will complete all pending coursework and lab assignments before departure and coordinate with my project teammates so no academic milestones are impacted.'
            ),
            p('Kindly grant me permission for the mentioned dates. I shall be highly grateful to you.'),
            p(''),
            p('Yours sincerely,', { bold: true }),
            p('Aarav Sharma (Roll No. 23CS1048)'),
            p('B.Tech Semester VI • Contact: +91-98XXX-XXXXX'),
          ],
        },
        pageLayout: {
          size: 'A4',
          orientation: 'portrait',
          margins: { top: 72, right: 72, bottom: 72, left: 72 },
          headerText: 'Official Application',
          footerText: '',
          showPageNumbers: false,
          pageBorder: 'none',
        },
      };
    },
  },

  // ==========================================
  // CAREER & PRODUCTIVITY TEMPLATES
  // ==========================================
  {
    id: 'tpl-ats-resume',
    type: 'word',
    category: 'Career & Office',
    title: 'Modern ATS Resume / CV',
    subtitle: 'Clean high-impact software/product resume with quantified experience & skills',
    badge: 'Resume',
    themeColor: '#0F172A',
    popular: true,
    create: () => {
      const now = Date.now();
      return {
        id: createId('doc'),
        type: 'word',
        title: 'Professional ATS Resume',
        createdAt: now,
        updatedAt: now,
        templateId: 'tpl-ats-resume',
        plainTextPreview:
          'Modern ATS-friendly Resume featuring Professional Summary, Core Technical Skills, Quantified Work Experience, and Education.',
        content: {
          type: 'doc',
          content: [
            h(1, 'PRIYA NAIR', { align: 'center', color: '#0F172A' }),
            p('Bengaluru, India  •  priya.nair@email.com  •  github.com/priyanair  •  +91-98XXX-XXXXX', {
              align: 'center',
              color: '#475569',
              fontSize: '13px',
            }),
            h(2, 'PROFESSIONAL SUMMARY', { color: '#2B579A' }),
            p(
              'Full-Stack Software Engineer with 3+ years of experience building low-latency TypeScript, Next.js, and Python AI applications serving 200K+ monthly active users.'
            ),
            h(2, 'CORE TECHNICAL SKILLS', { color: '#2B579A' }),
            tableNode(
              [
                ['Languages & Web', 'Cloud & Databases', 'AI & Tooling'],
                ['TypeScript, Python, Next.js, React, SQL', 'PostgreSQL, Redis, Docker, AWS, Vercel', 'Gemini API, LangGraph, Playwright, Git'],
              ],
              true
            ),
            h(2, 'EXPERIENCE', { color: '#2B579A' }),
            p('Software Engineer II — FinPulse Cloud (2024 – Present)', { bold: true }),
            {
              type: 'bulletList',
              content: [
                {
                  type: 'listItem',
                  content: [p('Architected real-time analytics dashboards reducing p95 load latency by 48% across 18 enterprise tenants.')],
                },
                {
                  type: 'listItem',
                  content: [p('Built automated reconciliation pipelines saving 140+ finance team hours every quarter.')],
                },
              ],
            },
            h(2, 'EDUCATION', { color: '#2B579A' }),
            p('B.Tech in Computer Science & Engineering — National Institute of Technology (CGPA: 9.1/10)', {
              bold: true,
            }),
          ],
        },
        pageLayout: {
          size: 'A4',
          orientation: 'portrait',
          margins: { top: 54, right: 60, bottom: 54, left: 60 },
          headerText: '',
          footerText: 'Priya Nair — Curriculum Vitae',
          showPageNumbers: false,
          pageBorder: 'none',
        },
      };
    },
  },
  {
    id: 'tpl-meeting-notes',
    type: 'word',
    category: 'Career & Office',
    title: 'Weekly Sync & Action Items',
    subtitle: 'Agenda, decisions log & owner table for team meetings',
    badge: 'Document',
    themeColor: '#3B6FD8',
    create: () => {
      const now = Date.now();
      return {
        id: createId('doc'),
        type: 'word',
        title: 'Product Weekly Sync Notes',
        createdAt: now,
        updatedAt: now,
        templateId: 'tpl-meeting-notes',
        plainTextPreview:
          'Meeting Agenda, Key Decisions, and Action Items with owners and due dates.',
        content: {
          type: 'doc',
          content: [
            h(1, 'Product Weekly Sync'),
            h(2, 'Key Decisions'),
            {
              type: 'bulletList',
              content: [
                { type: 'listItem', content: [p('Ship v2.4 onboarding checklist this Thursday')] },
                { type: 'listItem', content: [p('Prioritize latency optimization in reporting API')] },
              ],
            },
            h(2, 'Action Items'),
            tableNode(
              [
                ['Action Item', 'Owner', 'Due Date'],
                ['Finalize QA signoff', 'Aarav', 'Friday'],
                ['Publish API changelog', 'Priya', 'Monday'],
              ],
              true
            ),
          ],
        },
        pageLayout: {
          size: 'Letter',
          orientation: 'portrait',
          margins: { top: 72, right: 72, bottom: 72, left: 72 },
          headerText: 'Product Weekly Sync',
          footerText: 'Internal Team Notes',
          showPageNumbers: true,
          pageBorder: 'none',
        },
      };
    },
  },
  {
    id: 'tpl-cover-letter',
    type: 'word',
    category: 'Career & Office',
    title: 'Job Application Cover Letter',
    subtitle: 'Persuasive hiring-manager cover letter with quantified highlights',
    badge: 'Cover Letter',
    themeColor: '#1D4ED8',
    popular: true,
    create: () => {
      const now = Date.now();
      return {
        id: createId('doc'),
        type: 'word',
        title: 'Professional Cover Letter',
        createdAt: now,
        updatedAt: now,
        templateId: 'tpl-cover-letter',
        plainTextPreview:
          'Tailored Cover Letter addressed to Hiring Manager highlighting measurable engineering achievements.',
        content: {
          type: 'doc',
          content: [
            h(1, 'PRIYA NAIR', { color: '#1E3A8A' }),
            p('Bengaluru, India • priya.nair@email.com • linkedin.com/in/priyanair', {
              color: '#64748B',
              fontSize: '13px',
            }),
            p(''),
            p('December 6, 2026', { color: '#475569' }),
            p('Hiring Manager — Engineering & Product', { bold: true }),
            p('Apex Cloud Technologies'),
            p(''),
            p('Re: Application for Senior Full-Stack Engineer', { bold: true, color: '#1E3A8A' }),
            p(''),
            p('Dear Hiring Team,'),
            p(
              'I am excited to apply for the Senior Full-Stack Engineer role at Apex Cloud Technologies. Over the past 3+ years at FinPulse Cloud, I have built high-throughput TypeScript and Next.js platforms used daily by enterprise finance teams.'
            ),
            {
              type: 'bulletList',
              content: [
                {
                  type: 'listItem',
                  content: [p('Cut dashboard p95 query latency by 48% through streaming SSR and edge caching.')],
                },
                {
                  type: 'listItem',
                  content: [p('Led a 4-engineer migration to automated financial reconciliation saving 140+ hours/quarter.')],
                },
              ],
            },
            p(
              'I would welcome the opportunity to discuss how my background aligns with your 2027 product roadmap. Thank you for your time and consideration.'
            ),
            p(''),
            p('Warm regards,', { bold: true }),
            p('Priya Nair'),
          ],
        },
        pageLayout: {
          size: 'A4',
          orientation: 'portrait',
          margins: { top: 68, right: 72, bottom: 68, left: 72 },
          headerText: 'Priya Nair — Cover Letter',
          footerText: '',
          showPageNumbers: false,
          pageBorder: 'none',
        },
      };
    },
  },
  {
    id: 'tpl-career-portfolio-ppt',
    type: 'ppt',
    category: 'Career & Office',
    title: 'Interview & Career Portfolio Deck',
    subtitle: '5-slide interview showcase: Bio, Case Study, Impact Chart & 30-60-90 Plan',
    badge: '5 Slides',
    themeColor: '#4F46E5',
    popular: true,
    create: () => {
      const now = Date.now();
      const theme = getDeckTheme('royal-indigo');
      return {
        id: createId('ppt'),
        type: 'ppt',
        title: 'Career Portfolio & 30-60-90 Plan',
        createdAt: now,
        updatedAt: now,
        themeId: theme.id,
        aspectRatio: '16:9',
        templateId: 'tpl-career-portfolio-ppt',
        slides: [
          {
            id: createId('slide'),
            layout: 'title',
            transition: 'fade',
            speakerNotes: 'Introduce your background and core value proposition.',
            elements: buildElementsForLayout(
              'title',
              theme,
              'Priya Nair — Engineering Portfolio',
              'Senior Full-Stack Engineer • Performance, AI Workflows & Scale'
            ),
          },
          {
            id: createId('slide'),
            layout: 'bento-grid',
            transition: 'push',
            speakerNotes: 'Showcase flagship case study deliverables and impact metrics.',
            elements: buildElementsForLayout('bento-grid', theme, 'Flagship Case Study: FinPulse', undefined, {
              cards: [
                {
                  metric: '8.4s → 0.4s',
                  title: 'Latency Breakthrough',
                  body: 'Replaced synchronous SQL aggregations with streaming edge workers.',
                },
                {
                  metric: 'Zero CSV',
                  title: 'Live Formula Engine',
                  body: 'Auditable dependency graph eliminated manual spreadsheet copy errors.',
                },
                {
                  metric: '99.95%',
                  title: 'Production Reliability',
                  body: 'Automated failover and distributed snapshot replay across regions.',
                },
                {
                  metric: '2.8×',
                  title: 'Enterprise Retention',
                  body: 'Reduced churn across flagship Fortune 500 analyst teams.',
                },
              ],
            }),
          },
          {
            id: createId('slide'),
            layout: 'chart',
            transition: 'slide',
            speakerNotes: 'Highlight measurable quarterly impact.',
            elements: buildElementsForLayout(
              'chart',
              theme,
              'Measured Performance & Adoption Lift',
              'Key Impact Metrics\n\n• 2.8× weekly active enterprise users\n• 48% latency reduction\n• 140 hrs/quarter saved',
              {
                chartTitle: 'Weekly Active Teams (K)',
                chartData: [
                  { label: 'Q1', value: 18 },
                  { label: 'Q2', value: 31 },
                  { label: 'Q3', value: 44 },
                  { label: 'Q4', value: 52 },
                ],
              }
            ),
          },
          {
            id: createId('slide'),
            layout: 'timeline',
            transition: 'wipe',
            speakerNotes: 'Outline concrete first 90 days execution plan.',
            elements: buildElementsForLayout('timeline', theme, 'First 30–60–90 Day Plan', undefined, {
              cards: [
                {
                  metric: 'Days 1–30',
                  title: 'Listen & Ship',
                  body: 'Shadow customer calls, trace core bottlenecks & ship first production PR.',
                },
                {
                  metric: 'Days 31–60',
                  title: 'Own a Vertical',
                  body: 'Lead high-impact feature architecture with end-to-end observability.',
                },
                {
                  metric: 'Days 61–90',
                  title: 'Scale Velocity',
                  body: 'Mentor engineers, trim CI latency & deliver Q2 strategic milestones.',
                },
                {
                  metric: 'Day 90+',
                  title: 'Compound Impact',
                  body: 'Establish repeatable engineering excellence standards team-wide.',
                },
              ],
            }),
          },
          {
            id: createId('slide'),
            layout: 'quote',
            transition: 'fade',
            speakerNotes: 'Open floor for questions.',
            elements: buildElementsForLayout(
              'quote',
              theme,
              'Great systems feel effortless because every edge case is engineered upfront.',
              'Priya Nair • priya.nair@email.com • github.com/priyanair'
            ),
          },
        ],
      };
    },
  },
  {
    id: 'tpl-job-tracker-excel',
    type: 'excel',
    category: 'Career & Office',
    title: 'Job Application & Interview Tracker',
    subtitle: 'Track companies, salary targets & stages with =COUNTA / =COUNTIF formulas',
    badge: 'Tracker',
    themeColor: '#0284C7',
    popular: true,
    create: () => {
      const now = Date.now();
      const sheetId = createId('sheet');
      return {
        id: createId('xls'),
        type: 'excel',
        title: 'Job Search Tracker 2026',
        createdAt: now,
        updatedAt: now,
        templateId: 'tpl-job-tracker-excel',
        activeSheetId: sheetId,
        sheets: [
          {
            id: sheetId,
            name: 'Applications',
            cells: {
              A1: { raw: 'Company', format: { bold: true, bgColor: '#0369A1', color: '#FFFFFF' } },
              B1: { raw: 'Role', format: { bold: true, bgColor: '#0369A1', color: '#FFFFFF' } },
              C1: { raw: 'Base Salary ($)', format: { bold: true, bgColor: '#0369A1', color: '#FFFFFF', align: 'right' } },
              D1: { raw: 'Stage', format: { bold: true, bgColor: '#0369A1', color: '#FFFFFF', align: 'center' } },
              E1: { raw: 'Next Step', format: { bold: true, bgColor: '#0369A1', color: '#FFFFFF' } },

              A2: { raw: 'Apex Cloud' },
              B2: { raw: 'Senior Frontend Eng' },
              C2: { raw: '145000', format: { numberFormat: 'currency' } },
              D2: { raw: 'Interview', format: { align: 'center', bold: true, color: '#0369A1' } },
              E2: { raw: 'System Design — Tue' },

              A3: { raw: 'NovaGrid AI' },
              B3: { raw: 'Full-Stack Engineer' },
              C3: { raw: '155000', format: { numberFormat: 'currency' } },
              D3: { raw: 'Offer', format: { align: 'center', bold: true, color: '#15803D' } },
              E3: { raw: 'Reviewing Comp Package' },

              A4: { raw: 'Veloce Labs' },
              B4: { raw: 'Product Engineer' },
              C4: { raw: '138000', format: { numberFormat: 'currency' } },
              D4: { raw: 'Interview', format: { align: 'center', bold: true, color: '#0369A1' } },
              E4: { raw: 'Tech Screen Completed' },

              A5: { raw: 'FinPulse' },
              B5: { raw: 'Staff UI Engineer' },
              C5: { raw: '165000', format: { numberFormat: 'currency' } },
              D5: { raw: 'Applied', format: { align: 'center' } },
              E5: { raw: 'Follow up Friday' },

              A7: { raw: 'Total Applied', format: { bold: true, bgColor: '#F0F9FF' } },
              B7: { raw: '=COUNTA(A2:A5)', format: { bold: true, bgColor: '#F0F9FF' } },
              A8: { raw: 'Active Interviews', format: { bold: true, bgColor: '#F0F9FF' } },
              B8: { raw: '=COUNTIF(D2:D5,"Interview")', format: { bold: true, bgColor: '#F0F9FF' } },
              A9: { raw: 'Offers Received', format: { bold: true, bgColor: '#DCFCE7' } },
              B9: { raw: '=COUNTIF(D2:D5,"Offer")', format: { bold: true, bgColor: '#DCFCE7' } },
              C7: { raw: 'Avg Target Salary', format: { bold: true, align: 'right', bgColor: '#F0F9FF' } },
              D7: { raw: '=AVERAGE(C2:C5)', format: { bold: true, numberFormat: 'currency', bgColor: '#F0F9FF' } },
            },
            colWidths: { 0: 140, 1: 165, 2: 130, 3: 110, 4: 185 },
            rowHeights: {},
            charts: [],
            conditionalRules: [],
          },
        ],
      };
    },
  },
  {
    id: 'tpl-offer-compare-excel',
    type: 'excel',
    category: 'Career & Office',
    title: 'Job Offer & Compensation Compare',
    subtitle: 'Compare Base, Bonus %, Equity & Signing across offers with live Total Comp',
    badge: 'Formulas',
    themeColor: '#7C3AED',
    create: () => {
      const now = Date.now();
      const sheetId = createId('sheet');
      return {
        id: createId('xls'),
        type: 'excel',
        title: 'Job Offer Compensation Comparison',
        createdAt: now,
        updatedAt: now,
        templateId: 'tpl-offer-compare-excel',
        activeSheetId: sheetId,
        sheets: [
          {
            id: sheetId,
            name: 'Offers',
            cells: {
              A1: { raw: 'Company', format: { bold: true, bgColor: '#5B21B6', color: '#FFFFFF' } },
              B1: { raw: 'Base ($)', format: { bold: true, bgColor: '#5B21B6', color: '#FFFFFF', align: 'right' } },
              C1: { raw: 'Bonus %', format: { bold: true, bgColor: '#5B21B6', color: '#FFFFFF', align: 'right' } },
              D1: { raw: 'Equity / Yr ($)', format: { bold: true, bgColor: '#5B21B6', color: '#FFFFFF', align: 'right' } },
              E1: { raw: 'Signing ($)', format: { bold: true, bgColor: '#5B21B6', color: '#FFFFFF', align: 'right' } },
              F1: { raw: 'Year 1 Total ($)', format: { bold: true, bgColor: '#5B21B6', color: '#FFFFFF', align: 'right' } },

              A2: { raw: 'Offer A — NovaGrid' },
              B2: { raw: '155000', format: { numberFormat: 'currency' } },
              C2: { raw: '0.15', format: { numberFormat: 'percent' } },
              D2: { raw: '30000', format: { numberFormat: 'currency' } },
              E2: { raw: '15000', format: { numberFormat: 'currency' } },
              F2: { raw: '=B2*(1+C2)+D2+E2', format: { bold: true, numberFormat: 'currency', bgColor: '#F5F3FF' } },

              A3: { raw: 'Offer B — Apex Cloud' },
              B3: { raw: '145000', format: { numberFormat: 'currency' } },
              C3: { raw: '0.12', format: { numberFormat: 'percent' } },
              D3: { raw: '40000', format: { numberFormat: 'currency' } },
              E3: { raw: '10000', format: { numberFormat: 'currency' } },
              F3: { raw: '=B3*(1+C3)+D3+E3', format: { bold: true, numberFormat: 'currency', bgColor: '#F5F3FF' } },

              A4: { raw: 'Offer C — Current Role' },
              B4: { raw: '130000', format: { numberFormat: 'currency' } },
              C4: { raw: '0.10', format: { numberFormat: 'percent' } },
              D4: { raw: '15000', format: { numberFormat: 'currency' } },
              E4: { raw: '0', format: { numberFormat: 'currency' } },
              F4: { raw: '=B4*(1+C4)+D4+E4', format: { bold: true, numberFormat: 'currency', bgColor: '#F5F3FF' } },
            },
            colWidths: { 0: 175, 1: 115, 2: 95, 3: 120, 4: 110, 5: 135 },
            rowHeights: {},
            charts: [
              {
                id: createId('chart'),
                type: 'bar',
                title: 'Base vs Equity Comparison',
                dataRange: 'A1:B4',
                x: 40,
                y: 190,
                width: 480,
                height: 250,
              },
            ],
            conditionalRules: [],
          },
        ],
      };
    },
  },
  {
    id: 'tpl-performance-review',
    type: 'word',
    category: 'Career & Office',
    title: 'Performance Review / Appraisal',
    subtitle: 'Self-appraisal report with KPI target vs achieved table & growth plan',
    badge: 'Review',
    themeColor: '#0F766E',
    create: () => {
      const now = Date.now();
      return {
        id: createId('doc'),
        type: 'word',
        title: 'Annual Performance Self-Review',
        createdAt: now,
        updatedAt: now,
        templateId: 'tpl-performance-review',
        plainTextPreview:
          'Annual Performance Self-Appraisal with key deliverables, KPI impact table, and next-year career goals.',
        content: {
          type: 'doc',
          content: [
            h(1, 'Annual Performance Self-Review — 2026', { color: '#0F766E' }),
            p('Employee: Priya Nair  •  Role: Software Engineer II  •  Review Period: H2 2026', {
              color: '#475569',
              bold: true,
            }),
            h(2, '1. Executive Summary'),
            p(
              'Delivered three Tier-1 platform initiatives ahead of schedule while mentoring two junior engineers and improving core dashboard responsiveness by 48%.'
            ),
            h(2, '2. Key Goals & Measured Outcomes'),
            tableNode(
              [
                ['Goal / Initiative', 'Target Metric', 'Achieved', 'Rating'],
                ['Dashboard Latency Optimization', '< 400ms p95', '280ms p95 (-48%)', 'Exceeds'],
                ['Automated Billing Reconciliation', 'Zero P1 Incidents', '0 P1s, 140 hrs saved', 'Exceeds'],
                ['Cross-Team Mentorship', '2 Onboarding Guides', '2 Guides + Weekly Sync', 'Meets'],
              ],
              true
            ),
            h(2, '3. 2027 Growth Objectives'),
            {
              type: 'bulletList',
              content: [
                { type: 'listItem', content: [p('Lead architecture design for multi-region AI workflow orchestration.')] },
                { type: 'listItem', content: [p('Present two internal engineering tech talks on observability & testing.')] },
              ],
            },
          ],
        },
        pageLayout: {
          size: 'A4',
          orientation: 'portrait',
          margins: { top: 68, right: 68, bottom: 68, left: 68 },
          headerText: 'Performance Review — 2026',
          footerText: 'Confidential HR & Manager Review',
          showPageNumbers: true,
          pageBorder: 'none',
        },
      };
    },
  },
  {
    id: 'tpl-sop-guide',
    type: 'word',
    category: 'Career & Office',
    title: 'SOP & Employee Onboarding Guide',
    subtitle: 'Standard Operating Procedure with scope, checklist table & ownership',
    badge: 'SOP',
    themeColor: '#475569',
    create: () => {
      const now = Date.now();
      return {
        id: createId('doc'),
        type: 'word',
        title: 'Engineering Onboarding SOP',
        createdAt: now,
        updatedAt: now,
        templateId: 'tpl-sop-guide',
        plainTextPreview:
          'Standard Operating Procedure for new hire onboarding with Day-1 to Week-2 checklist table.',
        content: {
          type: 'doc',
          content: [
            h(1, 'SOP-04: New Engineer Onboarding Playbook'),
            h(2, '1. Purpose & Scope'),
            p(
              'This SOP ensures every new engineering hire completes security access, local environment setup, and first production PR smoothly within Week 1.'
            ),
            h(2, '2. Onboarding Checklist'),
            tableNode(
              [
                ['Milestone', 'Checklist Action', 'Owner', 'Target'],
                ['Access Setup', 'Provision GitHub, SSO, Cloud Sandbox & Slack', 'IT / Ops', 'Day 1'],
                ['Dev Environment', 'Run local setup script & verify test suite passes', 'Buddy', 'Day 2'],
                ['First PR', 'Ship starter ticket with peer code review', 'New Hire', 'Day 5'],
              ],
              true
            ),
          ],
        },
        pageLayout: {
          size: 'A4',
          orientation: 'portrait',
          margins: { top: 68, right: 68, bottom: 68, left: 68 },
          headerText: 'SOP-04 • Operations Playbook',
          footerText: 'Internal Standard Operating Procedure',
          showPageNumbers: true,
          pageBorder: 'none',
        },
      };
    },
  },

  // ==========================================
  // BUSINESS & STARTUP TEMPLATES
  // ==========================================
  {
    id: 'tpl-startup-pitch',
    type: 'ppt',
    category: 'Business',
    title: 'Startup Pitch Deck',
    subtitle: 'Problem, solution, traction chart, ask & 18-month roadmap across 5 slides',
    badge: '5 Slides',
    themeColor: '#EA580C',
    popular: true,
    create: () => {
      const now = Date.now();
      const theme = getDeckTheme('aurora-glass');
      return {
        id: createId('ppt'),
        type: 'ppt',
        title: 'Series A Pitch Deck',
        createdAt: now,
        updatedAt: now,
        themeId: theme.id,
        aspectRatio: '16:9',
        templateId: 'tpl-startup-pitch',
        slides: [
          {
            id: createId('slide'),
            layout: 'title',
            transition: 'fade',
            speakerNotes: 'Introduce the company vision and why now is the inflection point.',
            elements: buildElementsForLayout(
              'title',
              theme,
              'NovaGrid Energy',
              'AI-Orchestrated Microgrids for Commercial Campuses'
            ),
          },
          {
            id: createId('slide'),
            layout: 'comparison',
            transition: 'push',
            speakerNotes: 'Contrast legacy grid volatility against our autonomous controller.',
            elements: buildElementsForLayout('comparison', theme, 'Why Legacy Grids Break vs. NovaGrid', undefined, {
              leftColumn:
                'The Old Grid Bottleneck\n• Peak demand tariffs spike 38% annually\n• Unplanned outages cost sites $140K/hr\n• Static BMS ignores live utility pricing',
              rightColumn:
                'Autonomous NovaGrid Core\n• Sub-second solar + BESS AI dispatch\n• Zero hardware vendor lock-in\n• 27% verified net energy cost savings',
            }),
          },
          {
            id: createId('slide'),
            layout: 'kpi-stats',
            transition: 'wipe',
            speakerNotes: 'Highlight breakout traction milestones ahead of the chart.',
            elements: buildElementsForLayout('kpi-stats', theme, 'Commercial Velocity & Economics', undefined, {
              cards: [
                {
                  metric: '4.3×',
                  title: 'YoY ARR Growth',
                  body: 'Scaled from $1.4M to $6.1M ARR in 4 quarters',
                },
                {
                  metric: '98%',
                  title: 'Net Dollar Retention',
                  body: 'Land-and-expand across 19 enterprise campuses',
                },
                {
                  metric: '27%',
                  title: 'Utility Spend Cut',
                  body: 'Audited payback under 9 months per deployment',
                },
              ],
            }),
          },
          {
            id: createId('slide'),
            layout: 'chart',
            transition: 'slide',
            speakerNotes: 'Walk through ARR acceleration over the past four quarters.',
            elements: buildElementsForLayout(
              'chart',
              theme,
              'ARR Trajectory ($M)',
              'Traction Highlights\n\n• 4.3× YoY ARR growth\n• 98% net dollar retention\n• 19 enterprise campuses live',
              {
                chartTitle: 'Annual Recurring Revenue ($M)',
                chartData: [
                  { label: 'Q1', value: 1.4 },
                  { label: 'Q2', value: 2.3 },
                  { label: 'Q3', value: 3.8 },
                  { label: 'Q4', value: 6.1 },
                ],
              }
            ),
          },
          {
            id: createId('slide'),
            layout: 'timeline',
            transition: 'fade',
            speakerNotes: 'Close with $12M Series A milestones and 18-month roadmap.',
            elements: buildElementsForLayout('timeline', theme, 'Raising $12M Series A — 18-Month Roadmap', undefined, {
              cards: [
                {
                  metric: 'Q1–Q2',
                  title: 'Tariff AI v3',
                  body: 'Automated wholesale arbitrage across CAISO & ERCOT markets.',
                },
                {
                  metric: 'Q3',
                  title: 'Fleet Microgrids',
                  body: 'Deploy EV commercial depot orchestration across 50 sites.',
                },
                {
                  metric: 'Q4',
                  title: '$14M ARR Run-Rate',
                  body: 'Expand direct utility partnerships across North America.',
                },
                {
                  metric: 'Next',
                  title: 'Global Grid Mesh',
                  body: 'Target 150 active campuses with autonomous grid balancing.',
                },
              ],
            }),
          },
        ],
      };
    },
  },
  {
    id: 'tpl-ai-keynote',
    type: 'ppt',
    category: 'Business',
    title: 'Product Keynote (Dark)',
    subtitle: 'Midnight Navy executive keynote ready for live demos',
    badge: '4 Slides',
    themeColor: '#0EA5E9',
    create: () => {
      const now = Date.now();
      const theme = getDeckTheme('midnight-navy');
      return {
        id: createId('ppt'),
        type: 'ppt',
        title: 'Q4 Product Roadmap Keynote',
        createdAt: now,
        updatedAt: now,
        themeId: theme.id,
        aspectRatio: '16:9',
        templateId: 'tpl-ai-keynote',
        slides: [
          {
            id: createId('slide'),
            layout: 'title',
            transition: 'fade',
            speakerNotes: 'Welcome stakeholders to Q4 release review.',
            elements: buildElementsForLayout(
              'title',
              theme,
              'Next-Gen Platform Release',
              'Speed, Reliability & Autonomous Workflows'
            ),
          },
          {
            id: createId('slide'),
            layout: 'bento-grid',
            transition: 'push',
            speakerNotes: 'Cover the four flagship platform engineering pillars.',
            elements: buildElementsForLayout('bento-grid', theme, 'Core Engineering Pillars', undefined, {
              cards: [
                {
                  metric: '<50ms',
                  title: 'Global Edge Inference',
                  body: 'Zero cold starts with co-located vector & model routing.',
                },
                {
                  metric: '100%',
                  title: 'Instant Undo & Diff',
                  body: 'Deterministic snapshots protect every AI mutation.',
                },
                {
                  metric: '0 Downtime',
                  title: 'Live Schema Sync',
                  body: 'Atomic transactional updates across distributed state.',
                },
                {
                  metric: '3 Apps',
                  title: 'Unified Canvas Core',
                  body: 'Shared command engine across Docs, Sheets & Decks.',
                },
              ],
            }),
          },
          {
            id: createId('slide'),
            layout: 'flowchart',
            transition: 'wipe',
            speakerNotes: 'Show end-to-end execution workflow inside the suite.',
            elements: buildElementsForLayout('flowchart', theme, 'Autonomous Execution Architecture', undefined, {
              cards: [
                {
                  metric: '01',
                  title: 'Intent Capture',
                  body: 'Voice or command prompt parsed with workspace context.',
                },
                {
                  metric: '02',
                  title: 'Risk Guardrail',
                  body: 'Verify safety tier before running destructive changes.',
                },
                {
                  metric: '03',
                  title: 'Tool Synthesis',
                  body: 'Stream atomic edits cleanly into live canvas state.',
                },
                {
                  metric: '04',
                  title: 'Audit & Rollback',
                  body: 'Instant one-click revert with visual diff highlights.',
                },
              ],
            }),
          },
          {
            id: createId('slide'),
            layout: 'chart',
            transition: 'fade',
            speakerNotes: 'Highlight adoption lift post-launch.',
            elements: buildElementsForLayout('chart', theme, 'Weekly Active Teams (K)'),
          },
        ],
      };
    },
  },
  {
    id: 'tpl-project-proposal',
    type: 'word',
    category: 'Business',
    title: 'Project Proposal',
    subtitle: 'Structured executive summary, scope, milestones & deliverables',
    badge: 'Document',
    themeColor: '#2B579A',
    create: () => {
      const now = Date.now();
      return {
        id: createId('doc'),
        type: 'word',
        title: 'Cloud Modernization Proposal',
        createdAt: now,
        updatedAt: now,
        templateId: 'tpl-project-proposal',
        plainTextPreview:
          'Executive Summary: Migrating core analytics workloads to an event-driven architecture reduces latency by 60% and lowers infrastructure spend.',
        content: {
          type: 'doc',
          content: [
            h(1, 'Cloud Modernization Proposal'),
            h(2, '1. Executive Summary'),
            p(
              'Migrating core analytics workloads to an event-driven architecture reduces p95 query latency by 60% while lowering monthly compute overhead by $18,500.'
            ),
            h(2, '2. Key Deliverables'),
            {
              type: 'bulletList',
              content: [
                { type: 'listItem', content: [p('Zero-downtime PostgreSQL read-replica cutover')] },
                { type: 'listItem', content: [p('Automated observability dashboards & SLO alerts')] },
              ],
            },
          ],
        },
        pageLayout: {
          size: 'A4',
          orientation: 'portrait',
          margins: { top: 72, right: 72, bottom: 72, left: 72 },
          headerText: 'Cloud Modernization Proposal',
          footerText: 'Confidential — Internal Planning',
          showPageNumbers: true,
          pageBorder: 'none',
        },
      };
    },
  },

  // ==========================================
  // FINANCE & DATA TEMPLATES
  // ==========================================
  {
    id: 'tpl-gst-invoice',
    type: 'excel',
    category: 'Finance',
    title: 'Business Tax / GST Invoice',
    subtitle: 'Auto-calculated Qty × Rate, Subtotal, 18% Tax & Grand Total formulas',
    badge: 'Invoice',
    themeColor: '#0F766E',
    popular: true,
    create: () => {
      const now = Date.now();
      const sheetId = createId('sheet');
      return {
        id: createId('xls'),
        type: 'excel',
        title: 'Invoice INV-2026-108',
        createdAt: now,
        updatedAt: now,
        templateId: 'tpl-gst-invoice',
        activeSheetId: sheetId,
        sheets: [
          {
            id: sheetId,
            name: 'Invoice',
            cells: {
              A1: { raw: 'SMART STUDIO SOLUTIONS', format: { bold: true, color: '#0F766E' } },
              D1: { raw: 'TAX INVOICE', format: { bold: true, align: 'right', color: '#0F172A' } },
              A2: { raw: 'Bill To: Apex Retail Pvt Ltd' },
              D2: { raw: 'Invoice #: INV-2026-108', format: { align: 'right' } },
              A3: { raw: 'Due Date: Dec 20, 2026' },

              A5: { raw: 'Item Description', format: { bold: true, bgColor: '#0F766E', color: '#FFFFFF' } },
              B5: { raw: 'Qty', format: { bold: true, bgColor: '#0F766E', color: '#FFFFFF', align: 'right' } },
              C5: { raw: 'Unit Price ($)', format: { bold: true, bgColor: '#0F766E', color: '#FFFFFF', align: 'right' } },
              D5: { raw: 'Amount ($)', format: { bold: true, bgColor: '#0F766E', color: '#FFFFFF', align: 'right' } },

              A6: { raw: 'UI/UX Design & Component System' },
              B6: { raw: '1' },
              C6: { raw: '2400', format: { numberFormat: 'currency' } },
              D6: { raw: '=B6*C6', format: { numberFormat: 'currency' } },

              A7: { raw: 'Next.js Web App Development (Hours)' },
              B7: { raw: '40' },
              C7: { raw: '85', format: { numberFormat: 'currency' } },
              D7: { raw: '=B7*C7', format: { numberFormat: 'currency' } },

              A8: { raw: 'Cloud Deployment & Monitoring Setup' },
              B8: { raw: '1' },
              C8: { raw: '650', format: { numberFormat: 'currency' } },
              D8: { raw: '=B8*C8', format: { numberFormat: 'currency' } },

              C10: { raw: 'Subtotal', format: { bold: true, align: 'right' } },
              D10: { raw: '=SUM(D6:D8)', format: { bold: true, numberFormat: 'currency' } },
              C11: { raw: 'Tax / GST (18%)', format: { bold: true, align: 'right' } },
              D11: { raw: '=D10*0.18', format: { numberFormat: 'currency' } },
              C12: { raw: 'Grand Total', format: { bold: true, align: 'right', bgColor: '#CCFBF1' } },
              D12: { raw: '=D10+D11', format: { bold: true, numberFormat: 'currency', bgColor: '#CCFBF1' } },
            },
            colWidths: { 0: 250, 1: 80, 2: 130, 3: 130 },
            rowHeights: {},
            charts: [],
            conditionalRules: [],
          },
        ],
      };
    },
  },
  {
    id: 'tpl-saas-budget',
    type: 'excel',
    category: 'Finance',
    title: 'Quarterly Budget Tracker',
    subtitle: 'Live SUM formulas, variance tracking & Planned vs Actual chart',
    badge: 'Formulas',
    themeColor: '#217346',
    create: () => {
      const now = Date.now();
      const sheetId = createId('sheet');
      return {
        id: createId('xls'),
        type: 'excel',
        title: 'Q4 Operating Budget',
        createdAt: now,
        updatedAt: now,
        templateId: 'tpl-saas-budget',
        activeSheetId: sheetId,
        sheets: [
          {
            id: sheetId,
            name: 'Budget Summary',
            cells: {
              A1: { raw: 'Department', format: { bold: true, bgColor: '#217346', color: '#FFFFFF' } },
              B1: { raw: 'Planned ($)', format: { bold: true, bgColor: '#217346', color: '#FFFFFF', align: 'right' } },
              C1: { raw: 'Actual ($)', format: { bold: true, bgColor: '#217346', color: '#FFFFFF', align: 'right' } },
              D1: { raw: 'Variance ($)', format: { bold: true, bgColor: '#217346', color: '#FFFFFF', align: 'right' } },
              A2: { raw: 'Engineering' },
              B2: { raw: '125000', format: { numberFormat: 'currency' } },
              C2: { raw: '118400', format: { numberFormat: 'currency' } },
              D2: { raw: '=B2-C2', format: { numberFormat: 'currency' } },
              A3: { raw: 'Product & Design' },
              B3: { raw: '54000', format: { numberFormat: 'currency' } },
              C3: { raw: '56200', format: { numberFormat: 'currency' } },
              D3: { raw: '=B3-C3', format: { numberFormat: 'currency' } },
              A4: { raw: 'Marketing' },
              B4: { raw: '48000', format: { numberFormat: 'currency' } },
              C4: { raw: '43900', format: { numberFormat: 'currency' } },
              D4: { raw: '=B4-C4', format: { numberFormat: 'currency' } },
              A5: { raw: 'Cloud Infrastructure' },
              B5: { raw: '32000', format: { numberFormat: 'currency' } },
              C5: { raw: '29500', format: { numberFormat: 'currency' } },
              D5: { raw: '=B5-C5', format: { numberFormat: 'currency' } },
              A6: { raw: 'Total', format: { bold: true, bgColor: '#ECFDF5' } },
              B6: { raw: '=SUM(B2:B5)', format: { bold: true, numberFormat: 'currency', bgColor: '#ECFDF5' } },
              C6: { raw: '=SUM(C2:C5)', format: { bold: true, numberFormat: 'currency', bgColor: '#ECFDF5' } },
              D6: { raw: '=SUM(D2:D5)', format: { bold: true, numberFormat: 'currency', bgColor: '#ECFDF5' } },
            },
            colWidths: { 0: 180, 1: 130, 2: 130, 3: 130 },
            rowHeights: {},
            charts: [
              {
                id: createId('chart'),
                type: 'bar',
                title: 'Planned vs Actual Spend',
                dataRange: 'A1:C5',
                x: 40,
                y: 220,
                width: 480,
                height: 260,
              },
            ],
            conditionalRules: [],
          },
        ],
      };
    },
  },
  {
    id: 'tpl-sales-tracker',
    type: 'excel',
    category: 'Finance',
    title: 'Regional Sales Dashboard',
    subtitle: 'Revenue, cost, profit margin formulas & live breakdown chart',
    badge: 'Formulas',
    themeColor: '#059669',
    create: () => {
      const now = Date.now();
      const sheetId = createId('sheet');
      return {
        id: createId('xls'),
        type: 'excel',
        title: 'Regional Sales Q1–Q4',
        createdAt: now,
        updatedAt: now,
        templateId: 'tpl-sales-tracker',
        activeSheetId: sheetId,
        sheets: [
          {
            id: sheetId,
            name: 'Sales Data',
            cells: {
              A1: { raw: 'Region', format: { bold: true, bgColor: '#059669', color: '#FFFFFF' } },
              B1: { raw: 'Revenue ($)', format: { bold: true, bgColor: '#059669', color: '#FFFFFF', align: 'right' } },
              C1: { raw: 'Cost ($)', format: { bold: true, bgColor: '#059669', color: '#FFFFFF', align: 'right' } },
              D1: { raw: 'Profit ($)', format: { bold: true, bgColor: '#059669', color: '#FFFFFF', align: 'right' } },
              E1: { raw: 'Margin', format: { bold: true, bgColor: '#059669', color: '#FFFFFF', align: 'right' } },
              A2: { raw: 'North America' },
              B2: { raw: '420000', format: { numberFormat: 'currency' } },
              C2: { raw: '265000', format: { numberFormat: 'currency' } },
              D2: { raw: '=B2-C2', format: { numberFormat: 'currency' } },
              E2: { raw: '=D2/B2', format: { numberFormat: 'percent' } },
              A3: { raw: 'Europe' },
              B3: { raw: '315000', format: { numberFormat: 'currency' } },
              C3: { raw: '210000', format: { numberFormat: 'currency' } },
              D3: { raw: '=B3-C3', format: { numberFormat: 'currency' } },
              E3: { raw: '=D3/B3', format: { numberFormat: 'percent' } },
              A4: { raw: 'Asia Pacific' },
              B4: { raw: '280000', format: { numberFormat: 'currency' } },
              C4: { raw: '175000', format: { numberFormat: 'currency' } },
              D4: { raw: '=B4-C4', format: { numberFormat: 'currency' } },
              E4: { raw: '=D4/B4', format: { numberFormat: 'percent' } },
              A5: { raw: 'Total', format: { bold: true, bgColor: '#ECFDF5' } },
              B5: { raw: '=SUM(B2:B4)', format: { bold: true, numberFormat: 'currency', bgColor: '#ECFDF5' } },
              C5: { raw: '=SUM(C2:C4)', format: { bold: true, numberFormat: 'currency', bgColor: '#ECFDF5' } },
              D5: { raw: '=SUM(D2:D4)', format: { bold: true, numberFormat: 'currency', bgColor: '#ECFDF5' } },
              E5: { raw: '=D5/B5', format: { bold: true, numberFormat: 'percent', bgColor: '#ECFDF5' } },
            },
            colWidths: { 0: 150, 1: 120, 2: 120, 3: 120, 4: 100 },
            rowHeights: {},
            charts: [
              {
                id: createId('chart'),
                type: 'bar',
                title: 'Revenue vs Cost by Region',
                dataRange: 'A1:C4',
                x: 40,
                y: 200,
                width: 480,
                height: 250,
              },
            ],
            conditionalRules: [],
          },
        ],
      };
    },
  },
  {
    id: 'tpl-comic-pop-brand',
    type: 'ppt',
    category: 'Business',
    title: 'Creator & Brand Showcase (Comic Pop)',
    subtitle: 'Bangers + Nunito cartoon-chase pop cards, comparison & 3-stage growth path',
    badge: 'Comic Pop',
    themeColor: '#E63946',
    popular: true,
    create: () => {
      const now = Date.now();
      const theme = getDeckTheme('comic-pop');
      return {
        id: createId('ppt'),
        type: 'ppt',
        title: 'Creator Channel Showcase',
        createdAt: now,
        updatedAt: now,
        themeId: theme.id,
        aspectRatio: '16:9',
        templateId: 'tpl-comic-pop-brand',
        slides: [
          {
            id: createId('slide'),
            layout: 'title',
            transition: 'push',
            speakerNotes: 'Open with bold comic identity and channel promise.',
            elements: buildElementsForLayout(
              'title',
              theme,
              'DHUN TARA',
              'Devotional Music with Unstoppable Storytelling Energy'
            ),
          },
          {
            id: createId('slide'),
            layout: 'kpi-stats',
            transition: 'push',
            speakerNotes: 'Highlight our three core content pillars.',
            elements: buildElementsForLayout('kpi-stats', theme, 'THREE CORE PILLARS', undefined, {
              cards: [
                { metric: '01', title: 'Bhajans', body: 'Devotion sung from the heart with live harmonium.' },
                { metric: '02', title: 'Kirtans', body: 'Call-and-response chanting built for community joy.' },
                { metric: '03', title: 'Ghazals', body: 'Soulful acoustic poetry blending classic & modern sound.' },
              ],
            }),
          },
          {
            id: createId('slide'),
            layout: 'comparison',
            transition: 'push',
            speakerNotes: 'Contrast classic studio sessions against AI-cinematic visuals.',
            elements: buildElementsForLayout('comparison', theme, 'TRADITIONAL VS. AI-CINEMATIC', undefined, {
              leftColumn:
                'Acoustic Roots\n• Live harmonium & soulful vocals\n• Tabla rhythm & authentic ragas\n• Deep listener trust & nostalgia',
              rightColumn:
                'Next-Gen Visual Stage\n• Cinematic animated storytelling\n• Bold vibrant thumbnails & hooks\n• Built for global discovery',
            }),
          },
          {
            id: createId('slide'),
            layout: 'flowchart',
            transition: 'push',
            speakerNotes: 'Walk through the creator monetization chase.',
            elements: buildElementsForLayout('flowchart', theme, 'THE GROWTH PATH', undefined, {
              cards: [
                { metric: 'Step 1', title: 'SEO Foundation', body: 'Deity-specific keywords & long-form watch hours.' },
                { metric: 'Step 2', title: 'Join YPP', body: 'Unlock YouTube Partner Program & ad monetization.' },
                { metric: 'Step 3', title: 'Partnerships', body: 'Collaborate with musicians & devotional festivals.' },
                { metric: 'Step 4', title: 'Brand Deals', body: 'Curated cultural sponsorships matching audience trust.' },
              ],
            }),
          },
          {
            id: createId('slide'),
            layout: 'quote',
            transition: 'fade',
            speakerNotes: 'Thank the audience and share channel handle.',
            elements: buildElementsForLayout(
              'quote',
              theme,
              'Same timeless devotion — a bolder visual stage.',
              '@dhuntaraofficial • Thank You & Questions'
            ),
          },
        ],
      };
    },
  },
  {
    id: 'tpl-event-poster-word',
    type: 'word',
    category: 'School & College',
    title: 'Live Event & Festival Poster',
    subtitle: 'Bold Bangers + Nunito poster flyer with golden highlight banner & schedule',
    badge: 'Poster',
    themeColor: '#E63946',
    create: () => {
      const now = Date.now();
      return {
        id: createId('doc'),
        type: 'word',
        title: 'Live Music & Culture Night Poster',
        createdAt: now,
        updatedAt: now,
        templateId: 'tpl-event-poster-word',
        plainTextPreview: 'LIVE MUSIC NIGHT — Bhajans, Kirtans & Acoustic Indie Evening • Friday 7 PM • Free Entry.',
        content: {
          type: 'doc',
          content: [
            h(1, 'LIVE MUSIC NIGHT', { align: 'center', color: '#E63946', fontFamily: 'Bangers' }),
            p('BHAJANS  •  KIRTANS  •  ACOUSTIC GHAZALS', {
              align: 'center',
              bold: true,
              color: '#1D3557',
              fontSize: '20px',
              fontFamily: 'Outfit',
            }),
            { type: 'horizontalRule' },
            p('FRIDAY, DECEMBER 18  •  7:00 PM ONWARDS  •  FREE ENTRY', {
              align: 'center',
              bold: true,
              color: '#B45309',
              fontSize: '18px',
              fontFamily: 'Space Grotesk',
            }),
            {
              type: 'blockquote',
              content: [
                p('Special Acoustic Premiere + Live Visual Projection Showcase at Main Auditorium.', {
                  align: 'center',
                  italic: true,
                }),
              ],
            },
            tableNode(
              [
                ['Slot', 'Segment', 'Lead Artists'],
                ['7:00 PM', 'Opening Invocation', 'Campus Classical Ensemble'],
                ['7:45 PM', 'Headline Live Set', 'Anil Agrawal & Percussion Ensemble'],
                ['9:00 PM', 'Open Jam & Finale', 'All Guests Welcome'],
              ],
              true
            ),
          ],
        },
        pageLayout: {
          size: 'A4',
          orientation: 'portrait',
          margins: { top: 64, right: 64, bottom: 64, left: 64 },
          headerText: 'CAMPUS CULTURAL GUILD',
          footerText: 'Main Auditorium • Seating Open at 6:30 PM',
          showPageNumbers: false,
          pageBorder: 'double',
          pageColor: '#FFFDF7',
        },
      };
    },
  },
  {
    id: 'tpl-magazine-feature-word',
    type: 'word',
    category: 'Business',
    title: 'Editorial Magazine Feature',
    subtitle: 'Playfair Display editorial masthead, pull-quote spotlight & crisp serif layout',
    badge: 'Editorial',
    themeColor: '#7C2D12',
    create: () => {
      const now = Date.now();
      return {
        id: createId('doc'),
        type: 'word',
        title: 'The Future of Creative Studios — Feature Story',
        createdAt: now,
        updatedAt: now,
        templateId: 'tpl-magazine-feature-word',
        plainTextPreview: 'THE REVIEW • Issue 01 • Stories worth slowing down for in AI & design craft.',
        content: {
          type: 'doc',
          content: [
            p('THE STUDIO REVIEW  •  ISSUE 01  •  DECEMBER 2026', {
              align: 'center',
              bold: true,
              color: '#78716C',
              fontSize: '12px',
              fontFamily: 'Space Grotesk',
            }),
            { type: 'horizontalRule' },
            h(1, 'The Future of Sound & Visual Craft', {
              align: 'left',
              color: '#1C1917',
              fontFamily: 'Playfair Display',
            }),
            p('How independent creators are pairing classic artistry with real-time AI studios.', {
              italic: true,
              color: '#57534E',
              fontSize: '18px',
              fontFamily: 'Playfair Display',
            }),
            {
              type: 'blockquote',
              content: [
                p(
                  '"Technology only matters when it amplifies the human emotion behind every note, frame, and line of prose."',
                  { italic: true }
                ),
              ],
            },
            h(2, '1. Why Aesthetic Taste Matters More Than Ever', {
              color: '#881337',
              fontFamily: 'Playfair Display',
            }),
            p(
              'Audiences scroll past generic templates in milliseconds. Creators who pair distinctive typography, deliberate color contrast, and authentic storytelling build enduring brands.',
              { fontFamily: 'Plus Jakarta Sans', fontSize: '15px' }
            ),
            h(2, '2. Studio Edition Highlights', {
              color: '#881337',
              fontFamily: 'Playfair Display',
            }),
            tableNode(
              [
                ['Craft Pillar', 'Legacy Workflow', 'Modern AI Studio'],
                ['Visual Systems', 'Ad-hoc colors & clipart', 'Curated palettes & Bento grids'],
                ['Typography', 'Default system Arial', 'Expressive display + humanist sans'],
                ['Turnaround', 'Days of manual cleanup', 'Live editable canvas in seconds'],
              ],
              true
            ),
          ],
        },
        pageLayout: {
          size: 'A4',
          orientation: 'portrait',
          margins: { top: 72, right: 72, bottom: 72, left: 72 },
          headerText: 'THE STUDIO REVIEW',
          footerText: 'Long-form essays on craft & technology',
          showPageNumbers: true,
          pageBorder: 'none',
          pageColor: '#FAF8F5',
        },
      };
    },
  },
  {
    id: 'tpl-loan-emi-sip-excel',
    type: 'excel',
    category: 'Finance',
    title: 'Loan EMI & SIP Wealth Calculator',
    subtitle: 'Interactive yellow input cells driving =PMT() Loan EMI & =FV() SIP formulas',
    badge: 'EMI + SIP',
    themeColor: '#1F4E78',
    popular: true,
    create: () => {
      const now = Date.now();
      const sheetId = createId('sheet');
      return {
        id: createId('xls'),
        type: 'excel',
        title: 'Loan EMI & SIP Financial Planner',
        createdAt: now,
        updatedAt: now,
        templateId: 'tpl-loan-emi-sip-excel',
        activeSheetId: sheetId,
        sheets: [
          {
            id: sheetId,
            name: 'Calculators',
            tabColor: '#1F4E78',
            cells: {
              A1: { raw: 'PERSONAL FINANCE CALCULATORS (Edit Yellow Cells)', format: { bold: true, color: '#1F4E78' } },
              A3: { raw: 'LOAN EMI CALCULATOR', format: { bold: true, bgColor: '#1F4E78', color: '#FFFFFF' } },
              B3: { raw: 'Input / Result', format: { bold: true, bgColor: '#1F4E78', color: '#FFFFFF', align: 'right' } },
              A4: { raw: 'Loan Principal ($)' },
              B4: { raw: '500000', format: { bgColor: '#FFF2CC', numberFormat: 'currency' } },
              A5: { raw: 'Annual Interest Rate (decimal e.g. 0.095)' },
              B5: { raw: '0.095', format: { bgColor: '#FFF2CC', numberFormat: 'percent' } },
              A6: { raw: 'Loan Tenure (Years)' },
              B6: { raw: '5', format: { bgColor: '#FFF2CC' } },
              A7: { raw: 'Monthly EMI ($)', format: { bold: true, bgColor: '#EFF6FF' } },
              B7: { raw: '=PMT(B5/12,B6*12,-B4)', format: { bold: true, numberFormat: 'currency', bgColor: '#EFF6FF' } },
              A8: { raw: 'Total Payment ($)' },
              B8: { raw: '=B7*B6*12', format: { numberFormat: 'currency' } },
              A9: { raw: 'Total Interest Paid ($)' },
              B9: { raw: '=B8-B4', format: { numberFormat: 'currency', color: '#C00000' } },

              D3: { raw: 'SIP WEALTH CALCULATOR', format: { bold: true, bgColor: '#0F766E', color: '#FFFFFF' } },
              E3: { raw: 'Input / Result', format: { bold: true, bgColor: '#0F766E', color: '#FFFFFF', align: 'right' } },
              D4: { raw: 'Monthly Investment ($)' },
              E4: { raw: '5000', format: { bgColor: '#FFF2CC', numberFormat: 'currency' } },
              D5: { raw: 'Expected Annual Return' },
              E5: { raw: '0.12', format: { bgColor: '#FFF2CC', numberFormat: 'percent' } },
              D6: { raw: 'Horizon (Years)' },
              E6: { raw: '10', format: { bgColor: '#FFF2CC' } },
              D7: { raw: 'Amount Invested ($)' },
              E7: { raw: '=E4*E6*12', format: { numberFormat: 'currency' } },
              D8: { raw: 'Estimated Future Value ($)', format: { bold: true, bgColor: '#ECFDF5' } },
              E8: { raw: '=FV(E5/12,E6*12,-E4,0,1)', format: { bold: true, numberFormat: 'currency', bgColor: '#ECFDF5', color: '#166534' } },
              D9: { raw: 'Wealth Gained ($)' },
              E9: { raw: '=E8-E7', format: { bold: true, numberFormat: 'currency', color: '#0F766E' } },
            },
            colWidths: { 0: 255, 1: 140, 2: 48, 3: 220, 4: 145 },
            rowHeights: {},
            charts: [],
            conditionalRules: [],
          },
        ],
      };
    },
  },
  {
    id: 'tpl-task-habit-excel',
    type: 'excel',
    category: 'Career & Office',
    title: 'Project Task & Habit Tracker',
    subtitle: 'Interactive dropdown validation, status highlights, COUNTIF KPIs & data bars',
    badge: 'Dropdown + Bars',
    themeColor: '#7C3AED',
    create: () => {
      const now = Date.now();
      const sheetId = createId('sheet');
      return {
        id: createId('xls'),
        type: 'excel',
        title: 'Sprint Task & Delivery Tracker',
        createdAt: now,
        updatedAt: now,
        templateId: 'tpl-task-habit-excel',
        activeSheetId: sheetId,
        sheets: [
          {
            id: sheetId,
            name: 'Tasks',
            tabColor: '#7C3AED',
            cells: {
              A1: { raw: 'SPRINT TASK TRACKER', format: { bold: true, color: '#7C3AED' } },
              D1: { raw: 'Completion %:', format: { bold: true, align: 'right' } },
              E1: { raw: '=COUNTIF(D4:D8,"Done")/COUNTA(A4:A8)', format: { bold: true, numberFormat: 'percent', bgColor: '#EDE9FE', color: '#5B21B6' } },

              A3: { raw: 'Task Name', format: { bold: true, bgColor: '#4C1D95', color: '#FFFFFF' } },
              B3: { raw: 'Owner', format: { bold: true, bgColor: '#4C1D95', color: '#FFFFFF' } },
              C3: { raw: 'Due Date', format: { bold: true, bgColor: '#4C1D95', color: '#FFFFFF' } },
              D3: { raw: 'Status (Dropdown)', format: { bold: true, bgColor: '#4C1D95', color: '#FFFFFF' } },
              E3: { raw: 'Progress %', format: { bold: true, bgColor: '#4C1D95', color: '#FFFFFF', align: 'right' } },

              A4: { raw: 'Finalize Comic Pop Pitch Deck' },
              B4: { raw: 'Garvit' },
              C4: { raw: '2026-12-08' },
              D4: { raw: 'Done', format: { bold: true, align: 'center' } },
              E4: { raw: '100' },

              A5: { raw: 'Launch Multi-Language Settings (EN/HI/JA)' },
              B5: { raw: 'Aarav' },
              C5: { raw: '2026-12-10' },
              D5: { raw: 'Done', format: { bold: true, align: 'center' } },
              E5: { raw: '100' },

              A6: { raw: 'Record YouTube Product Demo' },
              B6: { raw: 'Riya' },
              C6: { raw: '2026-12-12' },
              D6: { raw: 'Doing', format: { bold: true, align: 'center' } },
              E6: { raw: '65' },

              A7: { raw: 'Publish Editorial Blog Case Study' },
              B7: { raw: 'Sneha' },
              C7: { raw: '2026-12-14' },
              D7: { raw: 'To do', format: { bold: true, align: 'center' } },
              E7: { raw: '15' },

              A8: { raw: 'Configure Production Analytics Alerts' },
              B8: { raw: 'Karan' },
              C8: { raw: '2026-12-16' },
              D8: { raw: 'Doing', format: { bold: true, align: 'center' } },
              E8: { raw: '45' },
            },
            colWidths: { 0: 250, 1: 110, 2: 115, 3: 140, 4: 110 },
            rowHeights: {},
            charts: [],
            validations: [
              { id: 'val_status', range: 'D4:D15', values: ['To do', 'Doing', 'Done'] },
            ],
            conditionalRules: [
              { id: 'c_done', range: 'D4:D15', operator: 'eq', value: 'Done', bgColor: '#DCFCE7', textColor: '#166534' },
              { id: 'c_doing', range: 'D4:D15', operator: 'eq', value: 'Doing', bgColor: '#FEF3C7', textColor: '#92400E' },
              { id: 'c_todo', range: 'D4:D15', operator: 'eq', value: 'To do', bgColor: '#FEE2E2', textColor: '#991B1B' },
              { id: 'c_bar', range: 'E4:E8', operator: 'bar', value: '0', bgColor: '#DCFCE7', textColor: '#166534' },
            ],
          },
        ],
      };
    },
  },
  {
    id: 'tpl-sales-heatmap-excel',
    type: 'excel',
    category: 'Finance',
    title: 'Regional Sales Heatmap & Chart',
    subtitle: '3-color gradient heatmap across 6 months + total formulas & Bar Chart',
    badge: 'Heatmap',
    themeColor: '#DC2626',
    create: () => {
      const now = Date.now();
      const sheetId = createId('sheet');
      return {
        id: createId('xls'),
        type: 'excel',
        title: 'H1 Regional Revenue Heatmap ($K)',
        createdAt: now,
        updatedAt: now,
        templateId: 'tpl-sales-heatmap-excel',
        activeSheetId: sheetId,
        sheets: [
          {
            id: sheetId,
            name: 'Heatmap',
            tabColor: '#DC2626',
            cells: {
              A1: { raw: 'H1 REGIONAL REVENUE HEATMAP ($K)', format: { bold: true, color: '#DC2626' } },
              A3: { raw: 'Region', format: { bold: true, bgColor: '#991B1B', color: '#FFFFFF' } },
              B3: { raw: 'Jan', format: { bold: true, bgColor: '#991B1B', color: '#FFFFFF', align: 'right' } },
              C3: { raw: 'Feb', format: { bold: true, bgColor: '#991B1B', color: '#FFFFFF', align: 'right' } },
              D3: { raw: 'Mar', format: { bold: true, bgColor: '#991B1B', color: '#FFFFFF', align: 'right' } },
              E3: { raw: 'Apr', format: { bold: true, bgColor: '#991B1B', color: '#FFFFFF', align: 'right' } },
              F3: { raw: 'May', format: { bold: true, bgColor: '#991B1B', color: '#FFFFFF', align: 'right' } },
              G3: { raw: 'Jun', format: { bold: true, bgColor: '#991B1B', color: '#FFFFFF', align: 'right' } },
              H3: { raw: 'H1 Total', format: { bold: true, bgColor: '#991B1B', color: '#FFFFFF', align: 'right' } },

              A4: { raw: 'North' }, B4: { raw: '42' }, C4: { raw: '48' }, D4: { raw: '61' }, E4: { raw: '55' }, F4: { raw: '74' }, G4: { raw: '88' }, H4: { raw: '=SUM(B4:G4)', format: { bold: true } },
              A5: { raw: 'South' }, B5: { raw: '65' }, C5: { raw: '71' }, D5: { raw: '69' }, E5: { raw: '84' }, F5: { raw: '91' }, G5: { raw: '96' }, H5: { raw: '=SUM(B5:G5)', format: { bold: true } },
              A6: { raw: 'East' }, B6: { raw: '28' }, C6: { raw: '34' }, D6: { raw: '45' }, E6: { raw: '39' }, F6: { raw: '58' }, G6: { raw: '63' }, H6: { raw: '=SUM(B6:G6)', format: { bold: true } },
              A7: { raw: 'West' }, B7: { raw: '52' }, C7: { raw: '59' }, D7: { raw: '77' }, E7: { raw: '82' }, F7: { raw: '79' }, G7: { raw: '94' }, H7: { raw: '=SUM(B7:G7)', format: { bold: true } },
              A8: { raw: 'Central' }, B8: { raw: '24' }, C8: { raw: '31' }, D8: { raw: '38' }, E8: { raw: '44' }, F8: { raw: '49' }, G8: { raw: '54' }, H8: { raw: '=SUM(B8:G8)', format: { bold: true } },
              A9: { raw: 'Monthly Total', format: { bold: true, bgColor: '#FEF2F2' } },
              B9: { raw: '=SUM(B4:B8)', format: { bold: true, bgColor: '#FEF2F2' } },
              C9: { raw: '=SUM(C4:C8)', format: { bold: true, bgColor: '#FEF2F2' } },
              D9: { raw: '=SUM(D4:D8)', format: { bold: true, bgColor: '#FEF2F2' } },
              E9: { raw: '=SUM(E4:E8)', format: { bold: true, bgColor: '#FEF2F2' } },
              F9: { raw: '=SUM(F4:F8)', format: { bold: true, bgColor: '#FEF2F2' } },
              G9: { raw: '=SUM(G4:G8)', format: { bold: true, bgColor: '#FEF2F2' } },
              H9: { raw: '=SUM(H4:H8)', format: { bold: true, bgColor: '#FEE2E2' } },
            },
            colWidths: { 0: 120, 1: 72, 2: 72, 3: 72, 4: 72, 5: 72, 6: 72, 7: 95 },
            rowHeights: {},
            charts: [
              {
                id: createId('chart'),
                type: 'bar',
                title: 'Monthly Regional Growth ($K)',
                dataRange: 'A3:G8',
                x: 40,
                y: 295,
                width: 540,
                height: 240,
              },
            ],
            conditionalRules: [
              { id: 'cs_1', range: 'B4:G8', operator: 'colorScale', value: '0', bgColor: '#86efac', textColor: '#0f172a' },
            ],
          },
        ],
      };
    },
  },
];

export function createDocumentByType(type: AppModuleType, title?: string): SmartDocument {
  if (type === 'ppt') return createBlankDeck(title || 'Untitled Presentation');
  if (type === 'word') return createBlankDoc(title || 'Untitled Document');
  return createBlankSheet(title || 'Untitled Workbook');
}
