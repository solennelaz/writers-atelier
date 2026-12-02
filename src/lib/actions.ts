import type { AppState, Attempt, AutoCheck, Exercise, NotebookEntry, PracticeSession, Rating } from '../types';
import { newId } from './ids';
import { review } from './scheduler';

// Pure state transitions used by the UI (and covered by tests).

export function newSession(now = new Date()): PracticeSession {
  return { id: newId('ses'), startedAt: now.toISOString(), endedAt: null, attemptIds: [] };
}

export function startSession(state: AppState, session: PracticeSession): AppState {
  return { ...state, sessions: [...state.sessions, session] };
}

export function endSession(state: AppState, sessionId: string, now = new Date()): AppState {
  return {
    ...state,
    sessions: state.sessions
      .map((s) => (s.id === sessionId ? { ...s, endedAt: now.toISOString() } : s))
      // Drop sessions where nothing was answered: they are not practice.
      .filter((s) => s.id !== sessionId || s.attemptIds.length > 0),
  };
}

export interface AttemptInput {
  exercise: Exercise;
  sessionId: string;
  answer: string;
  autoCheck: AutoCheck;
  revealedWithoutAnswer: boolean;
  rating: Rating;
}

export function recordAttempt(state: AppState, input: AttemptInput, now = new Date()): AppState {
  const attempt: Attempt = {
    id: newId('att'),
    exerciseId: input.exercise.id,
    sessionId: input.sessionId,
    category: input.exercise.category,
    answer: input.answer,
    autoCheck: input.autoCheck,
    revealedWithoutAnswer: input.revealedWithoutAnswer,
    rating: input.rating,
    createdAt: now.toISOString(),
  };
  return {
    ...state,
    attempts: [...state.attempts, attempt],
    schedules: {
      ...state.schedules,
      [input.exercise.id]: review(state.schedules[input.exercise.id], input.exercise.id, input.rating, now),
    },
    sessions: state.sessions.map((s) => (s.id === input.sessionId ? { ...s, attemptIds: [...s.attemptIds, attempt.id] } : s)),
  };
}

export function upsertEntry(state: AppState, entry: NotebookEntry, now = new Date()): AppState {
  const exists = state.notebook.some((e) => e.id === entry.id);
  const stamped = { ...entry, updatedAt: now.toISOString() };
  return {
    ...state,
    notebook: exists ? state.notebook.map((e) => (e.id === entry.id ? stamped : e)) : [stamped, ...state.notebook],
  };
}

export function blankEntry(now = new Date()): NotebookEntry {
  return {
    id: newId('nb'),
    original: '',
    correction: '',
    alternatives: [],
    pattern: '',
    explanation: '',
    category: 'collocations-idioms',
    classification: 'non-idiomatic',
    provenance: { kind: 'user' },
    tags: [],
    archived: false,
    isSample: false,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };
}

/** A notebook entry built from an exercise (for "Save to notebook"). */
export function entryFromExercise(ex: Exercise, learnerAnswer: string, now = new Date()): NotebookEntry {
  return {
    ...blankEntry(now),
    original: ex.original,
    correction: ex.classification === 'intentional' ? null : ex.suggestedAnswer,
    alternatives: ex.acceptableAlternatives,
    pattern: ex.prompt,
    explanation: ex.explanation,
    category: ex.category,
    classification: ex.classification,
    provenance: { kind: 'user', work: 'Saved from practice' },
    learnerSentence: learnerAnswer.trim() || undefined,
    tags: ['from practice'],
  };
}
