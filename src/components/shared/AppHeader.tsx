'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Check,
  Cloud,
  Command,
  Download,
  FileSpreadsheet,
  FileText,
  Mic,
  Moon,
  MoreVertical,
  Presentation,
  Redo2,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  Undo2,
  X,
} from 'lucide-react';
import { JarvisVoiceModal } from '@/components/jarvis/JarvisVoiceModal';
import { AuthHeaderControls } from '@/components/shared/AuthHeaderControls';
import { Button } from '@/components/ui/button';
import { useTranslations } from '@/lib/i18n';
import { routePromptToNewDocument } from '@/lib/jarvis/intent';
import { cn } from '@/lib/utils';
import { validateDocument, type ValidationIssue } from '@/lib/validate';
import { useOfficeStore } from '@/store/office-store';
import type { AppModuleType } from '@/types/documents';
import { AISettingsDialog } from './AISettingsDialog';
import { CommandPalette } from './CommandPalette';

interface AppHeaderProps {
  moduleType: AppModuleType;
  onRename: (newTitle: string) => void;
  rightActions?: React.ReactNode;
  onExport?: () => void;
}

const MODULE_META: Record<
  AppModuleType,
  { label: string; colorClass: string; bgClass: string; Icon: typeof Presentation }
> = {
  ppt: {
    label: 'PowerPoint',
    colorClass: 'text-[#D24726]',
    bgClass: 'bg-[#D24726]',
    Icon: Presentation,
  },
  word: {
    label: 'Word',
    colorClass: 'text-[#2B579A]',
    bgClass: 'bg-[#2B579A]',
    Icon: FileText,
  },
  excel: {
    label: 'Excel',
    colorClass: 'text-[#217346]',
    bgClass: 'bg-[#217346]',
    Icon: FileSpreadsheet,
  },
};

