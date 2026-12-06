'use client';

import React, { useEffect, useState } from 'react';
import { Loader2, Plus, Sparkles, Trash2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import type { ChartDataPoint, ChartElement, TableElement } from '@/types/documents';

export function ImageInsertDialog({
  open,
  onOpenChange,
  onInsert,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onInsert: (src: string, alt: string) => void;
}) {
  const [tab, setTab] = useState<'ai' | 'upload'>('ai');
  const [url, setUrl] = useState('');
  const [alt, setAlt] = useState('Slide image');
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiStyle, setAiStyle] = useState('Modern Editorial');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiPreview, setAiPreview] = useState<{ url: string; source: string } | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onInsert(reader.result, file.name);
        onOpenChange(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleGenerate = async () => {
    const q = aiPrompt.trim();
    if (!q || aiLoading) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/images', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q, style: aiStyle, mode: 'ai' }),
      });
      const data = (await res.json()) as { url?: string; source?: string; message?: string };
      if (!res.ok || !data.url) {
        throw new Error(data.message || 'Image generation failed');
      }
      setAiPreview({ url: data.url, source: data.source || 'gemini-vector' });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to generate image');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Insert Image</DialogTitle>
          <DialogDescription>
            Generate custom AI visuals or upload your own image.
          </DialogDescription>
        </DialogHeader>

        <div className="flex rounded-lg border bg-muted/40 p-1 gap-1 text-xs">
          <button
            type="button"
            onClick={() => setTab('ai')}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-md py-1.5 font-medium transition-colors ${
              tab === 'ai'
                ? 'bg-violet-600 text-white shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Generate with AI
          </button>
          <button
            type="button"
            onClick={() => setTab('upload')}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-md py-1.5 font-medium transition-colors ${
              tab === 'upload'
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Upload className="h-3.5 w-3.5" />
            Upload / URL
          </button>
        </div>

        {tab === 'ai' ? (
          <div className="space-y-3">
            <Input
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder="Describe image (e.g. modern fintech analytics illustration)..."
            />
            <div className="flex flex-wrap gap-1.5">
              {['Modern Editorial', 'Flat Vector', 'Tech Architecture', 'Minimal Diagram'].map(
                (styleOpt) => (
                  <button
                    key={styleOpt}
                    type="button"
                    onClick={() => setAiStyle(styleOpt)}
                    className={`rounded-md border px-2 py-1 text-[11px] transition-colors ${
                      aiStyle === styleOpt
                        ? 'border-violet-500 bg-violet-500/15 text-violet-700 dark:text-violet-300 font-medium'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {styleOpt}
                  </button>
                )
              )}
            </div>
            <Button
              type="button"
              onClick={() => void handleGenerate()}
              disabled={!aiPrompt.trim() || aiLoading}
              className="w-full gap-1.5 bg-violet-600 text-white hover:bg-violet-500"
            >
              {aiLoading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Generating visual...
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  Generate Preview
                </>
              )}
            </Button>

            {aiError && (
              <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {aiError}
              </p>
            )}

            {aiPreview && (
              <div className="space-y-2 rounded-xl border p-2.5 bg-muted/20">
                <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                  <span>Preview</span>
                  <span className="font-medium text-violet-600 dark:text-violet-300">
                    AI Generated
                  </span>
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={aiPreview.url}
                  alt={aiPrompt}
                  className="w-full max-h-44 rounded-lg border bg-background object-contain"
                />
              </div>
            )}

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button
                disabled={!aiPreview}
                onClick={() => {
                  if (!aiPreview) return;
                  onInsert(aiPreview.url, aiPrompt.trim() || 'AI visual');
                  setAiPreview(null);
                  setAiPrompt('');
                  onOpenChange(false);
                }}
              >
                Insert AI Image
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center cursor-pointer hover:border-indigo-400 hover:bg-indigo-500/5 transition-colors">
              <Upload className="h-6 w-6 text-muted-foreground mb-2" />
              <span className="text-xs font-medium">Click to upload PNG, JPG, or SVG</span>
              <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
            </label>

            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground">Or paste Image URL</label>
              <Input
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://images.unsplash.com/..."
              />
              <Input
                value={alt}
                onChange={(e) => setAlt(e.target.value)}
                placeholder="Alt description"
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button
                disabled={!url.trim()}
                onClick={() => {
                  onInsert(url.trim(), alt.trim() || 'Slide image');
                  setUrl('');
                  onOpenChange(false);
                }}
              >
                Insert Image
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function ChartEditDialog({
  element,
  onClose,
  onSave,
}: {
  element: ChartElement | null;
  onClose: () => void;
  onSave: (patch: Partial<ChartElement>) => void;
}) {
  const [title, setTitle] = useState('');
  const [chartType, setChartType] = useState<'bar' | 'line' | 'pie' | 'area'>('bar');
  const [data, setData] = useState<ChartDataPoint[]>([]);

  useEffect(() => {
    if (element) {
      setTitle(element.title);
      setChartType(element.chartType);
      setData(element.data.map((d) => ({ ...d })));
    }
  }, [element]);

  return (
    <Dialog open={Boolean(element)} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit Chart</DialogTitle>
          <DialogDescription>Customize chart type, title, and data series.</DialogDescription>
        </DialogHeader>

        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="text-muted-foreground">Chart Title</span>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} />
            </label>
            <label className="space-y-1">
              <span className="text-muted-foreground">Chart Type</span>
              <select
                value={chartType}
                onChange={(e) => setChartType(e.target.value as typeof chartType)}
                className="h-9 w-full rounded-lg border bg-background px-2 text-sm"
              >
                <option value="bar">Bar Chart</option>
                <option value="line">Line Chart</option>
                <option value="area">Area Chart</option>
                <option value="pie">Pie Chart</option>
              </select>
            </label>
          </div>

          <div className="max-h-56 overflow-y-auto space-y-1.5 border rounded-lg p-2">
            <div className="grid grid-cols-[1fr_100px_32px] gap-2 font-semibold text-muted-foreground px-1">
              <span>Label</span>
              <span>Value</span>
              <span />
            </div>
            {data.map((pt, i) => (
              <div key={i} className="grid grid-cols-[1fr_100px_32px] gap-2 items-center">
                <Input
                  value={pt.label}
                  onChange={(e) => {
                    const next = [...data];
                    next[i] = { ...next[i], label: e.target.value };
                    setData(next);
                  }}
                  className="h-7 text-xs"
                />
                <Input
                  type="number"
                  value={pt.value}
                  onChange={(e) => {
                    const next = [...data];
                    next[i] = { ...next[i], value: Number(e.target.value) };
                    setData(next);
                  }}
                  className="h-7 text-xs"
                />
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-destructive"
                  onClick={() => setData(data.filter((_, idx) => idx !== i))}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
          </div>

          <Button
            variant="outline"
            size="xs"
            onClick={() => setData([...data, { label: `Item ${data.length + 1}`, value: 50 }])}
            className="gap-1"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Data Point
          </Button>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                onSave({ title, chartType, data });
                onClose();
              }}
            >
              Apply Changes
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function TableEditDialog({
  element,
  onClose,
  onSave,
}: {
  element: TableElement | null;
  onClose: () => void;
  onSave: (patch: Partial<TableElement>) => void;
}) {
  const [rows, setRows] = useState<string[][]>([]);

  useEffect(() => {
    if (element) {
      setRows(element.rows.map((r) => [...r]));
    }
  }, [element]);

  const addRow = () => {
    const cols = rows[0]?.length || 3;
    setRows([...rows, Array.from({ length: cols }, () => '')]);
  };

  const addCol = () => {
    setRows(rows.map((r, i) => [...r, i === 0 ? `Col ${r.length + 1}` : '']));
  };

  const deleteCol = (colIndex: number) => {
    const cols = rows[0]?.length || 0;
    if (cols <= 1) return;
    setRows(rows.map((r) => r.filter((_, idx) => idx !== colIndex)));
  };

  const colCount = rows[0]?.length || 0;

  return (
    <Dialog open={Boolean(element)} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit Table</DialogTitle>
          <DialogDescription>Edit cell contents, or add and delete rows and columns.</DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="xs" onClick={addRow} className="gap-1">
              <Plus className="h-3.5 w-3.5" />
              Add Row
            </Button>
            <Button variant="outline" size="xs" onClick={addCol} className="gap-1">
              <Plus className="h-3.5 w-3.5" />
              Add Column
            </Button>
            {colCount > 1 && (
              <Button
                variant="outline"
                size="xs"
                onClick={() => deleteCol(colCount - 1)}
                className="gap-1 text-destructive hover:text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Column
              </Button>
            )}
          </div>

          <div className="max-h-72 overflow-auto border rounded-lg p-2 space-y-1.5">
            {colCount > 0 && (
              <div className="flex items-center gap-1.5 pb-1 border-b">
                {Array.from({ length: colCount }, (_, cIdx) => (
                  <div key={cIdx} className="flex flex-1 min-w-[72px] items-center justify-between px-1">
                    <span className="text-[10px] font-medium text-muted-foreground">
                      Col {cIdx + 1}
                    </span>
                    {colCount > 1 && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-destructive"
                        title={`Delete column ${cIdx + 1}`}
                        onClick={() => deleteCol(cIdx)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                ))}
                {rows.length > 1 && <div className="w-7 shrink-0" />}
              </div>
            )}

            {rows.map((row, rIdx) => (
              <div key={rIdx} className="flex items-center gap-1.5">
                {row.map((cell, cIdx) => (
                  <Input
                    key={cIdx}
                    value={cell}
                    onChange={(e) => {
                      const next = rows.map((r) => [...r]);
                      next[rIdx][cIdx] = e.target.value;
                      setRows(next);
                    }}
                    className={`h-8 flex-1 min-w-[72px] text-xs ${rIdx === 0 ? 'font-semibold bg-muted/50' : ''}`}
                  />
                ))}
                {rows.length > 1 && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 shrink-0 text-destructive"
                    title={`Delete row ${rIdx + 1}`}
                    onClick={() => setRows(rows.filter((_, idx) => idx !== rIdx))}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                onSave({ rows });
                onClose();
              }}
            >
              Save Table
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
