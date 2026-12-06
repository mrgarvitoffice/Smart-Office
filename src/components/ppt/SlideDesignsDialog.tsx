'use client';

import React, { useState } from 'react';
import { Palette } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { DECK_THEMES } from '@/lib/themes';
import { cn } from '@/lib/utils';

interface SlideDesignsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  themeId: string;
  onApplyTheme: (themeId: string) => void;
}

export function SlideDesignsDialog({
  open,
  onOpenChange,
  themeId,
  onApplyTheme,
}: SlideDesignsDialogProps) {
  const [designFilter, setDesignFilter] = useState<'all' | 'awwwards' | 'studio' | 'light' | 'dark'>('all');
  const [designQuery, setDesignQuery] = useState('');

  const filteredThemes = DECK_THEMES.filter((t) => {
    const matchesCat =
      designFilter === 'all'
        ? true
        : designFilter === 'awwwards'
          ? t.id.startsWith('aw-')
          : designFilter === 'studio'
            ? !t.id.startsWith('aw-')
            : designFilter === 'light'
              ? !t.isDark
              : t.isDark;
    const q = designQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      t.name.toLowerCase().includes(q) ||
      t.description.toLowerCase().includes(q) ||
      t.fontTitle.toLowerCase().includes(q);
    return matchesCat && matchesQuery;
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 pr-6">
            <Palette className="h-4 w-4 text-[#D24726]" />
            Choose Slide Design ({DECK_THEMES.length} Studio &amp; Awwwards Palettes)
          </DialogTitle>
        </DialogHeader>
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 pb-2 border-b">
          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                { id: 'all', label: `All (${DECK_THEMES.length})` },
                { id: 'awwwards', label: 'Awwwards (50)' },
                { id: 'studio', label: 'Studio (32)' },
                { id: 'light', label: 'Light' },
                { id: 'dark', label: 'Dark' },
              ] as const
            ).map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setDesignFilter(pill.id)}
                className={cn(
                  'rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors',
                  designFilter === pill.id
                    ? 'border-[#D24726] bg-[#D24726]/10 text-[#D24726]'
                    : 'hover:bg-accent text-muted-foreground'
                )}
              >
                {pill.label}
              </button>
            ))}
          </div>
          <input
            type="text"
            value={designQuery}
            onChange={(e) => setDesignQuery(e.target.value)}
            placeholder="Search theme, mood, or font..."
            className="h-8 sm:h-7 w-full sm:w-56 rounded-lg border bg-background px-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          {filteredThemes.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                onApplyTheme(t.id);
                onOpenChange(false);
              }}
              className={cn(
                'group flex flex-col overflow-hidden rounded-xl border text-left transition-all hover:scale-[1.02] hover:shadow-md',
                themeId === t.id ? 'ring-2 ring-[#D24726]' : ''
              )}
            >
              <div
                className="relative h-20 w-full p-2.5 flex flex-col justify-between"
                style={{
                  background: t.bgGradientEnd
                    ? `linear-gradient(135deg, ${t.bg}, ${t.bgGradientEnd})`
                    : t.bg,
                }}
              >
                <div
                  className="h-1.5 w-8 rounded-full"
                  style={{ backgroundColor: t.accentColor }}
                />
                <div>
                  <div
                    className="text-xs font-bold leading-tight"
                    style={{ color: t.titleColor, fontFamily: t.fontTitle }}
                  >
                    Aa Bb Cc
                  </div>
                  <div className="mt-1 flex gap-1">
                    <span
                      className="h-2 w-6 rounded-sm"
                      style={{ backgroundColor: t.accentColor }}
                    />
                    <span
                      className="h-2 w-4 rounded-sm"
                      style={{ backgroundColor: t.accentSecondary }}
                    />
                  </div>
                </div>
              </div>
              <div className="border-t bg-card px-2.5 py-2">
                <div className="text-xs font-semibold truncate">{t.name}</div>
                <div className="text-[10px] text-muted-foreground truncate">{t.description}</div>
              </div>
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
