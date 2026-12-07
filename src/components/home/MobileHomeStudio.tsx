'use client';

import React from 'react';
import Image from 'next/image';
import {
  Copy,
  FileSpreadsheet,
  FileText,
  Mic,
  Moon,
  Pencil,
  Presentation,
  Search,
  Settings,
  Sparkles,
  Star,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { JarvisCommandBar } from '@/components/jarvis/JarvisCommandBar';
import { AuthHeaderControls } from '@/components/shared/AuthHeaderControls';
import { Button } from '@/components/ui/button';
import type { SupportedLanguage, TranslationDict } from '@/lib/i18n';
import type { OfficeTemplate, TemplateCategory } from '@/lib/templates';
import { cn, formatRelativeTime } from '@/lib/utils';
import type { AppModuleType, DeckDocument, SmartDocument } from '@/types/documents';

interface MobileHomeStudioProps {
  t: TranslationDict;
  language: SupportedLanguage;
  langBadge: string;
  themeMode: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenSettings: () => void;
  onOpenVoice: (utterance?: string) => void;
  onSubmitPrompt: (prompt: string) => Promise<void>;
  routingPrompt?: boolean;
  quickPrompts: string[];
  onCreateBlank: (type: AppModuleType) => Promise<void>;
  importing: boolean;
  onImportFile: (e: React.ChangeEvent<HTMLInputElement>) => Promise<void>;
  templateCategories: ('All' | TemplateCategory)[];
  templateCat: 'All' | TemplateCategory;
  onSelectTemplateCat: (cat: 'All' | TemplateCategory) => void;
  catLabels: Record<'All' | TemplateCategory, string>;
  filteredTemplates: OfficeTemplate[];
  onUseTemplate: (tpl: OfficeTemplate) => Promise<void>;
  docs: SmartDocument[];
  filteredDocs: SmartDocument[];
  loading: boolean;
  filterType: 'all' | AppModuleType;
  onSelectFilterType: (filter: 'all' | AppModuleType) => void;
  search: string;
  onSearchChange: (val: string) => void;
  renamingId: string | null;
  renameDraft: string;
  onRenameDraftChange: (val: string) => void;
  onStartRename: (doc: SmartDocument) => void;
  onCommitRename: (doc: SmartDocument) => Promise<void>;
  onCancelRename: () => void;
  onOpenDoc: (doc: SmartDocument) => void;
  onToggleStar: (e: React.MouseEvent, doc: SmartDocument) => Promise<void>;
  onDuplicate: (e: React.MouseEvent, doc: SmartDocument) => Promise<void>;
  onDelete: (e: React.MouseEvent, id: string) => Promise<void>;
  onClearAllRecent: () => Promise<void>;
}

const PROMPT_DOT_COLORS = [
  'bg-[#D24726]',
  'bg-[#217346]',
  'bg-[#2B579A]',
  'bg-violet-500',
];

const APP_SHORT_LABELS: Record<
  SupportedLanguage,
  {
    ppt: { title: string; sub: string };
    word: { title: string; sub: string };
    excel: { title: string; sub: string };
    importBtn: string;
    swipeHint: string;
    slidesUnit: string;
  }
> = {
  en: {
    ppt: { title: 'Slides', sub: 'Decks · AI' },
    word: { title: 'Word', sub: 'Docs · AI' },
    excel: { title: 'Sheets', sub: 'Formulas' },
    importBtn: 'Import file',
    swipeHint: 'Swipe',
    slidesUnit: 'slides',
  },
  hi: {
    ppt: { title: 'स्लाइड्स', sub: 'डेक · AI' },
    word: { title: 'वर्ड', sub: 'डॉक · AI' },
    excel: { title: 'शीट्स', sub: 'फ़ॉर्मूला' },
    importBtn: 'फ़ाइल इम्पोर्ट',
    swipeHint: 'स्वाइप करें',
    slidesUnit: 'स्लाइड्स',
  },
  ja: {
    ppt: { title: 'スライド', sub: 'AI資料' },
    word: { title: '文書', sub: 'AI執筆' },
    excel: { title: '表計算', sub: '関数・表' },
    importBtn: '読込',
    swipeHint: 'スワイプ',
    slidesUnit: '枚',
  },
};

const DOC_META: Record<
  AppModuleType,
  {
    Icon: typeof Presentation;
    badge: string;
    iconBg: string;
    accentBar: string;
    tileClass: string;
  }
> = {
  ppt: {
    Icon: Presentation,
    badge: 'PPT',
    iconBg: 'bg-[#D24726]/15 text-[#D24726] dark:bg-[#D24726]/20 dark:text-orange-300',
    accentBar: 'from-[#D24726] to-amber-500',
    tileClass:
      'border-[#D24726]/20 bg-gradient-to-b from-[#D24726]/[0.08] to-card/95 active:border-[#D24726]/50',
  },
  word: {
    Icon: FileText,
    badge: 'WORD',
    iconBg: 'bg-[#2B579A]/15 text-[#2B579A] dark:bg-[#2B579A]/25 dark:text-blue-300',
    accentBar: 'from-[#2B579A] to-indigo-500',
    tileClass:
      'border-[#2B579A]/20 bg-gradient-to-b from-[#2B579A]/[0.08] to-card/95 active:border-[#2B579A]/50',
  },
  excel: {
    Icon: FileSpreadsheet,
    badge: 'EXCEL',
    iconBg: 'bg-[#217346]/15 text-[#217346] dark:bg-[#217346]/25 dark:text-emerald-300',
    accentBar: 'from-[#217346] to-teal-500',
    tileClass:
      'border-[#217346]/20 bg-gradient-to-b from-[#217346]/[0.08] to-card/95 active:border-[#217346]/50',
  },
};

export function MobileHomeStudio({
  t,
  language,
  langBadge,
  themeMode,
  onToggleTheme,
  onOpenSettings,
  onOpenVoice,
  onSubmitPrompt,
  routingPrompt = false,
  quickPrompts,
  onCreateBlank,
  importing,
  onImportFile,
  templateCategories,
  templateCat,
  onSelectTemplateCat,
  catLabels,
  filteredTemplates,
  onUseTemplate,
  docs,
  filteredDocs,
  loading,
  filterType,
  onSelectFilterType,
  search,
  onSearchChange,
  renamingId,
  renameDraft,
  onRenameDraftChange,
  onStartRename,
  onCommitRename,
  onCancelRename,
  onOpenDoc,
  onToggleStar,
  onDuplicate,
  onDelete,
  onClearAllRecent,
}: MobileHomeStudioProps) {
  const shortLabels = APP_SHORT_LABELS[language] || APP_SHORT_LABELS.en;
  const appLaunchers: { type: AppModuleType; title: string; sub: string }[] = [
    { type: 'ppt', title: shortLabels.ppt.title, sub: shortLabels.ppt.sub },
    { type: 'word', title: shortLabels.word.title, sub: shortLabels.word.sub },
    { type: 'excel', title: shortLabels.excel.title, sub: shortLabels.excel.sub },
  ];

  return (
    <>
      {/* Mobile Top Bar */}
      <header className="md:hidden sticky top-0 z-30 border-b border-border/60 bg-background/85 backdrop-blur-xl">
        <div className="flex h-14 items-center justify-between gap-2 px-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <Image
              src="/smart-office-icon.svg"
              alt="Smart Office Logo"
              width={30}
              height={30}
              priority
              className="h-[30px] w-[30px] shrink-0 rounded-xl shadow-sm shadow-indigo-500/20"
            />
            <span className="truncate text-[15px] font-bold tracking-tight">
              {t.app.name}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              variant="outline"
              size="icon"
              onClick={onToggleTheme}
              title={t.settings.theme}
              className="h-8 w-8 rounded-full border-border/70 bg-card/85 shadow-sm"
            >
              {themeMode === 'dark' ? (
                <Sun className="h-3.5 w-3.5 text-amber-400" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-slate-700" />
              )}
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={onOpenSettings}
              className="h-8 gap-1 rounded-full border-border/70 bg-card/85 px-2.5 text-[11px] font-semibold shadow-sm"
              title={t.app.settings}
            >
              <Settings className="h-3.5 w-3.5 text-muted-foreground" />
              <span>{langBadge}</span>
            </Button>

            <AuthHeaderControls />
          </div>
        </div>
      </header>

      {/* Mobile Main Workspace */}
      <main className="md:hidden relative z-10 flex-1 w-full px-3.5 pt-3.5 pb-6 space-y-5">
        {/* Compact AI Spotlight Composer */}
        <section className="studio-spotlight animate-fade-up relative overflow-hidden rounded-[24px] border border-indigo-500/20 bg-gradient-to-br from-indigo-500/[0.08] via-card/95 to-violet-500/[0.08] p-4 shadow-md shadow-indigo-500/5 backdrop-blur-xl space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/20 bg-indigo-500/10 px-2.5 py-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-300">
              <Sparkles className="h-3 w-3 animate-pulse" />
              {t.app.aiName}
            </span>

            <button
              type="button"
              onClick={() => onOpenVoice()}
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-3 py-1.5 text-[11px] font-semibold text-white shadow-sm shadow-indigo-500/25 active:scale-95 transition-transform"
            >
              <Mic className="h-3 w-3" />
              <span>{t.app.heyOffice}</span>
            </button>
          </div>

          <div className="space-y-1">
            {language === 'en' ? (
              <h1 className="text-[22px] leading-[1.18] font-extrabold tracking-tight text-foreground">
                Create anything{' '}
                <span className="whitespace-nowrap bg-gradient-to-r from-indigo-600 to-violet-500 dark:from-indigo-300 dark:to-violet-300 bg-clip-text text-transparent">
                  with Office AI
                </span>
              </h1>
            ) : (
              <h1 className="text-[21px] leading-[1.22] font-extrabold tracking-tight bg-gradient-to-r from-foreground via-foreground to-indigo-600 dark:to-indigo-300 bg-clip-text text-transparent">
                {t.hero.title}
              </h1>
            )}
            <p className="text-[12px] leading-relaxed text-muted-foreground">
              {t.hero.subtitle}
            </p>
          </div>

          <JarvisCommandBar
            variant="hero"
            onSubmit={onSubmitPrompt}
            onWakeJarvis={(utterance) => onOpenVoice(utterance)}
            disabled={routingPrompt}
            placeholder={
              routingPrompt
                ? 'Understanding your request...'
                : language === 'en'
                  ? 'Describe a deck, document, sheet, or image...'
                  : t.hero.placeholder
            }
          />

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-0.5 -mx-0.5 px-0.5">
            {quickPrompts.map((qp, idx) => (
              <button
                key={qp}
                type="button"
                onClick={() => void onSubmitPrompt(qp)}
                className="shrink-0 max-w-[232px] flex items-center gap-2 rounded-xl border border-border/70 bg-background/90 px-3 py-2 text-[11.5px] font-medium text-foreground/90 shadow-sm active:scale-[0.98] transition-all"
              >
                <span
                  className={cn(
                    'h-2 w-2 shrink-0 rounded-full',
                    PROMPT_DOT_COLORS[idx % PROMPT_DOT_COLORS.length]
                  )}
                />
                <span className="truncate">{qp}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Quick App Launcher Dock */}
        <section className="space-y-2.5 animate-fade-up" style={{ animationDelay: '40ms' }}>
          <div className="flex items-center justify-between gap-2 px-0.5">
            <h2 className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground">
              {t.create.heading}
            </h2>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border/70 bg-card/90 px-3 py-1 text-[11px] font-medium text-foreground/90 shadow-sm active:scale-95 transition-transform">
              <Upload className="h-3 w-3 text-indigo-500" />
              <span>{importing ? t.create.importing : shortLabels.importBtn}</span>
              <input
                type="file"
                accept=".pptx,.docx,.xlsx,.xls,.csv"
                disabled={importing}
                onChange={(e) => void onImportFile(e)}
                className="hidden"
              />
            </label>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {appLaunchers.map((item) => {
              const meta = DOC_META[item.type];
              const Icon = meta.Icon;
              return (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => void onCreateBlank(item.type)}
                  className={cn(
                    'flex flex-col items-center justify-center rounded-2xl border p-3 text-center gap-2 shadow-sm transition-all active:scale-[0.97]',
                    meta.tileClass
                  )}
                >
                  <div
                    className={cn(
                      'flex h-11 w-11 items-center justify-center rounded-2xl shadow-sm',
                      meta.iconBg
                    )}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 w-full space-y-0.5">
                    <div className="truncate text-[13px] font-bold leading-tight text-foreground">
                      + {item.title}
                    </div>
                    <div className="truncate text-[10px] font-medium text-muted-foreground">
                      {item.sub}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Swipeable Templates Deck */}
        <section className="space-y-2.5 animate-fade-up" style={{ animationDelay: '80ms' }}>
          <div className="flex items-center justify-between px-0.5">
            <h2 className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground">
              {t.templates.heading} ({filteredTemplates.length})
            </h2>
            <span className="text-[10.5px] font-medium text-muted-foreground">
              {shortLabels.swipeHint} →
            </span>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {templateCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => onSelectTemplateCat(cat)}
                className={cn(
                  'shrink-0 rounded-full px-3 py-1.5 text-[11px] font-medium transition-all',
                  templateCat === cat
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'border border-border/60 bg-card/85 text-muted-foreground'
                )}
              >
                {catLabels[cat]}
              </button>
            ))}
          </div>

          <div className="flex gap-2.5 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-1 -mx-0.5 px-0.5">
            {filteredTemplates.map((tpl) => {
              const meta = DOC_META[tpl.type];
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => void onUseTemplate(tpl)}
                  className="snap-start shrink-0 w-[236px] flex flex-col justify-between overflow-hidden rounded-2xl border border-border/75 bg-card/95 text-left shadow-sm active:scale-[0.98] transition-all"
                >
                  <div
                    className={cn('h-1.5 w-full bg-gradient-to-r', meta.accentBar)}
                    style={tpl.themeColor ? { background: tpl.themeColor } : undefined}
                  />
                  <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={cn(
                            'rounded-full px-2 py-0.5 text-[9.5px] font-bold tracking-wide',
                            meta.iconBg
                          )}
                        >
                          {meta.badge}
                        </span>
                        <span className="truncate text-[10px] font-medium text-muted-foreground">
                          {tpl.badge}
                        </span>
                      </div>
                      <h3 className="text-[13.5px] font-bold leading-snug text-foreground line-clamp-1">
                        {tpl.title}
                      </h3>
                      <p className="text-[11px] leading-relaxed text-muted-foreground line-clamp-2">
                        {tpl.subtitle}
                      </p>
                    </div>
                    <div className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                      {t.templates.useTemplate}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Recent Files */}
        <section className="space-y-2.5 animate-fade-up" style={{ animationDelay: '120ms' }}>
          <div className="flex items-center justify-between px-0.5">
            <h2 className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground">
              {t.recent.heading} ({docs.length})
            </h2>
            {docs.length > 0 && (
              <Button
                variant="ghost"
                size="xs"
                onClick={() => void onClearAllRecent()}
                className="h-7 text-[11px] text-muted-foreground hover:text-destructive"
              >
                {t.recent.clearAll}
              </Button>
            )}
          </div>

          <div className="space-y-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={t.recent.searchPlaceholder}
                className="h-9 w-full rounded-xl border border-border/75 bg-card/90 pl-9 pr-3 text-xs outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>

            <div className="grid grid-cols-4 gap-1 rounded-xl border border-border/60 bg-muted/55 p-1">
              {(['all', 'ppt', 'word', 'excel'] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => onSelectFilterType(type)}
                  className={cn(
                    'rounded-lg py-1.5 text-[11px] font-semibold transition-all',
                    filterType === type
                      ? 'bg-background text-foreground shadow-sm'
                      : 'text-muted-foreground'
                  )}
                >
                  {type === 'all'
                    ? t.templates.catAll
                    : type === 'ppt'
                      ? 'PPT'
                      : type === 'word'
                        ? 'Word'
                        : 'Excel'}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="space-y-2">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-16 animate-pulse rounded-2xl border bg-card/60" />
              ))}
            </div>
          ) : filteredDocs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border/80 bg-card/45 px-4 py-8 text-center text-xs text-muted-foreground">
              {t.recent.empty}
            </div>
          ) : (
            <div className="space-y-2">
              {filteredDocs.map((doc) => {
                const meta = DOC_META[doc.type];
                const Icon = meta.Icon;
                const metaInfo =
                  doc.type === 'ppt'
                    ? `${(doc as DeckDocument).slides.length} ${shortLabels.slidesUnit}`
                    : doc.type === 'word'
                      ? shortLabels.word.title
                      : shortLabels.excel.title;

                return (
                  <div
                    key={doc.id}
                    onClick={() => onOpenDoc(doc)}
                    className="flex cursor-pointer items-center gap-3 rounded-2xl border border-border/75 bg-card/95 p-3 shadow-sm active:scale-[0.99] transition-all"
                  >
                    <div
                      className={cn(
                        'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                        meta.iconBg
                      )}
                    >
                      <Icon className="h-[18px] w-[18px]" />
                    </div>

                    <div className="min-w-0 flex-1">
                      {renamingId === doc.id ? (
                        <input
                          type="text"
                          value={renameDraft}
                          autoFocus
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => onRenameDraftChange(e.target.value)}
                          onBlur={() => void onCommitRename(doc)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') void onCommitRename(doc);
                            if (e.key === 'Escape') onCancelRename();
                          }}
                          className="w-full rounded-md border bg-background px-2 py-0.5 text-xs font-semibold outline-none"
                        />
                      ) : (
                        <h3 className="truncate text-[13px] font-semibold text-foreground">
                          {doc.title}
                        </h3>
                      )}
                      <p className="truncate text-[11px] text-muted-foreground mt-0.5">
                        {metaInfo} · {formatRelativeTime(doc.updatedAt)}
                      </p>
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => void onToggleStar(e, doc)}
                        className="rounded-lg p-1.5 text-muted-foreground hover:bg-accent"
                        title={t.recent.star}
                      >
                        <Star
                          className={cn(
                            'h-3.5 w-3.5',
                            doc.starred && 'fill-amber-400 text-amber-400'
                          )}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onStartRename(doc);
                        }}
                        className="rounded-lg p-1.5 text-muted-foreground hover:bg-accent"
                        title={t.recent.rename}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => void onDuplicate(e, doc)}
                        className="rounded-lg p-1.5 text-muted-foreground hover:bg-accent"
                        title={t.recent.duplicate}
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => void onDelete(e, doc.id)}
                        className="rounded-lg p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                        title={t.recent.delete}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </>
  );
}
