import { describe, expect, it } from 'vitest';
import { EXERCISE_SEED } from '../content/exercisesSeed';
import { endSession, entryFromExercise, newSession, recordAttempt, startSession, upsertEntry } from '../lib/actions';
import { allExercises } from '../lib/exercises';
import { freshState, resetProgress, restoreSamples, upgradeContent } from '../lib/initialState';
import { notebookToMarkdown } from '../lib/markdown';
import { computeStreak, summarize } from '../lib/progress';
import { buildDailyQueue } from '../lib/queue';
import { classificationLabel } from '../content/categories';
import { CONTENT_RELEASES, CONTENT_VERSION, NOTEBOOK_SEED } from '../content/notebookSeed';
import { salvageState, validateImport } from '../lib/schema';
import type { AppState } from '../types';

const now = new Date('2026-11-03T10:00:00');

function practise(state: AppState, ids: string[], rating: 'again' | 'hard' | 'good' | 'easy', at = now) {
  const s = newSession(at);
  let st = startSession(state, s);
  for (const id of ids) {
    const exercise = allExercises(st).find((x) => x.id === id)!;
    st = recordAttempt(st, { exercise, sessionId: s.id, answer: 'x', autoCheck: 'not-applicable', revealedWithoutAnswer: false, rating }, at);
  }
  return endSession(st, s.id, at);
}

describe('exercises & recall cards', () => {
  it('creates recall cards only for entries without exercises, and hides archived ones', () => {
    const fresh = freshState(now);
    const mine = { ...entryFromExercise(EXERCISE_SEED[0], '', now), id: 'nb-mine' };
    const st = upsertEntry(fresh, mine, now);
    const all = allExercises(st);
    expect(all.some((x) => x.id === 'recall-nb-mine')).toBe(true);
    expect(all.some((x) => x.sourceEntryId === 'kp-to-the-rhythm-of')).toBe(true);
    expect(all.some((x) => x.id === 'recall-kp-to-the-rhythm-of')).toBe(false);
    const archived = upsertEntry(st, { ...st.notebook.find((e) => e.id === 'kp-to-the-rhythm-of')!, archived: true }, now);
    expect(allExercises(archived).some((x) => x.sourceEntryId === 'kp-to-the-rhythm-of')).toBe(false);
  });
});

describe('daily queue', () => {
  it('limits new items and puts due reviews first', () => {
    let st = freshState(now);
    const prefs = { newPerDay: 5, focusGenres: [] };
    const q0 = buildDailyQueue(allExercises(st), st.schedules, prefs, now);
    expect(q0.due).toHaveLength(0);
    expect(q0.fresh).toHaveLength(5);
    st = practise(st, [q0.fresh[0].id], 'again');
    const q1 = buildDailyQueue(allExercises(st), st.schedules, prefs, now);
    expect(q1.items[0].id).toBe(q0.fresh[0].id);
    expect(q1.fresh).toHaveLength(4); // one new item already introduced today
  });
  it('introduces her own material before the starter exercises, in a new order each day', async () => {
    const { ownMaterialRank } = await import('../lib/queue');
    const st = freshState(now);
    const own = { ...allExercises(st)[0], id: 'mine-1', sourceEntryId: null };
    const q = buildDailyQueue([...allExercises(st), own], st.schedules, { newPerDay: 3, focusGenres: [] }, now);
    expect(q.fresh[0].id).toBe('mine-1');
    expect(ownMaterialRank(own)).toBe(0);
    expect(ownMaterialRank(EXERCISE_SEED[0])).toBe(2); // kx-… starter items come after her own
    const day2 = buildDailyQueue(allExercises(st), st.schedules, { newPerDay: 6, focusGenres: [] }, new Date(now.getTime() + 86400e3));
    const day1 = buildDailyQueue(allExercises(st), st.schedules, { newPerDay: 6, focusGenres: [] }, now);
    expect(day2.fresh.map((x) => x.id)).not.toEqual(day1.fresh.map((x) => x.id));
  });

  it('opens each session differently, without repeating a pattern back to back', async () => {
    const { sessionOrder } = await import('../lib/queue');
    const items = allExercises(freshState(now)).slice(0, 12);
    const a = sessionOrder(items, '1');
    const b = sessionOrder(items, '2');
    expect(a.map((x) => x.id)).not.toEqual(b.map((x) => x.id));
    expect(new Set(a.map((x) => x.id)).size).toBe(items.length);
  });

  it('prefers focus genres among new items', () => {
    const st = freshState(now);
    const q = buildDailyQueue(allExercises(st), st.schedules, { newPerDay: 3, focusGenres: ['poetry'] }, now);
    for (const x of q.fresh) expect(x.genres).toContain('poetry');
  });
});

