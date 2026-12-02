import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import ExerciseCard, { type Outcome } from '../components/ExerciseCard';
import LightWidget from '../components/LightWidget';
import { Empty, PageHeader } from '../components/ui';
import { CATEGORIES, categoryLabel } from '../content/categories';
import { WORD_LISTS } from '../content/wordLists';
import { endSession, newSession, recordAttempt, startSession } from '../lib/actions';
import { buildDailyQueue, sessionOrder, shuffled, todayOrder } from '../lib/queue';
import { navigate } from '../state/router';
import { useStore } from '../state/store';
import type { AppState, Exercise, Rating } from '../types';

const SESSION_SIZE = 10;

/** Items for a focused session: due first, then unseen (in a new order each time), then least recently reviewed. */
function focusedItems(pool: Exercise[], schedules: AppState['schedules'], now: Date): Exercise[] {
  const seed = String(now.getTime());
  const due = shuffled(pool.filter((x) => schedules[x.id] && new Date(schedules[x.id].dueAt) <= now), seed);
  const unseen = shuffled(pool.filter((x) => !schedules[x.id]), seed);
  const rest = pool
    .filter((x) => schedules[x.id] && new Date(schedules[x.id].dueAt) > now)
    .sort((a, b) => (schedules[a.id].lastReviewedAt ?? '').localeCompare(schedules[b.id].lastReviewedAt ?? ''));
  return sessionOrder([...due, ...unseen, ...rest].slice(0, SESSION_SIZE), seed);
}

export default function Practice({ mode }: { mode: string | null }) {
  const { state, exercises } = useStore();
  const now = new Date();
  const queue = useMemo(() => buildDailyQueue(exercises, state.schedules, state.preferences, now), [exercises, state.schedules, state.preferences]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!mode) return <PracticeHome queueSize={queue.items.length} due={queue.due.length} fresh={queue.fresh.length} />;

  let title = 'Today’s practice';
  let items: Exercise[] = [];
  if (mode === 'today') items = todayOrder(queue, String(now.getTime()));
  else if (mode.startsWith('entry:')) {
    const id = mode.slice(6);
    items = exercises.filter((x) => x.sourceEntryId === id);
    title = state.notebook.find((e) => e.id === id)?.pattern ?? 'One construction';
  } else if (CATEGORIES.some((c) => c.id === mode)) {
    items = focusedItems(exercises.filter((x) => x.category === mode), state.schedules, now);
    title = categoryLabel(mode as Exercise['category']);
  } else if (mode.startsWith('words:')) {
    const list = WORD_LISTS.find((l) => l.id === mode.slice(6));
    const ids = new Set(list?.words.map((w) => w.word));
    items = focusedItems(exercises.filter((x) => x.id.startsWith(`ex-w-${list?.id}-`) && ids.has(x.suggestedAnswer)), state.schedules, now);
    title = `Word list: ${list?.title ?? ''}`;
  } else if (mode === 'mixed') {
    items = focusedItems(exercises, state.schedules, now);
    title = 'Mixed practice';
  }
  return <Session key={mode} title={title} initial={items} />;
}

