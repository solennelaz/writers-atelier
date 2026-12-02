import type { Rating, ReviewSchedule } from '../types';
import { addDays, startOfDay } from './dates';

// A deliberately simple, deterministic spaced-repetition scheduler, loosely
// inspired by SM-2. The intervals are reasonable defaults, not science:
//   Again → back in ~10 minutes (and later in the same session)
//   Hard  → a short interval
//   Good  → a longer interval that grows with each success
//   Easy  → the longest interval

export const AGAIN_DELAY_MINUTES = 10;
export const MASTERED_INTERVAL_DAYS = 21;
const MIN_EASE = 1.3;
const MAX_EASE = 3.0;
const START_EASE = 2.5;

const clampEase = (e: number) => Math.round(Math.min(MAX_EASE, Math.max(MIN_EASE, e)) * 100) / 100;

export function nextInterval(prev: Pick<ReviewSchedule, 'intervalDays' | 'ease' | 'reps'>, rating: Rating): number {
  const { intervalDays: iv, ease, reps } = prev;
  switch (rating) {
    case 'again':
      return 0;
    case 'hard':
      return reps === 0 ? 1 : Math.max(1, Math.round(iv * 1.2));
    case 'good':
      if (reps === 0) return 1;
      if (reps === 1) return 3;
      return Math.max(iv + 1, Math.round(iv * ease));
    case 'easy':
      if (reps === 0) return 4;
      return Math.max(iv + 2, Math.round(iv * ease * 1.3));
  }
}

export function review(prev: ReviewSchedule | undefined, itemId: string, rating: Rating, now: Date): ReviewSchedule {
  const base: ReviewSchedule = prev ?? {
    itemId,
    intervalDays: 0,
    ease: START_EASE,
    reps: 0,
    lapses: 0,
    dueAt: now.toISOString(),
    lastReviewedAt: null,
    history: [],
  };
  const intervalDays = nextInterval(base, rating);
  const easeDelta = { again: -0.2, hard: -0.15, good: 0, easy: 0.15 }[rating];
  const dueAt =
    rating === 'again'
      ? new Date(now.getTime() + AGAIN_DELAY_MINUTES * 60_000)
      : addDays(startOfDay(now), intervalDays);
  return {
    itemId,
    intervalDays,
    ease: clampEase(base.ease + easeDelta),
    reps: rating === 'again' ? 0 : base.reps + 1,
    lapses: base.lapses + (rating === 'again' && base.reps > 0 ? 1 : 0),
    dueAt: dueAt.toISOString(),
    lastReviewedAt: now.toISOString(),
    history: [...base.history, { at: now.toISOString(), rating, intervalDays }],
  };
}

/** 0 = unseen, 1 = learning, 2–4 = growing, 5 = mastered. */
export function masteryLevel(s: ReviewSchedule | undefined): 0 | 1 | 2 | 3 | 4 | 5 {
  if (!s || s.history.length === 0) return 0;
  const iv = s.intervalDays;
  if (iv < 1) return 1;
  if (iv <= 3) return 2;
  if (iv <= 9) return 3;
  if (iv < MASTERED_INTERVAL_DAYS) return 4;
  return 5;
}

export const MASTERY_LABELS = ['New', 'Learning', 'Familiar', 'Settling', 'Strong', 'Mastered'] as const;

export function isDue(s: ReviewSchedule | undefined, now: Date): boolean {
  return !!s && new Date(s.dueAt) <= now;
}
