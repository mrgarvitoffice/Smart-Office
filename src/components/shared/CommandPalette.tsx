'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Command,
  Download,
  FileSpreadsheet,
  FileText,
  Home,
  Mic,
  Moon,
  Palette,
  Presentation,
  Redo2,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Undo2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useOfficeStore } from '@/store/office-store';
import type { AppModuleType, SheetDocument } from '@/types/documents';

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  moduleType: AppModuleType;
  onOpenVoice: () => void;
  onOpenSettings: () => void;
  onRunAudit: () => void;
  onExportFormat: (format: string) => void;
}

interface PaletteItem {
  id: string;
  label: string;
  category: string;
  shortcut?: string;
  Icon: typeof Sparkles;
  run: () => void;
}

export function CommandPalette({
  open,
  onOpenChange,
  moduleType,
  onOpenVoice,
  onOpenSettings,
  onRunAudit,
  onExportFormat,
}: CommandPaletteProps) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(0);

  const activeDoc = useOfficeStore((s) => s.activeDoc);
  const activeSlideId = useOfficeStore((s) => s.activeSlideId);
  const activeSheetId = useOfficeStore((s) => s.activeSheetId);
  const jarvisOpen = useOfficeStore((s) => s.jarvisOpen);
  const setJarvisOpen = useOfficeStore((s) => s.setJarvisOpen);
  const themeMode = useOfficeStore((s) => s.themeMode);
  const setThemeMode = useOfficeStore((s) => s.setThemeMode);
  const undo = useOfficeStore((s) => s.undo);
  const redo = useOfficeStore((s) => s.redo);
  const undoStack = useOfficeStore((s) => s.undoStack);
  const redoStack = useOfficeStore((s) => s.redoStack);
  const dispatchCommand = useOfficeStore((s) => s.dispatchCommand);
  const acceptAllAI = useOfficeStore((s) => s.acceptAllAI);

  useEffect(() => {
    const onGlobalKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setCursor(0);
    }
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    const nativeExt = moduleType === 'ppt' ? 'pptx' : moduleType === 'word' ? 'docx' : 'xlsx';
    const list: PaletteItem[] = [
      {
        id: 'office-ai',
        label: jarvisOpen ? 'Hide Office AI Copilot' : 'Open Office AI Copilot',
        category: 'AI',
        Icon: Sparkles,
        run: () => setJarvisOpen(!jarvisOpen),
      },
      {
        id: 'hey-office',
        label: 'Talk to Hey Office (Voice Assistant)',
        category: 'AI',
        Icon: Mic,
        run: onOpenVoice,
      },
      {
        id: 'audit',
        label: 'Check Document Structure, Contrast & Formulas',
        category: 'Review',
        Icon: ShieldCheck,
        run: onRunAudit,
      },
      {
        id: 'export-native',
        label: `Export ${nativeExt.toUpperCase()} File`,
        category: 'File',
        Icon: Download,
        run: () => onExportFormat(nativeExt),
      },
      {
        id: 'export-pdf',
        label: 'Export PDF Document',
        category: 'File',
        Icon: Download,
        run: () => onExportFormat('pdf'),
      },
      {
        id: 'theme-mode',
        label: themeMode === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode',
        category: 'View',
        Icon: Moon,
        run: () => setThemeMode(themeMode === 'dark' ? 'light' : 'dark'),
      },
      {
        id: 'settings',
        label: 'Open AI Settings, Memory & Privacy Controls',
        category: 'Settings',
        Icon: Settings,
        run: onOpenSettings,
      },
      {
        id: 'home',
        label: 'Return to Workspace Dashboard',
        category: 'Navigate',
        Icon: Home,
        run: () => router.push('/'),
      },
    ];

    if (undoStack.length > 0) {
      list.push({
        id: 'undo',
        label: `Undo (${undoStack[undoStack.length - 1].label})`,
        category: 'Edit',
        shortcut: 'Ctrl+Z',
        Icon: Undo2,
        run: undo,
      });
    }
    if (redoStack.length > 0) {
      list.push({
        id: 'redo',
        label: 'Redo Last Undone Change',
        category: 'Edit',
        shortcut: 'Ctrl+Y',
        Icon: Redo2,
        run: redo,
      });
    }

    list.push({
      id: 'clear-highlights',
      label: 'Accept & Clear AI Change Highlights',
      category: 'View',
      Icon: Sparkles,
      run: acceptAllAI,
    });

    if (moduleType === 'ppt') {
      list.push(
        {
          id: 'ppt-add-slide',
          label: 'PowerPoint: Add Content Slide',
          category: 'PowerPoint',
          Icon: Presentation,
          run: () =>
            dispatchCommand(
              { type: 'deck.createSlide', payload: { layout: 'title-content' } },
              'user',
              'Add slide'
            ),
        },
        {
          id: 'ppt-hide-slide',
          label: 'PowerPoint: Toggle Hide / Skip Current Slide',
          category: 'PowerPoint',
          Icon: Presentation,
          run: () => {
            if (activeSlideId) {
              dispatchCommand(
                { type: 'deck.toggleHideSlide', payload: { slideId: activeSlideId } },
                'user',
                'Toggle hide slide'
              );
            }
          },
        },
        {
          id: 'ppt-ratio-square',
          label: 'PowerPoint: Switch Slide Size to 1:1 Carousel',
          category: 'PowerPoint',
          Icon: Presentation,
          run: () =>
            dispatchCommand(
              { type: 'deck.setAspectRatio', payload: { aspectRatio: '1:1' } },
              'user',
              'Set 1:1 aspect ratio'
            ),
        },
        {
          id: 'ppt-ratio-wide',
          label: 'PowerPoint: Switch Slide Size to 16:9 Widescreen',
          category: 'PowerPoint',
          Icon: Presentation,
          run: () =>
            dispatchCommand(
              { type: 'deck.setAspectRatio', payload: { aspectRatio: '16:9' } },
              'user',
              'Set 16:9 aspect ratio'
            ),
        },
        {
          id: 'ppt-theme-brutal',
          label: 'PowerPoint Theme: Neo-Brutal Pop',
          category: 'Design',
          Icon: Palette,
          run: () =>
            dispatchCommand(
              { type: 'deck.applyTheme', payload: { themeId: 'neo-brutal' } },
              'user',
              'Apply Neo-Brutal Pop theme'
            ),
        },
        {
          id: 'ppt-theme-aurora',
          label: 'PowerPoint Theme: Aurora Glass',
          category: 'Design',
          Icon: Palette,
          run: () =>
            dispatchCommand(
              { type: 'deck.applyTheme', payload: { themeId: 'aurora-glass' } },
              'user',
              'Apply Aurora Glass theme'
            ),
        }
      );
    }

    if (moduleType === 'word') {
      list.push({
        id: 'word-track',
        label: 'Word: Toggle Track Suggestions Mode',
        category: 'Word',
        Icon: FileText,
        run: () =>
          dispatchCommand(
            { type: 'doc.toggleTrackChanges', payload: {} },
            'user',
            'Toggle track suggestions'
          ),
      });
    }

    if (moduleType === 'excel' && activeDoc?.type === 'excel') {
      const sheetDoc = activeDoc as SheetDocument;
      const sId = activeSheetId || sheetDoc.activeSheetId || sheetDoc.sheets[0]?.id;
      if (sId) {
        list.push(
          {
            id: 'excel-formulas',
            label: 'Excel: Toggle Show Formulas',
            category: 'Excel',
            shortcut: 'Ctrl+`',
            Icon: FileSpreadsheet,
            run: () =>
              dispatchCommand(
                { type: 'sheet.toggleShowFormulas', payload: { sheetId: sId } },
                'user',
                'Toggle show formulas'
              ),
          },
          {
            id: 'excel-add-sheet',
            label: 'Excel: Add New Sheet Tab',
            category: 'Excel',
            Icon: FileSpreadsheet,
            run: () =>
              dispatchCommand(
                {
                  type: 'sheet.addSheet',
                  payload: { name: `Sheet${sheetDoc.sheets.length + 1}` },
                },
                'user',
                'Add sheet'
              ),
          },
          {
            id: 'excel-dup-sheet',
            label: 'Excel: Duplicate Current Sheet',
            category: 'Excel',
            Icon: FileSpreadsheet,
            run: () =>
              dispatchCommand(
                { type: 'sheet.duplicateSheet', payload: { sheetId: sId } },
                'user',
                'Duplicate sheet'
              ),
          }
        );
      }
    }

    return list;
  }, [
    activeDoc,
    activeSheetId,
    activeSlideId,
    acceptAllAI,
    dispatchCommand,
    jarvisOpen,
    moduleType,
    onExportFormat,
    onOpenSettings,
    onOpenVoice,
    onRunAudit,
    redo,
    redoStack.length,
    router,
    setJarvisOpen,
    setThemeMode,
    themeMode,
    undo,
    undoStack,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) || item.category.toLowerCase().includes(q)
    );
  }, [items, query]);

  if (!open) return null;

  const clampedCursor = Math.min(cursor, Math.max(0, filtered.length - 1));

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 backdrop-blur-sm pt-6 sm:pt-20 p-3 sm:p-4"
      onClick={() => onOpenChange(false)}
    >
      <div
        className="w-full max-w-lg rounded-2xl border bg-card shadow-2xl overflow-hidden max-h-[85dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b px-3.5 py-2.5">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setCursor(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                onOpenChange(false);
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setCursor((c) => Math.min(filtered.length - 1, c + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setCursor((c) => Math.max(0, c - 1));
              } else if (e.key === 'Enter' && filtered[clampedCursor]) {
                e.preventDefault();
                filtered[clampedCursor].run();
                onOpenChange(false);
              }
            }}
            placeholder="Type a command or action (e.g. Export, Hide Slide, Goal, Dark Mode)..."
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
          <kbd className="rounded border bg-muted px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground">
            ESC
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-1.5 space-y-0.5">
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground">
              No matching commands found.
            </div>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.Icon;
              const selected = idx === clampedCursor;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setCursor(idx)}
                  onClick={() => {
                    item.run();
                    onOpenChange(false);
                  }}
                  className={cn(
                    'flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition-colors',
                    selected ? 'bg-indigo-500/15 text-foreground' : 'hover:bg-accent'
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="font-medium">{item.label}</span>
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                      {item.category}
                    </span>
                    {item.shortcut && (
                      <kbd className="text-[10px] font-mono text-muted-foreground">
                        {item.shortcut}
                      </kbd>
                    )}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t bg-muted/30 px-3.5 py-1.5 text-[10px] text-muted-foreground">
          <span className="flex items-center gap-1">
            <Command className="h-3 w-3" /> Quick Command Palette
          </span>
          <span>↑↓ Navigate • Enter Run • Ctrl+K Toggle</span>
        </div>
      </div>
    </div>
  );
}
