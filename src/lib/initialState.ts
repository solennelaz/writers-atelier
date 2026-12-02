import { CONTENT_RELEASES, CONTENT_VERSION, NOTEBOOK_SEED } from '../content/notebookSeed';
import type { AppState } from '../types';
import { DEFAULT_PREFERENCES } from './schema';

export function freshState(now = new Date()): AppState {
  return {
    schemaVersion: 1,
    notebook: NOTEBOOK_SEED.map((e) => ({ ...e, alternatives: [...e.alternatives], tags: [...e.tags] })),
    customExercises: [],
    schedules: {},
    attempts: [],
    sessions: [],
    projects: [],
    excerpts: [],
    preferences: { ...DEFAULT_PREFERENCES, focusGenres: [] },
    createdAt: now.toISOString(),
    contentVersion: CONTENT_VERSION,
  };
}

/**
 * Add sample entries from content releases this notebook hasn't received yet.
 * Entries the writer already has (or deleted after receiving them) are left alone.
 */
export function upgradeContent(state: AppState): AppState {
  const current = state.contentVersion ?? 1;
  if (current >= CONTENT_VERSION) return state;
  const have = new Set(state.notebook.map((e) => e.id));
  const newIds = new Set(CONTENT_RELEASES.filter((r) => r.version > current).flatMap((r) => r.ids));
  const added = NOTEBOOK_SEED.filter((e) => newIds.has(e.id) && !have.has(e.id));
  return { ...state, notebook: [...state.notebook, ...added], contentVersion: CONTENT_VERSION };
}

/** Re-add sample notebook entries the user has deleted (never overwrites edits). */
export function restoreSamples(state: AppState): AppState {
  const have = new Set(state.notebook.map((e) => e.id));
  const missing = NOTEBOOK_SEED.filter((e) => !have.has(e.id));
  return missing.length ? { ...state, notebook: [...state.notebook, ...missing] } : state;
}

/**
 * The Writing Studio is now a read-only library that reads texts on demand.
 * Pieces that earlier versions copied into the saved state (Notes / Google
 * Docs mirrors) are removed from it; their "done" status is kept.
 */
export function liftMirroredPieces(state: AppState): AppState {
  const mirrored = state.projects.filter((p) => p.driveFileId);
  if (!mirrored.length) return state;
  const pieceStatus = { ...(state.pieceStatus ?? {}) };
  for (const p of mirrored) if (p.status === 'done') pieceStatus[p.driveFileId!] = 'done';
  return { ...state, projects: state.projects.filter((p) => !p.driveFileId), pieceStatus };
}

/** Reset learning progress only; writing, notebook and excerpts are kept. */
export function resetProgress(state: AppState): AppState {
  return { ...state, schedules: {}, attempts: [], sessions: [] };
}
