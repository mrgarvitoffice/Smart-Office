import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  const groqKey = process.env.GROQ_API_KEY;
  if (!groqKey) {
    return NextResponse.json({ fallback: 'browser_speech', reason: 'unavailable' });
  }

  try {
    const { text, voice } = (await req.json()) as { text?: string; voice?: string };
    const cleanText = (text || '').trim().slice(0, 600);
    if (!cleanText) {
      return NextResponse.json({ fallback: 'browser_speech', reason: 'empty_text' });
    }

    const res = await fetch('https://api.groq.com/openai/v1/audio/speech', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${groqKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'canopylabs/orpheus-v1-english',
        input: cleanText,
        voice: voice || 'troy',
        response_format: 'wav',
      }),
    });

    if (!res.ok) {
      return NextResponse.json({
        fallback: 'browser_speech',
        reason: 'tts_fallback',
      });
    }

    const audioBuffer = await res.arrayBuffer();
    return new Response(audioBuffer, {
      headers: {
        'Content-Type': 'audio/wav',
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return NextResponse.json({ fallback: 'browser_speech', reason: 'tts_error' });
  }
}
