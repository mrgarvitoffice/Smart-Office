import { NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';

export const runtime = 'nodejs';

interface GrammarRequestBody {
  mode?: 'grammar' | 'complete';
  text?: string;
  context?: string;
}

interface AiGrammarIssue {
  original?: string;
  replacement?: string;
  reason?: string;
  category?: 'grammar' | 'spelling' | 'punctuation' | 'clarity';
}

const GROQ_MODELS = ['openai/gpt-oss-20b', 'qwen/qwen3.8-27b', 'openai/gpt-oss-120b'];

async function callGroqJson(
  groqKey: string,
  systemPrompt: string,
  userPrompt: string,
  maxTokens = 650,
  temperature = 0.2
): Promise<Record<string, unknown> | null> {
  for (const model of GROQ_MODELS) {
    try {
      const payload: Record<string, unknown> = {
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        response_format: { type: 'json_object' },
        temperature,
        max_tokens: maxTokens,
      };
      if (model.startsWith('openai/gpt-oss-')) {
        payload.reasoning_effort = 'low';
      }

      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${groqKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) continue;

      const data = (await res.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      const raw = data.choices?.[0]?.message?.content;
      if (!raw) continue;
      return JSON.parse(raw) as Record<string, unknown>;
    } catch {
      continue;
    }
  }
  return null;
}

async function callGeminiFallbackJson(
  systemPrompt: string,
  userPrompt: string
): Promise<Record<string, unknown> | null> {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) return null;
  try {
    const ai = new GoogleGenAI({ apiKey });
    const resp = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: userPrompt,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: 'application/json',
        temperature: 0.25,
      },
    });
    const text = resp.text;
    if (!text) return null;
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  let body: GrammarRequestBody;
  try {
    body = (await req.json()) as GrammarRequestBody;
  } catch {
    return NextResponse.json({ error: 'INVALID_JSON' }, { status: 400 });
  }

  const groqKey = process.env.GROQ_API_KEY;

  if (body.mode === 'complete') {
    const snippet = (body.context || '').slice(-420);
    if (snippet.trim().length < 6) {
      return NextResponse.json({ suggestion: '' });
    }

    const systemPrompt = `You are Smart Office Word's inline autocomplete engine (like Ghost Text in modern Word).
Given the trailing text before the user's cursor, return a short, natural continuation of 3 to 9 words that completes the current thought or sentence cleanly.
Rules:
- Do NOT repeat words already at the end of the user's text.
- Match the user's tone and language.
- Keep it fluent and ready to insert when the user presses Space or Tab.
Respond ONLY with valid JSON: { "suggestion": "string" }`;

    const userPrompt = `Text before cursor:\n"""${snippet}"""\n\nReturn only JSON { "suggestion": "..." }`;

    let result = groqKey
      ? await callGroqJson(groqKey, systemPrompt, userPrompt, 420, 0.35)
      : null;

    if (!result?.suggestion || typeof result.suggestion !== 'string') {
      result = await callGeminiFallbackJson(systemPrompt, userPrompt);
    }

    const rawSuggestion = typeof result?.suggestion === 'string' ? result.suggestion : '';
    const cleaned = rawSuggestion
      .replace(/^["'`\s]+/, '')
      .replace(/["'`]+$/, '')
      .replace(/\s+/g, ' ')
      .trim();

    return NextResponse.json({ suggestion: cleaned });
  }

  // Grammar check mode
  const fullText = (body.text || '').slice(0, 6000);
  if (fullText.trim().length < 4) {
    return NextResponse.json({ issues: [] });
  }

  const systemPrompt = `You are a sharp copy-editor inside Smart Office Word.
Analyze the document text and find genuine grammar, subject-verb agreement, contraction/apostrophe, spelling, repeated-word, or punctuation errors.
IMPORTANT:
- "original" MUST be an exact case-sensitive verbatim substring that appears inside the provided text (for example "She dont" or "dont" or "is is").
- "replacement" is the corrected version of that exact substring (for example "She doesn't" or "don't" or "is").
- Include clear subject-verb errors (e.g., "She don't" / "She dont" -> "She doesn't", "He go" -> "He goes").
- Keep "reason" short and helpful (<= 10 words).
- Limit to at most 12 high-confidence corrections. If there are no issues, return { "issues": [] }.
Respond ONLY with valid JSON matching:
{
  "issues": [
    {
      "original": "exact substring from text",
      "replacement": "fixed substring",
      "reason": "short explanation",
      "category": "grammar" | "spelling" | "punctuation" | "clarity"
    }
  ]
}`;

  const userPrompt = `Check this text carefully:\n"""\n${fullText}\n"""`;

  let result = groqKey
    ? await callGroqJson(groqKey, systemPrompt, userPrompt, 900, 0.15)
    : null;

  if (!result || !Array.isArray(result.issues)) {
    result = await callGeminiFallbackJson(systemPrompt, userPrompt);
  }

  const rawIssues = Array.isArray(result?.issues) ? (result.issues as AiGrammarIssue[]) : [];
  const validated = rawIssues
    .filter(
      (item): item is Required<Pick<AiGrammarIssue, 'original' | 'replacement'>> & AiGrammarIssue =>
        typeof item.original === 'string' &&
        typeof item.replacement === 'string' &&
        item.original.length > 0 &&
        item.original !== item.replacement &&
        fullText.includes(item.original)
    )
    .slice(0, 12)
    .map((item, idx) => ({
      id: `ai_${idx + 1}_${item.original.slice(0, 10)}`,
      original: item.original,
      replacement: item.replacement,
      reason: item.reason || 'Grammar or clarity improvement',
      category:
        item.category === 'spelling' ||
        item.category === 'punctuation' ||
        item.category === 'clarity' ||
        item.category === 'grammar'
          ? item.category
          : 'grammar',
    }));

  return NextResponse.json({ issues: validated });
}
