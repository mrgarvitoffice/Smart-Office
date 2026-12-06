import { createId } from './id';
import type { ChartDataPoint, DeckTheme, SlideElement, SlideLayoutType } from '@/types/documents';

export const SLIDE_WIDTH = 960;
export const SLIDE_HEIGHT = 540;

export function getSlideDimensions(aspectRatio?: '16:9' | '4:3' | '1:1' | '9:16'): {
  width: number;
  height: number;
} {
  switch (aspectRatio) {
    case '4:3':
      return { width: 960, height: 720 };
    case '1:1':
      return { width: 720, height: 720 };
    case '9:16':
      return { width: 540, height: 960 };
    case '16:9':
    default:
      return { width: 960, height: 540 };
  }
}

export interface LayoutCardItem {
  title: string;
  body: string;
  metric?: string;
}

export interface LayoutContentOptions {
  leftColumn?: string;
  rightColumn?: string;
  cards?: LayoutCardItem[];
  tableRows?: string[][];
  imageSrc?: string;
  imageAlt?: string;
  chartTitle?: string;
  chartType?: 'bar' | 'line' | 'pie' | 'area';
  chartData?: ChartDataPoint[];
}

function headerBlock(title: string, theme: DeckTheme, eyebrow?: string): SlideElement[] {
  const els: SlideElement[] = [];
  if (eyebrow) {
    els.push({
      id: createId('el'),
      type: 'shape',
      shapeType: 'pill',
      x: 54,
      y: 22,
      width: 156,
      height: 24,
      cornerRadius: 12,
      fill: theme.accentColor,
      stroke: 'transparent',
      strokeWidth: 0,
      text: eyebrow.toUpperCase().slice(0, 22),
      textColor: theme.isDark && theme.accentColor.toLowerCase() === '#ffffff' ? '#09090B' : '#FFFFFF',
      fontSize: 10,
      zIndex: 1,
    });
  }

  els.push({
    id: createId('el'),
    type: 'text',
    x: 54,
    y: eyebrow ? 48 : 30,
    width: 852,
    height: 50,
    text: title,
    fontSize: 28,
    fontFamily: theme.fontTitle,
    fontWeight: 'bold',
    fontStyle: 'normal',
    textDecoration: 'none',
    color: theme.titleColor,
    align: 'left',
    verticalAlign: 'middle',
    lineHeight: 1.15,
    zIndex: 2,
  });

  els.push({
    id: createId('el'),
    type: 'shape',
    shapeType: 'rect',
    x: 54,
    y: eyebrow ? 100 : 86,
    width: 72,
    height: 4,
    fill: theme.accentColor,
    stroke: 'transparent',
    strokeWidth: 0,
    zIndex: 2,
  });

  return els;
}

function parseCards(
  opts: LayoutContentOptions | undefined,
  subtitle: string | undefined,
  count: number,
  defaults: LayoutCardItem[]
): LayoutCardItem[] {
  if (opts?.cards && opts.cards.length > 0) {
    return Array.from({ length: count }, (_, i) => opts.cards![i % opts.cards!.length]);
  }
  if (subtitle) {
    const chunks = subtitle
      .split(/\n---\n|\s*\|\|\s*|\n/)
      .map((s) => s.replace(/^[•\-*\d.)\s]+/, '').trim())
      .filter(Boolean);
    if (chunks.length >= 2) {
      return Array.from({ length: count }, (_, i) => {
        const raw = chunks[i % chunks.length];
        const parts = raw.split(/\s*[:|—-]\s*/);
        if (parts.length >= 2) {
          const first = parts[0].trim();
          const rest = parts.slice(1).join(' — ').trim();
          const looksMetric = /[\d%$x+KMGT]/i.test(first) && first.length <= 12;
          return {
            title: looksMetric ? rest.slice(0, 32) || `Highlight ${i + 1}` : first.slice(0, 34),
            body: looksMetric ? `Measured impact & trajectory for ${rest}` : rest,
            metric: looksMetric ? first : `0${i + 1}`,
          };
        }
        return {
          title: raw.slice(0, 30),
          body: raw,
          metric: `0${i + 1}`,
        };
      });
    }
  }
  return defaults.slice(0, count);
}

