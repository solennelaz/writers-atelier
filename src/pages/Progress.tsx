import { useMemo, useState } from 'react';
import { Confirm, Empty, MasteryDots, PageHeader, Stat } from '../components/ui';
import { EXERCISE_TYPE_LABELS, categoryLabel } from '../content/categories';
import { formatDateTime } from '../lib/dates';
import { resetProgress } from '../lib/initialState';
import { summarize } from '../lib/progress';
import { masteryLevel } from '../lib/scheduler';
import { useStore } from '../state/store';

const DAYS = 30;

export default function Progress() {
  const { state, exercises, update } = useStore();
  const [confirm, setConfirm] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const [historyLimit, setHistoryLimit] = useState(25);
  const s = useMemo(() => summarize(exercises, state.schedules, state.attempts, state.sessions, new Date(), DAYS), [exercises, state]);
  const exById = useMemo(() => new Map(exercises.map((x) => [x.id, x])), [exercises]);

  const header = (
    <PageHeader
      eyebrow="Progress & skill map"
      title="Progress"
      actions={
        state.attempts.length > 0 && (
          <button className="btn-ghost text-wine" onClick={() => setConfirm(true)}>
            Reset progress…
          </button>
        )
      }
    >
      Everything here is computed from your own answers. Nothing is estimated or pre-filled.
    </PageHeader>
  );

  const resetDialog = (
    <Confirm
      open={confirm}
      title="Reset learning progress?"
      body="This deletes all attempts, sessions and review schedules. Your Common Patterns, writing and highlights are kept. Consider exporting your data first (Settings)."
      confirmLabel="Reset progress"
      requireText="RESET"
      onClose={() => setConfirm(false)}
      onConfirm={() => update(resetProgress)}
    />
  );

  if (state.attempts.length === 0)
    return (
      <div>
        {header}
        <Empty title="No practice recorded yet" action={<a href="#/practice" className="btn-primary">Go to practice</a>}>
          Your chart, skill map and difficulties will appear here after your first answers. There are {exercises.length} exercises waiting.
        </Empty>
      </div>
    );

  const daily = s.daily.map((d) => ({ date: d.date, struggle: d.again + d.hard, solid: d.good + d.easy }));
  const max = Math.max(1, ...daily.map((d) => d.struggle + d.solid));
  const W = 640;
  const H = 180;
  const bw = W / DAYS;
  const yScale = (n: number) => (n / max) * (H - 24);
  const ticks = [...new Set([0, Math.ceil(max / 2), max])];
  const levels = [0, 1, 2, 3, 4, 5].map((l) => exercises.filter((x) => masteryLevel(state.schedules[x.id]) === l).length);
  const hovered = hover !== null ? daily[hover] : null;

  return (
    <div>
      {header}
      <section className="card mb-6 grid grid-cols-2 gap-6 p-6 sm:grid-cols-3 lg:grid-cols-6">
        <Stat label="Answers" value={s.totalAttempts} />
        <Stat label="Sessions" value={s.sessions} />
        <Stat label="Active days" value={s.activeDays} />
        <Stat label="Day streak" value={s.streak} />
        <Stat label="Mastered" value={s.mastered} hint="interval ≥ 21 days" />
        <Stat label="Due now" value={s.dueNow} />
      </section>

      <section className="card mb-6 p-6" aria-labelledby="chart-h">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="chart-h" className="text-2xl">
            Answers per day <span className="font-sans text-sm text-muted">· last {DAYS} days</span>
          </h2>
          <div className="flex gap-4 text-xs text-muted" aria-hidden>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-chart-solid" /> Got it
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-chart-struggle" /> Missed or retried
            </span>
          </div>
        </div>
        <div className="relative mt-4">
          <svg viewBox={`0 0 ${W + 28} ${H + 20}`} className="w-full" role="img" aria-label="Bar chart of answers per day, split into struggled and solid ratings. A table view follows.">
            {ticks.map((t) => (
              <g key={t}>
                <line x1={28} x2={W + 28} y1={H - yScale(t)} y2={H - yScale(t)} stroke="rgb(var(--rule))" strokeWidth={t === 0 ? 1 : 0.6} strokeDasharray={t === 0 ? undefined : '2 3'} />
                <text x={22} y={H - yScale(t) + 3.5} textAnchor="end" fontSize={10} fill="rgb(var(--muted))">
                  {t}
                </text>
              </g>
            ))}
            {daily.map((d, i) => {
              const x = 28 + i * bw + bw * 0.18;
              const w = bw * 0.64;
              const hSolid = yScale(d.solid);
              const hStr = yScale(d.struggle);
              const gap = d.solid && d.struggle ? 2 : 0;
              return (
                <g key={d.date} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} tabIndex={0} aria-label={`${d.date}: ${d.solid} got it, ${d.struggle} missed or retried`}>
                  <rect x={28 + i * bw} y={0} width={bw} height={H} fill={hover === i ? 'rgb(var(--rule) / 0.35)' : 'transparent'} />
                  {d.solid > 0 && <rect x={x} y={H - hSolid} width={w} height={hSolid} rx={Math.min(3, w / 2)} fill="rgb(var(--chart-solid))" />}
                  {d.struggle > 0 && <rect x={x} y={H - hSolid - hStr - gap} width={w} height={Math.max(1, hStr - 0)} rx={Math.min(3, w / 2)} fill="rgb(var(--chart-struggle))" />}
                </g>
              );
            })}
            {[0, DAYS - 1].map((i) => (
              <text key={i} x={28 + i * bw + bw / 2} y={H + 15} textAnchor={i === 0 ? 'start' : 'end'} fontSize={10} fill="rgb(var(--muted))">
                {i === 0 ? new Date(daily[i].date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : 'today'}
              </text>
            ))}
          </svg>
          {hovered && (
            <div className="pointer-events-none absolute top-0 rounded-md border border-rule bg-sheet px-3 py-2 text-xs shadow-card" style={{ left: `${Math.min(80, ((hover! + 1) / DAYS) * 100)}%` }}>
              <div className="font-medium">{new Date(hovered.date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</div>
              <div className="text-muted">
                {hovered.solid} got it · {hovered.struggle} missed/retried
              </div>
            </div>
          )}
        </div>
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-muted">Show as table</summary>
          <table className="mt-2 w-full text-left text-xs">
            <thead className="text-muted">
              <tr>
                <th className="py-1 font-medium">Day</th>
                <th className="font-medium">Got it</th>
                <th className="font-medium">Missed/retried</th>
              </tr>
            </thead>
            <tbody>
              {daily.filter((d) => d.solid + d.struggle > 0).map((d) => (
                <tr key={d.date} className="border-t border-rule/60">
                  <td className="py-1">{d.date}</td>
                  <td>{d.solid}</td>
                  <td>{d.struggle}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </section>

      <div className="mb-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="card p-6" aria-labelledby="cat-h">
          <h2 id="cat-h" className="text-2xl">Skill map</h2>
          <p className="mt-1 text-sm text-muted">Per category: answers given, share you got, and items mastered.</p>
          <ul className="mt-5 space-y-4">
            {s.byCategory.map((c) => {
              const solid = c.good + c.easy;
              const pct = c.attempts ? Math.round((solid / c.attempts) * 100) : null;
              return (
                <li key={c.category}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <a href={`#/practice/${c.category}`} className="hover:text-wine">
                      {categoryLabel(c.category)}
                    </a>
                    <span className="shrink-0 text-xs text-muted">
                      {c.attempts ? `${c.attempts} answers · ${pct}% solid` : 'not practised'} · {c.mastered}/{c.items} mastered
                    </span>
                  </div>
                  <div className="mt-1.5 flex h-2 gap-[2px] overflow-hidden rounded-full bg-rule/50">
                    {c.attempts > 0 && (
                      <>
                        <div className="h-full bg-chart-solid" style={{ width: `${(solid / c.attempts) * 100}%` }} title={`${solid} got it`} />
                        <div className="h-full bg-chart-struggle" style={{ width: `${((c.again + c.hard) / c.attempts) * 100}%` }} title={`${c.again + c.hard} missed/retried`} />
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
        <div className="space-y-6">
          <section className="card p-6" aria-labelledby="mastery-h">
            <h2 id="mastery-h" className="text-2xl">Mastery</h2>
            <ul className="mt-4 space-y-2">
              {levels.map((n, l) => (
                <li key={l} className="flex items-center justify-between text-sm">
                  <MasteryDots level={l} />
                  <span className="font-display text-xl">{n}</span>
                </li>
              ))}
            </ul>
          </section>
          <section className="card p-6" aria-labelledby="diff-h">
            <h2 id="diff-h" className="text-2xl">Recurring difficulties</h2>
            {s.difficulties.length === 0 ? (
              <p className="mt-2 text-sm text-muted">Nothing missed or retried yet.</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {s.difficulties.map((d) => {
                  const x = exById.get(d.exerciseId);
                  return (
                    <li key={d.exerciseId} className="text-sm">
                      <p className="literary line-clamp-2">{x?.original ?? d.exerciseId}</p>
                      <p className="text-xs text-muted">
                        {x ? categoryLabel(x.category) : 'removed exercise'} · {d.struggles} of {d.attempts} missed/retried
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>

      <section className="card p-6" aria-labelledby="hist-h">
        <h2 id="hist-h" className="text-2xl">Answer history</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="pb-2 font-medium">When</th>
                <th className="pb-2 font-medium">Exercise</th>
                <th className="pb-2 font-medium">Your answer</th>
                <th className="pb-2 font-medium">Check</th>
                <th className="pb-2 font-medium">Rating</th>
              </tr>
            </thead>
            <tbody>
              {[...state.attempts].reverse().slice(0, historyLimit).map((a) => {
                const x = exById.get(a.exerciseId);
                return (
                  <tr key={a.id} className="border-t border-rule/60 align-top">
                    <td className="whitespace-nowrap py-2 pr-3 text-xs text-muted">{formatDateTime(a.createdAt)}</td>
                    <td className="py-2 pr-3">
                      <span className="block text-xs text-muted">{x ? EXERCISE_TYPE_LABELS[x.type] : 'removed'}</span>
                      <span className="literary line-clamp-1">{x?.original}</span>
                    </td>
                    <td className="literary py-2 pr-3">{a.revealedWithoutAnswer ? <em className="text-muted">revealed</em> : a.answer}</td>
                    <td className="py-2 pr-3 text-xs">{a.autoCheck === 'match' ? '✓' : a.autoCheck === 'no-match' ? '✗' : '—'}</td>
                    <td className="py-2 text-xs capitalize">{a.rating}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {state.attempts.length > historyLimit && (
          <button className="btn-ghost mt-3 text-sm" onClick={() => setHistoryLimit((n) => n + 50)}>
            Show more
          </button>
        )}
      </section>
      {resetDialog}
    </div>
  );
}