function PracticeHome({ queueSize, due, fresh }: { queueSize: number; due: number; fresh: number }) {
  const { exercises, state } = useStore();
  return (
    <div>
      <PageHeader eyebrow="Daily practice" title="Practice">
        Short, precise exercises. Closed questions are checked; open-ended rewrites are compared with several valid references, and you rate yourself.
      </PageHeader>
      <section className="card mb-8 flex flex-col justify-between gap-5 p-7 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-3xl">Today’s queue</h2>
          <p className="mt-1 text-sm text-muted">
            {queueSize ? `${due} due for review, ${fresh} new.` : 'Nothing due. Your next reviews will appear here when they come round.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary px-5 py-2.5" disabled={!queueSize} onClick={() => navigate('practice', 'today')}>
            Start today’s practice <ArrowRight size={16} />
          </button>
          <button className="btn-secondary" onClick={() => navigate('practice', 'mixed')}>
            Mixed extra practice
          </button>
        </div>
      </section>
      <h2 className="mb-4 text-2xl">Practise one skill</h2>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {CATEGORIES.map((c) => {
          const n = exercises.filter((x) => x.category === c.id).length;
          const seen = exercises.filter((x) => x.category === c.id && state.schedules[x.id]).length;
          return (
            <li key={c.id}>
              <button disabled={!n} onClick={() => navigate('practice', c.id)} className="card h-full w-full p-5 text-left transition-all hover:-translate-y-0.5 hover:border-wine/30 disabled:opacity-50">
                <span className="font-display text-xl">{c.label}</span>
                <span className="mt-1 block text-sm text-muted">{c.blurb}</span>
                <span className="mt-3 block text-xs text-muted">
                  {n} exercise{n === 1 ? '' : 's'} · {seen} practised
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Session({ title, initial }: { title: string; initial: Exercise[] }) {
  const { update } = useStore();
  // The session's own queue: fixed at start, with "Again" items re-queued once more.
  const [items, setItems] = useState(initial);
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<Rating[]>([]);
  const sessionId = useRef<string | null>(null);
  const requeued = useRef(new Map<string, number>());

  useEffect(() => {
    if (!initial.length) return;
    const session = newSession();
    sessionId.current = session.id;
    update((s) => startSession(s, session));
    return () => {
      const sid = sessionId.current;
      if (sid) update((s) => endSession(s, sid));
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!items.length)
    return (
      <div>
        <BackLink />
        <Empty title="Nothing to practise here" action={<button className="btn-secondary" onClick={() => navigate('practice', 'mixed')}>Try mixed practice</button>}>
          Everything in this set is scheduled for later.
        </Empty>
      </div>
    );

  const done = index >= items.length;
  const onDone = (o: Outcome) => {
    const ex = items[index];
    const sid = sessionId.current;
    if (sid) update((s) => recordAttempt(s, { exercise: ex, sessionId: sid, ...o }));
    setResults((r) => [...r, o.rating]);
    if (o.rating === 'again' && (requeued.current.get(ex.id) ?? 0) < 1) {
      requeued.current.set(ex.id, 1);
      setItems((xs) => [...xs, ex]);
    }
    setIndex((i) => i + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="mx-auto max-w-3xl">
      <div className="hidden sm:block">
        <BackLink />
      </div>
      {/* On a phone the header is one line, so the exercise fits on screen without scrolling. */}
      <div className="mb-2 flex items-center justify-between gap-3 sm:mb-6 sm:items-end">
        <div className="flex min-w-0 items-center gap-2">
          <a href="#/practice" className="-ml-1 p-1 text-muted hover:text-ink sm:hidden" aria-label="All practice">
            <ArrowLeft size={18} />
          </a>
          <div className="min-w-0">
            <p className="eyebrow hidden sm:block">Session</p>
            <h1 className="truncate text-xl sm:text-4xl">{title}</h1>
          </div>
        </div>
        <span className="text-sm text-muted" aria-live="polite">
          {Math.min(index + 1, items.length)} / {items.length}
        </span>
      </div>
      <div className="mb-3 flex gap-1 sm:mb-6" aria-hidden>
        {items.map((_, i) => (
          <span key={i} className={`h-1 flex-1 rounded-full ${i < index ? 'bg-gold' : i === index ? 'bg-wine/60' : 'bg-rule'}`} />
        ))}
      </div>
      {done ? <Summary results={results} /> : <ExerciseCard key={`${items[index].id}-${index}`} exercise={items[index]} onDone={onDone} />}
    </div>
  );
}

function Summary({ results }: { results: Rating[] }) {
  const count = (r: Rating) => results.filter((x) => x === r).length;
  return (
    <div className="card fade-in p-8 text-center">
      <div className="rule-gold mx-auto mb-5" />
      <h2 className="text-4xl">Session complete</h2>
      <p className="mt-2 text-muted">
        {results.length} answer{results.length === 1 ? '' : 's'} recorded. Your reviews are scheduled.
      </p>
      <dl className="mx-auto mt-6 grid max-w-md grid-cols-3 gap-4">
        {([['Got it', count('good') + count('easy')], ['After a retry', count('hard')], ['Coming back soon', count('again')]] as const).map(([label, n]) => (
          <div key={label}>
            <dt className="text-xs uppercase tracking-wider text-muted">{label}</dt>
            <dd className="font-display text-3xl">{n}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-8 flex flex-wrap justify-center gap-2">
        <button className="btn-primary" onClick={() => navigate('desk')}>
          Back to Today
        </button>
        <LightWidget />
        <button className="btn-ghost" onClick={() => navigate('progress')}>
          See progress
        </button>
      </div>
    </div>
  );
}

function BackLink() {
  return (
    <a href="#/practice" className="mb-6 inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
      <ArrowLeft size={15} /> All practice
    </a>
  );
}
