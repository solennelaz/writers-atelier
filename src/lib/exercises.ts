import { EXERCISE_SEED } from '../content/exercisesSeed';
import type { AppState, Exercise, NotebookEntry } from '../types';
import { WORD_CARDS } from './wordCards';

/**
 * A notebook entry with no dedicated exercise becomes a "recall" card, so
 * anything the writer adds to the notebook is automatically practised.
 */
export function recallExercise(entry: NotebookEntry): Exercise {
  const hasFix = entry.correction !== null && entry.correction.trim() !== '';
  return {
    id: `recall-${entry.id}`,
    type: 'recall',
    prompt: hasFix
      ? 'Recall the natural construction. Write your version, then reveal.'
      : 'This was kept on purpose. Say why it works (or what you might change), then reveal.',
    original: entry.original,
    suggestedAnswer: hasFix ? entry.correction! : entry.alternatives[0] ?? entry.original,
    acceptableAlternatives: hasFix ? entry.alternatives : entry.alternatives.slice(1),
    explanation: [entry.pattern, entry.explanation].filter(Boolean).join(' — '),
    category: entry.category,
    difficulty: 2,
    sourceEntryId: entry.id,
    classification: entry.classification,
    genres: ['fiction', 'poetry', 'theatre'],
    isSample: entry.isSample,
  };
}

/** Every practisable exercise: seeded + custom + recall cards + word-list cards; archived entries excluded. */
export function allExercises(state: Pick<AppState, 'notebook' | 'customExercises'>): Exercise[] {
  const archived = new Set(state.notebook.filter((e) => e.archived).map((e) => e.id));
  const base = [...EXERCISE_SEED, ...state.customExercises].filter(
    (x) => !x.sourceEntryId || !archived.has(x.sourceEntryId),
  );
  const linked = new Set(base.map((x) => x.sourceEntryId).filter(Boolean));
  const recalls = state.notebook.filter((e) => !e.archived && !linked.has(e.id)).map(recallExercise);
  return [...base, ...recalls, ...WORD_CARDS];
}

export function exercisesForEntry(entryId: string, exercises: Exercise[]): Exercise[] {
  return exercises.filter((x) => x.sourceEntryId === entryId);
}