export function buildElementsForLayout(
  layout: SlideLayoutType,
  theme: DeckTheme,
  title?: string,
  subtitle?: string,
  opts?: LayoutContentOptions
): SlideElement[] {
  const pillTextContrast =
    theme.accentColor.toLowerCase() === '#ffffff' ? '#09090B' : '#FFFFFF';

  switch (layout) {
    case 'title': {
      const motif = theme.designMotif || 'stripe';
      const els: SlideElement[] = [];

      if (motif === 'sidebar') {
        els.push({
          id: createId('el'),
          type: 'shape',
          shapeType: 'rect',
          x: 0,
          y: 0,
          width: 34,
          height: SLIDE_HEIGHT,
          fill: theme.accentColor,
          stroke: 'transparent',
          strokeWidth: 0,
          zIndex: 1,
        });
      } else if (motif === 'frame') {
        els.push({
          id: createId('el'),
          type: 'shape',
          shapeType: 'roundRect',
          x: 24,
          y: 24,
          width: SLIDE_WIDTH - 48,
          height: SLIDE_HEIGHT - 48,
          cornerRadius: 18,
          fill: 'transparent',
          stroke: theme.borderColor,
          strokeWidth: 2,
          zIndex: 1,
        });
      } else if (motif === 'stripe') {
        els.push({
          id: createId('el'),
          type: 'shape',
          shapeType: 'rect',
          x: 0,
          y: 0,
          width: SLIDE_WIDTH,
          height: 10,
          fill: theme.accentColor,
          stroke: 'transparent',
          strokeWidth: 0,
          zIndex: 1,
        });
      }

      // Subtle decorative accent block on right if no image
      if (opts?.imageSrc) {
        els.push({
          id: createId('el'),
          type: 'image',
          src: opts.imageSrc,
          alt: opts.imageAlt || title || 'Cover visual',
          x: 560,
          y: 84,
          width: 344,
          height: 372,
          fit: 'cover',
          cornerRadius: 20,
          zIndex: 2,
        });
      } else {
        els.push({
          id: createId('el'),
          type: 'shape',
          shapeType: 'roundRect',
          x: 680,
          y: 90,
          width: 220,
          height: 360,
          cornerRadius: 24,
          fill: theme.surface,
          stroke: theme.borderColor,
          strokeWidth: 1,
          zIndex: 1,
        });
        els.push({
          id: createId('el'),
          type: 'shape',
          shapeType: 'circle',
          x: 730,
          y: 165,
          width: 120,
          height: 120,
          fill: theme.accentColor,
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 0.9,
          zIndex: 2,
        });
        els.push({
          id: createId('el'),
          type: 'shape',
          shapeType: 'circle',
          x: 780,
          y: 255,
          width: 90,
          height: 90,
          fill: theme.accentSecondary,
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 0.78,
          zIndex: 3,
        });
      }

      els.push({
        id: createId('el'),
        type: 'shape',
        shapeType: 'pill',
        x: 68,
        y: 118,
        width: 160,
        height: 28,
        cornerRadius: 14,
        fill: theme.accentColor,
        stroke: 'transparent',
        strokeWidth: 0,
        text: theme.name.toUpperCase(),
        textColor: pillTextContrast,
        fontSize: 11,
        zIndex: 4,
      });

      els.push({
        id: createId('el'),
        type: 'text',
        x: 68,
        y: 164,
        width: opts?.imageSrc ? 470 : 580,
        height: 150,
        text: title || 'Presentation Title',
        fontSize: 42,
        fontFamily: theme.fontTitle,
        fontWeight: 'bold',
        fontStyle: 'normal',
        textDecoration: 'none',
        color: theme.titleColor,
        align: 'left',
        verticalAlign: 'middle',
        lineHeight: 1.12,
        zIndex: 5,
      });

      els.push({
        id: createId('el'),
        type: 'text',
        x: 68,
        y: 332,
        width: opts?.imageSrc ? 460 : 560,
        height: 90,
        text: subtitle || 'Modern executive overview, insights & roadmap',
        fontSize: 19,
        fontFamily: theme.fontBody,
        fontWeight: 'normal',
        fontStyle: 'normal',
        textDecoration: 'none',
        color: theme.mutedColor,
        align: 'left',
        verticalAlign: 'top',
        lineHeight: 1.45,
        zIndex: 6,
      });

      return els;
    }

    case 'section-header':
      return [
        {
          id: createId('el'),
          type: 'shape',
          shapeType: 'rect',
          x: 0,
          y: 0,
          width: 28,
          height: SLIDE_HEIGHT,
          fill: theme.accentColor,
          stroke: 'transparent',
          strokeWidth: 0,
          zIndex: 1,
        },
        {
          id: createId('el'),
          type: 'shape',
          shapeType: 'pill',
          x: 76,
          y: 140,
          width: 120,
          height: 26,
          cornerRadius: 13,
          fill: theme.surface,
          stroke: theme.accentColor,
          strokeWidth: 1.5,
          text: 'SECTION',
          textColor: theme.accentColor,
          fontSize: 11,
          zIndex: 2,
        },
        {
          id: createId('el'),
          type: 'text',
          x: 76,
          y: 184,
          width: 810,
          height: 110,
          text: title || 'Section Title',
          fontSize: 42,
          fontFamily: theme.fontTitle,
          fontWeight: 'bold',
          fontStyle: 'normal',
          textDecoration: 'none',
          color: theme.titleColor,
          align: 'left',
          verticalAlign: 'middle',
          lineHeight: 1.15,
          zIndex: 3,
        },
        {
          id: createId('el'),
          type: 'text',
          x: 76,
          y: 306,
          width: 760,
          height: 68,
          text: subtitle || 'Key focus area overview',
          fontSize: 19,
          fontFamily: theme.fontBody,
          fontWeight: 'normal',
          fontStyle: 'normal',
          textDecoration: 'none',
          color: theme.mutedColor,
          align: 'left',
          verticalAlign: 'top',
          lineHeight: 1.4,
          zIndex: 4,
        },
      ];

    case 'bento-grid': {
      const cards = parseCards(opts, subtitle, 4, [
        { title: 'Core Innovation', body: 'Streamlined workflows designed for speed and scale', metric: '01' },
        { title: 'Automated Execution', body: 'Smart real-time orchestration across operations', metric: '02' },
        { title: 'Data Intelligence', body: 'Live insights transforming raw metrics into decisions', metric: '03' },
        { title: 'Measurable Impact', body: 'Proven ROI within the first deployment quarter', metric: '04' },
      ]);
      const positions = [
        { x: 54, y: 120, w: 500, h: 175 },
        { x: 574, y: 120, w: 332, h: 175 },
        { x: 54, y: 315, w: 332, h: 175 },
        { x: 406, y: 315, w: 500, h: 175 },
      ];
      const els = headerBlock(title || 'Key Pillars & Architecture', theme, 'Overview');
      cards.forEach((c, i) => {
        const p = positions[i];
        const accent = i % 2 === 0 ? theme.accentColor : theme.accentSecondary;
        const cardFill =
          theme.id === 'comic-pop'
            ? i === 0
              ? '#FFF8E6'
              : i === 1
                ? '#A9C0DA'
                : i === 2
                  ? '#F9C74F'
                  : '#FFF8E6'
            : theme.surface;
        els.push(
          {
            id: createId('el'),
            type: 'shape',
            shapeType: 'roundRect',
            x: p.x,
            y: p.y,
            width: p.w,
            height: p.h,
            cornerRadius: 18,
            fill: cardFill,
            stroke: theme.borderColor,
            strokeWidth: theme.hardShadow ? 3 : 1,
            zIndex: 3 + i * 3,
          },
          {
            id: createId('el'),
            type: 'shape',
            shapeType: 'pill',
            x: p.x + 20,
            y: p.y + 18,
            width: 56,
            height: 24,
            cornerRadius: 12,
            fill: accent,
            stroke: 'transparent',
            strokeWidth: 0,
            text: c.metric || `0${i + 1}`,
            textColor: pillTextContrast,
            fontSize: 11,
            zIndex: 4 + i * 3,
          },
          {
            id: createId('el'),
            type: 'text',
            x: p.x + 18,
            y: p.y + 50,
            width: p.w - 36,
            height: p.h - 62,
            text: `${c.title}\n${c.body}`,
            fontSize: 16,
            fontFamily: theme.fontBody,
            fontWeight: 'bold',
            fontStyle: 'normal',
            textDecoration: 'none',
            color: theme.titleColor,
            align: 'left',
            verticalAlign: 'top',
            lineHeight: 1.45,
            zIndex: 5 + i * 3,
          }
        );
      });
      return els;
    }

    case 'kpi-stats': {
      const cards = parseCards(opts, subtitle, 3, [
        { title: 'Efficiency Gain', body: 'Faster turnaround across active teams', metric: '+68%' },
        { title: 'Annual Savings', body: 'Projected reduction in manual overhead', metric: '$2.4M' },
        { title: 'Adoption Score', body: 'Active weekly team engagement rate', metric: '94%' },
      ]);
      const els = headerBlock(title || 'Key Performance Metrics', theme, 'Impact');
      const cardW = 272;
      const gap = 18;
      cards.forEach((c, i) => {
        const x = 54 + i * (cardW + gap);
        const accent = i === 1 ? theme.accentSecondary : theme.accentColor;
        const cardFill =
          theme.id === 'comic-pop'
            ? i === 0
              ? '#FFF8E6'
              : i === 1
                ? '#A9C0DA'
                : '#F9C74F'
            : theme.surface;
        els.push(
          {
            id: createId('el'),
            type: 'shape',
            shapeType: 'roundRect',
            x,
            y: 128,
            width: cardW,
            height: 356,
            cornerRadius: 18,
            fill: cardFill,
            stroke: theme.borderColor,
            strokeWidth: theme.hardShadow ? 3 : 1,
            zIndex: 3 + i * 4,
          },
          {
            id: createId('el'),
            type: 'shape',
            shapeType: 'rect',
            x: x + 22,
            y: 148,
            width: 48,
            height: 5,
            fill: accent,
            stroke: 'transparent',
            strokeWidth: 0,
            zIndex: 4 + i * 4,
          },
          {
            id: createId('el'),
            type: 'text',
            x: x + 20,
            y: 174,
            width: cardW - 40,
            height: 78,
            text: c.metric || `0${i + 1}`,
            fontSize: 44,
            fontFamily: theme.fontTitle,
            fontWeight: 'bold',
            fontStyle: 'normal',
            textDecoration: 'none',
            color: accent,
            align: 'left',
            verticalAlign: 'middle',
            lineHeight: 1.1,
            zIndex: 5 + i * 4,
          },
          {
            id: createId('el'),
            type: 'text',
            x: x + 20,
            y: 264,
            width: cardW - 40,
            height: 196,
            text: `${c.title}\n\n${c.body}`,
            fontSize: 16,
            fontFamily: theme.fontBody,
            fontWeight: 'normal',
            fontStyle: 'normal',
            textDecoration: 'none',
            color: theme.bodyColor,
            align: 'left',
            verticalAlign: 'top',
            lineHeight: 1.45,
            zIndex: 6 + i * 4,
          }
        );
      });
      return els;
    }

    case 'timeline': {
      const stages = parseCards(opts, subtitle, 4, [
        { title: 'Phase 1 • Discovery', body: 'Audit workflows, baseline metrics & requirements', metric: 'Q1' },
        { title: 'Phase 2 • Architecture', body: 'Build core system, security & pilot rollout', metric: 'Q2' },
        { title: 'Phase 3 • Scale', body: 'Team-wide onboarding & live automation', metric: 'Q3' },
        { title: 'Phase 4 • Optimize', body: 'Continuous telemetry & ROI expansion', metric: 'Q4' },
      ]);
      const els = headerBlock(title || 'Execution Roadmap', theme, 'Timeline');
      stages.forEach((st, i) => {
        const x = 54 + i * 222;
        const accent = i % 2 === 0 ? theme.accentColor : theme.accentSecondary;
        els.push({
          id: createId('el'),
          type: 'shape',
          shapeType: 'pill',
          x,
          y: 138,
          width: 118,
          height: 34,
          cornerRadius: 17,
          fill: accent,
          stroke: 'transparent',
          strokeWidth: 0,
          text: st.metric || `STEP ${i + 1}`,
          textColor: pillTextContrast,
          fontSize: 12,
          zIndex: 4 + i * 3,
        });
        if (i < stages.length - 1) {
          els.push({
            id: createId('el'),
            type: 'shape',
            shapeType: 'arrowRight',
            x: x + 132,
            y: 143,
            width: 74,
            height: 24,
            fill: theme.mutedColor,
            stroke: theme.mutedColor,
            strokeWidth: 0,
            zIndex: 3,
          });
        }
        els.push(
          {
            id: createId('el'),
            type: 'shape',
            shapeType: 'roundRect',
            x,
            y: 194,
            width: 198,
            height: 292,
            cornerRadius: 16,
            fill: theme.surface,
            stroke: theme.borderColor,
            strokeWidth: 1,
            zIndex: 4 + i * 3,
          },
          {
            id: createId('el'),
            type: 'text',
            x: x + 14,
            y: 214,
            width: 170,
            height: 254,
            text: `${st.title}\n\n${st.body}`,
            fontSize: 15,
            fontFamily: theme.fontBody,
            fontWeight: 'normal',
            fontStyle: 'normal',
            textDecoration: 'none',
            color: theme.bodyColor,
            align: 'left',
            verticalAlign: 'top',
            lineHeight: 1.5,
            zIndex: 5 + i * 3,
          }
        );
      });
      return els;
    }

    case 'flowchart': {
      const nodes = parseCards(opts, subtitle, 4, [
        { title: 'Input Trigger', body: 'Start workflow', metric: 'Start' },
        { title: 'Validate & Enrich', body: 'Check quality & format', metric: 'Process' },
        { title: 'Ready Check?', body: 'Meets criteria', metric: 'Decision' },
        { title: 'Publish Live', body: 'Execute & monitor', metric: 'Launch' },
      ]);
      const els = headerBlock(title || 'System Process Flowchart', theme, 'Workflow');
      // Node 1: Start Pill
      els.push(
        {
          id: createId('el'),
          type: 'shape',
          shapeType: 'pill',
          x: 54,
          y: 230,
          width: 156,
          height: 82,
          cornerRadius: 41,
          fill: theme.accentColor,
          stroke: 'transparent',
          strokeWidth: 0,
          text: nodes[0].title,
          textColor: pillTextContrast,
          fontSize: 14,
          zIndex: 4,
        },
        {
          id: createId('el'),
          type: 'shape',
          shapeType: 'arrowRight',
          x: 218,
          y: 258,
          width: 48,
          height: 26,
          fill: theme.mutedColor,
          stroke: theme.mutedColor,
          strokeWidth: 0,
          zIndex: 3,
        },
        // Node 2: Process Card
        {
          id: createId('el'),
          type: 'shape',
          shapeType: 'roundRect',
          x: 274,
          y: 222,
          width: 174,
          height: 98,
          cornerRadius: 14,
          fill: theme.surface,
          stroke: theme.accentColor,
          strokeWidth: 2,
          text: `${nodes[1].title}\n${nodes[1].body}`,
          textColor: theme.titleColor,
          fontSize: 13,
          zIndex: 5,
        },
        {
          id: createId('el'),
          type: 'shape',
          shapeType: 'arrowRight',
          x: 456,
          y: 258,
          width: 48,
          height: 26,
          fill: theme.mutedColor,
          stroke: theme.mutedColor,
          strokeWidth: 0,
          zIndex: 3,
        },
        // Node 3: Diamond Decision
        {
          id: createId('el'),
          type: 'shape',
          shapeType: 'diamond',
          x: 512,
          y: 204,
          width: 146,
          height: 134,
          fill: theme.accentSecondary,
          stroke: 'transparent',
          strokeWidth: 0,
          text: nodes[2].title,
          textColor: '#FFFFFF',
          fontSize: 13,
          zIndex: 6,
        },
        {
          id: createId('el'),
          type: 'shape',
          shapeType: 'arrowRight',
          x: 666,
          y: 258,
          width: 52,
          height: 26,
          fill: theme.mutedColor,
          stroke: theme.mutedColor,
          strokeWidth: 0,
          zIndex: 3,
        },
        // Node 4: Approved Output
        {
          id: createId('el'),
          type: 'shape',
          shapeType: 'roundRect',
          x: 726,
          y: 162,
          width: 180,
          height: 98,
          cornerRadius: 14,
          fill: theme.accentColor,
          stroke: 'transparent',
          strokeWidth: 0,
          text: `YES → ${nodes[3].title}\n${nodes[3].body}`,
          textColor: pillTextContrast,
          fontSize: 13,
          zIndex: 7,
        },
        // Fallback branch below
        {
          id: createId('el'),
          type: 'shape',
          shapeType: 'roundRect',
          x: 726,
          y: 300,
          width: 180,
          height: 92,
          cornerRadius: 14,
          fill: theme.surface,
          stroke: theme.borderColor,
          strokeWidth: 1.5,
          text: 'REVIEW → Refine & Retry',
          textColor: theme.bodyColor,
          fontSize: 13,
          zIndex: 7,
        }
      );
      return els;
    }

    case 'comparison': {
      const splitCols = subtitle ? subtitle.split(/\n---\n|\s*\|\|\s*/) : [];
      const leftText =
        opts?.leftColumn ||
        splitCols[0] ||
        'Legacy Approach\n• Manual coordination slows delivery\n• Disconnected spreadsheets & tools\n• Limited real-time visibility';
      const rightText =
        opts?.rightColumn ||
        splitCols[1] ||
        'Modern Approach\n• Automated end-to-end orchestration\n• Unified live dashboard & analytics\n• Faster execution with measurable ROI';
      const els = headerBlock(title || 'Before vs. After Impact', theme, 'Comparison');
      els.push(
        {
          id: createId('el'),
          type: 'shape',
          shapeType: 'roundRect',
          x: 54,
          y: 122,
          width: 400,
          height: 368,
          cornerRadius: 16,
          fill: theme.surface,
          stroke: theme.borderColor,
          strokeWidth: 1,
          zIndex: 3,
        },
        {
          id: createId('el'),
          type: 'text',
          x: 76,
          y: 144,
          width: 356,
          height: 324,
          text: leftText,
          fontSize: 17,
          fontFamily: theme.fontBody,
          fontWeight: 'normal',
          fontStyle: 'normal',
          textDecoration: 'none',
          color: theme.bodyColor,
          align: 'left',
          verticalAlign: 'top',
          lineHeight: 1.55,
          zIndex: 4,
        },
        {
          id: createId('el'),
          type: 'shape',
          shapeType: 'roundRect',
          x: 506,
          y: 122,
          width: 400,
          height: 368,
          cornerRadius: 16,
          fill: theme.surface,
          stroke: theme.accentColor,
          strokeWidth: 2,
          zIndex: 3,
        },
        {
          id: createId('el'),
          type: 'text',
          x: 528,
          y: 144,
          width: 356,
          height: 324,
          text: rightText,
          fontSize: 17,
          fontFamily: theme.fontBody,
          fontWeight: 'normal',
          fontStyle: 'normal',
          textDecoration: 'none',
          color: theme.titleColor,
          align: 'left',
          verticalAlign: 'top',
          lineHeight: 1.55,
          zIndex: 4,
        },
        {
          id: createId('el'),
          type: 'shape',
          shapeType: 'circle',
          x: 454,
          y: 280,
          width: 52,
          height: 52,
          fill: theme.accentColor,
          stroke: theme.bg,
          strokeWidth: 4,
          text: 'VS',
          textColor: pillTextContrast,
          fontSize: 13,
          zIndex: 8,
        }
      );
      return els;
    }

    case 'table': {
      const rows = opts?.tableRows?.length
        ? opts.tableRows
        : [
            ['Workstream', 'Owner', 'Timeline', 'Target Outcome'],
            ['Core Platform', 'Product & AI', 'Weeks 1–4', '99.9% uptime SLA'],
            ['Enterprise Security', 'SecOps', 'Weeks 5–8', 'Zero-trust compliance'],
            ['Customer Launch', 'Growth Team', 'Weeks 9–12', '3.5x pipeline velocity'],
          ];
      return [
        ...headerBlock(title || 'Structured Matrix & Plan', theme, 'Breakdown'),
        {
          id: createId('el'),
          type: 'table',
          rows,
          headerRow: true,
          headerBg: theme.accentColor,
          headerColor: pillTextContrast,
          cellBg: theme.bg,
          altRowBg: theme.surface,
          textColor: theme.bodyColor,
          borderColor: theme.borderColor,
          fontSize: 14,
          x: 54,
          y: 126,
          width: 852,
          height: 346,
          zIndex: 4,
        },
      ];
    }

    case 'quote':
      return [
        {
          id: createId('el'),
          type: 'shape',
          shapeType: 'roundRect',
          x: 72,
          y: 86,
          width: 816,
          height: 368,
          cornerRadius: 24,
          fill: theme.surface,
          stroke: theme.borderColor,
          strokeWidth: 1,
          zIndex: 1,
        },
        {
          id: createId('el'),
          type: 'shape',
          shapeType: 'pill',
          x: 396,
          y: 120,
          width: 168,
          height: 28,
          cornerRadius: 14,
          fill: theme.accentColor,
          stroke: 'transparent',
          strokeWidth: 0,
          text: 'KEY TAKEAWAY',
          textColor: pillTextContrast,
          fontSize: 11,
          zIndex: 2,
        },
        {
          id: createId('el'),
          type: 'text',
          x: 116,
          y: 170,
          width: 728,
          height: 170,
          text: `"${title || 'Design and velocity together create an unfair advantage.'}"`,
          fontSize: 32,
          fontFamily: theme.fontTitle,
          fontWeight: 'bold',
          fontStyle: 'italic',
          textDecoration: 'none',
          color: theme.titleColor,
          align: 'center',
          verticalAlign: 'middle',
          lineHeight: 1.3,
          zIndex: 3,
        },
        {
          id: createId('el'),
          type: 'text',
          x: 140,
          y: 356,
          width: 680,
          height: 54,
          text: subtitle || 'Ready to move from strategy to execution',
          fontSize: 17,
          fontFamily: theme.fontBody,
          fontWeight: 'normal',
          fontStyle: 'normal',
          textDecoration: 'none',
          color: theme.mutedColor,
          align: 'center',
          verticalAlign: 'middle',
          lineHeight: 1.4,
          zIndex: 4,
        },
      ];

    case 'title-content':
      return [
        ...headerBlock(title || 'Key Highlights', theme),
        {
          id: createId('el'),
          type: 'shape',
          shapeType: 'roundRect',
          x: 54,
          y: 114,
          width: 852,
          height: 378,
          cornerRadius: 16,
          fill: theme.surface,
          stroke: theme.borderColor,
          strokeWidth: 1,
          zIndex: 3,
        },
        {
          id: createId('el'),
          type: 'text',
          x: 78,
          y: 136,
          width: 804,
          height: 334,
          text: subtitle || '• Core insight one\n• Core insight two\n• Measurable next milestone',
          fontSize: 19,
          fontFamily: theme.fontBody,
          fontWeight: 'normal',
          fontStyle: 'normal',
          textDecoration: 'none',
          color: theme.bodyColor,
          align: 'left',
          verticalAlign: 'top',
          lineHeight: 1.6,
          bulletList: true,
          zIndex: 4,
        },
      ];

    case 'two-column': {
      const splitCols = subtitle ? subtitle.split(/\n---\n|\s*\|\|\s*/) : [];
      const leftText =
        opts?.leftColumn ||
        splitCols[0] ||
        'Column One\n• Supporting insight\n• Key metrics\n• Action item';
      const rightText =
        opts?.rightColumn ||
        splitCols[1] ||
        'Column Two\n• Counter-perspective\n• Expected impact\n• Next milestone';
      return [
        ...headerBlock(title || 'Two Perspectives', theme),
        {
          id: createId('el'),
          type: 'shape',
          shapeType: 'roundRect',
          x: 54,
          y: 114,
          width: 412,
          height: 378,
          cornerRadius: 16,
          fill: theme.surface,
          stroke: theme.borderColor,
          strokeWidth: 1,
          zIndex: 3,
        },
        {
          id: createId('el'),
          type: 'shape',
          shapeType: 'rect',
          x: 54,
          y: 114,
          width: 412,
          height: 6,
          fill: theme.accentColor,
          stroke: 'transparent',
          strokeWidth: 0,
          zIndex: 4,
        },
        {
          id: createId('el'),
          type: 'text',
          x: 74,
          y: 138,
          width: 372,
          height: 334,
          text: leftText,
          fontSize: 18,
          fontFamily: theme.fontBody,
          fontWeight: 'normal',
          fontStyle: 'normal',
          textDecoration: 'none',
          color: theme.bodyColor,
          align: 'left',
          verticalAlign: 'top',
          lineHeight: 1.5,
          zIndex: 5,
        },
        {
          id: createId('el'),
          type: 'shape',
          shapeType: 'roundRect',
          x: 494,
          y: 114,
          width: 412,
          height: 378,
          cornerRadius: 16,
          fill: theme.surface,
          stroke: theme.borderColor,
          strokeWidth: 1,
          zIndex: 3,
        },
        {
          id: createId('el'),
          type: 'shape',
          shapeType: 'rect',
          x: 494,
          y: 114,
          width: 412,
          height: 6,
          fill: theme.accentSecondary,
          stroke: 'transparent',
          strokeWidth: 0,
          zIndex: 4,
        },
        {
          id: createId('el'),
          type: 'text',
          x: 514,
          y: 138,
          width: 372,
          height: 334,
          text: rightText,
          fontSize: 18,
          fontFamily: theme.fontBody,
          fontWeight: 'normal',
          fontStyle: 'normal',
          textDecoration: 'none',
          color: theme.bodyColor,
          align: 'left',
          verticalAlign: 'top',
          lineHeight: 1.5,
          zIndex: 5,
        },
      ];
    }

    case 'image-text':
      return [
        ...headerBlock(title || 'Visual Spotlight', theme),
        {
          id: createId('el'),
          type: 'shape',
          shapeType: 'roundRect',
          x: 54,
          y: 116,
          width: 418,
          height: 374,
          cornerRadius: 16,
          fill: theme.surface,
          stroke: theme.borderColor,
          strokeWidth: 1,
          zIndex: 3,
        },
        {
          id: createId('el'),
          type: 'text',
          x: 74,
          y: 138,
          width: 378,
          height: 330,
          text: subtitle || '• Clear visual narrative\n• Concise supporting bullets\n• Balanced whitespace for clarity',
          fontSize: 18,
          fontFamily: theme.fontBody,
          fontWeight: 'normal',
          fontStyle: 'normal',
          textDecoration: 'none',
          color: theme.bodyColor,
          align: 'left',
          verticalAlign: 'top',
          lineHeight: 1.55,
          zIndex: 4,
        },
        opts?.imageSrc
          ? {
              id: createId('el'),
              type: 'image',
              src: opts.imageSrc,
              alt: opts.imageAlt || title || 'Slide visual',
              x: 496,
              y: 116,
              width: 410,
              height: 374,
              fit: 'cover',
              cornerRadius: 16,
              zIndex: 5,
            }
          : {
              id: createId('el'),
              type: 'shape',
              shapeType: 'roundRect',
              x: 496,
              y: 116,
              width: 410,
              height: 374,
              cornerRadius: 16,
              fill: theme.surface,
              stroke: theme.borderColor,
              strokeWidth: 1.5,
              text: 'Drop or Generate AI Visual',
              textColor: theme.mutedColor,
              fontSize: 15,
              zIndex: 5,
            },
      ];

    case 'chart':
      return [
        ...headerBlock(title || 'Data & Performance Insights', theme, 'Analytics'),
        {
          id: createId('el'),
          type: 'chart',
          chartType: opts?.chartType || 'bar',
          title: opts?.chartTitle || 'Key Metrics',
          x: 54,
          y: 116,
          width: 580,
          height: 374,
          data: opts?.chartData?.length
            ? opts.chartData
            : [
                { label: 'Q1', value: 42 },
                { label: 'Q2', value: 65 },
                { label: 'Q3', value: 84 },
                { label: 'Q4', value: 112 },
              ],
          colors: theme.chartPalette,
          showLegend: true,
          backgroundColor: theme.surface,
          textColor: theme.titleColor,
          zIndex: 3,
        },
        {
          id: createId('el'),
          type: 'shape',
          shapeType: 'roundRect',
          x: 656,
          y: 116,
          width: 250,
          height: 374,
          cornerRadius: 16,
          fill: theme.surface,
          stroke: theme.borderColor,
          strokeWidth: 1,
          zIndex: 3,
        },
        {
          id: createId('el'),
          type: 'text',
          x: 676,
          y: 138,
          width: 210,
          height: 332,
          text: subtitle || 'Key Takeaways\n\n• 166% growth from Q1 to Q4\n• Consistent upward momentum\n• Strongest expansion in H2',
          fontSize: 16,
          fontFamily: theme.fontBody,
          fontWeight: 'normal',
          fontStyle: 'normal',
          textDecoration: 'none',
          color: theme.bodyColor,
          align: 'left',
          verticalAlign: 'top',
          lineHeight: 1.5,
          zIndex: 4,
        },
      ];

    case 'blank':
    default:
      return [];
  }
}
