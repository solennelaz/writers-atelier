import { splitText } from './driveSync';
import { buildPatternPrompt, parsePatterns, type FoundPattern } from './findPatterns';

// Shared by the Google Docs and Apple Notes cards: Claude reads several texts one
// after another and the checked patterns are gathered for the writer to review.

type SampleJson = { json(input: string, opts?: { signal?: AbortSignal; modelTier?: string; cache?: boolean }): Promise<unknown> };

export interface Source {
  id: string;
  title: string;
}

export const SAMPLE_ERRORS: Record<string, string> = {
  not_granted: 'Claude wasn’t allowed for this page. Allow Claude in the Atelier’s permissions, then try again.',
  rate_limited: 'Too many requests just now. Wait a minute and try again.',
  invalid_json: 'Claude’s answer couldn’t be read. Try again.',
};

/**
 * Reads each source (getText), asks Claude for patterns, skips ones already known.
 * `done(source)` runs after each source is fully read. Stops at the first error
 * and returns what was found so far with that error's code.
 */
export async function runPatterns<S extends Source>(opts: {
  sample: unknown;
  sources: S[];
  getText: (s: S) => Promise<string>;
  done: (s: S) => Promise<void> | void;
  known: Set<string>;
  nativeLanguage?: string;
  signal: AbortSignal;
  progress: (msg: string) => void;
}): Promise<{ found: FoundPattern[]; dropped: number; error?: { stage: 'read' | 'claude'; code?: string } }> {
  const found: FoundPattern[] = [];
  let dropped = 0;
  for (const [i, s] of opts.sources.entries()) {
    opts.progress(`Reading ${i + 1} of ${opts.sources.length}: ${s.title}`);
    let text: string;
    try {
      text = await opts.getText(s);
    } catch (e) {
      return { found, dropped, error: { stage: 'read', code: (e as { code?: string }).code } };
    }
    try {
      for (const part of splitText(text)) {
        const raw = await (opts.sample as SampleJson).json(buildPatternPrompt(part, opts.nativeLanguage), { signal: opts.signal, modelTier: 'default', cache: false });
        const r = parsePatterns(raw, part, s.title);
        dropped += r.dropped;
        for (const f of r.found) {
          if (opts.known.has(f.entry.original)) continue;
          opts.known.add(f.entry.original);
          found.push(f);
        }
      }
    } catch (e) {
      return { found, dropped, error: { stage: 'claude', code: (e as { code?: string }).code } };
    }
    await opts.done(s);
  }
  return { found, dropped };
}
