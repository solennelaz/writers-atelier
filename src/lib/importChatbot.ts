import { z } from 'zod';
import type { CategoryId, NotebookEntry } from '../types';
import { newId } from './ids';
import { notebookEntrySchema } from './schema';

// "Import from a chatbot": the writer asks the chatbot that has been correcting
// their English to list their patterns (CHATBOT_PROMPT), then pastes the answer
// here. Parsing is local, nothing is sent anywhere. A sentence the chatbot marks
// as really the writer's becomes their own entry; anything else is labelled as
// an example (pattern practice), never as their writing.

/** Approved copy (kit/copy.md). Keep the two in sync. */
export const CHATBOT_PROMPT = `I've often asked you to correct or improve my English writing. Please look back over everything you can see of that: this conversation, our past conversations if you have access to them, and anything you remember about my writing.

List the recurring patterns in my mistakes and weak spots. A pattern is a habit, not a single typo, for example a preposition I keep getting wrong, a word I overuse, or a structure that comes from my first language.

For each pattern, give:
- pattern: a short name (e.g. "interested in, not interested by")
- category: one of prepositions, collocations, vocabulary, verbs-tense, articles, sentence-structure, dialogue, rhythm, other
- explanation: one or two plain sentences on the rule
- wrong: a sentence showing the mistake. Quote my real sentence only if you can actually see it; otherwise write a new example.
- quoted: true if the sentence is really mine, false if you wrote it
- right: the corrected sentence
- seen: roughly how often you've seen it (once / a few times / often)

Include as many as you can find, most frequent first. Leave out one-off typos and anything that was a deliberate style choice.

Give the answer as one JSON array inside a single code block, with no other text, so I can paste it into my practice app.`;

export const CHATBOTS = ['ChatGPT', 'Claude', 'Gemini', 'Another chatbot'] as const;

const CATEGORY_MAP: Record<string, CategoryId> = {
  prepositions: 'prepositions-verb-patterns',
  collocations: 'collocations-idioms',
  vocabulary: 'vocabulary-range',
  'verbs-tense': 'irregular-verbs-tense',
  articles: 'articles-determiners',
  'sentence-structure': 'sentence-structure',
  dialogue: 'dialogue-speech',
  rhythm: 'rhythm-emphasis',
  other: 'collocations-idioms',
};

const truthy = z.union([z.boolean(), z.string().transform((s) => /^(true|yes)$/i.test(s.trim()))]);
// Limits keep a huge or hostile paste from freezing the page or bloating storage.
export const MAX_PASTE_CHARS = 300_000;
const MAX_ITEMS = 400;
const itemSchema = z.object({
  pattern: z.string().trim().min(1).max(300),
  category: z.string().max(60).default('other'),
  explanation: z.string().max(2000).default(''),
  wrong: z.string().trim().min(1).max(1000),
  right: z.string().trim().min(1).max(1000),
  quoted: truthy.default(false),
  seen: z.string().max(60).optional(),
});

export interface ImportedPattern {
  entry: NotebookEntry;
  quoted: boolean;
  seen?: string;
}

/** Pull the JSON array out of whatever was pasted: a fenced code block, bare JSON, or JSON inside chat text. */
export function extractJson(pasted: string): unknown {
  if (pasted.length > MAX_PASTE_CHARS) throw new Error('This is too long to be the chatbot’s list. Paste only the code block it gave you.');
  const fenced = pasted.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = (fenced ? fenced[1] : pasted).trim();
  const tryParse = (s: string) => {
    try {
      return JSON.parse(s.replace(/[“”]/g, '"'));
    } catch {
      return undefined;
    }
  };
  const direct = tryParse(body);
  if (direct !== undefined) return direct;
  const start = body.indexOf('['), end = body.lastIndexOf(']');
  if (start >= 0 && end > start) {
    const inner = tryParse(body.slice(start, end + 1));
    if (inner !== undefined) return inner;
  }
  throw new Error('This doesn’t look like the chatbot’s list. Copy the whole code block it gave you, then paste it here.');
}

export function parseImport(pasted: string, chatbot: string, now = new Date()): { found: ImportedPattern[]; dropped: number } {
  const raw = extractJson(pasted);
  const list = Array.isArray(raw) ? raw : Array.isArray((raw as { patterns?: unknown })?.patterns) ? (raw as { patterns: unknown[] }).patterns : null;
  if (!list) throw new Error('The answer came back in an unexpected shape. Ask the chatbot to give it as one JSON array, then paste it again.');
  if (list.length > MAX_ITEMS) list.length = MAX_ITEMS;
  const at = now.toISOString();
  const seenText = new Set<string>();
  const found: ImportedPattern[] = [];
  for (const r of list) {
    const p = itemSchema.safeParse(r);
    if (!p.success) continue;
    const it = p.data;
    if (it.wrong === it.right || seenText.has(it.wrong)) continue;
    seenText.add(it.wrong);
    const category = CATEGORY_MAP[it.category.trim().toLowerCase()] ?? 'collocations-idioms';
    const entry = notebookEntrySchema.safeParse({
      id: newId('nb'),
      original: it.wrong,
      correction: it.right,
      alternatives: [],
      pattern: it.pattern,
      explanation: it.explanation,
      category,
      classification: 'error',
      provenance: it.quoted ? { kind: 'user', work: `Your writing, via ${chatbot}` } : { kind: 'pattern', note: `Example written by ${chatbot}` },
      tags: ['imported', chatbot],
      archived: false,
      isSample: false,
      createdAt: at,
      updatedAt: at,
    });
    if (!entry.success) continue;
    found.push({ entry: entry.data as NotebookEntry, quoted: it.quoted, seen: it.seen });
  }
  return { found, dropped: list.length - found.length };
}
