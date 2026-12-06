export interface GrammarIssue {
  id: string;
  original: string;
  replacement: string;
  reason: string;
  category: 'grammar' | 'spelling' | 'punctuation' | 'clarity';
}

export const AUTOCORRECT_MAP: Record<string, string> = {
  teh: 'the',
  hte: 'the',
  adn: 'and',
  nad: 'and',
  taht: 'that',
  tath: 'that',
  waht: 'what',
  wich: 'which',
  whihc: 'which',
  wihch: 'which',
  recieve: 'receive',
  acheive: 'achieve',
  beleive: 'believe',
  seperate: 'separate',
  definately: 'definitely',
  definitly: 'definitely',
  occured: 'occurred',
  untill: 'until',
  thier: 'their',
  freind: 'friend',
  becuase: 'because',
  beacuse: 'because',
  bussiness: 'business',
  calender: 'calendar',
  commitee: 'committee',
  enviroment: 'environment',
  goverment: 'government',
  grammer: 'grammar',
  knowlege: 'knowledge',
  neccessary: 'necessary',
  occassion: 'occasion',
  publically: 'publicly',
  recomend: 'recommend',
  refered: 'referred',
  sucess: 'success',
  tommorow: 'tomorrow',
  tomorow: 'tomorrow',
  truely: 'truly',
  writen: 'written',
  artical: 'article',
  docuemnt: 'document',
  presntation: 'presentation',
  spredsheet: 'spreadsheet',
  alot: 'a lot',
  dont: "don't",
  wont: "won't",
  cant: "can't",
  didnt: "didn't",
  doesnt: "doesn't",
  isnt: "isn't",
  arent: "aren't",
  wasnt: "wasn't",
  werent: "weren't",
  havent: "haven't",
  hasnt: "hasn't",
  hadnt: "hadn't",
  shouldnt: "shouldn't",
  couldnt: "couldn't",
  wouldnt: "wouldn't",
  youre: "you're",
  theyre: "they're",
  weve: "we've",
  im: "I'm",
  ive: "I've",
  ill: "I'll",
  iam: 'I am',
};

function preserveWordCase(source: string, target: string): string {
  if (!source) return target;
  if (target.startsWith("I'") || target.startsWith('I ')) return target;
  if (source === source.toUpperCase() && source.length > 1) {
    return target.toUpperCase();
  }
  if (source[0] === source[0].toUpperCase()) {
    return target[0].toUpperCase() + target.slice(1);
  }
  return target;
}

export interface AutoCorrectMatch {
  wrong: string;
  corrected: string;
}

/**
 * Checks the trailing word immediately before the caret when Space/Enter is typed.
 */
export function findAutoCorrectReplacement(textBeforeCursor: string): AutoCorrectMatch | null {
  const match = /(?:^|[\s([{"'])([A-Za-z]{2,24})$/.exec(textBeforeCursor);
  if (!match) return null;
  const wrong = match[1];
  const mapped = AUTOCORRECT_MAP[wrong.toLowerCase()];
  if (!mapped) return null;
  const corrected = preserveWordCase(wrong, mapped);
  if (corrected === wrong) return null;
  return { wrong, corrected };
}

const AN_EXCEPTIONS = new Set([
  'uni',
  'use',
  'user',
  'users',
  'unit',
  'units',
  'union',
  'unique',
  'united',
  'uniform',
  'universe',
  'university',
  'one',
  'once',
  'europe',
  'european',
  'ukulele',
  'utensil',
  'utility',
]);

/**
 * Instant local grammar, repetition, capitalization, and typo checks.
 */
export function findLocalGrammarIssues(text: string): GrammarIssue[] {
  const issues: GrammarIssue[] = [];
  const seen = new Set<string>();

  const pushIssue = (issue: Omit<GrammarIssue, 'id'>) => {
    const key = `${issue.original}=>${issue.replacement}`;
    if (!issue.original || issue.original === issue.replacement || seen.has(key)) return;
    seen.add(key);
    issues.push({
      ...issue,
      id: `loc_${issues.length + 1}_${issue.original.slice(0, 12)}`,
    });
  };

  // 1. Repeated consecutive word ("is is", "the the")
  const repeatRe = /\b([A-Za-z]{1,20})\s+\1\b/gi;
  let m: RegExpExecArray | null;
  while ((m = repeatRe.exec(text)) !== null) {
    pushIssue({
      original: m[0],
      replacement: m[1],
      reason: `Remove duplicate word "${m[1]}"`,
      category: 'grammar',
    });
  }

  // 2. Common typos & missing apostrophes from dictionary
  const wordRe = /\b([A-Za-z]{2,24})\b/g;
  while ((m = wordRe.exec(text)) !== null) {
    const word = m[1];
    const mapped = AUTOCORRECT_MAP[word.toLowerCase()];
    if (mapped) {
      const corrected = preserveWordCase(word, mapped);
      pushIssue({
        original: word,
        replacement: corrected,
        reason: mapped.includes("'")
          ? `Add missing apostrophe: "${corrected}"`
          : `Fix spelling typo -> "${corrected}"`,
        category: mapped.includes("'") ? 'punctuation' : 'spelling',
      });
    }
  }

  // 3. "a" before clear vowel-sound word
  const aVowelRe = /\b(a|A)\s+([aeiou][a-z]{2,})\b/g;
  while ((m = aVowelRe.exec(text)) !== null) {
    const noun = m[2].toLowerCase();
    if (!AN_EXCEPTIONS.has(noun) && !noun.startsWith('uni') && !noun.startsWith('use')) {
      const article = m[1] === 'A' ? 'An' : 'an';
      pushIssue({
        original: m[0],
        replacement: `${article} ${m[2]}`,
        reason: 'Use "an" before a vowel sound',
        category: 'grammar',
      });
    }
  }

  // 4. Standalone lowercase pronoun "i"
  const lowerIRe = /(?:^|\s)(i)(?=\s|[.,!?;'])/g;
  while ((m = lowerIRe.exec(text)) !== null) {
    const full = m[0];
    const replacement = full.replace('i', 'I');
    pushIssue({
      original: full,
      replacement,
      reason: 'Capitalize the personal pronoun "I"',
      category: 'grammar',
    });
  }

  // 5. Lowercase sentence start after punctuation
  const capRe = /([.!?]\s+)([a-z][a-z]{1,20})\b/g;
  while ((m = capRe.exec(text)) !== null) {
    const cap = m[2][0].toUpperCase() + m[2].slice(1);
    pushIssue({
      original: `${m[1]}${m[2]}`,
      replacement: `${m[1]}${cap}`,
      reason: 'Capitalize the first word of the sentence',
      category: 'punctuation',
    });
  }

  return issues;
}