export function AppHeader({
  moduleType,
  onRename,
  rightActions,
  onExport,
}: AppHeaderProps) {
  const router = useRouter();
  const t = useTranslations();
  const activeDoc = useOfficeStore((s) => s.activeDoc);
  const saveStatus = useOfficeStore((s) => s.saveStatus);
  const undoStack = useOfficeStore((s) => s.undoStack);
  const redoStack = useOfficeStore((s) => s.redoStack);
  const undo = useOfficeStore((s) => s.undo);
  const redo = useOfficeStore((s) => s.redo);
  const jarvisOpen = useOfficeStore((s) => s.jarvisOpen);
  const setJarvisOpen = useOfficeStore((s) => s.setJarvisOpen);
  const setPendingPrompt = useOfficeStore((s) => s.setPendingPrompt);
  const themeMode = useOfficeStore((s) => s.themeMode);
  const setThemeMode = useOfficeStore((s) => s.setThemeMode);

  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [auditOpen, setAuditOpen] = useState(false);
  const [auditIssues, setAuditIssues] = useState<ValidationIssue[] | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const runAudit = () => {
    if (!activeDoc) return;
    setAuditIssues(validateDocument(activeDoc));
    setAuditOpen(!auditOpen);
  };

  const meta = MODULE_META[moduleType];
  const Icon = meta.Icon;

  const nativeExt = moduleType === 'ppt' ? 'pptx' : moduleType === 'word' ? 'docx' : 'xlsx';
  const nativeLabel =
    moduleType === 'ppt'
      ? 'PowerPoint (.pptx)'
      : moduleType === 'word'
        ? 'Word (.docx)'
        : 'Excel (.xlsx)';

  const handleExportFormat = async (format: 'pptx' | 'docx' | 'xlsx' | 'pdf') => {
    if (!activeDoc || exporting) return;
    setExportMenuOpen(false);
    setExporting(true);
    try {
      const res = await fetch('/api/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ document: activeDoc, format }),
      });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${activeDoc.title || 'smart-office'}.${format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  const startRename = () => {
    setTitleDraft(activeDoc?.title || '');
    setEditingTitle(true);
  };

  const commitRename = () => {
    setEditingTitle(false);
    const trimmed = titleDraft.trim();
    if (trimmed && trimmed !== activeDoc?.title) {
      onRename(trimmed);
    }
  };

  return (
    <>
      <header className="relative z-40 flex h-12 shrink-0 items-center justify-between border-b bg-card/90 backdrop-blur-md px-2 sm:px-3 gap-1.5 sm:gap-2 select-none">
      <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
        <Link
          href="/"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
          title="Back to Smart Office Home"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>

        <Image
          src="/smart-office-icon.svg"
          alt="Smart Office"
          width={28}
          height={28}
          className="h-7 w-7 shrink-0 rounded-lg shadow-sm"
        />
        <span
          className={cn(
            'hidden sm:inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold text-white',
            meta.bgClass
          )}
        >
          <Icon className="h-3 w-3" />
          {meta.label}
        </span>

        {editingTitle ? (
          <input
            autoFocus
            value={titleDraft}
            onChange={(e) => setTitleDraft(e.target.value)}
            onBlur={commitRename}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitRename();
              if (e.key === 'Escape') setEditingTitle(false);
            }}
            className="h-7 rounded-md border bg-background px-2 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-ring min-w-[180px]"
          />
        ) : (
          <button
            onClick={startRename}
            className="truncate rounded-md px-1.5 sm:px-2 py-1 text-xs sm:text-sm font-semibold hover:bg-accent transition-colors max-w-[115px] sm:max-w-[240px] text-left"
            title="Click to rename document"
          >
            {activeDoc?.title || 'Loading...'}
          </button>
        )}

        <div className="hidden sm:flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] text-muted-foreground">
          {saveStatus === 'saving' ? (
            <>
              <Cloud className="h-3 w-3 animate-pulse text-amber-500" />
              <span>{t.header.saving}</span>
            </>
          ) : saveStatus === 'error' ? (
            <span className="text-destructive">Save failed</span>
          ) : (
            <>
              <Check className="h-3 w-3 text-emerald-500" />
              <span>{t.header.saved}</span>
            </>
          )}
        </div>

        <div className="hidden md:flex items-center gap-0.5 ml-1 border-l pl-2">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            disabled={undoStack.length === 0}
            onClick={undo}
            title={
              undoStack.length > 0
                ? `Undo ${undoStack[undoStack.length - 1].label} (Ctrl+Z)`
                : 'Undo (Ctrl+Z)'
            }
          >
            <Undo2 className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            disabled={redoStack.length === 0}
            onClick={redo}
            title="Redo (Ctrl+Y)"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        {/* Desktop Controls (unchanged for laptop/desktop) */}
        <div className="hidden md:flex items-center gap-1.5">
          {rightActions}

          <Button
            variant="outline"
            size="sm"
            onClick={() => setPaletteOpen(true)}
            className="h-8 gap-1.5 px-2 text-xs text-muted-foreground hover:text-foreground inline-flex"
            title="Quick Command Palette (Ctrl+K)"
          >
            <Command className="h-3.5 w-3.5" />
            <kbd className="font-mono text-[10px]">Ctrl+K</kbd>
          </Button>

          <div className="relative">
            <Button
              variant="ghost"
              size="sm"
              className="h-8 gap-1.5 text-muted-foreground hover:text-foreground"
              onClick={runAudit}
              title="Validate document structure & formulas"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
              <span className="hidden lg:inline text-xs">{t.header.check}</span>
            </Button>
          </div>

          <div className="relative">
            <Button
              variant="outline"
              size="sm"
              className="h-8 gap-1.5"
              disabled={exporting || !activeDoc}
              onClick={() => {
                if (onExport) onExport();
                else setExportMenuOpen(!exportMenuOpen);
              }}
            >
              <Download className="h-3.5 w-3.5" />
              <span>{exporting ? t.header.exporting : t.header.export}</span>
            </Button>
            {exportMenuOpen && (
              <div className="absolute right-0 top-full z-50 mt-1 w-48 rounded-xl border bg-popover p-1 shadow-xl">
                <button
                  type="button"
                  onClick={() => void handleExportFormat(nativeExt)}
                  className="block w-full rounded-lg px-3 py-1.5 text-left text-xs hover:bg-accent"
                >
                  {nativeLabel}
                </button>
                <button
                  type="button"
                  onClick={() => void handleExportFormat('pdf')}
                  className="block w-full rounded-lg px-3 py-1.5 text-left text-xs hover:bg-accent"
                >
                  PDF Document (.pdf)
                </button>
              </div>
            )}
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setVoiceOpen(true)}
            className="h-8 gap-1.5 px-2 sm:px-3 border-indigo-500/35 text-indigo-600 dark:text-indigo-300 hover:bg-indigo-500/10"
            title={t.app.heyOffice}
          >
            <Mic className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">{t.app.heyOffice}</span>
          </Button>

          <Button
            variant={jarvisOpen ? 'default' : 'outline'}
            size="sm"
            onClick={() => setJarvisOpen(!jarvisOpen)}
            className={cn(
              'h-8 gap-1.5 px-2 sm:px-3',
              jarvisOpen
                ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white hover:from-indigo-500 hover:to-violet-500'
                : ''
            )}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{t.app.aiName}</span>
          </Button>

          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 shrink-0"
            onClick={() => setThemeMode(themeMode === 'dark' ? 'light' : 'dark')}
            title={t.settings.theme}
          >
            {themeMode === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
          </Button>

          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 shrink-0"
            onClick={() => setSettingsOpen(true)}
            title={t.app.settings}
          >
            <Settings className="h-4 w-4" />
          </Button>
        </div>

        {/* Mobile Portrait Quick Controls (< 768px) */}
        <div className="flex md:hidden items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            disabled={undoStack.length === 0}
            onClick={undo}
            title="Undo"
          >
            <Undo2 className="h-4 w-4" />
          </Button>

          <Button
            variant={jarvisOpen ? 'default' : 'outline'}
            size="sm"
            onClick={() => setJarvisOpen(!jarvisOpen)}
            className={cn(
              'h-8 px-2 gap-1 text-xs',
              jarvisOpen && 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white'
            )}
            title={t.app.aiName}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>AI</span>
          </Button>

          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-indigo-600 dark:text-indigo-300"
            onClick={() => setVoiceOpen(true)}
            title={t.app.heyOffice}
          >
            <Mic className="h-4 w-4" />
          </Button>

          <Button
            variant={mobileMenuOpen ? 'secondary' : 'ghost'}
            size="icon"
            className="h-8 w-8"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Open mobile editor tools"
            title="All Tools & Export"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <MoreVertical className="h-4 w-4" />}
          </Button>
        </div>

        <AuthHeaderControls />
      </div>
    </header>

      {auditOpen && auditIssues && (
        <div className="fixed inset-x-3 top-14 z-50 md:left-auto md:right-4 md:top-12 md:w-72 rounded-xl border bg-popover p-3 shadow-xl text-xs space-y-2">
          <div className="flex items-center justify-between font-semibold">
            <span>Document Audit</span>
            <button
              type="button"
              onClick={() => setAuditOpen(false)}
              className="text-muted-foreground hover:text-foreground"
            >
              ✕
            </button>
          </div>
          {auditIssues.length === 0 ? (
            <p className="text-emerald-600 dark:text-emerald-400">
              No layout, formula, or content issues detected.
            </p>
          ) : (
            <ul className="max-h-48 overflow-y-auto space-y-1.5">
              {auditIssues.map((iss, i) => (
                <li
                  key={i}
                  className="rounded-lg border bg-muted/40 px-2.5 py-1.5 leading-snug"
                >
                  <span className="font-semibold">{iss.location}: </span>
                  <span className="text-muted-foreground">{iss.message}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Mobile Portrait Interactive Actions Drawer (< 768px) */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-x-0 top-12 z-50 border-b bg-card/95 backdrop-blur-xl p-3 shadow-2xl space-y-2.5 animate-fade-up">
          <div className="grid grid-cols-3 gap-2 text-xs">
            <Button
              variant="outline"
              size="sm"
              disabled={redoStack.length === 0}
              onClick={() => {
                redo();
                setMobileMenuOpen(false);
              }}
              className="justify-start gap-1.5 h-9"
            >
              <Redo2 className="h-3.5 w-3.5" />
              Redo
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                runAudit();
                setMobileMenuOpen(false);
              }}
              className="justify-start gap-1.5 h-9"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
              {t.header.check}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setPaletteOpen(true);
                setMobileMenuOpen(false);
              }}
              className="justify-start gap-1.5 h-9"
            >
              <Command className="h-3.5 w-3.5" />
              Actions
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={exporting || !activeDoc}
              onClick={() => {
                setMobileMenuOpen(false);
                if (onExport) onExport();
                else void handleExportFormat(nativeExt);
              }}
              className="justify-start gap-1.5 h-9"
            >
              <Download className="h-3.5 w-3.5" />
              {onExport ? t.header.export : `.${nativeExt}`}
            </Button>
            {!onExport && (
              <Button
                variant="outline"
                size="sm"
                disabled={exporting || !activeDoc}
                onClick={() => {
                  setMobileMenuOpen(false);
                  void handleExportFormat('pdf');
                }}
                className="justify-start gap-1.5 h-9"
              >
                <Download className="h-3.5 w-3.5 text-rose-500" />
                PDF
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setThemeMode(themeMode === 'dark' ? 'light' : 'dark');
                setMobileMenuOpen(false);
              }}
              className="justify-start gap-1.5 h-9"
            >
              {themeMode === 'dark' ? (
                <Sun className="h-3.5 w-3.5 text-amber-400" />
              ) : (
                <Moon className="h-3.5 w-3.5" />
              )}
              Theme
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSettingsOpen(true);
                setMobileMenuOpen(false);
              }}
              className="justify-start gap-1.5 h-9"
            >
              <Settings className="h-3.5 w-3.5" />
              {t.app.settings}
            </Button>
            {rightActions && (
              <div onClick={() => setMobileMenuOpen(false)} className="contents">
                {rightActions}
              </div>
            )}
          </div>
        </div>
      )}

      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        moduleType={moduleType}
        onOpenVoice={() => setVoiceOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onRunAudit={runAudit}
        onExportFormat={(fmt) =>
          void handleExportFormat(fmt as 'pptx' | 'docx' | 'xlsx' | 'pdf')
        }
      />
      <AISettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
      <JarvisVoiceModal
        open={voiceOpen}
        onOpenChange={setVoiceOpen}
        currentModule={moduleType}
        currentTitle={activeDoc?.title}
        onBuildReady={async (buildPrompt, targetModule) => {
          if (activeDoc && targetModule === activeDoc.type) {
            setJarvisOpen(true);
            setPendingPrompt({ docId: activeDoc.id, prompt: buildPrompt, skipCrossApp: true });
          } else {
            const { doc, route } = await routePromptToNewDocument(buildPrompt, targetModule);
            setPendingPrompt({ docId: doc.id, prompt: buildPrompt, skipCrossApp: true });
            router.push(route);
          }
        }}
      />
    </>
  );
}
