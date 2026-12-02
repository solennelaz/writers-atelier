import { z } from 'zod';
import { CATEGORIES } from '../content/categories';
import type { AppState, CategoryId } from '../types';

// Runtime validation for anything that crosses a trust boundary:
// stored state on load, and imported JSON files.

const iso = z.string().refine((s) => !Number.isNaN(Date.parse(s)), 'invalid date');
const category = z.enum(CATEGORIES.map((c) => c.id) as [CategoryId, ...CategoryId[]]);
const classification = z.enum(['error', 'non-idiomatic', 'awkward', 'stylistic', 'intentional']);
const genre = z.enum(['fiction', 'poetry', 'theatre']);
const rating = z.enum(['again', 'hard', 'good', 'easy']);

const provenance = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('verified-work'), work: z.string() }),
  z.object({ kind: z.literal('illustrative'), note: z.string().optional() }),
  z.object({ kind: z.literal('pattern'), note: z.string().optional() }),
  z.object({ kind: z.literal('user'), work: z.string().optional() }),
]);

export const notebookEntrySchema = z.object({
  id: z.string().min(1),
  original: z.string(),
  correction: z.string().nullable(),
  alternatives: z.array(z.string()),
  pattern: z.string(),
  explanation: z.string(),
  category,
  classification,
  classificationNote: z.string().optional(),
  provenance,
  tags: z.array(z.string()),
  learnerSentence: z.string().optional(),
  archived: z.boolean(),
  isSample: z.boolean(),
  createdAt: iso,
  updatedAt: iso,
});

export const exerciseSchema = z.object({
  id: z.string().min(1),
  type: z.enum(['rewrite', 'fill-blank', 'collocation-choice', 'irregular-verb', 'precise-verb', 'stylistic-choice', 'transfer', 'error-vs-style', 'recall']),
  prompt: z.string(),
  original: z.string(),
  suggestedAnswer: z.string(),
  acceptableAlternatives: z.array(z.string()),
  explanation: z.string(),
  category,
  difficulty: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  sourceEntryId: z.string().nullable(),
  classification,
  options: z.array(z.object({ text: z.string(), effect: z.string().optional() })).optional(),
  correctOptions: z.array(z.string()).optional(),
  genres: z.array(genre),
  isSample: z.boolean(),
});

export const scheduleSchema = z.object({
  itemId: z.string(),
  intervalDays: z.number().min(0),
  ease: z.number().positive(),
  reps: z.number().int().min(0),
  lapses: z.number().int().min(0),
  dueAt: iso,
  lastReviewedAt: iso.nullable(),
  history: z.array(z.object({ at: iso, rating, intervalDays: z.number().min(0) })),
});

export const attemptSchema = z.object({
  id: z.string(),
  exerciseId: z.string(),
  sessionId: z.string(),
  category,
  answer: z.string(),
  autoCheck: z.enum(['match', 'no-match', 'not-applicable']),
  revealedWithoutAnswer: z.boolean(),
  rating,
  createdAt: iso,
});

export const sessionSchema = z.object({
  id: z.string(),
  startedAt: iso,
  endedAt: iso.nullable(),
  attemptIds: z.array(z.string()),
});

const reviewMode = z.enum(['language', 'prose-rhythm', 'literary-craft', 'preserve-voice']);

export const projectSchema = z.object({
  id: z.string(),
  title: z.string(),
  genre: z.enum(['fiction', 'poetry', 'theatre', 'other']),
  tags: z.array(z.string()),
  text: z.string(),
  versions: z.array(
    z.object({
      id: z.string(),
      text: z.string(),
      label: z.string(),
      reason: z.enum(['manual-save', 'before-accept', 'before-restore', 'created']),
      createdAt: iso,
    }),
  ),
  suggestions: z.array(
    z.object({
      id: z.string(),
      mode: reviewMode,
      original: z.string(),
      revised: z.string(),
      note: z.string(),
      category: category.optional(),
      source: z.enum(['manual', 'ai']),
      status: z.enum(['pending', 'accepted', 'rejected']),
      createdAt: iso,
    }),
  ),
  archived: z.boolean(),
  createdAt: iso,
  updatedAt: iso,
  driveFileId: z.string().optional(),
  driveModifiedTime: z.string().optional(),
  driveKind: z.enum(['writing', 'note']).optional(),
  status: z.enum(['draft', 'done']).optional(),
});

export const excerptSchema = z.object({
  id: z.string(),
  text: z.string(),
  source: z.string(),
  isOwnWriting: z.boolean(),
  construction: z.string(),
  structureNote: z.string(),
  imitations: z.array(z.object({ id: z.string(), text: z.string(), createdAt: iso })),
  createdAt: iso,
  updatedAt: iso,
  status: z.enum(['inbox', 'studied']).optional(),
  url: z.string().optional(),
  dietDay: z.number().int().optional(),
  theme: z.string().optional(),
  highlightNote: z.string().optional(),
});

