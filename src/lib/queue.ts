import type { Exercise, ReviewSchedule, UserPreferences } from '../types';
import { dayKey, endOfDay } from './dates';
import { isWordCard } from './wordCards';

export interface DailyQueue {
  due: Exercise[];
  fresh: Exercise[];
  /** Ordered queue for today's session: reviews first, then new material. */
  items: Exercise[];
  newIntroducedToday: number;
}

/** How many exercises were seen for the first time today. */
export function newIntroducedOn(schedules: Record<string, ReviewSchedule>, now: Date): number {
  const today = dayKey(now);
  return Object.values(schedules).filter((s) => s.history[0] && dayKey(s.history[0].at) === today).length;
}

/** Small deterministic hash, used to shuffle with a seed (a day, a session start). */
function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

export const shuffled = <T extends { id: string }>(items: T[], seed: string): T[] =>
  [...items].sort((a, b) => hash(seed + a.id) - hash(seed + b.id) || a.id.localeCompare(b.id));

/**
 * New material from her own writing comes first (Docs, notes, poems, vocabulary),
 * then recall cards of her patterns, then the built-in starter exercises (ex-NN).
 */
export function ownMaterialRank(x: Exercise): number {
  if (/^ex-\d+$/.test(x.id) || x.id.startsWith('kx-')) return 2; // starter sets (personal ex-NN, kit kx-…) come after her own material
  if (x.id.startsWith('recall-')) return 1;
  return 0;
}

/**
 * Daily queue: everything due by the end of today, then unseen exercises up to
 * the daily new-item allowance. New items prefer her own material and her focus
 * genres, and are shuffled per day so the same starter items don't lead every
 * day. Word-list cards are only introduced from the Word Lists page; once seen,
 * their reviews come due here.
 */
export function buildDailyQueue(
  exercises: Exercise[],
  schedules: Record<string, ReviewSchedule>,
  prefs: Pick<UserPreferences, 'newPerDay' | 'focusGenres'>,
  now: Date,
): DailyQueue {
  const horizon = endOfDay(now);
  const day = dayKey(now);
  const due = exercises
    .filter((x) => schedules[x.id] && new Date(schedules[x.id].dueAt) <= horizon)
    .sort((a, b) => schedules[a.id].dueAt.localeCompare(schedules[b.id].dueAt) || a.id.localeCompare(b.id));

  const genreScore = (x: Exercise) =>
    prefs.focusGenres.length === 0 ? 0 : -x.genres.filter((g) => prefs.focusGenres.includes(g)).length;
  const unseen = shuffled(
    exercises.filter((x) => !schedules[x.id] && !isWordCard(x.id)),
    day,
  ).sort((a, b) => genreScore(a) - genreScore(b) || ownMaterialRank(a) - ownMaterialRank(b));

  const newIntroducedToday = newIntroducedOn(schedules, now);
  const allowance = Math.max(0, prefs.newPerDay - newIntroducedToday);
  const fresh = unseen.slice(0, allowance);
  return { due, fresh, items: [...due, ...fresh], newIntroducedToday };
}

/**
 * The order of one practice session: reviews and new items mixed, shuffled with
 * the session's own seed (so each start opens differently), and no two items in
 * a row from the same pattern when that can be avoided.
 */
export function sessionOrder(items: Exercise[], seed: string): Exercise[] {
  const pool = shuffled(items, seed);
  const out: Exercise[] = [];
  const key = (x: Exercise) => x.sourceEntryId ?? x.id;
  while (pool.length) {
    const prev = out.at(-1);
    const i = prev ? pool.findIndex((x) => key(x) !== key(prev)) : 0;
    out.push(...pool.splice(i < 0 ? 0 : i, 1));
  }
  return out;
}

/** Today's session: new material from her writing and reviews alternate, new first. */
export function todayOrder(q: Pick<DailyQueue, 'due' | 'fresh'>, seed: string): Exercise[] {
  const fresh = sessionOrder(q.fresh, seed);
  const due = sessionOrder(q.due, seed);
  const out: Exercise[] = [];
  for (let i = 0; i < Math.max(fresh.length, due.length); i++) {
    if (fresh[i]) out.push(fresh[i]);
    if (due[i]) out.push(due[i]);
  }
  return out;
}
