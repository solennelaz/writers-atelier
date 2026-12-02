import { z } from 'zod';
import { CATEGORIES, REVIEW_MODES } from '../content/categories';
import type { CategoryId, ReviewMode } from '../types';

// Optional AI analysis for the Writing Studio, behind one small interface.
// Nothing here runs unless a provider is available AND the writer has opted
// in. Running locally there is no provider: the Studio says so honestly.
// To add a provider (e.g. your own server calling an LLM API), implement
// AnalysisService and return it from createAnalysisService — see README.

export interface AnalysisSuggestion {
  original: string;
  revised: string;
  note: string;
  category?: CategoryId;
}

export type AnalysisStatus = 'unavailable' | 'needs-consent' | 'ready';

export interface AnalysisService {
  id: string;
  label: string;
  status: AnalysisStatus;
  /** Plain explanation shown to the writer. */
  message: string;
  analyze(text: string, mode: ReviewMode, signal?: AbortSignal): Promise<{ suggestions: AnalysisSuggestion[]; discarded: number }>;
}

const MODE_INSTRUCTIONS: Record<ReviewMode, string> = {
  language: 'Only grammar, prepositions, verb patterns, collocations, articles and idiom. No stylistic rewriting.',
  'prose-rhythm': 'Clarity, sentence flow, emphasis and pacing: run-ons, overloaded sentences, where a sentence should end.',
  'literary-craft': 'Imagery, character, structure and emotional impact. Suggest sparingly; explain the effect of each change.',
  'preserve-voice': 'Minimal changes only: fix what is objectively wrong or clearly non-idiomatic, and nothing else.',
};

export function buildAnalysisPrompt(text: string, mode: ReviewMode): string {
  const modeLabel = REVIEW_MODES.find((m) => m.id === mode)?.label ?? mode;
  return [
    'You are a precise English editor for a literary writer writing in English as a second language.',
    'Preserve the writer’s voice.',
    'Never "correct" an intentional fragment, refrain, rhyme, pun, metaphor or character voice merely for being unconventional.',
    'Distinguish objective errors from non-idiomatic phrasing and from purely stylistic alternatives, and say which in each note.',
    'Prefer the smallest change that fixes the problem. Do not rewrite whole passages.',
    `Review mode: ${modeLabel}. ${MODE_INSTRUCTIONS[mode]}`,
    '',
    'Return ONLY a JSON array (empty if nothing needs changing). Each item:',
    '{"original": "<exact passage copied character-for-character from the text>", "revised": "<replacement>", "note": "<one or two concise sentences: what kind of issue and why>", "category": "<one of: ' +
      CATEGORIES.map((c) => c.id).join(', ') +
      '>"}',
    'Keep "original" short (a phrase or one sentence) and EXACT, so it can be found in the text.',
    '',
    'TEXT:',
    '"""',
    text,
    '"""',
  ].join('\n');
}

const responseSchema = z.array(
  z.object({
    original: z.string().min(1),
    revised: z.string(),
    note: z.string().default(''),
    category: z.string().optional(),
  }),
);

/** Keep only well-formed suggestions whose original passage really occurs in the text. */
export function parseAnalysis(raw: unknown, text: string): { suggestions: AnalysisSuggestion[]; discarded: number } {
  const parsed = responseSchema.safeParse(raw);
  if (!parsed.success) throw new Error('The analysis came back in an unexpected format.');
  const valid = new Set<string>(CATEGORIES.map((c) => c.id));
  const suggestions = parsed.data
    .filter((s) => text.includes(s.original) && s.original !== s.revised)
    .map((s) => ({
      original: s.original,
      revised: s.revised,
      note: s.note,
      category: s.category && valid.has(s.category) ? (s.category as CategoryId) : undefined,
    }));
  return { suggestions, discarded: parsed.data.length - suggestions.length };
}

const unavailable = (message: string): AnalysisService => ({
  id: 'none',
  label: 'Not configured',
  status: 'unavailable',
  message,
  analyze: () => Promise.reject(new Error(message)),
});

type SampleFn = { json(input: string, opts?: { signal?: AbortSignal; modelTier?: string; cache?: boolean }): Promise<unknown> };

export function createAnalysisService(sample: unknown | null, consent: boolean): AnalysisService {
  if (!sample)
    return unavailable(
      'No analysis service is configured. Automatic feedback works only in the published artifact version of the atelier, or after a provider is added (see README). Until then, record suggestions by hand.',
    );
  const s = sample as SampleFn;
  return {
    id: 'claude-artifact',
    label: 'Claude (via the artifact)',
    status: consent ? 'ready' : 'needs-consent',
    message: consent
      ? 'When you press Analyse, this text is sent to Claude under your claude.ai account. Nothing is sent otherwise.'
      : 'Claude analysis is available here but switched off. Turn it on in Settings to allow sending a text to Claude when you press Analyse.',
    async analyze(text, mode, signal) {
      if (!consent) throw new Error('Analysis is switched off in Settings.');
      const raw = await s.json(buildAnalysisPrompt(text, mode), { signal, modelTier: 'default', cache: false });
      return parseAnalysis(raw, text);
    },
  };
}
