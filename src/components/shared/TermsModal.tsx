'use client';

import React from 'react';
import { Mail, ScrollText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useTranslations } from '@/lib/i18n';

interface TermsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TermsModal({ open, onOpenChange }: TermsModalProps) {
  const t = useTranslations();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ScrollText className="h-5 w-5 text-indigo-500" />
            {t.terms.title}
          </DialogTitle>
          <DialogDescription>{t.terms.updated}</DialogDescription>
        </DialogHeader>

        <div className="space-y-3.5 py-2 text-xs leading-relaxed text-muted-foreground">
          <div className="rounded-xl border bg-muted/30 p-3.5 space-y-1">
            <h4 className="font-semibold text-foreground">{t.terms.s1Title}</h4>
            <p>{t.terms.s1Body}</p>
          </div>
          <div className="rounded-xl border bg-muted/30 p-3.5 space-y-1">
            <h4 className="font-semibold text-foreground">{t.terms.s2Title}</h4>
            <p>{t.terms.s2Body}</p>
          </div>
          <div className="rounded-xl border bg-muted/30 p-3.5 space-y-1">
            <h4 className="font-semibold text-foreground">{t.terms.s3Title}</h4>
            <p>{t.terms.s3Body}</p>
          </div>
          <div className="rounded-xl border bg-muted/30 p-3.5 space-y-1.5">
            <h4 className="font-semibold text-foreground">{t.terms.s4Title}</h4>
            <p>{t.terms.s4Body}</p>
            <a
              href="mailto:mrgarvitbusiness@gmail.com?subject=Smart%20Office%20Feedback"
              className="inline-flex items-center gap-1.5 font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              <Mail className="h-3.5 w-3.5" />
              mrgarvitbusiness@gmail.com
            </a>
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <Button size="sm" onClick={() => onOpenChange(false)}>
            {t.settings.done}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
