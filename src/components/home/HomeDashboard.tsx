'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  Copy,
  FileSpreadsheet,
  FileText,
  Mail,
  Mic,
  Moon,
  Pencil,
  Plus,
  Presentation,
  ScrollText,
  Search,
  Settings,
  Sparkles,
  Star,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { JarvisCommandBar } from '@/components/jarvis/JarvisCommandBar';
import { JarvisVoiceModal } from '@/components/jarvis/JarvisVoiceModal';
import { AISettingsDialog } from '@/components/shared/AISettingsDialog';
import { AmbientBubbles } from '@/components/shared/AmbientBubbles';
import { AuthHeaderControls } from '@/components/shared/AuthHeaderControls';
import { TermsModal } from '@/components/shared/TermsModal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useTranslations } from '@/lib/i18n';
import { createId } from '@/lib/id';
import {
  detectTargetModule,
  resolvePromptIntentWithAI,
  routePromptToNewDocument,
} from '@/lib/jarvis/intent';
import { AIImageStudioDialog } from '@/components/home/AIImageStudioDialog';
import { MobileHomeStudio } from '@/components/home/MobileHomeStudio';
import {
  clearAllDocumentsFromDB,
  deleteDocumentFromDB,
  listDocumentsFromDB,
  saveDocumentToDB,
} from '@/lib/storage/db';
import {
  createDocumentByType,
  OFFICE_TEMPLATES,
  type OfficeTemplate,
  type TemplateCategory,
} from '@/lib/templates';
import { cn, formatRelativeTime } from '@/lib/utils';
import { useOfficeStore } from '@/store/office-store';
import type { AppModuleType, DeckDocument, SmartDocument } from '@/types/documents';

const TEMPLATE_CATEGORIES: ('All' | TemplateCategory)[] = [
  'All',
  'School & College',
  'Business',
  'Finance',
  'Career & Office',
];

