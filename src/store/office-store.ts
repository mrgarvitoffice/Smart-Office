'use client';

import { create } from 'zustand';
import { applyCommand } from '@/lib/commands/engine';
import { createId } from '@/lib/id';
import {
  clearAllDocumentsFromDB,
  getDocumentFromDB,
  getSetting,
  listDocumentsFromDB,
  saveDocumentToDB,
  setSetting,
} from '@/lib/storage/db';
import type { CommandEnvelope, CommandSource, OfficeCommand } from '@/types/commands';
import type {
  AppModuleType,
  DeckDocument,
  SelectionContext,
  SheetDocument,
  SmartDocument,
} from '@/types/documents';

export interface HistoryEntry {
  id: string;
  label: string;
  source: CommandSource;
  timestamp: number;
  commands: CommandEnvelope[];
  beforeDoc: SmartDocument;
  afterDoc: SmartDocument;
  affectedIds: string[];
}

interface PendingBatch {
  id: string;
  label: string;
  source: CommandSource;
  beforeDoc: SmartDocument;
  commands: CommandEnvelope[];
  affectedIds: string[];
}

export interface AIStepItem {
  id: string;
  label: string;
  status: 'pending' | 'running' | 'done' | 'error';
}

export interface VoiceTurn {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

export interface AIAuditEntry {
  id: string;
  timestamp: number;
  docId: string;
  docTitle: string;
  summary: string;
  historyEntryId?: string;
}

interface OfficeState {
  activeDoc: SmartDocument | null;
  loadingDoc: boolean;
  saveStatus: 'idle' | 'saving' | 'saved' | 'error';

  undoStack: HistoryEntry[];
  redoStack: HistoryEntry[];
  activeBatch: PendingBatch | null;

  aiTouchedIds: string[];
  aiPendingEntryIds: string[];
  recentHighlightIds: string[];

  // Editor selection context
  activeSlideId: string | null;
  selectedElementIds: string[];
  activeSheetId: string | null;
  selectedRange: string | null;
  selectedText: string | null;

  // Jarvis UI state & in-session conversational memory
  jarvisOpen: boolean;
  pendingPrompt: { docId: string; prompt: string; skipCrossApp?: boolean } | null;
  aiRunning: boolean;
  aiSteps: AIStepItem[];
  voiceTurns: VoiceTurn[];
  saveMemoryEnabled: boolean;
  userPreferences: string[];
  aiAuditLog: AIAuditEntry[];

  // App theme, locale & interface scale
  themeMode: 'light' | 'dark';
  language: 'en' | 'hi' | 'ja';
  fontScale: number;

  // Actions
  setThemeMode: (mode: 'light' | 'dark') => void;
  setLanguage: (lang: 'en' | 'hi' | 'ja') => void;
  setFontScale: (px: number) => void;
  setJarvisOpen: (open: boolean) => void;
  setPendingPrompt: (pending: { docId: string; prompt: string; skipCrossApp?: boolean } | null) => void;
  setAIRunning: (running: boolean, steps?: AIStepItem[]) => void;
  updateAIStep: (id: string, status: AIStepItem['status'], label?: string) => void;
  addVoiceTurn: (turn: VoiceTurn) => void;
  setVoiceTurns: (turns: VoiceTurn[]) => void;
  clearVoiceTurns: () => void;
  hydratePrivacySettings: () => Promise<void>;
  setSaveMemoryEnabled: (enabled: boolean) => void;
  addUserPreference: (pref: string) => void;
  removeUserPreference: (pref: string) => void;
  clearUserPreferences: () => void;
  clearAIAuditLog: () => void;
  rollbackHistoryEntry: (historyEntryId: string) => void;

  loadDocument: (id: string) => Promise<SmartDocument | null>;
  setActiveDocumentDirect: (doc: SmartDocument) => void;
  ensureSeededDocuments: () => Promise<SmartDocument[]>;

  dispatchCommand: (
    command: OfficeCommand,
    source?: CommandSource,
    description?: string,
    options?: { skipHistory?: boolean }
  ) => SmartDocument | null;
  beginBatch: (label: string, source?: CommandSource) => void;
  commitBatch: () => void;
  abortBatch: () => void;

  undo: () => void;
  redo: () => void;
  acceptAllAI: () => void;
  undoAllAI: () => void;

