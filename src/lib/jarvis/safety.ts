export type RiskTier = 'T0' | 'T1' | 'T2' | 'T3';

export interface RiskAssessment {
  tier: RiskTier;
  reason: string;
}

const DESTRUCTIVE_RE =
  /\b(delete all|clear all|wipe|erase all|remove all slides|remove all sheets|rebuild entire|overwrite all|replace entire|destroy|reset document)\b/i;

const READ_ONLY_RE =
  /^(what|how|why|when|where|explain|summarize|summary|check|audit|count|list|review)\b/i;

/**
 * Classifies an AI plan or user build instruction into an explicit safety risk tier.
 * T2 requires explicit confirmation before execution in conversational voice flows.
 */
export function classifyPlanRisk(text: string): RiskAssessment {
  const clean = text.trim();
  if (!clean) {
    return { tier: 'T0', reason: 'Empty instruction' };
  }
  if (DESTRUCTIVE_RE.test(clean)) {
    return {
      tier: 'T2',
      reason: 'This operation modifies or removes large sections of your document.',
    };
  }
  if (READ_ONLY_RE.test(clean) && !/\b(create|add|write|edit|update|build|make)\b/i.test(clean)) {
    return { tier: 'T0', reason: 'Read-only analysis or question' };
  }
  return { tier: 'T1', reason: 'Standard reversible document edit (undo supported)' };
}

export function isKillPhrase(text: string): boolean {
  const clean = text.trim().toLowerCase();
  return (
    clean === 'stop listening' ||
    clean === 'hey office stop' ||
    clean === 'hey office stop listening' ||
    clean === 'turn off mic' ||
    clean === 'mute mic' ||
    clean === 'mic off'
  );
}

export function parseVoiceConfirmation(text: string): 'confirm' | 'cancel' | 'other' {
  const clean = text.trim().toLowerCase().replace(/[.!?]+$/, '');
  if (
    /^(yes|yeah|yep|yup|confirm|confirmed|go ahead|build it|do it|proceed|ok|okay|sure|haan|ha|karo|banao|theek hai)$/.test(
      clean
    )
  ) {
    return 'confirm';
  }
  if (/^(no|nope|cancel|stop|abort|wait|nevermind|nahi|mat|ruko)$/.test(clean)) {
    return 'cancel';
  }
  return 'other';
}

export function parseMemoryIntent(
  text: string
): { action: 'remember' | 'forget' | null; item: string } {
  const trimmed = text.trim();
  const remMatch = trimmed.match(/^(?:please\s+)?remember(?:\s+that)?\s+(.+)$/i);
  if (remMatch) {
    return { action: 'remember', item: remMatch[1].trim() };
  }
  const forgetMatch = trimmed.match(/^(?:please\s+)?forget(?:\s+about)?\s+(.+)$/i);
  if (forgetMatch) {
    return { action: 'forget', item: forgetMatch[1].trim() };
  }
  return { action: null, item: '' };
}

function parseHexColor(hex: string): [number, number, number] | null {
  const cleaned = hex.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(cleaned)) {
    return [
      parseInt(cleaned[0] + cleaned[0], 16),
      parseInt(cleaned[1] + cleaned[1], 16),
      parseInt(cleaned[2] + cleaned[2], 16),
    ];
  }
  if (/^[0-9a-f]{6}$/i.test(cleaned)) {
    return [
      parseInt(cleaned.slice(0, 2), 16),
      parseInt(cleaned.slice(2, 4), 16),
      parseInt(cleaned.slice(4, 6), 16),
    ];
  }
  return null;
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const toLin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
}

/**
 * Computes WCAG 2.1 contrast ratio between two hex colors (e.g. '#111827' & '#FFFFFF').
 */
export function checkContrastRatio(fgHex: string, bgHex: string): number {
  const fg = parseHexColor(fgHex);
  const bg = parseHexColor(bgHex);
  if (!fg || !bg) return 7;
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}