export function HomeDashboard() {
  const router = useRouter();
  const t = useTranslations();

  const themeMode = useOfficeStore((s) => s.themeMode);
  const setThemeMode = useOfficeStore((s) => s.setThemeMode);
  const language = useOfficeStore((s) => s.language);
  const ensureSeededDocuments = useOfficeStore((s) => s.ensureSeededDocuments);
  const setPendingPrompt = useOfficeStore((s) => s.setPendingPrompt);

  const [docs, setDocs] = useState<SmartDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [templateCat, setTemplateCat] = useState<'All' | TemplateCategory>('All');
  const [filterType, setFilterType] = useState<'all' | AppModuleType>('all');
  const [search, setSearch] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [importing, setImporting] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [voiceModalOpen, setVoiceModalOpen] = useState(false);
  const [voiceInitialUtterance, setVoiceInitialUtterance] = useState<string | null>(null);
  const [routingPrompt, setRoutingPrompt] = useState(false);
  const [imageStudio, setImageStudio] = useState<{
    open: boolean;
    prompt: string;
    title: string;
    style: string;
  }>({ open: false, prompt: '', title: '', style: 'Modern Editorial' });

  const quickPrompts = useMemo(
    () => [t.hero.qp1, t.hero.qp2, t.hero.qp3, t.hero.qp4],
    [t]
  );

  const appCards = useMemo<
    {
      type: AppModuleType;
      title: string;
      subtitle: string;
      accent: string;
      bgTint: string;
      Icon: typeof Presentation;
    }[]
  >(
    () => [
      {
        type: 'ppt',
        title: t.create.pptTitle,
        subtitle: t.create.pptSub,
        accent: 'text-[#D24726]',
        bgTint:
          'bg-[#D24726]/[0.07] dark:bg-[#D24726]/[0.12] border-[#D24726]/20 hover:border-[#D24726]/55',
        Icon: Presentation,
      },
      {
        type: 'word',
        title: t.create.wordTitle,
        subtitle: t.create.wordSub,
        accent: 'text-[#2B579A] dark:text-blue-400',
        bgTint:
          'bg-[#2B579A]/[0.07] dark:bg-[#2B579A]/[0.14] border-[#2B579A]/20 hover:border-[#2B579A]/55',
        Icon: FileText,
      },
      {
        type: 'excel',
        title: t.create.excelTitle,
        subtitle: t.create.excelSub,
        accent: 'text-[#217346] dark:text-emerald-400',
        bgTint:
          'bg-[#217346]/[0.07] dark:bg-[#217346]/[0.14] border-[#217346]/20 hover:border-[#217346]/55',
        Icon: FileSpreadsheet,
      },
    ],
    [t]
  );

  const catLabels: Record<'All' | TemplateCategory, string> = useMemo(
    () => ({
      All: t.templates.catAll,
      'School & College': t.templates.catSchool,
      Business: t.templates.catBusiness,
      Finance: t.templates.catFinance,
      'Career & Office': t.templates.catCareer,
    }),
    [t]
  );

  const openVoiceJarvis = (utterance?: string) => {
    setVoiceInitialUtterance(utterance || null);
    setVoiceModalOpen(true);
  };

  const handleVoiceBuildReady = async (buildPrompt: string, targetModule: AppModuleType) => {
    const { doc, route } = await routePromptToNewDocument(buildPrompt, targetModule);
    setPendingPrompt({ docId: doc.id, prompt: buildPrompt, skipCrossApp: true });
    router.push(route);
  };

  const refreshDocs = async () => {
    const all = await listDocumentsFromDB();
    setDocs(all);
  };

  useEffect(() => {
    void (async () => {
      const currentDocs = await ensureSeededDocuments();
      setDocs(currentDocs);
      setLoading(false);
    })();
  }, [ensureSeededDocuments]);

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/import', { method: 'POST', body: fd });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        alert(err.error || 'Import failed');
        return;
      }
      const data = (await res.json()) as { document: SmartDocument };
      await saveDocumentToDB(data.document);
      router.push(`/${data.document.type}/${data.document.id}`);
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  const handleJarvisPrompt = async (prompt: string) => {
    const trimmed = prompt.trim();
    if (!trimmed || routingPrompt) return;
    setRoutingPrompt(true);
    try {
      const resolved = await resolvePromptIntentWithAI(trimmed);
      if (resolved.target === 'image') {
        setImageStudio({
          open: true,
          prompt: trimmed,
          title: resolved.title,
          style: resolved.imageStyle || 'Modern Editorial',
        });
        return;
      }
      const { doc, route } = await routePromptToNewDocument(
        trimmed,
        resolved.target,
        resolved.title
      );
      setPendingPrompt({ docId: doc.id, prompt: trimmed });
      router.push(route);
    } finally {
      setRoutingPrompt(false);
    }
  };

  const handleCreateBlank = async (type: AppModuleType) => {
    const doc = createDocumentByType(type);
    await saveDocumentToDB(doc);
    router.push(`/${type}/${doc.id}`);
  };

  const handleUseTemplate = async (tpl: OfficeTemplate) => {
    const doc = tpl.create();
    await saveDocumentToDB(doc);
    router.push(`/${doc.type}/${doc.id}`);
  };

  const handleToggleStar = async (e: React.MouseEvent, doc: SmartDocument) => {
    e.stopPropagation();
    await saveDocumentToDB({ ...doc, starred: !doc.starred });
    await refreshDocs();
  };

  const handleDuplicate = async (e: React.MouseEvent, doc: SmartDocument) => {
    e.stopPropagation();
    const copy: SmartDocument = {
      ...structuredClone(doc),
      id: createId(doc.type === 'ppt' ? 'ppt' : doc.type === 'word' ? 'doc' : 'xls'),
      title: `${doc.title} (Copy)`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    await saveDocumentToDB(copy);
    await refreshDocs();
  };

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    await deleteDocumentFromDB(id);
    await refreshDocs();
  };

  const handleClearAllRecent = async () => {
    await clearAllDocumentsFromDB();
    setDocs([]);
  };

  const commitRename = async (doc: SmartDocument) => {
    const trimmed = renameDraft.trim();
    setRenamingId(null);
    if (!trimmed || trimmed === doc.title) return;
    await saveDocumentToDB({ ...doc, title: trimmed, updatedAt: Date.now() });
    await refreshDocs();
  };

  const filteredTemplates = useMemo(() => {
    if (templateCat === 'All') return OFFICE_TEMPLATES;
    return OFFICE_TEMPLATES.filter((tItem) => tItem.category === templateCat);
  }, [templateCat]);

  const filteredDocs = useMemo(() => {
    return docs.filter((d) => {
      if (filterType !== 'all' && d.type !== filterType) return false;
      if (search.trim() && !d.title.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [docs, filterType, search]);

  const langBadge = language === 'hi' ? 'हिं' : language === 'ja' ? '日' : 'EN';

  return (
    <div className="relative flex min-h-screen flex-col bg-background text-foreground overflow-x-clip">
      <AmbientBubbles />

      <MobileHomeStudio
        t={t}
        language={language}
        langBadge={langBadge}
        themeMode={themeMode}
        onToggleTheme={() => setThemeMode(themeMode === 'dark' ? 'light' : 'dark')}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenVoice={openVoiceJarvis}
        onSubmitPrompt={handleJarvisPrompt}
        routingPrompt={routingPrompt}
        quickPrompts={quickPrompts}
        onCreateBlank={handleCreateBlank}
        importing={importing}
        onImportFile={handleImportFile}
        templateCategories={TEMPLATE_CATEGORIES}
        templateCat={templateCat}
        onSelectTemplateCat={setTemplateCat}
        catLabels={catLabels}
        filteredTemplates={filteredTemplates}
        onUseTemplate={handleUseTemplate}
        docs={docs}
        filteredDocs={filteredDocs}
        loading={loading}
        filterType={filterType}
        onSelectFilterType={setFilterType}
        search={search}
        onSearchChange={setSearch}
        renamingId={renamingId}
        renameDraft={renameDraft}
        onRenameDraftChange={setRenameDraft}
        onStartRename={(doc) => {
          setRenamingId(doc.id);
          setRenameDraft(doc.title);
        }}
        onCommitRename={commitRename}
        onCancelRename={() => setRenamingId(null)}
        onOpenDoc={(doc) => router.push(`/${doc.type}/${doc.id}`)}
        onToggleStar={handleToggleStar}
        onDuplicate={handleDuplicate}
        onDelete={handleDelete}
        onClearAllRecent={handleClearAllRecent}
      />

      {/* Top Navbar (Desktop & Tablet Locked) */}
      <nav className="hidden md:block sticky top-0 z-30 border-b bg-card/80 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <Image
              src="/smart-office-icon.svg"
              alt="Smart Office Logo"
              width={32}
              height={32}
              priority
              className="h-8 w-8 shrink-0 rounded-xl shadow-md shadow-indigo-500/20"
            />
            <span className="truncate text-sm sm:text-base font-bold tracking-tight">
              {t.app.name}
            </span>
            <span className="hidden md:inline-flex items-center rounded-full border border-indigo-500/25 bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-medium text-indigo-600 dark:text-indigo-300">
              {t.app.aiName}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <Button
              size="sm"
              onClick={() => openVoiceJarvis()}
              className="h-8 gap-1.5 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-2.5 sm:px-3.5 text-white hover:from-indigo-500 hover:to-violet-500 shadow-sm shadow-indigo-500/25 transition-transform active:scale-95"
            >
              <Mic className="h-3.5 w-3.5" />
              <span className="hidden xs:inline sm:inline">{t.app.heyOffice}</span>
            </Button>

            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => setThemeMode(themeMode === 'dark' ? 'light' : 'dark')}
              title={t.settings.theme}
            >
              {themeMode === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setSettingsOpen(true)}
              className="h-8 gap-1.5 px-2 sm:px-3"
              aria-label={t.app.settings}
              title={t.app.settings}
            >
              <Settings className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.app.settings}</span>
              <span className="rounded bg-muted px-1 py-0.2 font-mono text-[10px] font-semibold">
                {langBadge}
              </span>
            </Button>

            <AuthHeaderControls />
          </div>
        </div>
      </nav>

      <main className="hidden md:block relative z-10 mx-auto flex-1 w-full max-w-7xl px-3 sm:px-6 py-5 sm:py-8 space-y-8">
        {/* Studio AI Hero */}
        <section className="studio-spotlight animate-fade-up relative overflow-hidden rounded-3xl border bg-gradient-to-br from-indigo-500/[0.07] via-card/90 to-violet-500/[0.08] p-5 sm:p-8 shadow-sm backdrop-blur-md">
          <div className="mx-auto max-w-3xl space-y-4 text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-600 dark:text-indigo-300 shadow-sm">
              <Sparkles className="h-3.5 w-3.5 animate-pulse" />
              {t.hero.badge}
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight bg-gradient-to-r from-foreground via-foreground to-indigo-600 dark:to-indigo-300 bg-clip-text text-transparent">
              {t.hero.title}
            </h1>
            <p className="mx-auto max-w-xl text-xs sm:text-sm text-muted-foreground">
              {t.hero.subtitle}
            </p>

            <JarvisCommandBar
              variant="hero"
              onSubmit={handleJarvisPrompt}
              onWakeJarvis={(utterance) => openVoiceJarvis(utterance)}
              disabled={routingPrompt}
              placeholder={routingPrompt ? 'Understanding your request...' : t.hero.placeholder}
            />

            <div className="flex sm:flex-wrap items-center sm:justify-center gap-2 pt-1 pb-1 overflow-x-auto sm:overflow-visible max-w-full">
              <button
                type="button"
                onClick={() => openVoiceJarvis()}
                className="shrink-0 inline-flex items-center gap-1.5 rounded-full border border-indigo-500/35 bg-indigo-500/10 px-3 py-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-300 hover:bg-indigo-500/20 transition-all active:scale-95"
              >
                <Mic className="h-3.5 w-3.5" />
                {t.app.voiceChat}
              </button>
              {quickPrompts.map((qp) => {
                const mod = detectTargetModule(qp);
                return (
                  <button
                    key={qp}
                    type="button"
                    onClick={() => void handleJarvisPrompt(qp)}
                    className="shrink-0 max-w-[250px] sm:max-w-none inline-flex items-center gap-1.5 rounded-full border bg-card/85 px-3 py-1.5 text-xs text-muted-foreground hover:border-indigo-400 hover:text-foreground hover:shadow-sm transition-all text-left"
                  >
                    <span
                      className={cn(
                        'h-2 w-2 shrink-0 rounded-full',
                        mod === 'ppt'
                          ? 'bg-[#D24726]'
                          : mod === 'excel'
                            ? 'bg-[#217346]'
                            : 'bg-[#2B579A]'
                      )}
                    />
                    <span className="line-clamp-1">{qp}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Create New Apps */}
        <section className="space-y-3 animate-fade-up" style={{ animationDelay: '60ms' }}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              {t.create.heading}
            </h2>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border bg-card px-3 py-1.5 text-xs font-medium hover:bg-accent transition-colors shadow-xs">
              <Upload className="h-3.5 w-3.5" />
              <span>{importing ? t.create.importing : t.create.import}</span>
              <input
                type="file"
                accept=".pptx,.docx,.xlsx,.xls,.csv"
                disabled={importing}
                onChange={(e) => void handleImportFile(e)}
                className="hidden"
              />
            </label>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:gap-4">
            {appCards.map((card) => {
              const Icon = card.Icon;
              return (
                <button
                  key={card.type}
                  type="button"
                  onClick={() => void handleCreateBlank(card.type)}
                  className={cn(
                    'studio-card group flex flex-col sm:flex-row items-center gap-2 sm:gap-4 rounded-2xl border p-3 sm:p-5 text-center sm:text-left',
                    card.bgTint
                  )}
                >
                  <div className="flex h-10 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-xl bg-card shadow-sm transition-transform group-hover:scale-105">
                    <Icon className={cn('h-5 w-5 sm:h-6 sm:w-6', card.accent)} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-center sm:justify-start gap-1 sm:gap-1.5 font-semibold text-xs sm:text-sm">
                      <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4 opacity-70" />
                      <span className="truncate">{card.title}</span>
                    </div>
                    <p className="hidden sm:block text-xs text-muted-foreground mt-0.5 leading-snug">
                      {card.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Templates Gallery */}
        <section className="space-y-3 animate-fade-up" style={{ animationDelay: '120ms' }}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              {t.templates.heading} ({filteredTemplates.length})
            </h2>

            <div className="flex items-center gap-1 overflow-x-auto rounded-xl border bg-card p-1 text-xs max-w-full">
              {TEMPLATE_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setTemplateCat(cat)}
                  className={cn(
                    'shrink-0 rounded-lg px-2.5 py-1 font-medium transition-colors',
                    templateCat === cat
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {catLabels[cat]}
                </button>
              ))}
            </div>
          </div>

          <div className="flex sm:grid overflow-x-auto sm:overflow-visible sm:grid-cols-2 lg:grid-cols-4 gap-3 pb-1 snap-x sm:snap-none">
            {filteredTemplates.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => void handleUseTemplate(tpl)}
                className="studio-card group min-w-[240px] sm:min-w-0 snap-start flex flex-col justify-between rounded-2xl border bg-card/95 p-3.5 text-left hover:border-indigo-400"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="rounded-md px-2 py-0.5 text-[10px] font-semibold text-white shadow-xs"
                      style={{ backgroundColor: tpl.themeColor }}
                    >
                      {tpl.type.toUpperCase()}
                    </span>
                    <span className="text-[11px] text-muted-foreground truncate">{tpl.badge}</span>
                  </div>
                  <h3 className="font-semibold text-sm group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors truncate">
                    {tpl.title}
                  </h3>
                  <p className="text-[11px] text-muted-foreground line-clamp-2 leading-relaxed">
                    {tpl.subtitle}
                  </p>
                </div>
                <span className="mt-2.5 text-[11px] font-medium text-indigo-600 dark:text-indigo-400 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                  {t.templates.useTemplate}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Recent Files */}
        <section className="space-y-4 animate-fade-up" style={{ animationDelay: '180ms' }}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <h2 className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                {t.recent.heading} ({filteredDocs.length})
              </h2>
              {docs.length > 0 && (
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => void handleClearAllRecent()}
                  className="h-7 gap-1 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {t.recent.clearAll}
                </Button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center rounded-xl border bg-card p-0.5 text-xs">
                {(['all', 'ppt', 'word', 'excel'] as const).map((typeKey) => (
                  <button
                    key={typeKey}
                    type="button"
                    onClick={() => setFilterType(typeKey)}
                    className={cn(
                      'rounded-lg px-2.5 py-1 font-medium capitalize transition-colors',
                      filterType === typeKey
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {typeKey === 'ppt' ? 'PPT' : typeKey}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-52">
                <Search className="absolute left-2.5 top-2 h-4 w-4 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t.recent.searchPlaceholder}
                  className="pl-8 h-8 text-xs"
                />
              </div>
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-28 animate-pulse rounded-2xl border bg-muted/40" />
              ))}
            </div>
          ) : filteredDocs.length === 0 ? (
            <div className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">
              {docs.length === 0 ? t.recent.empty : t.recent.searchPlaceholder}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredDocs.map((doc) => {
                const Icon =
                  doc.type === 'ppt'
                    ? Presentation
                    : doc.type === 'word'
                      ? FileText
                      : FileSpreadsheet;
                const badgeColor =
                  doc.type === 'ppt'
                    ? 'text-[#D24726] bg-[#D24726]/10'
                    : doc.type === 'word'
                      ? 'text-[#2B579A] bg-[#2B579A]/10'
                      : 'text-[#217346] bg-[#217346]/10';
                const slideCount = doc.type === 'ppt' ? (doc as DeckDocument).slides.length : 0;
                const subtitle =
                  doc.type === 'ppt'
                    ? `${slideCount} ${slideCount === 1 ? 'slide' : 'slides'}`
                    : doc.type === 'word'
                      ? t.create.wordTitle
                      : t.create.excelTitle;

                return (
                  <div
                    key={doc.id}
                    onClick={() => {
                      if (renamingId !== doc.id) router.push(`/${doc.type}/${doc.id}`);
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && renamingId !== doc.id) {
                        router.push(`/${doc.type}/${doc.id}`);
                      }
                    }}
                    className="studio-card group relative flex flex-col justify-between rounded-2xl border bg-card p-4 hover:border-indigo-400 cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div
                          className={cn(
                            'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                            badgeColor
                          )}
                        >
                          <Icon className="h-5 w-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          {renamingId === doc.id ? (
                            <input
                              autoFocus
                              value={renameDraft}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => setRenameDraft(e.target.value)}
                              onBlur={() => void commitRename(doc)}
                              onKeyDown={(e) => {
                                e.stopPropagation();
                                if (e.key === 'Enter') void commitRename(doc);
                                if (e.key === 'Escape') setRenamingId(null);
                              }}
                              className="w-full rounded border bg-background px-1.5 py-0.5 text-sm font-semibold outline-none focus:ring-1 focus:ring-ring"
                            />
                          ) : (
                            <h3 className="truncate font-semibold text-sm">{doc.title}</h3>
                          )}
                          <p className="text-xs text-muted-foreground">
                            {subtitle} • {formatRelativeTime(doc.updatedAt)}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => void handleToggleStar(e, doc)}
                        className="rounded-md p-1 text-muted-foreground hover:bg-accent"
                        title={t.recent.star}
                      >
                        <Star
                          className={cn('h-4 w-4', doc.starred && 'fill-amber-400 text-amber-400')}
                        />
                      </button>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t pt-2.5 text-xs text-muted-foreground">
                      <span className="uppercase tracking-wider text-[10px] font-semibold">
                        {doc.type}
                      </span>
                      <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setRenamingId(doc.id);
                            setRenameDraft(doc.title);
                          }}
                          className="rounded p-1 hover:bg-accent hover:text-foreground"
                          title={t.recent.rename}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => void handleDuplicate(e, doc)}
                          className="rounded p-1 hover:bg-accent hover:text-foreground"
                          title={t.recent.duplicate}
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => void handleDelete(e, doc.id)}
                          className="rounded p-1 hover:bg-destructive/10 hover:text-destructive"
                          title={t.recent.delete}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Professional Footer: Terms & Conditions + Feedback Email */}
      <footer className="relative z-10 border-t bg-card/70 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-3 px-4 sm:px-6 py-4 text-xs text-muted-foreground">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <span className="font-semibold text-foreground">{t.app.name}</span>
            <span>•</span>
            <span>{t.footer.tagline}</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => setTermsOpen(true)}
              className="inline-flex items-center gap-1 hover:text-foreground transition-colors"
            >
              <ScrollText className="h-3.5 w-3.5" />
              <span>{t.footer.terms}</span>
            </button>
            <a
              href="mailto:mrgarvitbusiness@gmail.com?subject=Smart%20Office%20Feedback"
              className="inline-flex items-center gap-1 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>{t.footer.feedback}: mrgarvitbusiness@gmail.com</span>
            </a>
            <span className="text-[11px]">{t.footer.rights}</span>
          </div>
        </div>
      </footer>

      <AISettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
      <TermsModal open={termsOpen} onOpenChange={setTermsOpen} />
      <JarvisVoiceModal
        open={voiceModalOpen}
        onOpenChange={setVoiceModalOpen}
        initialUtterance={voiceInitialUtterance}
        onBuildReady={handleVoiceBuildReady}
      />
      <AIImageStudioDialog
        open={imageStudio.open}
        onOpenChange={(open) => setImageStudio((prev) => ({ ...prev, open }))}
        initialPrompt={imageStudio.prompt}
        initialTitle={imageStudio.title}
        initialStyle={imageStudio.style}
      />
    </div>
  );
}
