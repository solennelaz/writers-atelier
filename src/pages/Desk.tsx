import { IS_FRIENDS } from '../edition';
import { ArrowRight, Flame } from 'lucide-react';
import { useMemo } from 'react';
import { categoryLabel } from '../content/categories';
import { dayKey } from '../lib/dates';
import { provenanceLabel } from '../lib/markdown';
import { summarize } from '../lib/progress';
import { buildDailyQueue } from '../lib/queue';
import { navigate } from '../state/router';
import { useStore } from '../state/store';
import { ClassBadge, SampleBadge, Stat } from '../components/ui';
import LightWidget from '../components/LightWidget';

export default function Desk() {
  const { state, exercises, driver } = useStore();
  const now = new Date();
  const queue = useMemo(() => buildDailyQueue(exercises, state.schedules, state.preferences, now), [exercises, state.schedules, state.preferences]); // eslint-disable-line react-hooks/exhaustive-deps
  const summary = useMemo(() => summarize(exercises, state.schedules, state.attempts, state.sessions, now, 7), [exercises, state]); // eslint-disable-line react-hooks/exhaustive-deps
  const todayCount = state.attempts.filter((a) => dayKey(a.createdAt) === dayKey(now)).length;
  const goal = state.preferences.dailyGoal;
  const pct = Math.min(1, todayCount / goal);

  // One featured entry per day, chosen deterministically from the notebook.
  const featured = useMemo(() => {
    const pool = state.notebook.filter((e) => !e.archived);
    if (!pool.length) return null;
    const seed = [...dayKey(now)].reduce((n, c) => n * 31 + c.charCodeAt(0), 7);
    return pool[Math.abs(seed) % pool.length];
  }, [state.notebook]); // eslint-disable-line react-hooks/exhaustive-deps

  const attention = summary.byCategory
    .filter((c) => c.again + c.hard > 0)
    .sort((a, b) => (b.again * 2 + b.hard) / b.attempts - (a.again * 2 + a.hard) / a.attempts)
    .slice(0, 3);
  const maxDay = Math.max(1, ...summary.daily.map((d) => d.again + d.hard + d.good + d.easy));
  const hour = now.getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <div>
      <header className="mb-10">
        <p className="eyebrow mb-2">{now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <h1 className="text-5xl font-medium sm:text-6xl">{greeting}.</h1>
        <p className="mt-3 max-w-xl text-muted">Here is what is waiting today: a few precise constructions, practised in your own sentences.</p>
        {IS_FRIENDS && driver.kind === 'local' && (
          <p className="mt-3 max-w-xl text-sm text-muted">
            Your practice is saved in this browser only. To keep a copy, use <a href="#/settings" className="underline decoration-wine/40 underline-offset-2 hover:text-ink">Settings → Export</a>.
          </p>
        )}
      </header>

      <div className="grid gap-6 lg:grid-cols-5">
        <section className="card relative overflow-hidden p-7 lg:col-span-3" aria-labelledby="today-h">
          <div className="absolute right-0 top-0 h-full w-1 bg-gradient-to-b from-gold/60 via-wine/40 to-transparent" aria-hidden />
          <p className="eyebrow">Today’s practice</p>
          <h2 id="today-h" className="mt-2 text-3xl">
            {queue.items.length === 0
              ? todayCount > 0
                ? 'Done for today.'
                : 'Nothing due right now.'
              : `${queue.items.length} exercise${queue.items.length === 1 ? '' : 's'} waiting`}
          </h2>
          <p className="mt-2 text-sm text-muted">
            {queue.due.length} review{queue.due.length === 1 ? '' : 's'} due · {queue.fresh.length} new construction{queue.fresh.length === 1 ? '' : 's'}
          </p>
          <div className="mt-6">
            <div className="flex items-baseline justify-between text-xs text-muted">
              <span>Daily goal</span>
              <span>
                {todayCount} / {goal}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-rule/70" role="progressbar" aria-valuenow={todayCount} aria-valuemax={goal} aria-label="Daily goal">
              <div className="h-full rounded-full bg-gold transition-all duration-500" style={{ width: `${pct * 100}%` }} />
            </div>
          </div>
          <div className="mt-7 flex flex-wrap gap-3">
            {queue.items.length > 0 ? (
              <button className="btn-primary px-5 py-2.5 text-base" onClick={() => navigate('practice', 'today')}>
                Start today’s practice <ArrowRight size={17} />
              </button>
            ) : (
              <button className="btn-secondary" onClick={() => navigate('practice')}>
                Extra practice <ArrowRight size={16} />
              </button>
            )}
            <button className="btn-ghost" onClick={() => navigate('studio')}>
              {IS_FRIENDS ? 'Bring a piece of writing' : 'Open the Writing Studio'}
            </button>
            <LightWidget className="btn-ghost" />
          </div>
        </section>

        <section className="card grid grid-cols-2 gap-6 p-7 lg:col-span-2" aria-label="At a glance">
          <Stat
            label="Day streak"
            value={
              <span className="inline-flex items-center gap-2">
                {summary.streak}
                {summary.streak > 0 && <Flame size={22} className="text-gold" />}
              </span>
            }
          />
          <Stat label="Due now" value={summary.dueNow} />
          <Stat label="Mastered" value={summary.mastered} hint={`of ${exercises.length} items`} />
          <Stat label="This week" value={summary.daily.reduce((n, d) => n + d.again + d.hard + d.good + d.easy, 0)} hint="exercises answered" />
          <figure className="col-span-2">
            <figcaption className="mb-2 text-xs uppercase tracking-wider text-muted">Exercises per day</figcaption>
            <div className="flex items-end gap-2 border-b border-rule pb-px" role="img" aria-label={`Exercises answered per day, last 7 days: ${summary.daily.map((d) => d.again + d.hard + d.good + d.easy).join(', ')}`}>
              {summary.daily.map((d) => {
                const total = d.again + d.hard + d.good + d.easy;
                return (
                  <div key={d.date} className="flex h-16 flex-1 flex-col items-center justify-end gap-1" title={`${d.date}: ${total} answered`}>
                    {total > 0 && <span className="text-[11px] tabular-nums leading-none text-muted">{total}</span>}
                    {total > 0 && <div className="w-full max-w-[14px] rounded-t-sm bg-wine/70" style={{ height: `${Math.max(4, (total / maxDay) * 44)}px` }} />}
                  </div>
                );
              })}
            </div>
            <div className="mt-1.5 flex gap-2 text-[10px] uppercase tracking-wider text-muted" aria-hidden>
              {summary.daily.map((d, i) => (
                <span key={d.date} className={`flex-1 text-center ${i === summary.daily.length - 1 ? 'font-semibold text-ink' : ''}`}>
                  {i === summary.daily.length - 1 ? 'Today' : new Date(`${d.date}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'narrow' })}
                </span>
              ))}
            </div>
          </figure>
        </section>
      </div>

      {featured && (
        <section className="mt-10" aria-labelledby="featured-h">
          <p className="eyebrow">From your Common Patterns</p>
          <div className="mt-3 grid gap-8 border-y border-rule/80 py-8 md:grid-cols-[1fr_1.2fr]">
            <div>
              <h2 id="featured-h" className="text-3xl leading-snug">
                {featured.pattern}
              </h2>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <ClassBadge c={featured.classification} note={featured.classificationNote} />
                <span className="text-xs text-muted">{categoryLabel(featured.category)}</span>
                {featured.isSample && <SampleBadge />}
              </div>
              <p className="mt-2 text-xs italic text-muted">{provenanceLabel(featured.provenance)}</p>
            </div>
            <div className="literary">
              <p className={featured.correction ? 'text-muted line-through decoration-wine/40' : ''}>{featured.original}</p>
              {featured.correction && <p className="mt-2">{featured.correction}</p>}
              <p className="mt-4 font-sans text-sm text-muted">{featured.explanation}</p>
              <a href={`#/notebook/${featured.id}`} className="mt-3 inline-flex items-center gap-1 font-sans text-sm text-wine hover:underline">
                Open in Common Patterns <ArrowRight size={14} />
              </a>
            </div>
          </div>
        </section>
      )}

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <section className="card p-6" aria-labelledby="attn-h">
          <h2 id="attn-h" className="text-2xl">Skills needing attention</h2>
          {attention.length === 0 ? (
            <p className="mt-3 text-sm text-muted">
              {state.attempts.length === 0
                ? 'Nothing to report yet. This fills in once you have practised.'
                : 'No category is giving you trouble right now.'}
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {attention.map((c) => (
                <li key={c.category} className="flex items-center justify-between gap-3">
                  <span>{categoryLabel(c.category)}</span>
                  <span className="flex items-center gap-3 text-xs text-muted">
                    {c.again + c.hard} of {c.attempts} missed or retried
                    <a className="text-wine hover:underline" href={`#/practice/${c.category}`}>
                      Practise
                    </a>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="card p-6" aria-labelledby="writing-h">
          <h2 id="writing-h" className="text-2xl">Your writing</h2>
          <p className="mt-3 text-sm text-muted">
            {IS_FRIENDS ? 'Paste a piece you wrote: Claude finds your recurring patterns and turns them into exercises.' : 'Your pieces from Apple Notes and Google Docs, synced once a day.'}{' '}
            <a href="#/studio" className="text-wine hover:underline">
              {IS_FRIENDS ? 'Bring your writing' : 'Open the Writing Studio'}
            </a>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
