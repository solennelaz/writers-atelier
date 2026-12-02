import { describe, expect, it } from 'vitest';
import { AGAIN_DELAY_MINUTES, isDue, masteryLevel, nextInterval, review } from '../lib/scheduler';

const now = new Date('2026-11-03T10:00:00');

describe('scheduler', () => {
  it('orders first intervals Again < Hard <= Good < Easy', () => {
    const fresh = { intervalDays: 0, ease: 2.5, reps: 0 };
    const [a, h, g, e] = (['again', 'hard', 'good', 'easy'] as const).map((r) => nextInterval(fresh, r));
    expect(a).toBe(0);
    expect(h).toBeLessThanOrEqual(g);
    expect(g).toBeLessThan(e);
  });

  it('Again brings the item back within minutes and resets reps', () => {
    const s1 = review(undefined, 'x', 'good', now);
    const s2 = review(s1, 'x', 'again', now);
    expect(new Date(s2.dueAt).getTime() - now.getTime()).toBe(AGAIN_DELAY_MINUTES * 60_000);
    expect(s2.reps).toBe(0);
    expect(s2.lapses).toBe(1);
    expect(s2.ease).toBeLessThan(s1.ease);
  });

  it('grows intervals with repeated Good ratings, deterministically', () => {
    let s = review(undefined, 'x', 'good', now);
    const intervals = [s.intervalDays];
    for (let i = 0; i < 4; i++) {
      s = review(s, 'x', 'good', now);
      intervals.push(s.intervalDays);
    }
    expect(intervals).toEqual([1, 3, 8, 20, 50]);
    expect(review(undefined, 'x', 'good', now)).toEqual(review(undefined, 'x', 'good', now));
  });

  it('records history and due dates at the start of a future day', () => {
    const s = review(undefined, 'x', 'easy', now);
    expect(s.history).toHaveLength(1);
    expect(new Date(s.dueAt).getHours()).toBe(0);
    expect(isDue(s, now)).toBe(false);
    expect(isDue(s, new Date('2026-11-08T00:00:01'))).toBe(true);
  });

  it('maps intervals to mastery levels', () => {
    expect(masteryLevel(undefined)).toBe(0);
    let s = review(undefined, 'x', 'again', now);
    expect(masteryLevel(s)).toBe(1);
    s = { ...s, intervalDays: 25 };
    expect(masteryLevel(s)).toBe(5);
  });
});
