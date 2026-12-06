'use client';

interface AIClientConfig {
  provider: 'auto' | 'gemini' | 'anthropic';
  apiKey?: string;
}

import { createId } from '@/lib/id';
import {
  toolCallToDeckCommand,
  type ToolCallExecutionContext,
} from '@/lib/jarvis/tools';
import {
  toolCallToDocCommand,
  toolCallToSheetCommand,
} from '@/lib/jarvis/word-excel-tools';
import { buildCompactSnapshot } from '@/lib/snapshot';
import { getConversationFromDB, getSetting } from '@/lib/storage/db';
import { useOfficeStore } from '@/store/office-store';
import type { DeckDocument } from '@/types/documents';

interface NdjsonEvent {
  type: 'status' | 'tool_call' | 'text_delta' | 'done' | 'error';
  message?: string;
  id?: string;
  name?: string;
  args?: Record<string, unknown>;
  delta?: string;
}

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

async function resolveImageUrl(query: string, themeId: string): Promise<string> {
  const res = await fetch('/api/images', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, themeId }),
  });
  if (!res.ok) return '';
  const data = (await res.json()) as { url?: string };
  return data.url || '';
}

async function streamJarvisRound(
  payload: {
    module: string;
    prompt: string;
    snapshot: Record<string, unknown>;
    history: { role: 'user' | 'assistant'; content: string }[];
    provider: 'auto' | 'gemini' | 'anthropic';
    clientApiKey?: string;
  },
  ctx: ToolCallExecutionContext,
  docType: 'ppt' | 'word' | 'excel',
  signal: AbortSignal
): Promise<{ textReply: string; executedLabels: string[] }> {
  const res = await fetch('/api/jarvis', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  });

  if (!res.ok) {
    const errData = (await res.json().catch(() => ({}))) as { message?: string };
    throw new Error(errData.message || `Office AI request failed (${res.status})`);
  }

  if (!res.body) {
    throw new Error('Streaming response body unavailable.');
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let textReply = '';
  const executedLabels: string[] = [];
  const store = useOfficeStore.getState();

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;
      let event: NdjsonEvent;
      try {
        event = JSON.parse(line) as NdjsonEvent;
      } catch {
        continue;
      }

      if (event.type === 'error') {
        throw new Error(event.message || 'Office AI stream error');
      }

      if (event.type === 'status' && event.message) {
        store.updateAIStep('plan', 'running', event.message);
      }

      if (event.type === 'text_delta' && event.delta) {
        textReply += event.delta;
      }

      if (event.type === 'tool_call' && event.name) {
        store.updateAIStep('plan', 'done', 'Plan ready');
        const latestDoc = useOfficeStore.getState().activeDoc;
        if (latestDoc && latestDoc.type === 'ppt') {
          ctx.doc = latestDoc as DeckDocument;
        }

        let mapped = null;
        if (docType === 'ppt') {
          mapped = await toolCallToDeckCommand(event.name, event.args || {}, ctx);
        } else if (docType === 'word') {
          mapped = await toolCallToDocCommand(event.name, event.args || {}, resolveImageUrl);
        } else if (docType === 'excel') {
          mapped = toolCallToSheetCommand(event.name, event.args || {});
        }

        if (mapped) {
          const stepId = event.id || createId('step');
          const currentSteps = useOfficeStore.getState().aiSteps;
          store.setAIRunning(true, [
            ...currentSteps,
            { id: stepId, label: mapped.label, status: 'running' },
          ]);

          store.dispatchCommand(mapped.command, 'ai', mapped.label);
          executedLabels.push(`${event.name}: ${mapped.label}`);

          await sleep(mapped.command.type === 'deck.createSlide' ? 240 : 120, signal);
          store.updateAIStep(stepId, 'done');
        }
      }
    }
  }

  return { textReply, executedLabels };
}

function needsVerificationPass(
  prompt: string,
  updatedDoc: ReturnType<typeof useOfficeStore.getState>['activeDoc'],
  executedLabels: string[]
): boolean {
  if (!updatedDoc) return false;
  if (executedLabels.length === 0) return false;
  const lower = prompt.toLowerCase();

  if (updatedDoc.type === 'word' && /\btable\b/.test(lower)) {
    const nodes = ((updatedDoc.content?.content as { type?: string }[]) || []);
    return !nodes.some((n) => n.type === 'table');
  }
  if (updatedDoc.type === 'ppt') {
    const match = /(\d+)[-\s]*slides?\b/.exec(lower);
    if (match) {
      const target = Math.min(20, parseInt(match[1], 10));
      if (updatedDoc.slides.length < target) return true;
    }
    if (
      /\b(presentation|deck|slides?)\b/.test(lower) &&
      !/\b(rename|title|theme|color)\b/.test(lower) &&
      updatedDoc.slides.length <= 1
    ) {
      return true;
    }
    return false;
  }
  if (updatedDoc.type === 'excel' && /\bchart\b/.test(lower)) {
    const active = updatedDoc.sheets.find((s) => s.id === updatedDoc.activeSheetId) || updatedDoc.sheets[0];
    return !active || active.charts.length === 0;
  }
  return false;
}

