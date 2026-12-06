'use client';

import React, { useMemo, useState } from 'react';
import { GitBranch, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import type { ShapeElement, TextElement } from '@/types/documents';

export type NewFlowchartElement = Omit<TextElement, 'id'> | Omit<ShapeElement, 'id'>;

export type FlowchartPresetId = 'process' | 'decision' | 'architecture' | 'mindmap' | 'cycle';

interface PresetMeta {
  id: FlowchartPresetId;
  label: string;
  defaultTitle: string;
  defaultNodes: [string, string, string, string];
}

const PRESETS: PresetMeta[] = [
  {
    id: 'process',
    label: 'Process Flow',
    defaultTitle: 'End-to-End Workflow',
    defaultNodes: ['Collect Input', 'Analyze Data', 'Approve Output', 'Publish Live'],
  },
  {
    id: 'decision',
    label: 'Decision Tree',
    defaultTitle: 'Approval Decision Flow',
    defaultNodes: ['New Request', 'Meets Criteria?', 'Approve & Ship', 'Revise Draft'],
  },
  {
    id: 'architecture',
    label: 'Architecture',
    defaultTitle: 'System Architecture',
    defaultNodes: ['Web Client', 'API Gateway', 'Core Engine', 'Cloud Storage'],
  },
  {
    id: 'mindmap',
    label: 'Mind Map',
    defaultTitle: 'Strategy Core',
    defaultNodes: ['Growth', 'Product', 'Automation', 'Retention'],
  },
  {
    id: 'cycle',
    label: 'Sprint Loop',
    defaultTitle: 'Continuous Cycle',
    defaultNodes: ['Plan', 'Build', 'Measure', 'Improve'],
  },
];

const PALETTES: Record<string, { primary: string; secondary: string; bg: string; text: string; card: string; border: string }> = {
  Indigo: { primary: '#4F46E5', secondary: '#7C3AED', bg: '#F8FAFC', text: '#0F172A', card: '#FFFFFF', border: '#CBD5E1' },
  Emerald: { primary: '#059669', secondary: '#0D9488', bg: '#F0FDF4', text: '#064E3B', card: '#FFFFFF', border: '#A7F3D0' },
  Coral: { primary: '#EA580C', secondary: '#E11D48', bg: '#FFF7ED', text: '#1C1917', card: '#FFFFFF', border: '#FED7AA' },
  Cyan: { primary: '#0284C7', secondary: '#2563EB', bg: '#F0F9FF', text: '#0F172A', card: '#FFFFFF', border: '#BAE6FD' },
  Midnight: { primary: '#38BDF8', secondary: '#818CF8', bg: '#0F172A', text: '#F8FAFC', card: '#1E293B', border: '#334155' },
};

function escXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildFlowchartSvg(
  preset: FlowchartPresetId,
  title: string,
  nodes: [string, string, string, string],
  paletteKey: string
): string {
  const pal = PALETTES[paletteKey] || PALETTES.Indigo;
  const [n1, n2, n3, n4] = nodes.map(escXml);
  const safeTitle = escXml(title);

  let body = '';
  if (preset === 'decision') {
    body = `
      <rect x="48" y="195" width="150" height="72" rx="36" fill="${pal.primary}"/>
      <text x="123" y="236" text-anchor="middle" fill="#FFFFFF" font-family="Inter, sans-serif" font-size="14" font-weight="600">${n1}</text>
      <path d="M204 231 L252 231" stroke="${pal.secondary}" stroke-width="3" marker-end="url(#arr)"/>
      <polygon points="348,155 438,231 348,307 258,231" fill="${pal.secondary}"/>
      <text x="348" y="236" text-anchor="middle" fill="#FFFFFF" font-family="Inter, sans-serif" font-size="13" font-weight="700">${n2}</text>
      <path d="M442 212 L525 148" stroke="${pal.primary}" stroke-width="3" marker-end="url(#arr)"/>
      <text x="482" y="168" fill="${pal.primary}" font-family="Inter, sans-serif" font-size="11" font-weight="700">YES</text>
      <rect x="532" y="108" width="210" height="78" rx="14" fill="${pal.primary}"/>
      <text x="637" y="152" text-anchor="middle" fill="#FFFFFF" font-family="Inter, sans-serif" font-size="14" font-weight="600">${n3}</text>
      <path d="M442 250 L525 312" stroke="${pal.border}" stroke-width="3" marker-end="url(#arr)"/>
      <text x="482" y="302" fill="${pal.text}" font-family="Inter, sans-serif" font-size="11" font-weight="700">NO</text>
      <rect x="532" y="276" width="210" height="78" rx="14" fill="${pal.card}" stroke="${pal.border}" stroke-width="2"/>
      <text x="637" y="320" text-anchor="middle" fill="${pal.text}" font-family="Inter, sans-serif" font-size="14" font-weight="600">${n4}</text>
    `;
  } else if (preset === 'mindmap') {
    body = `
      <line x1="400" y1="225" x2="170" y2="120" stroke="${pal.primary}" stroke-width="3"/>
      <line x1="400" y1="225" x2="630" y2="120" stroke="${pal.secondary}" stroke-width="3"/>
      <line x1="400" y1="225" x2="170" y2="330" stroke="${pal.secondary}" stroke-width="3"/>
      <line x1="400" y1="225" x2="630" y2="330" stroke="${pal.primary}" stroke-width="3"/>
      <rect x="305" y="185" width="190" height="80" rx="40" fill="${pal.primary}"/>
      <text x="400" y="230" text-anchor="middle" fill="#FFFFFF" font-family="Inter, sans-serif" font-size="15" font-weight="700">${safeTitle.slice(0, 20)}</text>
      <rect x="75" y="88" width="180" height="62" rx="14" fill="${pal.card}" stroke="${pal.primary}" stroke-width="2"/>
      <text x="165" y="124" text-anchor="middle" fill="${pal.text}" font-family="Inter, sans-serif" font-size="14" font-weight="600">${n1}</text>
      <rect x="545" y="88" width="180" height="62" rx="14" fill="${pal.card}" stroke="${pal.secondary}" stroke-width="2"/>
      <text x="635" y="124" text-anchor="middle" fill="${pal.text}" font-family="Inter, sans-serif" font-size="14" font-weight="600">${n2}</text>
      <rect x="75" y="302" width="180" height="62" rx="14" fill="${pal.card}" stroke="${pal.secondary}" stroke-width="2"/>
      <text x="165" y="338" text-anchor="middle" fill="${pal.text}" font-family="Inter, sans-serif" font-size="14" font-weight="600">${n3}</text>
      <rect x="545" y="302" width="180" height="62" rx="14" fill="${pal.card}" stroke="${pal.primary}" stroke-width="2"/>
      <text x="635" y="338" text-anchor="middle" fill="${pal.text}" font-family="Inter, sans-serif" font-size="14" font-weight="600">${n4}</text>
    `;
  } else if (preset === 'cycle') {
    body = `
      <circle cx="400" cy="232" r="118" fill="none" stroke="${pal.border}" stroke-width="3" stroke-dasharray="8 6"/>
      <rect x="315" y="82" width="170" height="58" rx="29" fill="${pal.primary}"/>
      <text x="400" y="116" text-anchor="middle" fill="#FFFFFF" font-family="Inter, sans-serif" font-size="14" font-weight="700">1. ${n1}</text>
      <rect x="530" y="202" width="170" height="58" rx="14" fill="${pal.secondary}"/>
      <text x="615" y="236" text-anchor="middle" fill="#FFFFFF" font-family="Inter, sans-serif" font-size="14" font-weight="700">2. ${n2}</text>
      <rect x="315" y="324" width="170" height="58" rx="14" fill="${pal.card}" stroke="${pal.primary}" stroke-width="2"/>
      <text x="400" y="358" text-anchor="middle" fill="${pal.text}" font-family="Inter, sans-serif" font-size="14" font-weight="700">3. ${n3}</text>
      <rect x="100" y="202" width="170" height="58" rx="14" fill="${pal.card}" stroke="${pal.secondary}" stroke-width="2"/>
      <text x="185" y="236" text-anchor="middle" fill="${pal.text}" font-family="Inter, sans-serif" font-size="14" font-weight="700">4. ${n4}</text>
    `;
  } else {
    const isArch = preset === 'architecture';
    body = [n1, n2, n3, n4]
      .map((label, i) => {
        const x = 44 + i * 190;
        const fill = i === 0 || i === 3 ? pal.primary : isArch ? pal.card : pal.secondary;
        const textC = i === 0 || i === 3 || !isArch ? '#FFFFFF' : pal.text;
        const arrow =
          i < 3
            ? `<path d="M${x + 150} 230 L${x + 184} 230" stroke="${pal.primary}" stroke-width="3" marker-end="url(#arr)"/>`
            : '';
        return `
          <rect x="${x}" y="182" width="146" height="96" rx="${isArch ? 12 : i === 0 ? 48 : 16}" fill="${fill}" stroke="${pal.primary}" stroke-width="${isArch ? 2 : 0}"/>
          <text x="${x + 73}" y="220" text-anchor="middle" fill="${textC}" font-family="Inter, sans-serif" font-size="11" font-weight="700" opacity="0.8">0${i + 1}</text>
          <text x="${x + 73}" y="244" text-anchor="middle" fill="${textC}" font-family="Inter, sans-serif" font-size="13" font-weight="700">${label}</text>
          ${arrow}
        `;
      })
      .join('');
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="420" viewBox="0 0 800 420">
    <defs>
      <marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="${pal.primary}"/>
      </marker>
    </defs>
    <rect width="800" height="420" rx="20" fill="${pal.bg}"/>
    <text x="44" y="48" fill="${pal.text}" font-family="Inter, sans-serif" font-size="22" font-weight="700">${safeTitle}</text>
    ${body}
  </svg>`;
}

function buildNativeCanvasNodes(
  preset: FlowchartPresetId,
  title: string,
  nodes: [string, string, string, string],
  paletteKey: string
): NewFlowchartElement[] {
  const pal = PALETTES[paletteKey] || PALETTES.Indigo;
  const elements: NewFlowchartElement[] = [
    {
      type: 'text',
      x: 54,
      y: 34,
      width: 600,
      height: 48,
      text: title,
      fontSize: 28,
      fontFamily: 'Inter',
      fontWeight: 'bold',
      fontStyle: 'normal',
      textDecoration: 'none',
      color: pal.text,
      align: 'left',
      verticalAlign: 'middle',
    },
  ];

  if (preset === 'decision') {
    elements.push(
      {
        type: 'shape',
        shapeType: 'pill',
        x: 54,
        y: 226,
        width: 158,
        height: 82,
        cornerRadius: 41,
        fill: pal.primary,
        stroke: 'transparent',
        strokeWidth: 0,
        text: nodes[0],
        textColor: '#FFFFFF',
        fontSize: 14,
      },
      {
        type: 'shape',
        shapeType: 'arrowRight',
        x: 222,
        y: 255,
        width: 50,
        height: 24,
        fill: pal.secondary,
        stroke: pal.secondary,
        strokeWidth: 0,
      },
      {
        type: 'shape',
        shapeType: 'diamond',
        x: 280,
        y: 196,
        width: 156,
        height: 142,
        fill: pal.secondary,
        stroke: 'transparent',
        strokeWidth: 0,
        text: nodes[1],
        textColor: '#FFFFFF',
        fontSize: 13,
      },
      {
        type: 'shape',
        shapeType: 'arrowRight',
        x: 448,
        y: 255,
        width: 52,
        height: 24,
        fill: pal.primary,
        stroke: pal.primary,
        strokeWidth: 0,
      },
      {
        type: 'shape',
        shapeType: 'roundRect',
        x: 514,
        y: 152,
        width: 240,
        height: 94,
        cornerRadius: 14,
        fill: pal.primary,
        stroke: 'transparent',
        strokeWidth: 0,
        text: `YES -> ${nodes[2]}`,
        textColor: '#FFFFFF',
        fontSize: 14,
      },
      {
        type: 'shape',
        shapeType: 'roundRect',
        x: 514,
        y: 288,
        width: 240,
        height: 94,
        cornerRadius: 14,
        fill: pal.card,
        stroke: pal.border,
        strokeWidth: 2,
        text: `NO -> ${nodes[3]}`,
        textColor: pal.text,
        fontSize: 14,
      }
    );
    return elements;
  }

  if (preset === 'mindmap') {
    elements.push(
      {
        type: 'shape',
        shapeType: 'pill',
        x: 365,
        y: 228,
        width: 228,
        height: 82,
        cornerRadius: 41,
        fill: pal.primary,
        stroke: 'transparent',
        strokeWidth: 0,
        text: title,
        textColor: '#FFFFFF',
        fontSize: 16,
      },
      {
        type: 'shape',
        shapeType: 'roundRect',
        x: 96,
        y: 120,
        width: 210,
        height: 84,
        cornerRadius: 16,
        fill: pal.card,
        stroke: pal.primary,
        strokeWidth: 2,
        text: nodes[0],
        textColor: pal.text,
        fontSize: 15,
      },
      {
        type: 'shape',
        shapeType: 'roundRect',
        x: 650,
        y: 120,
        width: 210,
        height: 84,
        cornerRadius: 16,
        fill: pal.card,
        stroke: pal.secondary,
        strokeWidth: 2,
        text: nodes[1],
        textColor: pal.text,
        fontSize: 15,
      },
      {
        type: 'shape',
        shapeType: 'roundRect',
        x: 96,
        y: 334,
        width: 210,
        height: 84,
        cornerRadius: 16,
        fill: pal.card,
        stroke: pal.secondary,
        strokeWidth: 2,
        text: nodes[2],
        textColor: pal.text,
        fontSize: 15,
      },
      {
        type: 'shape',
        shapeType: 'roundRect',
        x: 650,
        y: 334,
        width: 210,
        height: 84,
        cornerRadius: 16,
        fill: pal.card,
        stroke: pal.primary,
        strokeWidth: 2,
        text: nodes[3],
        textColor: pal.text,
        fontSize: 15,
      }
    );
    return elements;
  }

  nodes.forEach((label, i) => {
    const x = 54 + i * 224;
    const isEnd = i === 0 || i === 3;
    elements.push({
      type: 'shape',
      shapeType: i === 0 ? 'pill' : 'roundRect',
      x,
      y: 210,
      width: 176,
      height: 112,
      cornerRadius: i === 0 ? 56 : 16,
      fill: isEnd ? pal.primary : pal.card,
      stroke: isEnd ? 'transparent' : pal.primary,
      strokeWidth: isEnd ? 0 : 2,
      text: `${preset === 'cycle' ? `${i + 1}. ` : ''}${label}`,
      textColor: isEnd ? '#FFFFFF' : pal.text,
      fontSize: 14,
    });
    if (i < 3) {
      elements.push({
        type: 'shape',
        shapeType: 'arrowRight',
        x: x + 182,
        y: 254,
        width: 36,
        height: 24,
        fill: pal.secondary,
        stroke: pal.secondary,
        strokeWidth: 0,
      });
    }
  });
  return elements;
}

export function FlowchartDialog({
  open,
  onOpenChange,
  onInsertSvg,
  onInsertNativeNodes,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onInsertSvg?: (src: string, alt: string) => void;
  onInsertNativeNodes?: (elements: NewFlowchartElement[], title: string) => void;
}) {
  const [preset, setPreset] = useState<FlowchartPresetId>('process');
  const [title, setTitle] = useState('End-to-End Workflow');
  const [nodes, setNodes] = useState<[string, string, string, string]>([
    'Collect Input',
    'Analyze Data',
    'Approve Output',
    'Publish Live',
  ]);
  const [paletteKey, setPaletteKey] = useState('Indigo');

  const selectPreset = (meta: PresetMeta) => {
    setPreset(meta.id);
    setTitle(meta.defaultTitle);
    setNodes([...meta.defaultNodes]);
  };

  const svgMarkup = useMemo(
    () => buildFlowchartSvg(preset, title, nodes, paletteKey),
    [preset, title, nodes, paletteKey]
  );

  const svgDataUrl = useMemo(
    () => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`,
    [svgMarkup]
  );

  const handleInsert = () => {
    if (onInsertNativeNodes) {
      onInsertNativeNodes(buildNativeCanvasNodes(preset, title, nodes, paletteKey), title);
    } else if (onInsertSvg) {
      onInsertSvg(svgDataUrl, title);
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-indigo-500" />
            Flowchart & Diagram Builder
          </DialogTitle>
          <DialogDescription>
            Pick a diagram type, customize nodes, and insert cleanly.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => selectPreset(p)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                  preset === p.id
                    ? 'border-indigo-500 bg-indigo-500/15 text-indigo-600 dark:text-indigo-300'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Diagram Title"
              className="h-8 text-xs sm:col-span-2"
            />
            {nodes.map((val, idx) => (
              <Input
                key={idx}
                value={val}
                onChange={(e) => {
                  const next: [string, string, string, string] = [...nodes] as [
                    string,
                    string,
                    string,
                    string,
                  ];
                  next[idx] = e.target.value;
                  setNodes(next);
                }}
                placeholder={`Node ${idx + 1}`}
                className="h-9 sm:h-8 text-xs"
              />
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-muted-foreground">Color:</span>
            {Object.entries(PALETTES).map(([name, pal]) => (
              <button
                key={name}
                type="button"
                onClick={() => setPaletteKey(name)}
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] ${
                  paletteKey === name ? 'border-foreground font-semibold' : 'text-muted-foreground'
                }`}
              >
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: pal.primary }} />
                {name}
              </button>
            ))}
          </div>

          <div className="overflow-hidden rounded-xl border bg-muted/20 p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={svgDataUrl} alt={title} className="w-full h-32 sm:h-44 object-contain" />
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button size="sm" onClick={handleInsert} className="gap-1.5 bg-indigo-600 text-white hover:bg-indigo-500">
              <Plus className="h-3.5 w-3.5" />
              Insert Flowchart
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
