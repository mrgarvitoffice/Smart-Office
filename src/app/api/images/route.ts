import { GoogleGenAI } from '@google/genai';
import { NextResponse } from 'next/server';
import { getDeckTheme } from '@/lib/themes';

export const runtime = 'nodejs';

function buildCuratedSvgDataUrl(query: string, themeId?: string): string {
  const theme = getDeckTheme(themeId);
  const safeLabel = query
    .replace(/[<>&"']/g, '')
    .trim()
    .slice(0, 46);
  const words = safeLabel.split(/\s+/).slice(0, 4).join(' ');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${theme.bgSecondary}" />
      <stop offset="100%" stop-color="${theme.surface}" />
    </linearGradient>
    <linearGradient id="orb" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${theme.accentColor}" stop-opacity="0.85" />
      <stop offset="100%" stop-color="${theme.accentSecondary}" stop-opacity="0.7" />
    </linearGradient>
  </defs>
  <rect width="800" height="600" rx="24" fill="url(#bg)" />
  <circle cx="620" cy="140" r="180" fill="url(#orb)" opacity="0.22" />
  <circle cx="180" cy="470" r="140" fill="${theme.accentColor}" opacity="0.16" />
  <rect x="80" y="96" width="640" height="408" rx="20" fill="${theme.bg}" fill-opacity="0.78" stroke="${theme.borderColor}" stroke-width="2" />
  <rect x="120" y="144" width="76" height="8" rx="4" fill="${theme.accentColor}" />
  <rect x="120" y="184" width="240" height="170" rx="14" fill="url(#orb)" opacity="0.28" />
  <circle cx="240" cy="269" r="48" fill="${theme.accentColor}" opacity="0.85" />
  <path d="M218 269 l16 16 l30 -32" stroke="#FFFFFF" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round" />
  <rect x="396" y="192" width="260" height="22" rx="6" fill="${theme.titleColor}" opacity="0.18" />
  <rect x="396" y="232" width="220" height="16" rx="5" fill="${theme.mutedColor}" opacity="0.22" />
  <rect x="396" y="264" width="240" height="16" rx="5" fill="${theme.mutedColor}" opacity="0.18" />
  <rect x="396" y="308" width="140" height="38" rx="10" fill="${theme.accentColor}" opacity="0.9" />
  <text x="120" y="424" font-family="Inter, system-ui, sans-serif" font-size="24" font-weight="700" fill="${theme.titleColor}">${words || 'Visual Spotlight'}</text>
  <text x="120" y="458" font-family="Inter, system-ui, sans-serif" font-size="15" fill="${theme.mutedColor}">Smart Office Generated Slide Visual</text>
</svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function sanitizeSvg(rawSvg: string): string | null {
  const match = /<svg[\s\S]*?<\/svg>/i.exec(rawSvg);
  if (!match) return null;
  const cleaned = match[0]
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/\son\w+="[^"]*"/gi, '')
    .replace(/\son\w+='[^']*'/gi, '')
    .replace(/javascript:/gi, '');
  if (!cleaned.includes('viewBox')) {
    return cleaned.replace('<svg', '<svg viewBox="0 0 800 600"');
  }
  return cleaned;
}

export async function POST(req: Request) {
  try {
    const { query, themeId, style, mode } = (await req.json()) as {
      query?: string;
      themeId?: string;
      style?: string;
      mode?: 'auto' | 'ai';
    };
    const cleanQuery = (query || 'business technology').trim();
    const theme = getDeckTheme(themeId);

    // 1. Optional stock photo lookup if explicitly configured (skip when mode === 'ai')
    if (mode !== 'ai') {
      const unsplashKey = process.env.UNSPLASH_ACCESS_KEY;
      if (unsplashKey) {
        const res = await fetch(
          `https://api.unsplash.com/search/photos?query=${encodeURIComponent(cleanQuery)}&per_page=1&orientation=landscape`,
          { headers: { Authorization: `Client-ID ${unsplashKey}` } }
        );
        if (res.ok) {
          const data = (await res.json()) as { results?: { urls?: { regular?: string } }[] };
          const url = data.results?.[0]?.urls?.regular;
          if (url) return NextResponse.json({ url, source: 'unsplash' });
        }
      }

      const pexelsKey = process.env.PEXELS_API_KEY;
      if (pexelsKey) {
        const res = await fetch(
          `https://api.pexels.com/v1/search?query=${encodeURIComponent(cleanQuery)}&per_page=1&orientation=landscape`,
          { headers: { Authorization: pexelsKey } }
        );
        if (res.ok) {
          const data = (await res.json()) as { photos?: { src?: { large?: string } }[] };
          const url = data.photos?.[0]?.src?.large;
          if (url) return NextResponse.json({ url, source: 'pexels' });
        }
      }
    }

    // 2. Gemini second key (GEMINI_IMAGE_API_KEY) for real AI image generation
    const imageApiKey = process.env.GEMINI_IMAGE_API_KEY || process.env.GEMINI_API_KEY;
    if (imageApiKey) {
      const ai = new GoogleGenAI({ apiKey: imageApiKey });

      // 2a. Try native raster image models first (works automatically if key has raster quota)
      for (const imgModel of ['gemini-2.5-flash-image']) {
        try {
          const res = await ai.models.generateContent({
            model: imgModel,
            contents: `Create a high-craft ${style || 'modern editorial'} illustration for: ${cleanQuery}. Clean composition, no cluttered text.`,
            config: { abortSignal: AbortSignal.timeout(8000) },
          });
          const parts = res.candidates?.[0]?.content?.parts || [];
          const imgPart = parts.find((p) => p.inlineData?.data);
          if (imgPart?.inlineData?.data) {
            const mime = imgPart.inlineData.mimeType || 'image/png';
            return NextResponse.json({
              url: `data:${mime};base64,${imgPart.inlineData.data}`,
              source: 'ai-image',
            });
          }
        } catch {
          // Continue to next model / vector AI fallback on 429 or timeout
        }
      }

      // 2b. When user explicitly requests AI image generation in Studio (or raster quota is 429),
      // use gemini-3.5-flash-lite / gemini-3.1-flash-lite on GEMINI_IMAGE_API_KEY to draw custom SVG artwork!
      if (mode === 'ai') {
        for (const svgModel of ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite']) {
          try {
            const svgRes = await ai.models.generateContent({
              model: svgModel,
              contents: `Design a crisp, visually rich 800x600 SVG illustration for: "${cleanQuery}".
Style: ${style || 'modern flat geometric vector art'}.
Color palette: background ${theme.bgSecondary}, surface ${theme.surface}, primary accent ${theme.accentColor}, secondary accent ${theme.accentSecondary}, ink ${theme.titleColor}.
Rules:
- Output ONLY raw <svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">...</svg> with no markdown fences.
- Use gradients, layered geometric shapes, icons, curves, and clean composition depicting "${cleanQuery}".
- No <script> tags, no external URLs, and avoid long text overlays.`,
              config: { temperature: 0.6, abortSignal: AbortSignal.timeout(12000) },
            });
            const cleaned = sanitizeSvg(svgRes.text || '');
            if (cleaned) {
              return NextResponse.json({
                url: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(cleaned)}`,
                source: 'ai-vector',
              });
            }
          } catch {
            // Try fallback model
          }
        }
      }
    }

    return NextResponse.json({
      url: buildCuratedSvgDataUrl(cleanQuery, themeId),
      source: 'svg-illustration',
    });
  } catch {
    return NextResponse.json({
      url: buildCuratedSvgDataUrl('Presentation Visual'),
      source: 'svg-fallback',
    });
  }
}