export async function runJarvisOnActiveDocument(
  prompt: string,
  signal: AbortSignal
): Promise<string> {
  const store = useOfficeStore.getState();
  const doc = store.activeDoc;
  if (!doc) throw new Error('No document is currently open.');

  const selection = store.getSelectionContext();
  const snapshot = buildCompactSnapshot(doc, selection);
  const conv = await getConversationFromDB(doc.id);
  const aiCfg = await getSetting<AIClientConfig>('ai_config', { provider: 'auto' });

  const mergedRaw = [
    ...store.voiceTurns.slice(-12).map((t) => ({
      role: t.role,
      content: t.content,
      timestamp: t.timestamp,
    })),
    ...(conv?.messages || [])
      .filter((m) => m.role === 'user' || m.role === 'assistant')
      .slice(-10)
      .map((m) => ({
        role: m.role as 'user' | 'assistant',
        content: m.content,
        timestamp: m.timestamp,
      })),
  ].sort((a, b) => a.timestamp - b.timestamp);

  const deduped: { role: 'user' | 'assistant'; content: string }[] = [];
  for (const item of mergedRaw) {
    const prev = deduped[deduped.length - 1];
    if (prev && prev.role === item.role && prev.content.trim() === item.content.trim()) {
      continue;
    }
    deduped.push({ role: item.role, content: item.content });
  }
  const history = deduped.slice(-16);

  // Begin an atomic undo batch so one Ctrl+Z (or Undo All) reverses the entire AI turn cleanly
  store.beginBatch(`Office AI: ${prompt.slice(0, 36)}`, 'ai');
  store.setAIRunning(true, [{ id: 'plan', label: 'Analyzing document & planning...', status: 'running' }]);

  const ctx: ToolCallExecutionContext = {
    slideIdMap: new Map<string, string>(),
    activeSlideId: store.activeSlideId ?? undefined,
    doc: doc as DeckDocument,
    resolveImageUrl,
  };

  try {
    const r1 = await streamJarvisRound(
      {
        module: doc.type,
        prompt,
        snapshot,
        history,
        provider: aiCfg.provider || 'auto',
        clientApiKey: aiCfg.apiKey,
      },
      ctx,
      doc.type,
      signal
    );

    let textReply = r1.textReply;
    let totalCount = r1.executedLabels.length;
    const allLabels = [...r1.executedLabels];

    // Multi-round completion guarantee: loop up to 3 continuation passes if requested slides/tables/charts are still missing
    for (let pass = 0; pass < 3; pass++) {
      const updatedDoc = useOfficeStore.getState().activeDoc;
      if (!needsVerificationPass(prompt, updatedDoc, allLabels)) break;
      if (!updatedDoc) break;

      const updatedSnap = buildCompactSnapshot(
        updatedDoc,
        useOfficeStore.getState().getSelectionContext()
      );
      const currentSlideInfo =
        updatedDoc.type === 'ppt'
          ? `Currently built ${updatedDoc.slides.length} slide(s). DO NOT stop early — add ALL remaining slides needed to hit the exact slide count requested by the user using varied layouts (bento-grid, kpi-stats, flowchart, timeline, comparison, chart, image-text, quote)!`
          : '';
      const verifyPrompt = `Executed actions so far:\n- ${allLabels.join('\n- ')}\n\n${currentSlideInfo}\nIMPORTANT: Compare CURRENT_DOCUMENT_SNAPSHOT against the user's request: "${prompt.slice(0, 350)}". Emit the remaining tool calls right now to complete the ENTIRE request.`;
      const rNext = await streamJarvisRound(
        {
          module: doc.type,
          prompt: verifyPrompt,
          snapshot: updatedSnap,
          history,
          provider: aiCfg.provider || 'auto',
          clientApiKey: aiCfg.apiKey,
        },
        ctx,
        doc.type,
        signal
      );
      if (rNext.textReply.trim()) {
        textReply = rNext.textReply;
      }
      if (rNext.executedLabels.length === 0) break;
      totalCount += rNext.executedLabels.length;
      allLabels.push(...rNext.executedLabels);
    }

    store.commitBatch();
    store.updateAIStep('plan', 'done');

    const noun =
      doc.type === 'ppt' ? 'presentation' : doc.type === 'word' ? 'document' : 'workbook';
    const finalText =
      textReply.trim() ||
      (totalCount > 0
        ? `Done! Applied ${totalCount} live edit${totalCount === 1 ? '' : 's'} to your ${noun}.`
        : 'No document changes were required.');
    return finalText;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      store.commitBatch();
    } else {
      store.abortBatch();
    }
    throw err;
  }
}
