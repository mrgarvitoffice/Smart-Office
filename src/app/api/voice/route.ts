import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  const groqKey = process.env.GROQ_API_KEY;
  if (!groqKey) {
    return NextResponse.json(
      { error: 'VOICE_UNAVAILABLE', message: 'Voice service is unavailable right now.' },
      { status: 400 }
    );
  }

  try {
    const formData = await req.formData();
    const audio = formData.get('file') as File | null;
    if (!audio) {
      return NextResponse.json({ error: 'No audio file uploaded' }, { status: 400 });
    }

    const upstream = new FormData();
    upstream.append('file', audio, audio.name || 'voice.webm');
    upstream.append('model', 'whisper-large-v3-turbo');
    upstream.append('response_format', 'json');

    const res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${groqKey}`,
      },
      body: upstream,
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: 'VOICE_ERROR', message: 'Voice transcription failed. Please try again.' },
        { status: res.status }
      );
    }

    const data = (await res.json()) as { text?: string };
    return NextResponse.json({ text: (data.text || '').trim() });
  } catch (err) {
    return NextResponse.json(
      { error: 'VOICE_ERROR', message: err instanceof Error ? err.message : 'Voice transcription failed' },
      { status: 500 }
    );
  }
}
