import { WORD_LISTS, type WordList } from '../content/wordLists';
import type { Exercise } from '../types';

const slug = (s: string) => s.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');

export const wordCardId = (listId: string, word: string) => `ex-w-${listId}-${slug(word)}`;
export const isWordCard = (id: string) => id.startsWith('ex-w-');

/**
 * One choice card per word: the meaning is shown, the writer picks the word.
 * Distractors come from the same list, spread out so near-synonyms rarely sit together.
 */
export function cardsForList(list: WordList): Exercise[] {
  const n = list.words.length;
  return list.words.map((w, i) => {
    const others = [Math.floor(n / 4), Math.floor(n / 2), Math.floor((3 * n) / 4)].map((k) => list.words[(i + Math.max(1, k)) % n].word);
    const options = [...new Set([w.word, ...others])].sort((a, b) => a.localeCompare(b)).map((text) => ({ text }));
    return {
      id: wordCardId(list.id, w.word),
      type: 'collocation-choice',
      prompt: `${list.title}: which word means this?`,
      original: w.sense,
      suggestedAnswer: w.word,
      acceptableAlternatives: [],
      options,
      correctOptions: [w.word],
      explanation: `${w.word}: ${w.sense}. “${w.example}”`,
      category: list.category,
      difficulty: 1,
      sourceEntryId: null,
      classification: 'stylistic',
      genres: ['fiction', 'poetry', 'theatre'],
      isSample: false,
    } satisfies Exercise;
  });
}

export const WORD_CARDS: Exercise[] = WORD_LISTS.flatMap(cardsForList);
