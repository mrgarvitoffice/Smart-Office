import { GoogleGenAI } from '@google/genai';
import { NextResponse } from 'next/server';
import {
  detectTargetIntent,
  extractTitleFromPrompt,
  type SmartIntentTarget,
} from '@/lib/jarvis/intent';

export const runtime = 'nodejs';

interface IntentApiResponse {
  target: SmartIntentTarget;
  title: string;
  imageStyle?: string;
  source: 'groq' | 'gemini' | 'heuristic';
}

const SYSTEM_PROMPT = `You are the Smart Office Intent Router. The user gives a prompt without necessarily naming an app. Use common sense and classify the SINGLE best output format among: "excel", "word", "ppt", or "image".

DECISION RULES:
1. "excel": Choose whenever the user wants tables, calculations, bills, invoices, customer receipts, budgets, expenses, revenue/sales/profit logs, price lists, shop/restaurant daily orders, inventory, payroll/salary, student marks/grades/attendance, random values/sample numeric datasets, financial calculators (EMI/SIP/loan), trackers, or numbered customer/item rows with totals/formulas.
   Example: "create a 10 customer bill total of a dosa resturant take random values" -> "excel".
   Example: "monthly grocery list with prices and total" -> "excel".
2. "word": Choose whenever the user wants written text/prose/formatted pages: letters, emails, job/leave applications, resumes/CVs, cover letters, reports, essays, articles, blog posts, stories, poems, proposals, contracts/NDAs, policies, SOPs, study notes, meeting minutes, summaries, guides, speeches, certificates, or text posters/invitations.
3. "ppt": Choose whenever the user wants a presentation, slide deck, pitch deck, pitch-style explainer, keynote, visual talk/lecture, company/product overview meant for presenting slide-by-slide, or explicitly asks for slides.
   Example: "explain quantum computing to beginners in a pitch style" -> "ppt".
4. "image": Choose ONLY when the user wants a standalone visual picture, photo, illustration, logo, icon, wallpaper, cartoon, drawing, sketch, mascot, artwork, or portrait (NOT a multi-slide presentation or text document).
   Example: "create an image of a crispy masala dosa" -> "image".
   Example: "draw a minimalist coffee cup logo" -> "image".

Also return a clean, short, properly spelled human-readable "title" (3-6 words, fixing typos like "resturant" -> "Restaurant").
If target is "image", include "imageStyle" chosen from: "Modern Editorial", "Flat Vector", "Cartoon / Pop", "Tech Architecture", "Minimal Diagram".

Return ONLY valid JSON:
{"target":"excel"|"word"|"ppt"|"image","title":"string","imageStyle":"string"}`;

function sanitizeTarget(raw?: string): SmartIntentTarget | null {
  if (raw === 'excel' || raw === 'word' || raw === 'ppt' || raw === 'image') {
    return raw;
  }
  return null;
}

export async function POST(req: Request) {
  let prompt = '';
  try {
    const body = (await req.json()) as { prompt?: string };
    prompt = (body.prompt || '').trim();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  if (!prompt) {
    return NextResponse.json({
      target: 'ppt',
      title: 'AI Generated Presentation',
      source: 'heuristic',
    } satisfies IntentApiResponse);
  }

  const groqKey = process.env.GROQ_API_KEY;
  if (groqKey) {
    for (const model of ['openai/gpt-oss-20b', 'qwen/qwen3.8-27b']) {
      try {
        const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${groqKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model,
            messages: [
              { role: 'system', content: SYSTEM_PROMPT },
              { role: 'user', content: prompt.slice(0, 600) },
            ],
            response_format: { type: 'json_object' },
            temperature: 0,
            max_tokens: 180,
          }),
          signal: AbortSignal.timeout(3000),
        });
        if (!res.ok) continue;
        const data = (await res.json()) as {
          choices?: { message?: { content?: string } }[];
        };
        const raw = data.choices?.[0]?.message?.content || '{}';
        const parsed = JSON.parse(raw) as {
          target?: string;
          title?: string;
          imageStyle?: string;
        };
        const target = sanitizeTarget(parsed.target);
        if (target) {
          return NextResponse.json({
            target,
            title:
              parsed.title?.trim() || extractTitleFromPrompt(prompt, target),
            imageStyle: parsed.imageStyle,
            source: 'groq',
          } satisfies IntentApiResponse);
        }
      } catch {
        // Continue to fallback model / Gemini
      }
    }
  }

  const geminiKey =
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    process.env.GEMINI_IMAGE_API_KEY;
  if (geminiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey: geminiKey });
      for (const model of ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite']) {
        try {
          const gRes = await ai.models.generateContent({
            model,
            contents: prompt.slice(0, 600),
            config: {
              systemInstruction: SYSTEM_PROMPT,
              responseMimeType: 'application/json',
              temperature: 0,
              abortSignal: AbortSignal.timeout(3500),
            },
          });
          const raw = gRes.text || '{}';
          const parsed = JSON.parse(raw) as {
            target?: string;
            title?: string;
            imageStyle?: string;
          };
          const target = sanitizeTarget(parsed.target);
          if (target) {
            return NextResponse.json({
              target,
              title:
                parsed.title?.trim() || extractTitleFromPrompt(prompt, target),
              imageStyle: parsed.imageStyle,
              source: 'gemini',
            } satisfies IntentApiResponse);
          }
        } catch {
          // Try next Gemini model
        }
      }
    } catch {
      // Fallback to local heuristic
    }
  }

  const target = detectTargetIntent(prompt);
  return NextResponse.json({
    target,
    title: extractTitleFromPrompt(prompt, target),
    source: 'heuristic',
  } satisfies IntentApiResponse);
}
