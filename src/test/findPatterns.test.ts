import { describe, expect, it } from 'vitest';
import { buildPatternPrompt, parsePatterns } from '../lib/findPatterns';

const text = 'It depends of the weather. She entered in the hall, quiet as a moth. Again, again, again.';

describe('bring your writing', () => {
  it('names the first language in the prompt', () => {
    expect(buildPatternPrompt(text, 'German')).toContain('whose first language is German');
    expect(buildPatternPrompt(text, 'Other')).toContain('as a second language');
  });

  it('keeps checked items and drops what fails the checks', () => {
    const raw = {
      items: [
        { original: 'depends of', correction: 'depends on', pattern: 'depend ON', explanation: 'x', category: 'prepositions-verb-patterns', classification: 'error',
          exercise: { type: 'fill-blank', prompt: 'Fill in.', original: 'It all depends ___ you.', answer: 'on' } },
        { original: 'Again, again, again.', correction: null, pattern: 'refrain', explanation: 'keep', category: 'rhythm-emphasis', classification: 'intentional' },
        { original: 'not in the text', correction: 'x', pattern: 'p', explanation: '', category: 'collocations-idioms', classification: 'error' },
        { original: 'entered in', correction: 'entered', pattern: 'enter (no in)', explanation: '', category: 'nonsense', classification: 'error' },
        { original: 'entered in the hall', correction: 'entered the hall', pattern: 'enter + object', explanation: '', category: 'prepositions-verb-patterns', classification: 'error',
          exercise: { type: 'fill-blank', prompt: 'Fill in.', original: 'No gap here.', answer: 'x' } },
      ],
    };
    const { found, dropped } = parsePatterns(raw, text, 'My poem');
    expect(found.map((f) => f.entry.original)).toEqual(['depends of', 'Again, again, again.', 'entered in the hall']);
    expect(dropped).toBe(2);
    expect(found[0].exercise?.sourceEntryId).toBe(found[0].entry.id);
    expect(found[0].entry.provenance).toEqual({ kind: 'user', work: 'My poem' });
    expect(found[1].exercise).toBeNull();
    expect(found[2].exercise).toBeNull();
  });

  it('rejects a reply without items', () => {
    expect(() => parsePatterns({ nope: 1 }, text, 'x')).toThrow();
  });
});