describe('progress', () => {
  it('starts with no fabricated activity', () => {
    const st = freshState(now);
    const s = summarize(allExercises(st), st.schedules, st.attempts, st.sessions, now);
    expect(s.totalAttempts).toBe(0);
    expect(s.streak).toBe(0);
    expect(s.mastered).toBe(0);
    expect(s.daily.every((d) => d.again + d.hard + d.good + d.easy === 0)).toBe(true);
  });
  it('records attempts, sessions and categories', () => {
    let st = practise(freshState(now), ['kx-unchanging-past-forms-1', 'kx-to-the-rhythm-of-1'], 'good');
    st = practise(st, ['kx-curious-about-1'], 'hard');
    const s = summarize(allExercises(st), st.schedules, st.attempts, st.sessions, now);
    expect(s.totalAttempts).toBe(3);
    expect(s.sessions).toBe(2);
    expect(s.byCategory.find((c) => c.category === 'irregular-verbs-tense')!.good).toBe(1);
    expect(s.difficulties[0].exerciseId).toBe('kx-curious-about-1');
  });
  it('drops empty sessions', () => {
    const s = newSession(now);
    const st = endSession(startSession(freshState(now), s), s.id, now);
    expect(st.sessions).toHaveLength(0);
  });
  it('computes streaks over consecutive days', () => {
    let st = freshState(now);
    for (const d of ['2026-11-01T09:00:00', '2026-11-02T09:00:00', '2026-11-03T09:00:00']) st = practise(st, ['kx-unchanging-past-forms-1'], 'good', new Date(d));
    expect(computeStreak(st.attempts, now)).toBe(3);
    expect(computeStreak(st.attempts, new Date('2026-11-04T08:00:00'))).toBe(3); // today not yet practised
    expect(computeStreak(st.attempts, new Date('2026-11-06T08:00:00'))).toBe(0);
  });
  it('reset keeps notebook and writing', () => {
    const st = practise(freshState(now), ['kx-unchanging-past-forms-1'], 'good');
    const r = resetProgress(st);
    expect(r.attempts).toHaveLength(0);
    expect(r.schedules).toEqual({});
    expect(r.notebook).toEqual(st.notebook);
  });
});

describe('import & storage recovery', () => {
  it('round-trips an export', () => {
    const st = practise(freshState(now), ['kx-unchanging-past-forms-1'], 'good');
    const exported = JSON.parse(JSON.stringify({ app: 'writers-atelier', atelier: st }));
    const r = validateImport(exported);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.state).toEqual(st);
  });
  it('rejects malformed imports with readable errors', () => {
    const r = validateImport({ schemaVersion: 1, notebook: 'nope' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.join(' ')).toMatch(/notebook/);
  });
  it('salvages valid items from damaged storage', () => {
    const st = practise(freshState(now), ['kx-unchanging-past-forms-1', 'kx-to-the-rhythm-of-1'], 'good');
    const damaged = JSON.parse(JSON.stringify(st));
    damaged.attempts[0].rating = 'brilliant';
    damaged.projects = 'garbage';
    const { state, dropped } = salvageState(damaged, () => freshState(now));
    expect(state.attempts).toHaveLength(1);
    expect(state.projects).toEqual([]);
    expect(dropped).toBe(2);
    expect(state.notebook).toHaveLength(st.notebook.length);
  });
  it('falls back to a fresh state for non-objects', () => {
    expect(salvageState(null, () => freshState(now)).state.notebook.length).toBeGreaterThan(0);
  });
  it('restores deleted samples without touching edits', () => {
    const st = freshState(now);
    const edited = { ...st, notebook: st.notebook.filter((e) => e.id !== 'kp-to-the-rhythm-of').map((e) => (e.id === 'kp-curious-about' ? { ...e, explanation: 'mine' } : e)) };
    const r = restoreSamples(edited);
    expect(r.notebook.find((e) => e.id === 'kp-to-the-rhythm-of')).toBeTruthy();
    expect(r.notebook.find((e) => e.id === 'kp-curious-about')!.explanation).toBe('mine');
  });
});

describe('content releases', () => {
  it('adds new sample entries to an older notebook without restoring deleted ones', () => {
    const old = freshState(now);
    // The kit ships one release (version 2) holding every starter entry.
    expect(CONTENT_VERSION).toBe(2);
    expect(CONTENT_RELEASES).toEqual([{ version: 2, ids: NOTEBOOK_SEED.map((e) => e.id) }]);
    const mine = { ...entryFromExercise(EXERCISE_SEED[0], '', now), id: 'nb-mine' };
    const edited = { ...old.notebook.find((e) => e.id === 'kp-curious-about')!, explanation: 'mine' };
    const v1 = { ...old, contentVersion: 1, notebook: [mine, edited, ...old.notebook.slice(10, 20)] };
    const up = upgradeContent(v1);
    expect(up.contentVersion).toBe(2);
    expect(up.notebook.map((e) => e.id).sort()).toEqual([...NOTEBOOK_SEED.map((e) => e.id), 'nb-mine'].sort());
    expect(up.notebook.find((e) => e.id === 'kp-curious-about')!.explanation).toBe('mine');
    expect(upgradeContent(up)).toBe(up);
    const deletedLater = { ...up, notebook: up.notebook.filter((e) => e.id !== 'kp-to-the-rhythm-of') };
    expect(upgradeContent(deletedLater).notebook.some((e) => e.id === 'kp-to-the-rhythm-of')).toBe(false);
  });
  it('treats stored state without a content version as release 1', () => {
    const raw = JSON.parse(JSON.stringify(freshState(now)));
    delete raw.contentVersion;
    expect(salvageState(raw, () => freshState(now)).state.contentVersion).toBe(1);
  });
});

describe('notebook helpers', () => {
  it('exports Markdown with classification and provenance', () => {
    const md = notebookToMarkdown(freshState(now).notebook, now);
    expect(md).toContain('# Common Patterns');
    const first = NOTEBOOK_SEED[0];
    expect(md).toContain(`**Original:** ${first.original}`);
    expect(md).toContain(`**Classification:** ${classificationLabel(first.classification)}`);
    expect(md).toContain('Pattern practice (not from your writing) · sample entry');
  });
  it('saves an exercise to the notebook as a user entry', () => {
    const e = entryFromExercise(EXERCISE_SEED.find((x) => x.id === 'kx-direct-object-verbs-1')!, 'The pianist bowed to the audience.', now);
    expect(e.isSample).toBe(false);
    expect(e.provenance.kind).toBe('user');
    expect(e.learnerSentence).toBe('The pianist bowed to the audience.');
  });
});
