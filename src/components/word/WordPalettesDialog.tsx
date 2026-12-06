'use client';

import React, { useState } from 'react';
import type { Editor } from '@tiptap/react';
import { Palette } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { AWWWARDS_DECK_THEMES } from '@/lib/awwwards-palettes';
import { cn } from '@/lib/utils';
import type { WordPageLayout } from '@/types/documents';

interface WordPalettesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editor: Editor | null;
  pageLayout: WordPageLayout;
  onUpdateLayout: (patch: Partial<WordPageLayout>) => void;
}

export function WordPalettesDialog({
  open,
  onOpenChange,
  editor,
  pageLayout,
  onUpdateLayout,
}: WordPalettesDialogProps) {
  const [paletteMode, setPaletteMode] = useState<'all' | 'light' | 'dark'>('all');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 pr-6">
            <Palette className="h-4 w-4 text-[#2B579A]" />
            Award-Winning Document Color Schemes ({AWWWARDS_DECK_THEMES.length})
          </DialogTitle>
        </DialogHeader>
        <div className="flex flex-wrap items-center gap-1.5 pb-2 border-b">
          {(['all', 'light', 'dark'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setPaletteMode(m)}
              className={cn(
                'rounded-full border px-2.5 py-1 text-[11px] font-medium capitalize',
                paletteMode === m
                  ? 'border-[#2B579A] bg-[#2B579A]/10 text-[#2B579A]'
                  : 'text-muted-foreground hover:bg-accent'
              )}
            >
              {m} (
              {m === 'all'
                ? AWWWARDS_DECK_THEMES.length
                : AWWWARDS_DECK_THEMES.filter((t) => (m === 'light' ? !t.isDark : t.isDark)).length}
              )
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
          {AWWWARDS_DECK_THEMES.filter((t) =>
            paletteMode === 'all' ? true : paletteMode === 'light' ? !t.isDark : t.isDark
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                onUpdateLayout({
                  pageColor: t.bg,
                  pageBorder: t.designMotif === 'frame' ? 'single' : pageLayout.pageBorder,
                });
                editor?.chain().focus().setFontFamily(t.fontTitle).run();
                onOpenChange(false);
              }}
              className={cn(
                'group rounded-xl border overflow-hidden text-left transition-all hover:scale-[1.02] hover:shadow-md',
                pageLayout.pageColor === t.bg && 'ring-2 ring-[#2B579A]'
              )}
            >
              <div
                className="h-14 p-2.5 flex items-end justify-between"
                style={{
                  background: t.bgGradientEnd
                    ? `linear-gradient(135deg, ${t.bg}, ${t.bgGradientEnd})`
                    : t.bg,
                }}
              >
                <span
                  className="text-xs font-bold leading-none"
                  style={{ color: t.titleColor, fontFamily: t.fontTitle }}
                >
                  Aa Bb
                </span>
                <div className="flex gap-1">
                  <span
                    className="h-3 w-3 rounded-full border border-white/40"
                    style={{ backgroundColor: t.accentColor }}
                  />
                  <span
                    className="h-3 w-3 rounded-full border border-white/40"
                    style={{ backgroundColor: t.accentSecondary }}
                  />
                </div>
              </div>
              <div className="border-t bg-card px-2.5 py-1.5">
                <div className="text-[11px] font-semibold truncate">{t.name}</div>
                <div className="text-[10px] text-muted-foreground truncate">{t.description}</div>
              </div>
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
