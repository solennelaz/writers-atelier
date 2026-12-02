import { CATEGORIES } from '../content/categories';
import type { Attempt, Exercise, PracticeSession, ProgressSummary, ReviewSchedule } from '../types';
import { addDays, dayKey, startOfDay } from './dates';
import { isDue, masteryLevel } from './scheduler';

/** Consecutive days with at least one attempt, ending today (or yesterday, if today is still empty). */
export function computeStreak(attempts: Attempt[], now: Date): number {
  const days = new Set(attempts.map((a) => dayKey(a.createdAt)));
  let cursor = startOfDay(now);
  if (!days.has(dayKey(cursor))) cursor = addDays(cursor, -1);
  let streak = 0;
  while (days.has(dayKey(cursor))) {
    streak++;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function summarize(
  exercises: Exercise[],
  schedules: Record<string, ReviewSchedule>,
  attempts: Attempt[],
  sessions: PracticeSession[],
  now: Date,
  days = 30,
): ProgressSummary {
  const levels = exercises.map((x) => masteryLevel(schedules[x.id]));
  const byCategory = CATEGORIES.map(({ id }) => {
    const items = exercises.filter((x) => x.category === id);
    const catAttempts = attempts.filter((a) => a.category === id);
    const n = (r: Attempt['rating']) => catAttempts.filter((a) => a.rating === r).length;
    return {
      category: id,
      attempts: catAttempts.length,
      again: n('again'),
      hard: n('hard'),
      good: n('good'),
      easy: n('easy'),
      mastered: items.filter((x) => masteryLevel(schedules[x.id]) === 5).length,
      items: items.length,
    };
  });

  const daily: ProgressSummary['daily'] = [];
  for (let i = days - 1; i >= 0; i--) {
    const key = dayKey(addDays(now, -i));
    const dayAttempts = attempts.filter((a) => dayKey(a.createdAt) === key);
    const n = (r: Attempt['rating']) => dayAttempts.filter((a) => a.rating === r).length;
    daily.push({ date: key, again: n('again'), hard: n('hard'), good: n('good'), easy: n('easy') });
  }

  const struggleMap = new Map<string, { struggles: number; attempts: number }>();
  for (const a of attempts) {
    const cur = struggleMap.get(a.exerciseId) ?? { struggles: 0, attempts: 0 };
    cur.attempts++;
    if (a.rating === 'again' || a.rating === 'hard') cur.struggles++;
    struggleMap.set(a.exerciseId, cur);
  }
  const difficulties = [...struggleMap.entries()]
    .filter(([, v]) => v.struggles > 0)
    .map(([exerciseId, v]) => ({ exerciseId, ...v }))
    .sort((a, b) => b.struggles - a.struggles || b.attempts - a.attempts)
    .slice(0, 8);

  return {
    totalAttempts: attempts.length,
    sessions: sessions.filter((s) => s.attemptIds.length > 0).length,
    activeDays: new Set(attempts.map((a) => dayKey(a.createdAt))).size,
    streak: computeStreak(attempts, now),
    dueNow: exercises.filter((x) => isDue(schedules[x.id], now)).length,
    mastered: levels.filter((l) => l === 5).length,
    learning: levels.filter((l) => l > 0 && l < 5).length,
    unseen: levels.filter((l) => l === 0).length,
    byCategory,
    daily,
    difficulties,
  };
}
