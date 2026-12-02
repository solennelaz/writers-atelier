// Core domain types for The Writer's Atelier.
// Runtime validation for persisted / imported data lives in lib/schema.ts.

export type CategoryId =
  | 'prepositions-verb-patterns'
  | 'collocations-idioms'
  | 'irregular-verbs-tense'
  | 'physical-action-verbs'
  | 'emotional-language'
  | 'vocabulary-range'
  | 'articles-determiners'
  | 'sentence-structure'
  | 'rhythm-emphasis'
  | 'metaphor-imagery'
  | 'dialogue-speech'
  | 'deviation-vs-error';

/**
 * How a wording should be treated. Only `error` is objectively wrong;
 * the others describe degrees of idiom, precision and intent.
 */
export type Classification = 'error' | 'non-idiomatic' | 'awkward' | 'stylistic' | 'intentional';

export type Genre = 'fiction' | 'poetry' | 'theatre';

/** Where an example comes from. Never claim `verified-work` for unverified material. */
export type Provenance =
  | { kind: 'verified-work'; work: string }
  | { kind: 'illustrative'; note?: string }
  /** Same pattern as the writer's difficulties, but not taken from her writing. */
  | { kind: 'pattern'; note?: string }
  | { kind: 'user'; work?: string };

export interface NotebookEntry {
  id: string;
  original: string;
  /** null when no correction is needed (intentional, effective writing). */
  correction: string | null;
  alternatives: string[];
  pattern: string;
  explanation: string;
  category: CategoryId;
  classification: Classification;
  /** Finer nuance, e.g. "run-on sentence" or "punctuation error with intentional voice". */
  classificationNote?: string;
  provenance: Provenance;
  tags: string[];
  /** The learner's own new sentence using the construction. */
  learnerSentence?: string;
  archived: boolean;
  isSample: boolean;
  createdAt: string;
  updatedAt: string;
}

export type ExerciseType =
  | 'rewrite'
  | 'fill-blank'
  | 'collocation-choice'
  | 'irregular-verb'
  | 'precise-verb'
  | 'stylistic-choice'
  | 'transfer'
  | 'error-vs-style'
  | 'recall';

export interface ExerciseOption {
  text: string;
  /** For stylistic choices: what this option does to tone, rhythm, imagery. */
  effect?: string;
}

export interface Exercise {
  id: string;
  type: ExerciseType;
  prompt: string;
  /** The sentence to work on. For fill-blanks, contains "___". */
  original: string;
  suggestedAnswer: string;
  acceptableAlternatives: string[];
  explanation: string;
  category: CategoryId;
  difficulty: 1 | 2 | 3;
  sourceEntryId: string | null;
  classification: Classification;
  options?: ExerciseOption[];
  /** Option texts that count as correct for choice exercises. Empty for stylistic choices. */
  correctOptions?: string[];
  genres: Genre[];
  isSample: boolean;
}

export type Rating = 'again' | 'hard' | 'good' | 'easy';

export interface ReviewSchedule {
  itemId: string;
  /** Days until next review after the last rating (0 = same day). */
  intervalDays: number;
  ease: number;
  reps: number;
  lapses: number;
  dueAt: string;
  lastReviewedAt: string | null;
  history: { at: string; rating: Rating; intervalDays: number }[];
}

export type AutoCheck = 'match' | 'no-match' | 'not-applicable';

export interface Attempt {
  id: string;
  exerciseId: string;
  sessionId: string;
  category: CategoryId;
  answer: string;
  /** Closed exercises (blanks, single choice) can be checked; open ones never are. */
  autoCheck: AutoCheck;
  revealedWithoutAnswer: boolean;
  rating: Rating;
  createdAt: string;
}

export interface PracticeSession {
  id: string;
  startedAt: string;
  endedAt: string | null;
  attemptIds: string[];
}

export type ReviewMode = 'language' | 'prose-rhythm' | 'literary-craft' | 'preserve-voice';

export interface Suggestion {
  id: string;
  mode: ReviewMode;
  original: string;
  revised: string;
  note: string;
  category?: CategoryId;
  source: 'manual' | 'ai';
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: string;
}

export interface WritingVersion {
  id: string;
  text: string;
  label: string;
  reason: 'manual-save' | 'before-accept' | 'before-restore' | 'created';
  createdAt: string;
}

export interface WritingProject {
  id: string;
  title: string;
  genre: Genre | 'other';
  tags: string[];
  text: string;
  versions: WritingVersion[];
  suggestions: Suggestion[];
  archived: boolean;
  createdAt: string;
  updatedAt: string;
  /** Set when the piece mirrors a Google Doc from the writing or notes folder. */
  driveFileId?: string;
  driveModifiedTime?: string;
  driveKind?: 'writing' | 'note';
  /** Set by the writer. Missing = draft. Never changed by the sync. */
  status?: 'draft' | 'done';
}

export interface Imitation {
  id: string;
  text: string;
  createdAt: string;
}

export interface Excerpt {
  id: string;
  text: string;
  source: string;
  isOwnWriting: boolean;
  construction: string;
  structureNote: string;
  imitations: Imitation[];
  createdAt: string;
  updatedAt: string;
  /** 'inbox' = captured from a highlight, not studied yet. Missing = studied. */
  status?: 'inbox' | 'studied';
  url?: string;
  /** Reading-diet day and theme, when the highlight came from a diet piece. */
  dietDay?: number;
  theme?: string;
  /** Your own note typed on the highlight. */
  highlightNote?: string;
}

export interface UserPreferences {
  theme: 'light' | 'dark' | 'system';
  dailyGoal: number;
  newPerDay: number;
  focusGenres: Genre[];
  aiConsent: boolean;
  /** The writer's first language, used when Claude looks for interference patterns. */
  nativeLanguage?: string;
  /** Shows "Light my widget" after practice (the iPhone streak widget is set up). */
  streakWidget?: boolean;
  /** Google Docs folder the Atelier reads drafts from (friends edition, via the viewer's Google Drive connector). */
  driveFolder?: { id: string; checkedAt?: string };
  /** Docs already read or skipped, keyed by Drive file id, with the version (modifiedTime) that was read. */
  driveSeen?: Record<string, string>;
}

export interface AppState {
  schemaVersion: 1;
  notebook: NotebookEntry[];
  /** Exercises the user created; seeded exercises live in src/content. */
  customExercises: Exercise[];
  schedules: Record<string, ReviewSchedule>;
  attempts: Attempt[];
  sessions: PracticeSession[];
  projects: WritingProject[];
  excerpts: Excerpt[];
  preferences: UserPreferences;
  createdAt: string;
  /** Which release of the sample content this notebook has received. Missing = release 1. */
  contentVersion?: number;
  /** Writing Studio pieces the writer marked as done, keyed by Drive file / note id. */
  pieceStatus?: Record<string, 'done'>;
}

export interface CategoryProgress {
  category: CategoryId;
  attempts: number;
  again: number;
  hard: number;
  good: number;
  easy: number;
  mastered: number;
  items: number;
}

export interface ProgressSummary {
  totalAttempts: number;
  sessions: number;
  activeDays: number;
  streak: number;
  dueNow: number;
  mastered: number;
  learning: number;
  unseen: number;
  byCategory: CategoryProgress[];
  daily: { date: string; again: number; hard: number; good: number; easy: number }[];
  difficulties: { exerciseId: string; struggles: number; attempts: number }[];
}
