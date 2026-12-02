import type { CategoryId, Classification, ExerciseType, Genre, ReviewMode } from '../types';

export const CATEGORIES: { id: CategoryId; label: string; blurb: string }[] = [
  { id: 'prepositions-verb-patterns', label: 'Prepositions & verb patterns', blurb: 'Which little word a verb or adjective takes, and what follows it.' },
  { id: 'collocations-idioms', label: 'Collocations & idioms', blurb: 'Words that habitually travel together; fixed expressions.' },
  { id: 'irregular-verbs-tense', label: 'Irregular verbs & tense', blurb: 'Past forms that refuse -ed, and keeping narrative time steady.' },
  { id: 'physical-action-verbs', label: 'Precise physical-action verbs', blurb: 'One exact verb instead of a general verb plus explanation.' },
  { id: 'emotional-language', label: 'Emotional language', blurb: 'How English names feelings: tempers lost, tears reduced to.' },
  { id: 'vocabulary-range', label: 'Vocabulary range', blurb: 'Words for sound, touch, smell and light, and one strong word instead of “very” + adjective.' },
  { id: 'articles-determiners', label: 'Articles & determiners', blurb: 'a / the / nothing — and uncountable nouns.' },
  { id: 'sentence-structure', label: 'Sentence structure & run-ons', blurb: 'Comma splices, clause control, where one sentence should end.' },
  { id: 'rhythm-emphasis', label: 'Rhythm & emphasis', blurb: 'Pacing, short sentences after long ones, where the stress lands.' },
  { id: 'metaphor-imagery', label: 'Metaphor & imagery', blurb: 'Keeping an image coherent, or mixing it on purpose.' },
  { id: 'dialogue-speech', label: 'Dialogue & natural speech', blurb: 'Punctuating speech; voice that sounds spoken.' },
  { id: 'deviation-vs-error', label: 'Literary deviation vs error', blurb: 'Fragments, refrains, puns: when breaking the rule is the point.' },
];

export const categoryLabel = (id: CategoryId) => CATEGORIES.find((c) => c.id === id)?.label ?? id;

export const CLASSIFICATIONS: { id: Classification; label: string; blurb: string }[] = [
  { id: 'error', label: 'Grammatical error', blurb: 'Objectively wrong in standard English.' },
  { id: 'non-idiomatic', label: 'Non-idiomatic', blurb: 'Grammatical, but not how English says it.' },
  { id: 'awkward', label: 'Awkward', blurb: 'Understandable, but the construction gets in the way.' },
  { id: 'stylistic', label: 'Stylistic choice', blurb: 'Both are valid; they differ in tone, rhythm or precision.' },
  { id: 'intentional', label: 'Intentional', blurb: 'A deliberate deviation that works. Keep it.' },
];

export const classificationLabel = (id: Classification) => CLASSIFICATIONS.find((c) => c.id === id)?.label ?? id;

export const EXERCISE_TYPE_LABELS: Record<ExerciseType, string> = {
  rewrite: 'Rewrite naturally',
  'fill-blank': 'Fill the gap',
  'collocation-choice': 'Best collocation',
  'irregular-verb': 'Irregular verb',
  'precise-verb': 'Sharpen the verb',
  'stylistic-choice': 'Stylistic choice',
  transfer: 'Make it yours',
  'error-vs-style': 'Error or style?',
  recall: 'Notebook recall',
};

export const GENRES: { id: Genre; label: string }[] = [
  { id: 'fiction', label: 'Fiction' },
  { id: 'poetry', label: 'Poetry' },
  { id: 'theatre', label: 'Theatre & spoken word' },
];

export const REVIEW_MODES: { id: ReviewMode; label: string; blurb: string }[] = [
  { id: 'language', label: 'Language only', blurb: 'Grammar, prepositions, collocations, idiomatic constructions.' },
  { id: 'prose-rhythm', label: 'Prose & rhythm', blurb: 'Clarity, sentence flow, emphasis, pacing.' },
  { id: 'literary-craft', label: 'Literary craft', blurb: 'Imagery, character, structure, emotional impact.' },
  { id: 'preserve-voice', label: 'Preserve my voice', blurb: 'Minimal changes only. Fix what is wrong; leave what is yours.' },
];
