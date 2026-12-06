'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Check,
  CheckCircle2,
  Download,
  Image as ImageIcon,
  Loader2,
  Plus,
  RotateCcw,
  Sparkles,
  Square,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { createId } from '@/lib/id';
import { detectCrossAppConversion } from '@/lib/jarvis/intent';
import { buildCompactSnapshot } from '@/lib/snapshot';
import {
  getConversationFromDB,
  saveConversationToDB,
  saveDocumentToDB,
} from '@/lib/storage/db';
import { createDocumentByType } from '@/lib/templates';
import { useOfficeStore } from '@/store/office-store';
import type { AIMessage } from '@/types/documents';
import { JarvisCommandBar } from './JarvisCommandBar';

interface JarvisPanelProps {
  docId: string;
  onExecutePrompt?: (prompt: string, signal: AbortSignal) => Promise<string>;
}

const SUGGESTIONS_BY_TYPE = {
  ppt: [
    'Add a conclusion slide with 3 next steps',
    'Change theme to Midnight Navy',
    'Make the title on this slide larger and bold',
  ],
  word: [
    'Add an executive summary section at the top',
    'Insert a comparison table of pros and cons',
    'Make the tone more concise and executive',
  ],
  excel: [
    'Add a Total row using SUM formulas',
    'Insert a bar chart for this data',
    'Highlight cells above average in green',
  ],
};

