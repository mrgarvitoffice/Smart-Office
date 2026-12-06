'use client';

import React, { useState } from 'react';
import {
  Cloud,
  Globe,
  Mail,
  Minus,
  Moon,
  Plus,
  ScrollText,
  Sparkles,
  Sun,
  Type,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useTranslations, type SupportedLanguage } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useOfficeStore } from '@/store/office-store';
import { TermsModal } from './TermsModal';

interface AISettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const LANGUAGE_OPTIONS: { id: SupportedLanguage; label: string; native: string }[] = [
  { id: 'en', label: 'English', native: 'EN' },
  { id: 'hi', label: 'हिन्दी', native: 'HI' },
  { id: 'ja', label: '日本語', native: 'JA' },
];

export function AISettingsDialog({ open, onOpenChange }: AISettingsDialogProps) {
  const t = useTranslations();
  const [termsOpen, setTermsOpen] = useState(false);

  const themeMode = useOfficeStore((s) => s.themeMode);
  const setThemeMode = useOfficeStore((s) => s.setThemeMode);
  const language = useOfficeStore((s) => s.language);
  const setLanguage = useOfficeStore((s) => s.setLanguage);
  const fontScale = useOfficeStore((s) => s.fontScale);
  const setFontScale = useOfficeStore((s) => s.setFontScale);

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="w-[calc(100vw-1.5rem)] max-w-lg max-h-[88vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-indigo-500" />
              {t.settings.title}
            </DialogTitle>
            <DialogDescription>{t.settings.subtitle}</DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-1 text-xs">
            {/* Language Switcher */}
            <div className="space-y-2">
              <label className="font-semibold flex items-center gap-1.5 text-foreground">
                <Globe className="h-3.5 w-3.5 text-indigo-500" />
                {t.settings.language}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {LANGUAGE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setLanguage(opt.id)}
                    className={cn(
                      'flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 font-medium transition-all',
                      language === opt.id
                        ? 'border-indigo-500 bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 shadow-sm'
                        : 'bg-card hover:bg-accent'
                    )}
                  >
                    <span className="text-[10px] font-mono opacity-70">{opt.native}</span>
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Font Size Scale (+/-) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="font-semibold flex items-center gap-1.5 text-foreground">
                  <Type className="h-3.5 w-3.5 text-indigo-500" />
                  {t.settings.fontSize}
                </label>
                <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-[11px] font-semibold">
                  {fontScale}px ({Math.round((fontScale / 16) * 100)}%)
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setFontScale(fontScale - 1)}
                  disabled={fontScale <= 13}
                  className="flex-1 gap-1.5"
                >
                  <Minus className="h-3.5 w-3.5" />
                  {t.settings.decrease}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setFontScale(16)}
                  className="px-3 font-mono text-[11px]"
                  title="Reset to default 16px"
                >
                  100%
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setFontScale(fontScale + 1)}
                  disabled={fontScale >= 20}
                  className="flex-1 gap-1.5"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {t.settings.increase}
                </Button>
              </div>
            </div>

            {/* Theme Switcher */}
            <div className="space-y-2">
              <label className="font-semibold flex items-center gap-1.5 text-foreground">
                {themeMode === 'dark' ? (
                  <Moon className="h-3.5 w-3.5 text-indigo-400" />
                ) : (
                  <Sun className="h-3.5 w-3.5 text-amber-500" />
                )}
                {t.settings.theme}
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setThemeMode('light')}
                  className={cn(
                    'flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 font-medium transition-all',
                    themeMode === 'light'
                      ? 'border-indigo-500 bg-indigo-500/10 text-indigo-700 shadow-sm'
                      : 'bg-card hover:bg-accent'
                  )}
                >
                  <Sun className="h-3.5 w-3.5 text-amber-500" />
                  {t.settings.lightTheme}
                </button>
                <button
                  type="button"
                  onClick={() => setThemeMode('dark')}
                  className={cn(
                    'flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 font-medium transition-all',
                    themeMode === 'dark'
                      ? 'border-indigo-500 bg-indigo-500/20 text-indigo-200 shadow-sm'
                      : 'bg-card hover:bg-accent'
                  )}
                >
                  <Moon className="h-3.5 w-3.5 text-indigo-400" />
                  {t.settings.darkTheme}
                </button>
              </div>
            </div>

            {/* Local Storage Info */}
            <div className="rounded-xl border bg-muted/35 p-3 text-muted-foreground space-y-1">
              <div className="flex items-center gap-1.5 font-medium text-foreground">
                <Cloud className="h-3.5 w-3.5 text-emerald-500" />
                {t.settings.localTitle}
              </div>
              <p className="leading-relaxed">{t.settings.localBody}</p>
            </div>

            {/* Feedback & Terms */}
            <div className="rounded-xl border bg-muted/20 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="font-semibold text-foreground">{t.settings.feedbackTitle}</p>
                <p className="text-[11px] text-muted-foreground">mrgarvitbusiness@gmail.com</p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href="mailto:mrgarvitbusiness@gmail.com?subject=Smart%20Office%20Feedback"
                  className="inline-flex items-center gap-1 rounded-lg border bg-card px-2.5 py-1.5 font-medium hover:bg-accent transition-colors"
                >
                  <Mail className="h-3 w-3 text-indigo-500" />
                  {t.settings.sendFeedback}
                </a>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => setTermsOpen(true)}
                  className="gap-1"
                >
                  <ScrollText className="h-3 w-3" />
                  {t.footer.terms}
                </Button>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <Button size="sm" onClick={() => onOpenChange(false)}>
                {t.settings.done}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <TermsModal open={termsOpen} onOpenChange={setTermsOpen} />
    </>
  );
}
