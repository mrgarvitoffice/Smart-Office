import { NextResponse } from 'next/server';
import type { AppModuleType } from '@/types/documents';

export const runtime = 'nodejs';

interface TalkMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface TalkRequestBody {
  messages: TalkMessage[];
  currentModule?: AppModuleType;
  currentTitle?: string;
  forceBuild?: boolean;
}

interface TalkResponsePayload {
  reply: string;
  readyToBuild: boolean;
  targetModule: AppModuleType;
  buildPrompt: string;
}

export async function POST(req: Request) {
  const groqKey = process.env.GROQ_API_KEY;
  if (!groqKey) {
    return NextResponse.json(
      { error: 'NO_VOICE_KEY', message: 'Office AI conversation service is unavailable.' },
      { status: 400 }
    );
  }

  try {
    const body = (await req.json()) as TalkRequestBody;
    const history = (body.messages || []).slice(-30);

    const openDocContext = body.currentModule
      ? `The user currently has an open ${body.currentModule.toUpperCase()} file titled "${body.currentTitle || 'Untitled'}".`
      : `The user is on the Smart Office Home Dashboard (no document open yet).`;

    const systemPrompt = `You are Office AI ("Hey Office"), a sharp, warm, voice-first conversational AI assistant inside Smart Office (PowerPoint, Word, and Excel).
${openDocContext}

YOUR ROLE (CONVERSATION, MEMORY, OPINION & PLANNING):
- You remember the ENTIRE ongoing conversation history above. Always recall prior user statements, ideas, preferences, and your own earlier suggestions seamlessly across multiple turns.
- When the user asks for opinions, brainstorming, comparisons, feedback, or advice ("what do you think?", "which is better?", "give me ideas", "ask me again", "what did we decide?"):
  - Answer thoughtfully with concrete design-forward recommendations (for PPT suggest styles like Comic Pop, Neo-Brutal, Aurora Glass, Dark Neon, Bento Grid, or Editorial Serif; for Word suggest magazine headers, callouts, colored tables & borders; for Excel suggest yellow input cells, PMT/SUMIF/IF formulas, dropdowns, heatmaps & charts), referencing earlier messages seamlessly and keeping readyToBuild=false.
- When the user wants to create or edit a presentation/document/workbook:
  1. If the request is broad or fresh, acknowledge it briefly and ask 1 or 2 smart clarifying questions (audience, style/theme, slide/section count, or metrics) with readyToBuild=false.
  2. If they answer with details and haven't confirmed yet (or want one more round), ask a quick follow-up or confirm readiness (readyToBuild=false).
  3. Set readyToBuild=true ONLY when the user confirms ("yes", "yes add it", "go ahead", "build it", "start", "do it", "okay", "sure", "make it", "proceed") OR forceBuild is true.
- Spoken style: Keep "reply" natural, crisp, and human (1 to 3 short sentences max, NO markdown, NO bullet symbols, NO emojis) so it sounds great spoken aloud.
- Do NOT claim you already edited slides/cells/pages before readyToBuild=true.
- When readyToBuild=true:
  - Set "reply" to a crisp confirmation spoken before building.
  - Set "targetModule" to "ppt", "word", or "excel" intelligently by reasoning from intent (keep "${body.currentModule || 'ppt'}" if editing an open document unless they explicitly asked to create/convert to another app):
    * Choose "excel" for bills, customer orders, invoices, totals, random values/sample numeric tables, budgets, expenses, sales/inventory logs, marksheets, payroll, calculators, or trackers.
    * Choose "word" for letters, applications, emails, essays, resumes, reports, proposals, stories, contracts, notes, summaries, or certificates.
    * Choose "ppt" for presentations, pitch decks, keynotes, or visual slide talks.
  - Set "buildPrompt" carefully:
    ${
      body.currentModule
        ? `Because "${body.currentTitle || 'this document'}" (${body.currentModule}) is ALREADY OPEN, write "buildPrompt" as an IN-PLACE EDIT instruction on the existing file (e.g. "Add a new slide at the end about grid storage risks matching the current theme"). Do NOT say "Create a N-slide presentation" unless replacing the entire deck.`
        : `Write "buildPrompt" as a detailed creation instruction combining EVERYTHING agreed in the conversation (exact slide/section/column count, topic, theme/style, audience, charts/tables/formulas).`
    }

Respond ONLY with valid JSON matching:
{
  "reply": "string",
  "readyToBuild": boolean,
  "targetModule": "ppt" | "word" | "excel",
  "buildPrompt": "string"
}`;

    const modelCandidates = ['openai/gpt-oss-20b', 'openai/gpt-oss-120b', 'qwen/qwen3.8-27b'];

    for (const model of modelCandidates) {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${groqKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: systemPrompt },
            ...history,
            ...(body.forceBuild
              ? [{ role: 'user' as const, content: 'Proceed and build the complete project now.' }]
              : []),
          ],
          response_format: { type: 'json_object' },
          temperature: 0.4,
          max_tokens: 512,
        }),
      });

      if (!res.ok) {
        continue;
      }

      const data = (await res.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      const raw = data.choices?.[0]?.message?.content || '{}';
      const parsed = JSON.parse(raw) as Partial<TalkResponsePayload>;

      const fallbackModule: AppModuleType = body.currentModule || 'ppt';
      return NextResponse.json({
        reply: parsed.reply || 'Got it. Could you share a bit more detail on what you want included?',
        readyToBuild: Boolean(parsed.readyToBuild),
        targetModule:
          parsed.targetModule === 'word' ||
          parsed.targetModule === 'excel' ||
          parsed.targetModule === 'ppt'
            ? parsed.targetModule
            : fallbackModule,
        buildPrompt: parsed.buildPrompt || history.map((m) => m.content).join('. '),
      });
    }

    return NextResponse.json({ error: 'TALK_FAILED', message: 'Office AI conversation is momentarily busy. Please try again.' }, { status: 500 });
  } catch {
    return NextResponse.json(
      {
        error: 'TALK_ERROR',
        message: 'Office AI conversation encountered an error. Please try again.',
      },
      { status: 500 }
    );
  }
}
