import { describe, expect, it } from 'vitest';
import { WORD_LISTS } from '../content/wordLists';
import { buildDailyQueue } from '../lib/queue';
import { exerciseSchema } from '../lib/schema';
import { WORD_CARDS, isWordCard } from '../lib/wordCards';
import { blankWord } from '../pages/WordLists';

describe('word lists', () => {
  it('every line has a word, a sense and an example', () => {
    for (const l of WORD_LISTS) for (const w of l.words) expect(w.word && w.sense && w.example, `${l.id}: ${w.word}`).toBeTruthy();
  });

  it('cards are valid, unique and offer the right word among the options', () => {
    expect(new Set(WORD_CARDS.map((c) => c.id)).size).toBe(WORD_CARDS.length);
    for (const c of WORD_CARDS) {
      expect(exerciseSchema.safeParse(c).success, c.id).toBe(true);
      expect(c.options!.map((o) => o.text)).toContain(c.suggestedAnswer);
      expect(c.options!.length, c.id).toBeGreaterThanOrEqual(3);
    }
  });

  it('never introduces word cards as new items in Today', () => {
    const q = buildDailyQueue(WORD_CARDS, {}, { newPerDay: 50, focusGenres: [] }, new Date());
    expect(q.fresh.filter((x) => isWordCard(x.id))).toEqual([]);
  });

  it('blanks irregular forms in examples', () => {
    expect(blankWord('The director strode onto the stage.', 'stride')).toBe('The director ___ onto the stage.');
    expect(blankWord('She knelt at his feet.', 'kneel')).toBe('She ___ at his feet.');
  });
});

describe('word forms', () => {
  it('finds regular, doubled and irregular forms', async () => {
    const { usedIn, tokenize } = await import('../lib/wordForms');
    const t = tokenize('She sipped, grinned, strode out; the floor creaked and her stubbly jaw. They hurried.');
    for (const w of ['sip', 'grin', 'stride', 'creak', 'stubbly', 'hurry']) expect(usedIn(w, t), w).toBe(true);
    for (const w of ['sashay', 'glint', 'kneel']) expect(usedIn(w, t), w).toBe(false);
  });

  it('needs whole phrases, and verb use for noun-like words', async () => {
    const { usedIn, tokenize } = await import('../lib/wordForms');
    const text = 'I did well. Her eyes and a cup. My eyes welled up. She pursed her lips.';
    const t = tokenize(text);
    expect(usedIn('well up', t, text)).toBe(true);
    expect(usedIn('choke up', t, text)).toBe(false);
    expect(usedIn("purse one's lips", t, text)).toBe(true);
    expect(usedIn('eye', t, text)).toBe(false);
    expect(usedIn('cup', t, text)).toBe(false);
    expect(usedIn('eye', tokenize('She eyed him'), 'She eyed him')).toBe(true);
  });
});