export function JarvisPanel({ docId, onExecutePrompt }: JarvisPanelProps) {
  const router = useRouter();
  const activeDoc = useOfficeStore((s) => s.activeDoc);
  const activeSlideId = useOfficeStore((s) => s.activeSlideId);
  const dispatchCommand = useOfficeStore((s) => s.dispatchCommand);
  const addVoiceTurn = useOfficeStore((s) => s.addVoiceTurn);
  const jarvisOpen = useOfficeStore((s) => s.jarvisOpen);
  const setJarvisOpen = useOfficeStore((s) => s.setJarvisOpen);
  const aiRunning = useOfficeStore((s) => s.aiRunning);
  const aiSteps = useOfficeStore((s) => s.aiSteps);
  const setAIRunning = useOfficeStore((s) => s.setAIRunning);
  const aiPendingEntryIds = useOfficeStore((s) => s.aiPendingEntryIds);
  const acceptAllAI = useOfficeStore((s) => s.acceptAllAI);
  const undoAllAI = useOfficeStore((s) => s.undoAllAI);
  const pendingPrompt = useOfficeStore((s) => s.pendingPrompt);
  const setPendingPrompt = useOfficeStore((s) => s.setPendingPrompt);

  const [messages, setMessages] = useState<AIMessage[]>([]);
  const [chatMode, setChatMode] = useState<'direct' | 'discuss' | 'image'>('direct');
  const [talkingGroq, setTalkingGroq] = useState(false);
  const [imgPrompt, setImgPrompt] = useState('');
  const [imgStyle, setImgStyle] = useState('Modern Editorial');
  const [imgLoading, setImgLoading] = useState(false);
  const [imgResult, setImgResult] = useState<{
    url: string;
    source: string;
    model?: string;
    query: string;
  } | null>(null);
  const [imgError, setImgError] = useState<string | null>(null);
  const [imgInsertedNotice, setImgInsertedNotice] = useState<string | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [cueIndex, setCueIndex] = useState(0);
  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const consumedPendingRef = useRef<string | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 768 && !pendingPrompt) {
      setJarvisOpen(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!aiRunning) {
      setElapsedSec(0);
      setCueIndex(0);
      return;
    }
    const t0 = Date.now();
    const timer = setInterval(() => setElapsedSec((Date.now() - t0) / 1000), 100);
    const cueTimer = setInterval(() => setCueIndex((i) => i + 1), 1600);
    return () => {
      clearInterval(timer);
      clearInterval(cueTimer);
    };
  }, [aiRunning]);

  useEffect(() => {
    let active = true;
    void (async () => {
      const conv = await getConversationFromDB(docId);
      if (active) {
        setMessages(conv?.messages ?? []);
      }
    })();
    return () => {
      active = false;
    };
  }, [docId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, aiSteps]);

  const persistMessages = async (next: AIMessage[]) => {
    setMessages(next);
    await saveConversationToDB({
      docId,
      messages: next,
      updatedAt: Date.now(),
    });
  };

  const handleRunPrompt = async (
    prompt: string,
    allowCrossApp = true,
    bypassDiscuss = false
  ) => {
    const isConvertedPayload = prompt.includes('Convert from this open ');
    const displayPrompt = isConvertedPayload
      ? prompt.split('\n\nConvert from this open ')[0]
      : prompt;
    const userMsg: AIMessage = {
      id: createId('msg'),
      role: 'user',
      content: displayPrompt,
      timestamp: Date.now(),
    };
    const nextHistory = [...messages, userMsg];
    await persistMessages(nextHistory);

    // Discuss-first conversational mode powered by Groq before Gemini builds
    if (!bypassDiscuss && chatMode === 'discuss' && !isConvertedPayload && activeDoc) {
      setTalkingGroq(true);
      addVoiceTurn({
        id: userMsg.id,
        role: 'user',
        content: displayPrompt,
        timestamp: userMsg.timestamp,
      });
      try {
        const sessionVoice = useOfficeStore.getState().voiceTurns;
        const combinedDiscuss = [
          ...sessionVoice.slice(-15).map((t) => ({
            role: t.role,
            content: t.content,
            timestamp: t.timestamp,
          })),
          ...nextHistory
            .filter((m) => m.role === 'user' || m.role === 'assistant')
            .slice(-15)
            .map((m) => ({
              role: m.role as 'user' | 'assistant',
              content: m.content,
              timestamp: m.timestamp,
            })),
        ].sort((a, b) => a.timestamp - b.timestamp);

        const dedupedDiscuss: { role: 'user' | 'assistant'; content: string }[] = [];
        for (const item of combinedDiscuss) {
          const prev = dedupedDiscuss[dedupedDiscuss.length - 1];
          if (prev && prev.role === item.role && prev.content.trim() === item.content.trim()) {
            continue;
          }
          dedupedDiscuss.push({ role: item.role, content: item.content });
        }

        const talkRes = await fetch('/api/jarvis-talk', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: dedupedDiscuss.slice(-24),
            currentModule: activeDoc.type,
            currentTitle: activeDoc.title,
          }),
        });
        const talkData = (await talkRes.json()) as {
          reply?: string;
          readyToBuild?: boolean;
          buildPrompt?: string;
          message?: string;
        };
        if (!talkRes.ok) throw new Error(talkData.message || 'Unable to reach Office AI.');

        const assistantReply: AIMessage = {
          id: createId('msg'),
          role: 'assistant',
          content: talkData.reply || 'Could you share a bit more detail?',
          timestamp: Date.now(),
        };
        addVoiceTurn({
          id: assistantReply.id,
          role: 'assistant',
          content: assistantReply.content,
          timestamp: assistantReply.timestamp,
        });
        const afterTalk = [...nextHistory, assistantReply];
        await persistMessages(afterTalk);

        if (!talkData.readyToBuild) {
          setTalkingGroq(false);
          return;
        }
        // Ready to build! Hand off synthesized buildPrompt to Gemini right below.
        prompt = talkData.buildPrompt || prompt;
        setTalkingGroq(false);
      } catch (err) {
        const errMsg: AIMessage = {
          id: createId('msg'),
          role: 'assistant',
          content: err instanceof Error ? err.message : 'Unable to reach Office AI right now.',
          timestamp: Date.now(),
        };
        await persistMessages([...nextHistory, errMsg]);
        setTalkingGroq(false);
        return;
      }
    }

    // Cross-app conversion routing (only on direct user prompt, never on already-routed prompt)
    if (allowCrossApp && activeDoc && !isConvertedPayload) {
      const targetMod = detectCrossAppConversion(prompt, activeDoc.type);
      if (targetMod) {
        const snapshot = buildCompactSnapshot(activeDoc);
        const newDoc = createDocumentByType(targetMod, `${activeDoc.title} (${targetMod.toUpperCase()})`);
        await saveDocumentToDB(newDoc);
        const enrichedPrompt = `${prompt}\n\nConvert from this open ${activeDoc.type} document:\n${JSON.stringify(snapshot)}`;
        setPendingPrompt({ docId: newDoc.id, prompt: enrichedPrompt, skipCrossApp: true });
        router.push(`/${targetMod}/${newDoc.id}`);
        return;
      }
    }

    if (!onExecutePrompt) {
      const infoMsg: AIMessage = {
        id: createId('msg'),
        role: 'assistant',
        content: 'Office AI live editor execution is unavailable on this view.',
        timestamp: Date.now(),
      };
      await persistMessages([...nextHistory, infoMsg]);
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setAIRunning(true, [{ id: 'plan', label: 'Planning edits on your document...', status: 'running' }]);

    try {
      const reply = await onExecutePrompt(prompt, controller.signal);
      const assistantMsg: AIMessage = {
        id: createId('msg'),
        role: 'assistant',
        content: reply,
        timestamp: Date.now(),
      };
      await persistMessages([...nextHistory, assistantMsg]);
    } catch (err) {
      const msgText =
        err instanceof DOMException && err.name === 'AbortError'
          ? 'Stopped by user.'
          : err instanceof Error
            ? err.message
            : 'Unable to complete AI action.';
      const errMsg: AIMessage = {
        id: createId('msg'),
        role: 'assistant',
        content: msgText,
        timestamp: Date.now(),
      };
      await persistMessages([...nextHistory, errMsg]);
    } finally {
      setAIRunning(false);
      abortRef.current = null;
    }
  };

  useEffect(() => {
    if (
      pendingPrompt &&
      pendingPrompt.docId === docId &&
      consumedPendingRef.current !== pendingPrompt.prompt &&
      activeDoc
    ) {
      consumedPendingRef.current = pendingPrompt.prompt;
      const promptText = pendingPrompt.prompt;
      const allowCross = !pendingPrompt.skipCrossApp;
      setPendingPrompt(null);
      void handleRunPrompt(promptText, allowCross, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingPrompt, docId, activeDoc]);

  const handleStop = () => {
    abortRef.current?.abort();
  };

  const clearChat = async () => {
    await persistMessages([]);
  };

  if (!jarvisOpen) return null;

  const docType = activeDoc?.type ?? 'ppt';
  const suggestions = SUGGESTIONS_BY_TYPE[docType];

  return (
    <aside className="fixed inset-x-0 bottom-0 top-[26vh] z-40 rounded-t-2xl border-t md:rounded-none md:border-t-0 flex w-full shadow-2xl md:shadow-none md:static md:h-full md:w-80 lg:w-96 shrink-0 flex-col md:border-l bg-card">
      <div className="flex items-center justify-between border-b px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-white">
            <Sparkles className="h-3.5 w-3.5" />
          </div>
          <div>
            <h2 className="text-xs font-semibold tracking-tight">Office AI</h2>
            <p className="text-[11px] text-muted-foreground">Hey Office</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {messages.length > 0 && (
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-muted-foreground"
              onClick={clearChat}
              title="Clear conversation"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => setJarvisOpen(false)}
            title="Close panel"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-1.5 border-b bg-muted/30 px-2.5 py-1.5 text-[11px]">
        <div className="flex items-center rounded-lg border bg-background p-0.5 gap-0.5">
          <button
            type="button"
            onClick={() => setChatMode('direct')}
            className={`rounded-md px-2 py-0.5 font-medium transition-colors ${
              chatMode === 'direct'
                ? 'bg-indigo-600 text-white'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Build
          </button>
          <button
            type="button"
            onClick={() => setChatMode('discuss')}
            className={`rounded-md px-2 py-0.5 font-medium transition-colors ${
              chatMode === 'discuss'
                ? 'bg-indigo-600 text-white'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Discuss
          </button>
          <button
            type="button"
            onClick={() => setChatMode('image')}
            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-medium transition-colors ${
              chatMode === 'image'
                ? 'bg-violet-600 text-white'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <ImageIcon className="h-3 w-3" />
            AI Image
          </button>
        </div>
        <span className="text-[10px] text-muted-foreground truncate">
          {chatMode === 'image'
            ? 'Image Studio'
            : chatMode === 'discuss'
              ? 'Session memory'
              : 'Live canvas'}
        </span>
      </div>

      {aiPendingEntryIds.length > 0 && (
        <div className="flex items-center justify-between gap-2 border-b bg-indigo-500/10 px-3.5 py-2 text-xs">
          <span className="font-medium text-indigo-700 dark:text-indigo-300">
            {aiPendingEntryIds.length} AI change batch{aiPendingEntryIds.length > 1 ? 'es' : ''} applied
          </span>
          <div className="flex items-center gap-1.5">
            <Button
              size="xs"
              variant="outline"
              onClick={undoAllAI}
              className="h-6 gap-1 border-indigo-300 dark:border-indigo-700"
            >
              <RotateCcw className="h-3 w-3" />
              Undo All
            </Button>
            <Button
              size="xs"
              onClick={acceptAllAI}
              className="h-6 gap-1 bg-indigo-600 text-white hover:bg-indigo-500"
            >
              <Check className="h-3 w-3" />
              Accept All
            </Button>
          </div>
        </div>
      )}

      {chatMode === 'image' ? (
        <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
          <div className="rounded-xl border bg-gradient-to-br from-violet-500/10 via-background to-indigo-500/10 p-3 space-y-1">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-violet-600 dark:text-violet-300">
                <Wand2 className="h-3.5 w-3.5" />
                AI Image Studio
              </span>
              <span className="rounded-full border bg-background/80 px-2 py-0.5 text-[10px] text-muted-foreground">
                Office AI
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Generate &amp; insert straight onto your {docType === 'ppt' ? 'slide' : docType === 'word' ? 'page' : 'sheet'}.
            </p>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const query = imgPrompt.trim();
              if (!query || imgLoading) return;
              setImgLoading(true);
              setImgError(null);
              setImgInsertedNotice(null);
              try {
                const themeId = activeDoc?.type === 'ppt' ? activeDoc.themeId : undefined;
                const res = await fetch('/api/images', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ query, style: imgStyle, themeId, mode: 'ai' }),
                });
                const data = (await res.json()) as {
                  url?: string;
                  source?: string;
                  model?: string;
                  message?: string;
                };
                if (!res.ok || !data.url) {
                  throw new Error(data.message || 'Image generation failed');
                }
                setImgResult({
                  url: data.url,
                  source: data.source || 'gemini-vector',
                  model: data.model,
                  query,
                });
              } catch (err) {
                setImgError(err instanceof Error ? err.message : 'Unable to generate image');
              } finally {
                setImgLoading(false);
              }
            }}
            className="space-y-2.5"
          >
            <textarea
              value={imgPrompt}
              onChange={(e) => setImgPrompt(e.target.value)}
              rows={3}
              placeholder="Describe the illustration you want (e.g. futuristic quantum banking security shield, clean minimal geometric diagram)..."
              className="w-full rounded-lg border bg-background px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-violet-500/40 resize-none"
            />

            <div className="space-y-1">
              <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                Visual Style
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {['Modern Editorial', 'Flat Vector', 'Tech Architecture', 'Minimal Diagram'].map(
                  (styleOpt) => (
                    <button
                      key={styleOpt}
                      type="button"
                      onClick={() => setImgStyle(styleOpt)}
                      className={`rounded-lg border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                        imgStyle === styleOpt
                          ? 'border-violet-500 bg-violet-500/15 text-violet-700 dark:text-violet-300'
                          : 'bg-background text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {styleOpt}
                    </button>
                  )
                )}
              </div>
            </div>

            <Button
              type="submit"
              disabled={!imgPrompt.trim() || imgLoading}
              className="w-full h-8 gap-1.5 bg-violet-600 text-xs text-white hover:bg-violet-500"
            >
              {imgLoading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Generating AI Artwork...
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  Generate Image
                </>
              )}
            </Button>
          </form>

          {!imgResult && !imgLoading && (
            <div className="space-y-1.5">
              <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                Quick Ideas
              </p>
              {[
                'Futuristic healthcare AI diagnostic dashboard',
                'Clean renewable solar grid city horizon',
                'Minimalist SaaS cloud flywheel diagram',
              ].map((idea) => (
                <button
                  key={idea}
                  type="button"
                  onClick={() => setImgPrompt(idea)}
                  className="block w-full rounded-lg border bg-background px-2.5 py-1.5 text-left text-[11px] text-muted-foreground hover:border-violet-400 hover:text-foreground transition-colors"
                >
                  {idea}
                </button>
              ))}
            </div>
          )}

          {imgError && (
            <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {imgError}
            </p>
          )}

          {imgResult && (
            <div className="rounded-xl border bg-card p-2.5 space-y-2.5 shadow-sm">
              <div className="flex items-center justify-between text-[10px]">
                <span className="font-medium text-muted-foreground">Preview</span>
                <span className="rounded-full border bg-violet-500/10 px-2 py-0.5 font-medium text-violet-700 dark:text-violet-300">
                  AI Generated
                </span>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imgResult.url}
                alt={imgResult.query}
                className="w-full rounded-lg border bg-background object-contain max-h-48"
              />
              <div className="flex items-center gap-1.5">
                {(docType === 'ppt' || docType === 'word') && (
                  <Button
                    type="button"
                    size="sm"
                    className="flex-1 h-8 gap-1 bg-indigo-600 text-xs text-white hover:bg-indigo-500"
                    onClick={() => {
                      if (!activeDoc) return;
                      if (activeDoc.type === 'ppt') {
                        const targetSlideId = activeSlideId || activeDoc.slides[0]?.id;
                        if (!targetSlideId) return;
                        dispatchCommand(
                          {
                            type: 'deck.addImage',
                            payload: {
                              slideId: targetSlideId,
                              src: imgResult.url,
                              alt: imgResult.query,
                              x: 260,
                              y: 130,
                              width: 420,
                              height: 290,
                              fit: 'cover',
                              cornerRadius: 8,
                            },
                          },
                          'user',
                          `Insert AI image: ${imgResult.query.slice(0, 28)}`
                        );
                        setImgInsertedNotice('Added onto current slide! Press Ctrl+Z to undo.');
                      } else if (activeDoc.type === 'word') {
                        dispatchCommand(
                          {
                            type: 'doc.insertImage',
                            payload: {
                              src: imgResult.url,
                              alt: imgResult.query,
                            },
                          },
                          'user',
                          `Insert AI image: ${imgResult.query.slice(0, 28)}`
                        );
                        setImgInsertedNotice('Inserted into Word document!');
                      }
                    }}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {docType === 'ppt' ? 'Insert on Slide' : 'Insert in Doc'}
                  </Button>
                )}
                <a
                  href={imgResult.url}
                  download={`smart-office-${Date.now()}.svg`}
                  className="inline-flex h-8 items-center justify-center gap-1 rounded-md border bg-background px-2.5 text-xs font-medium hover:bg-muted transition-colors"
                  title="Download image"
                >
                  <Download className="h-3.5 w-3.5" />
                  {docType === 'excel' ? 'Download' : ''}
                </a>
              </div>
              {imgInsertedNotice && (
                <p className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                  {imgInsertedNotice}
                </p>
              )}
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
            {messages.length === 0 && !aiRunning && (
              <div className="space-y-3 pt-2">
                <div className="rounded-xl border bg-muted/40 p-3 text-xs text-muted-foreground leading-relaxed">
                  Edit your {docType === 'ppt' ? 'slides' : docType === 'word' ? 'document' : 'sheet'} live. Undo anytime with{' '}
                  <kbd className="rounded border bg-background px-1 py-0.5 text-[10px]">Ctrl+Z</kbd>.
                </div>
                <div className="space-y-1.5">
                  <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                    Try asking
                  </p>
                  {suggestions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => void handleRunPrompt(s)}
                      className="block w-full rounded-lg border bg-background px-3 py-2 text-left text-xs hover:border-indigo-400 hover:bg-indigo-500/5 transition-colors"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col gap-1 ${m.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[90%] rounded-xl px-3 py-2 text-xs leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-indigo-600 text-white'
                      : 'border bg-muted/50 text-foreground'
                  }`}
                >
                  {m.content}
                </div>
              </div>
            ))}

            {aiRunning && (
              <div className="relative overflow-hidden rounded-xl border border-indigo-500/40 bg-indigo-500/5 p-3 space-y-2.5">
                <div className="absolute inset-x-0 top-0 h-0.5 overflow-hidden bg-indigo-500/20">
                  <div className="h-full w-1/3 animate-[shimmer_1.4s_ease-in-out_infinite] bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500" />
                </div>
                <div className="flex items-center justify-between pt-0.5">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-300">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Office AI working • {elapsedSec.toFixed(1)}s
                  </span>
                  <Button size="xs" variant="destructive" onClick={handleStop} className="h-6 gap-1">
                    <Square className="h-2.5 w-2.5 fill-current" />
                    Stop
                  </Button>
                </div>
                <p className="text-[11px] text-muted-foreground italic">
                  {
                    [
                      'Reading document snapshot & context...',
                      'Planning structured edits & layout...',
                      'Drafting high-quality content & styling...',
                      'Executing live canvas commands...',
                    ][cueIndex % 4]
                  }
                </p>
                <div className="space-y-1">
                  {aiSteps.map((step) => (
                    <div key={step.id} className="flex items-center gap-2 text-[11px]">
                      {step.status === 'done' ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                      ) : step.status === 'running' ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-500 shrink-0" />
                      ) : (
                        <div className="h-3.5 w-3.5 rounded-full border border-muted-foreground/40 shrink-0" />
                      )}
                      <span className={step.status === 'done' ? 'text-muted-foreground' : 'text-foreground'}>
                        {step.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          <div className="border-t p-2.5 bg-background/50">
            <JarvisCommandBar
              variant="floating"
              placeholder={
                chatMode === 'discuss'
                  ? 'Discuss ideas with Office AI...'
                  : 'Ask Office AI to edit...'
              }
              onSubmit={(p) => handleRunPrompt(p)}
              disabled={aiRunning || talkingGroq}
              showWakeWord={false}
            />
          </div>
        </>
      )}
    </aside>
  );
}