  setActiveSlideId: (slideId: string | null) => void;
  setSelectedElementIds: (ids: string[]) => void;
  setActiveSheetId: (sheetId: string | null) => void;
  setSelectedRange: (range: string | null) => void;
  setSelectedText: (text: string | null) => void;
  getSelectionContext: () => SelectionContext | undefined;
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;
let highlightTimer: ReturnType<typeof setTimeout> | null = null;
let seedPromise: Promise<SmartDocument[]> | null = null;

function scheduleAutosave(
  doc: SmartDocument,
  setStatus: (s: 'saving' | 'saved' | 'error') => void
) {
  setStatus('saving');
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    try {
      await saveDocumentToDB(doc);
      setStatus('saved');
    } catch {
      setStatus('error');
    }
  }, 260);
}

export const useOfficeStore = create<OfficeState>((set, get) => ({
  activeDoc: null,
  loadingDoc: false,
  saveStatus: 'idle',

  undoStack: [],
  redoStack: [],
  activeBatch: null,

  aiTouchedIds: [],
  aiPendingEntryIds: [],
  recentHighlightIds: [],

  activeSlideId: null,
  selectedElementIds: [],
  activeSheetId: null,
  selectedRange: null,
  selectedText: null,

  jarvisOpen: true,
  pendingPrompt: null,
  aiRunning: false,
  aiSteps: [],
  voiceTurns: [],
  saveMemoryEnabled: true,
  userPreferences: [],
  aiAuditLog: [],

  themeMode: 'light',
  language: 'en',
  fontScale: 16,

  setThemeMode: (mode) => {
    set({ themeMode: mode });
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', mode === 'dark');
    }
    void setSetting('themeMode', mode);
  },

  setLanguage: (lang) => {
    set({ language: lang });
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
    void setSetting('language', lang);
  },

  setFontScale: (px) => {
    const clamped = Math.max(13, Math.min(20, Math.round(px)));
    set({ fontScale: clamped });
    if (typeof document !== 'undefined') {
      document.documentElement.style.fontSize = `${clamped}px`;
    }
    void setSetting('fontScale', clamped);
  },

  setJarvisOpen: (open) => set({ jarvisOpen: open }),
  setPendingPrompt: (pending) => set({ pendingPrompt: pending }),
  setAIRunning: (running, steps) =>
    set((s) => ({ aiRunning: running, aiSteps: steps !== undefined ? steps : s.aiSteps })),
  updateAIStep: (id, status, label) =>
    set((s) => ({
      aiSteps: s.aiSteps.map((step) =>
        step.id === id ? { ...step, status, ...(label ? { label } : {}) } : step
      ),
    })),
  addVoiceTurn: (turn) =>
    set((s) => ({ voiceTurns: [...s.voiceTurns.slice(-39), turn] })),
  setVoiceTurns: (turns) => set({ voiceTurns: turns }),
  clearVoiceTurns: () => set({ voiceTurns: [] }),

  hydratePrivacySettings: async () => {
    const [saveMemoryEnabled, userPreferences, aiAuditLog] = await Promise.all([
      getSetting<boolean>('saveMemoryEnabled', true),
      getSetting<string[]>('userPreferences', []),
      getSetting<AIAuditEntry[]>('aiAuditLog', []),
    ]);
    set({
      saveMemoryEnabled: saveMemoryEnabled ?? true,
      userPreferences: Array.isArray(userPreferences) ? userPreferences : [],
      aiAuditLog: Array.isArray(aiAuditLog) ? aiAuditLog : [],
    });
  },

  setSaveMemoryEnabled: (enabled) => {
    set({ saveMemoryEnabled: enabled });
    void setSetting('saveMemoryEnabled', enabled);
  },

  addUserPreference: (pref) => {
    const clean = pref.trim();
    if (!clean) return;
    set((s) => {
      if (!s.saveMemoryEnabled) return s;
      const next = Array.from(new Set([...s.userPreferences, clean])).slice(-20);
      void setSetting('userPreferences', next);
      return { userPreferences: next };
    });
  },

  removeUserPreference: (pref) => {
    set((s) => {
      const next = s.userPreferences.filter((p) => p !== pref);
      void setSetting('userPreferences', next);
      return { userPreferences: next };
    });
  },

  clearUserPreferences: () => {
    set({ userPreferences: [] });
    void setSetting('userPreferences', []);
  },

  clearAIAuditLog: () => {
    set({ aiAuditLog: [] });
    void setSetting('aiAuditLog', []);
  },

  rollbackHistoryEntry: (historyEntryId) => {
    const state = get();
    const idx = state.undoStack.findIndex((e) => e.id === historyEntryId);
    if (idx === -1) return;
    const targetBefore = structuredClone(state.undoStack[idx].beforeDoc);
    const rolledEntries = state.undoStack.slice(idx);
    let nextSlideId = state.activeSlideId;
    if (
      targetBefore.type === 'ppt' &&
      nextSlideId &&
      !targetBefore.slides.some((s) => s.id === nextSlideId)
    ) {
      nextSlideId = targetBefore.slides[0]?.id ?? null;
    }
    set({
      activeDoc: targetBefore,
      undoStack: state.undoStack.slice(0, idx),
      redoStack: [...state.redoStack, ...rolledEntries.reverse()],
      activeSlideId: nextSlideId,
      selectedElementIds: [],
      aiTouchedIds: [],
      aiPendingEntryIds: [],
    });
    scheduleAutosave(targetBefore, (s) => set({ saveStatus: s }));
  },

  ensureSeededDocuments: async () => {
    if (seedPromise) return seedPromise;
    seedPromise = (async () => {
      const cleaned = await getSetting<boolean>('clean_recent_v2', false);
      if (!cleaned) {
        await clearAllDocumentsFromDB();
        await setSetting('clean_recent_v2', true);
      }
      return listDocumentsFromDB();
    })();
    try {
      return await seedPromise;
    } finally {
      seedPromise = null;
    }
  },

  loadDocument: async (id) => {
    set({
      loadingDoc: true,
      undoStack: [],
      redoStack: [],
      activeBatch: null,
      aiTouchedIds: [],
      aiPendingEntryIds: [],
      recentHighlightIds: [],
      selectedElementIds: [],
      selectedRange: null,
      selectedText: null,
    });
    const doc = await getDocumentFromDB(id);
    if (!doc) {
      set({ activeDoc: null, loadingDoc: false });
      return null;
    }
    const activeSlideId =
      doc.type === 'ppt' ? ((doc as DeckDocument).slides[0]?.id ?? null) : null;
    const activeSheetId =
      doc.type === 'excel' ? ((doc as SheetDocument).activeSheetId ?? null) : null;

    set({
      activeDoc: doc,
      loadingDoc: false,
      saveStatus: 'saved',
      activeSlideId,
      activeSheetId,
    });
    return doc;
  },

  setActiveDocumentDirect: (doc) => {
    set({
      activeDoc: doc,
      saveStatus: 'saved',
      activeSlideId: doc.type === 'ppt' ? doc.slides[0]?.id ?? null : null,
      activeSheetId: doc.type === 'excel' ? doc.activeSheetId : null,
    });
  },

  dispatchCommand: (command, source = 'user', description, options) => {
    const state = get();
    const current = state.activeDoc;
    if (!current) return null;

    const beforeDoc = structuredClone(current);
    const result = applyCommand(current, command);
    const nextDoc = result.document;

    // Keep selection coherent with newly created or deleted slides/sheets
    let nextActiveSlideId = state.activeSlideId;
    let nextSelectedIds = state.selectedElementIds;
    if (nextDoc.type === 'ppt') {
      if (result.createdSlideId) {
        nextActiveSlideId = result.createdSlideId;
        nextSelectedIds = [];
      } else if (
        nextActiveSlideId &&
        !nextDoc.slides.some((s) => s.id === nextActiveSlideId)
      ) {
        nextActiveSlideId = nextDoc.slides[0]?.id ?? null;
        nextSelectedIds = [];
      }
      if (result.createdElementId && source === 'user') {
        nextSelectedIds = [result.createdElementId];
      }
    }

    const envelope: CommandEnvelope = {
      id: createId('cmd'),
      command,
      source,
      timestamp: Date.now(),
      description,
    };

    if (state.activeBatch) {
      const updatedBatch: PendingBatch = {
        ...state.activeBatch,
        commands: [...state.activeBatch.commands, envelope],
        affectedIds: Array.from(new Set([...state.activeBatch.affectedIds, ...result.affectedIds])),
      };
      set({
        activeDoc: nextDoc,
        activeBatch: updatedBatch,
        activeSlideId: nextActiveSlideId,
        selectedElementIds: nextSelectedIds,
        activeSheetId: result.activeSheetId ?? state.activeSheetId,
        aiTouchedIds:
          source === 'ai'
            ? Array.from(new Set([...state.aiTouchedIds, ...result.affectedIds]))
            : state.aiTouchedIds,
        recentHighlightIds: source === 'ai' ? result.affectedIds : state.recentHighlightIds,
      });
    } else if (options?.skipHistory) {
      set({
        activeDoc: nextDoc,
        activeSlideId: nextActiveSlideId,
        selectedElementIds: nextSelectedIds,
        activeSheetId: result.activeSheetId ?? state.activeSheetId,
      });
    } else {
      const entryId = createId('hist');
      const entry: HistoryEntry = {
        id: entryId,
        label: description || command.type,
        source,
        timestamp: Date.now(),
        commands: [envelope],
        beforeDoc,
        afterDoc: structuredClone(nextDoc),
        affectedIds: result.affectedIds,
      };
      const nextAuditLog =
        source === 'ai'
          ? [
              ...state.aiAuditLog.slice(-49),
              {
                id: createId('audit'),
                timestamp: entry.timestamp,
                docId: nextDoc.id,
                docTitle: nextDoc.title,
                summary: entry.label,
                historyEntryId: entryId,
              },
            ]
          : state.aiAuditLog;
      if (source === 'ai') {
        void setSetting('aiAuditLog', nextAuditLog);
      }
      set({
        activeDoc: nextDoc,
        undoStack: [...state.undoStack.slice(-49), entry],
        redoStack: [],
        activeSlideId: nextActiveSlideId,
        selectedElementIds: nextSelectedIds,
        activeSheetId: result.activeSheetId ?? state.activeSheetId,
        aiTouchedIds:
          source === 'ai'
            ? Array.from(new Set([...state.aiTouchedIds, ...result.affectedIds]))
            : state.aiTouchedIds,
        aiPendingEntryIds:
          source === 'ai' ? [...state.aiPendingEntryIds, entryId] : state.aiPendingEntryIds,
        aiAuditLog: nextAuditLog,
        recentHighlightIds: source === 'ai' ? result.affectedIds : state.recentHighlightIds,
      });
    }

    if (source === 'ai' && result.affectedIds.length > 0) {
      if (highlightTimer) clearTimeout(highlightTimer);
      highlightTimer = setTimeout(() => {
        set({ recentHighlightIds: [] });
      }, 2200);
    }

    scheduleAutosave(nextDoc, (s) => set({ saveStatus: s }));
    return nextDoc;
  },

  beginBatch: (label, source = 'ai') => {
    const current = get().activeDoc;
    if (!current) return;
    set({
      activeBatch: {
        id: createId('batch'),
        label,
        source,
        beforeDoc: structuredClone(current),
        commands: [],
        affectedIds: [],
      },
    });
  },

  commitBatch: () => {
    const state = get();
    const batch = state.activeBatch;
    if (!batch || !state.activeDoc) {
      set({ activeBatch: null });
      return;
    }
    if (batch.commands.length === 0) {
      set({ activeBatch: null });
      return;
    }
    const entryId = createId('hist');
    const entry: HistoryEntry = {
      id: entryId,
      label: batch.label,
      source: batch.source,
      timestamp: Date.now(),
      commands: batch.commands,
      beforeDoc: batch.beforeDoc,
      afterDoc: structuredClone(state.activeDoc),
      affectedIds: batch.affectedIds,
    };
    const nextAuditLog =
      batch.source === 'ai'
        ? [
            ...state.aiAuditLog.slice(-49),
            {
              id: createId('audit'),
              timestamp: entry.timestamp,
              docId: state.activeDoc.id,
              docTitle: state.activeDoc.title,
              summary: batch.label,
              historyEntryId: entryId,
            },
          ]
        : state.aiAuditLog;
    if (batch.source === 'ai') {
      void setSetting('aiAuditLog', nextAuditLog);
    }
    set({
      activeBatch: null,
      undoStack: [...state.undoStack.slice(-49), entry],
      redoStack: [],
      aiAuditLog: nextAuditLog,
      aiPendingEntryIds:
        batch.source === 'ai' ? [...state.aiPendingEntryIds, entryId] : state.aiPendingEntryIds,
    });
  },

  abortBatch: () => {
    const state = get();
    if (!state.activeBatch) return;
    const restored = state.activeBatch.beforeDoc;
    set({
      activeDoc: restored,
      activeBatch: null,
      recentHighlightIds: [],
    });
    scheduleAutosave(restored, (s) => set({ saveStatus: s }));
  },

  undo: () => {
    const state = get();
    if (state.undoStack.length === 0) return;
    const entry = state.undoStack[state.undoStack.length - 1];
    const restored = structuredClone(entry.beforeDoc);
    let nextSlideId = state.activeSlideId;
    if (restored.type === 'ppt' && nextSlideId && !restored.slides.some((s) => s.id === nextSlideId)) {
      nextSlideId = restored.slides[0]?.id ?? null;
    }
    set({
      activeDoc: restored,
      undoStack: state.undoStack.slice(0, -1),
      redoStack: [...state.redoStack, entry],
      activeSlideId: nextSlideId,
      selectedElementIds: [],
      aiPendingEntryIds: state.aiPendingEntryIds.filter((id) => id !== entry.id),
    });
    scheduleAutosave(restored, (s) => set({ saveStatus: s }));
  },

  redo: () => {
    const state = get();
    if (state.redoStack.length === 0) return;
    const entry = state.redoStack[state.redoStack.length - 1];
    const restored = structuredClone(entry.afterDoc);
    let nextSlideId = state.activeSlideId;
    if (restored.type === 'ppt' && nextSlideId && !restored.slides.some((s) => s.id === nextSlideId)) {
      nextSlideId = restored.slides[0]?.id ?? null;
    }
    set({
      activeDoc: restored,
      undoStack: [...state.undoStack, entry],
      redoStack: state.redoStack.slice(0, -1),
      activeSlideId: nextSlideId,
      selectedElementIds: [],
    });
    scheduleAutosave(restored, (s) => set({ saveStatus: s }));
  },

  acceptAllAI: () => {
    set({
      aiTouchedIds: [],
      aiPendingEntryIds: [],
      recentHighlightIds: [],
    });
  },

  undoAllAI: () => {
    const state = get();
    if (state.aiPendingEntryIds.length === 0) return;
    const pendingSet = new Set(state.aiPendingEntryIds);
    // Find earliest pending AI entry in undoStack and roll back through it
    const firstPendingIdx = state.undoStack.findIndex((e) => pendingSet.has(e.id));
    if (firstPendingIdx === -1) {
      set({ aiTouchedIds: [], aiPendingEntryIds: [], recentHighlightIds: [] });
      return;
    }
    const targetBefore = structuredClone(state.undoStack[firstPendingIdx].beforeDoc);
    const rolledEntries = state.undoStack.slice(firstPendingIdx);
    let nextSlideId = state.activeSlideId;
    if (
      targetBefore.type === 'ppt' &&
      nextSlideId &&
      !targetBefore.slides.some((s) => s.id === nextSlideId)
    ) {
      nextSlideId = targetBefore.slides[0]?.id ?? null;
    }
    set({
      activeDoc: targetBefore,
      undoStack: state.undoStack.slice(0, firstPendingIdx),
      redoStack: [...state.redoStack, ...rolledEntries.reverse()],
      aiTouchedIds: [],
      aiPendingEntryIds: [],
      recentHighlightIds: [],
      activeSlideId: nextSlideId,
      selectedElementIds: [],
    });
    scheduleAutosave(targetBefore, (s) => set({ saveStatus: s }));
  },

  setActiveSlideId: (slideId) => set({ activeSlideId: slideId, selectedElementIds: [] }),
  setSelectedElementIds: (ids) => set({ selectedElementIds: ids }),
  setActiveSheetId: (sheetId) => set({ activeSheetId: sheetId }),
  setSelectedRange: (range) => set({ selectedRange: range }),
  setSelectedText: (text) => set({ selectedText: text }),

  getSelectionContext: () => {
    const state = get();
    if (!state.activeDoc) return undefined;
    const mod: AppModuleType = state.activeDoc.type;
    if (mod === 'ppt') {
      const deck = state.activeDoc as DeckDocument;
      const idx = deck.slides.findIndex((s) => s.id === state.activeSlideId);
      return {
        module: mod,
        activeSlideId: state.activeSlideId ?? deck.slides[0]?.id,
        activeSlideIndex: idx >= 0 ? idx + 1 : 1,
        selectedElementIds: state.selectedElementIds,
      };
    }
    if (mod === 'excel') {
      return {
        module: mod,
        activeSheetId: state.activeSheetId ?? (state.activeDoc as SheetDocument).activeSheetId,
        selectedRange: state.selectedRange ?? undefined,
      };
    }
    return {
      module: mod,
      selectedText: state.selectedText ?? undefined,
    };
  },
}));
