'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  Download,
  FileText,
  ImageIcon,
  Loader2,
  Presentation,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { createId } from '@/lib/id';
import { saveDocumentToDB } from '@/lib/storage/db';
import { createBlankDeck, createBlankDoc } from '@/lib/templates';
import { cn } from '@/lib/utils';

const IMAGE_STYLES = [
  'Modern Editorial',
  'Flat Vector',
  'Cartoon / Pop',
  'Tech Architecture',
  'Minimal Diagram',
] as const;

interface AIImageStudioDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialPrompt: string;
  initialTitle?: string;
  initialStyle?: string;
}

export function AIImageStudioDialog({
  open,
  onOpenChange,
  initialPrompt,
  initialTitle,
  initialStyle,
}: AIImageStudioDialogProps) {
  const router = useRouter();
  const [prompt, setPrompt] = useState(initialPrompt);
  const [style, setStyle] = useState(initialStyle || 'Modern Editorial');
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<{ url: string; source: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [exportingPng, setExportingPng] = useState(false);

  const runGenerate = async (targetPrompt: string, targetStyle: string) => {
    const clean = targetPrompt.trim();
    if (!clean) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/images', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: clean, style: targetStyle, mode: 'ai' }),
      });
      const data = (await res.json()) as { url?: string; source?: string; message?: string };
      if (!res.ok || !data.url) {
        throw new Error(data.message || 'Could not generate artwork.');
      }
      setPreview({ url: data.url, source: data.source || 'ai-image' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate image');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    const nextPrompt = initialPrompt.trim();
    const nextStyle = initialStyle || 'Modern Editorial';
    setPrompt(nextPrompt);
    setStyle(nextStyle);
    setPreview(null);
    if (nextPrompt) {
      void runGenerate(nextPrompt, nextStyle);
    }
  }, [open, initialPrompt, initialStyle]);

  const handleDownloadPng = async () => {
    if (!preview?.url) return;
    setExportingPng(true);
    try {
      const img = new window.Image();
      img.crossOrigin = 'anonymous';
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Image render failed'));
        img.src = preview.url;
      });
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || 1200;
      canvas.height = img.naturalHeight || 900;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const pngUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = pngUrl;
      a.download = `${(initialTitle || 'smart-office-image').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
      a.click();
    } catch {
      const a = document.createElement('a');
      a.href = preview.url;
      a.download = 'smart-office-visual.svg';
      a.click();
    } finally {
      setExportingPng(false);
    }
  };

  const handleOpenInDeck = async () => {
    if (!preview?.url) return;
    const deck = createBlankDeck(initialTitle || 'AI Visual Presentation');
    deck.slides[0].elements = [
      {
        id: createId('el'),
        type: 'text',
        x: 64,
        y: 36,
        width: 832,
        height: 54,
        text: initialTitle || prompt.slice(0, 64),
        fontSize: 28,
        fontFamily: 'Outfit',
        fontWeight: 'bold',
        fontStyle: 'normal',
        textDecoration: 'none',
        color: '#0F172A',
        align: 'left',
        verticalAlign: 'middle',
      },
      {
        id: createId('el'),
        type: 'image',
        x: 80,
        y: 108,
        width: 800,
        height: 390,
        src: preview.url,
        alt: prompt,
        fit: 'contain',
        cornerRadius: 16,
      },
    ];
    await saveDocumentToDB(deck);
    onOpenChange(false);
    router.push(`/ppt/${deck.id}`);
  };

  const handleOpenInDoc = async () => {
    if (!preview?.url) return;
    const doc = createBlankDoc(initialTitle || 'AI Visual Document');
    doc.content = {
      type: 'doc',
      content: [
        {
          type: 'heading',
          attrs: { level: 1 },
          content: [{ type: 'text', text: initialTitle || 'AI Visual Document' }],
        },
        {
          type: 'paragraph',
          content: [{ type: 'text', text: prompt }],
        },
        {
          type: 'image',
          attrs: { src: preview.url, alt: prompt },
        },
      ],
    };
    await saveDocumentToDB(doc);
    onOpenChange(false);
    router.push(`/word/${doc.id}`);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-white">
              <ImageIcon className="h-4 w-4" />
            </span>
            Office AI Image Studio
          </DialogTitle>
          <DialogDescription>
            Generate custom visuals, download as PNG, or insert straight into Slides or Word.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runGenerate(prompt, style);
            }}
            className="flex gap-2"
          >
            <Input
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe the image you want to create..."
              className="flex-1"
            />
            <Button type="submit" disabled={loading || !prompt.trim()} className="gap-1.5 shrink-0">
              {loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              <span>{preview ? 'Regenerate' : 'Generate'}</span>
            </Button>
          </form>

          <div className="flex flex-wrap gap-1.5">
            {IMAGE_STYLES.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  setStyle(opt);
                  if (prompt.trim()) void runGenerate(prompt, opt);
                }}
                className={cn(
                  'rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors',
                  style === opt
                    ? 'border-indigo-500 bg-indigo-500/15 text-indigo-700 dark:text-indigo-200'
                    : 'border-border bg-card text-muted-foreground hover:text-foreground'
                )}
              >
                {opt}
              </button>
            ))}
          </div>

          <div className="relative flex min-h-[240px] items-center justify-center overflow-hidden rounded-2xl border bg-muted/30">
            {loading ? (
              <div className="flex flex-col items-center gap-2.5 p-8 text-center">
                <Sparkles className="h-7 w-7 animate-pulse text-indigo-500" />
                <p className="text-xs font-medium text-muted-foreground">
                  Creating your {style.toLowerCase()} visual...
                </p>
              </div>
            ) : error ? (
              <div className="p-6 text-center text-xs text-destructive">{error}</div>
            ) : preview?.url ? (
              <Image
                src={preview.url}
                alt={prompt || 'Generated AI visual'}
                width={800}
                height={600}
                unoptimized
                className="max-h-[300px] w-full object-contain"
              />
            ) : (
              <div className="p-6 text-center text-xs text-muted-foreground">
                Describe what you want above and tap Generate.
              </div>
            )}
          </div>

          {preview?.url && !loading && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => void handleDownloadPng()}
                disabled={exportingPng}
                className="gap-1.5"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{exportingPng ? 'Exporting...' : 'Download PNG'}</span>
              </Button>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void handleOpenInDoc()}
                  className="gap-1.5"
                >
                  <FileText className="h-3.5 w-3.5 text-[#2B579A]" />
                  <span>Open in Word</span>
                </Button>
                <Button
                  size="sm"
                  onClick={() => void handleOpenInDeck()}
                  className="gap-1.5 bg-gradient-to-r from-indigo-600 to-violet-600 text-white"
                >
                  <Presentation className="h-3.5 w-3.5" />
                  <span>Open in Slides</span>
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
