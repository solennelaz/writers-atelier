// Every inflected form of a list word, so "strode" counts as using "stride".
const IRREGULAR: Record<string, string[]> = {
  stride: ['strode', 'stridden'],
  creep: ['crept'],
  kneel: ['knelt'],
  weep: ['wept'],
  grind: ['grinding', 'grinds'], // not "ground": almost always the noun
  sneak: ['snuck'],
  see: ['saw', 'seen'],
};

const VOWELS = /[aeiou]/;

function inflect(w: string): string[] {
  const forms = [w, ...(IRREGULAR[w] ?? [])];
  if (/(s|x|z|ch|sh)$/.test(w)) forms.push(w + 'es');
  else if (/[^aeiou]y$/.test(w)) forms.push(w.slice(0, -1) + 'ies', w.slice(0, -1) + 'ied');
  else forms.push(w + 's');
  if (w.endsWith('e')) forms.push(w + 'd', w.slice(0, -1) + 'ing');
  else {
    forms.push(w + 'ed', w + 'ing', w + 'er', w + 'est');
    // Short consonant-vowel-consonant words double the last letter: sip → sipped, grin → grinning.
    if (/^[^aeiou]*[aeiou][^aeiouwxy]$/.test(w) && VOWELS.test(w)) {
      const d = w + w.at(-1);
      forms.push(d + 'ed', d + 'ing', d + 'er');
    }
  }
  if (/[^aeiou]y$/.test(w)) forms.push(w.slice(0, -1) + 'ier', w.slice(0, -1) + 'iest');
  return forms;
}

/** Lower-case forms to look for. For phrases ("wolf down", "purse one's lips") the head verb is enough. */
export function wordForms(word: string): string[] {
  const head = word.toLowerCase().split(' ')[0];
  return [...new Set(inflect(head))];
}

// Words that are mostly nouns in her writing (an eye, a cup, my watch): only verb forms count as use.
const VERB_FORMS_ONLY = new Set(['eye', 'cup', 'tap', 'watch', 'brush', 'march', 'study', 'trace', 'scan', 'flash', 'snap', 'bark', 'cradle', 'flush', 'pour', 'lean', 'stretch', 'grind', 'drip', 'buzz', 'hum', 'blaze', 'crisp']);

/**
 * Whether the word appears in her text in any form (whole words only).
 * Phrases must appear whole ("well up", "purse her lips"); noun-like words count only as verbs (eyed, cupping).
 */
export function usedIn(word: string, words: Set<string>, text = ''): boolean {
  const parts = word.toLowerCase().split(' ');
  if (parts.length > 1) {
    const rest = parts
      .slice(1)
      .map((p) => (p === "one's" ? "(?:my|your|his|her|our|their|one's)" : p))
      .join('\\s+');
    const re = new RegExp(`\\b(?:${wordForms(word).join('|')})\\s+(?:\\w+\\s+)?${rest}\\b`, 'i');
    return re.test(text.replace(/[’]/g, "'"));
  }
  const head = parts[0];
  const forms = VERB_FORMS_ONLY.has(head) ? wordForms(word).filter((f) => /(ed|ing|ied)$/.test(f) || (IRREGULAR[head] ?? []).includes(f)) : wordForms(word);
  return forms.some((f) => words.has(f));
}

export const tokenize = (text: string) => new Set(text.toLowerCase().replace(/[’']/g, "'").match(/[a-z]+/g) ?? []);