export const preferencesSchema = z.object({
  theme: z.enum(['light', 'dark', 'system']),
  dailyGoal: z.number().int().min(1).max(200),
  newPerDay: z.number().int().min(0).max(100),
  focusGenres: z.array(genre),
  aiConsent: z.boolean(),
  nativeLanguage: z.string().max(60).optional(),
  streakWidget: z.boolean().optional(),
  driveFolder: z.object({ id: z.string().regex(/^[A-Za-z0-9_-]{10,100}$/), checkedAt: iso.optional() }).optional(),
  driveSeen: z.record(z.string().regex(/^[A-Za-z0-9_-]{10,100}$/), z.string().max(40)).optional(),
});

export const DEFAULT_PREFERENCES = {
  theme: 'system',
  dailyGoal: 10,
  newPerDay: 6,
  focusGenres: [],
  aiConsent: false,
} satisfies z.infer<typeof preferencesSchema>;

export const appStateSchema = z.object({
  schemaVersion: z.literal(1),
  notebook: z.array(notebookEntrySchema),
  customExercises: z.array(exerciseSchema),
  schedules: z.record(z.string(), scheduleSchema),
  attempts: z.array(attemptSchema),
  sessions: z.array(sessionSchema),
  projects: z.array(projectSchema),
  excerpts: z.array(excerptSchema),
  preferences: preferencesSchema,
  createdAt: iso,
  contentVersion: z.number().int().min(1).optional(),
  pieceStatus: z.record(z.string(), z.literal('done')).optional(),
});

// Compile-time check that the schema and the TypeScript model agree.
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
const _schemaMatchesModel: Equal<z.infer<typeof appStateSchema>, AppState> = true;
void _schemaMatchesModel;

export type ImportResult = { ok: true; state: AppState } | { ok: false; errors: string[] };

/** Strict validation for imported files: all or nothing, with readable errors. */
export function validateImport(raw: unknown): ImportResult {
  const data = raw && typeof raw === 'object' && 'atelier' in raw ? (raw as { atelier: unknown }).atelier : raw;
  const parsed = appStateSchema.safeParse(data);
  if (parsed.success) return { ok: true, state: parsed.data };
  return {
    ok: false,
    errors: parsed.error.issues.slice(0, 8).map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`),
  };
}

export type SalvageResult = { state: AppState; dropped: number; recovered: boolean };

/**
 * Lenient recovery for stored state: keep every valid item, drop broken ones,
 * fall back to defaults for broken sections. Never throws.
 */
export function salvageState(raw: unknown, fresh: () => AppState): SalvageResult {
  const base = fresh();
  if (!raw || typeof raw !== 'object') return { state: base, dropped: 0, recovered: false };
  const r = raw as Record<string, unknown>;
  let dropped = 0;
  const arr = <T>(value: unknown, schema: z.ZodType<T>, fallback: T[]): T[] => {
    if (!Array.isArray(value)) {
      if (value !== undefined) dropped++;
      return fallback;
    }
    const out: T[] = [];
    for (const item of value) {
      const p = schema.safeParse(item);
      if (p.success) out.push(p.data);
      else dropped++;
    }
    return out;
  };
  const schedules: AppState['schedules'] = {};
  if (r.schedules && typeof r.schedules === 'object') {
    for (const [k, v] of Object.entries(r.schedules as Record<string, unknown>)) {
      const p = scheduleSchema.safeParse(v);
      if (p.success) schedules[k] = p.data;
      else dropped++;
    }
  }
  const prefs = preferencesSchema.safeParse({ ...DEFAULT_PREFERENCES, ...(r.preferences as object) });
  if (!prefs.success) dropped++;
  return {
    state: {
      schemaVersion: 1,
      notebook: arr(r.notebook, notebookEntrySchema, base.notebook),
      customExercises: arr(r.customExercises, exerciseSchema, []),
      schedules,
      attempts: arr(r.attempts, attemptSchema, []),
      sessions: arr(r.sessions, sessionSchema, []),
      projects: arr(r.projects, projectSchema, []),
      excerpts: arr(r.excerpts, excerptSchema, []),
      preferences: prefs.success ? prefs.data : base.preferences,
      createdAt: typeof r.createdAt === 'string' && !Number.isNaN(Date.parse(r.createdAt)) ? r.createdAt : base.createdAt,
      contentVersion: typeof r.contentVersion === 'number' && r.contentVersion >= 1 ? Math.floor(r.contentVersion) : 1,
      pieceStatus:
        r.pieceStatus && typeof r.pieceStatus === 'object'
          ? Object.fromEntries(Object.entries(r.pieceStatus as Record<string, unknown>).filter(([, v]) => v === 'done').map(([k]) => [k, 'done' as const]))
          : undefined,
    },
    dropped,
    recovered: true,
  };
}
