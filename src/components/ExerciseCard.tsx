import { ArrowRight, BookmarkPlus, Check, Eye, RotateCcw, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { EXERCISE_TYPE_LABELS, categoryLabel } from '../content/categories';
import { entryFromExercise, upsertEntry } from '../lib/actions';
import { CHOICE_TYPES, CLOSED_TYPES, checkChoice, checkClosed, closestReference, fillGap, wordDiff } from '../lib/answers';
import { nextInterval } from '../lib/scheduler';
import { useStore } from '../state/store';
import type { AutoCheck, Exercise, Rating } from '../types';
import { ClassBadge, SampleBadge } from './ui';

export interface Outcome {
  answer: string;
  autoCheck: AutoCheck;
  revealedWithoutAnswer: boolean;
  rating: Rating;
}

// Open answers can't be checked, so the writer says whether she had it. Two choices only.
const SELF_RATINGS: { id: Rating; label: string; key: string; tone: string }[] = [
  { id: 'again', label: 'Not yet', key: '1', tone: 'border-wine/40 text-wine hover:bg-wine/10' },
  { id: 'good', label: 'I had it', key: '2', tone: 'border-sage/50 text-sage hover:bg-sage/10' },
];

const fmtInterval = (d: number) => (d === 0 ? '~10 min' : d === 1 ? '1 day' : d < 30 ? `${d} days` : `${Math.round(d / 30)} mo`);

export default function ExerciseCard({ exercise: ex, onDone }: { exercise: Exercise; onDone: (o: Outcome) => void }) {
  const { state, update } = useStore();
  const [answer, setAnswer] = useState('');
  const [choice, setChoice] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [showWhy, setShowWhy] = useState(false);
  const [savedNote, setSavedNote] = useState<string | null>(null);
  const [missedOnce, setMissedOnce] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement & HTMLInputElement>(null);
  const decisionRef = useRef<HTMLDivElement>(null);

  const isClosed = CLOSED_TYPES.has(ex.type);
  const isChoice = CHOICE_TYPES.has(ex.type);
  const isStylistic = ex.type === 'stylistic-choice';
  const open = !isClosed && !isChoice;
  const finished = submitted || revealed;

  const closedOk = isClosed && submitted ? checkClosed(ex, answer) : null;
  const choiceOk = isChoice && submitted && choice ? checkChoice(ex, choice) : null;
  const autoCheck: AutoCheck = closedOk !== null ? (closedOk ? 'match' : 'no-match') : choiceOk !== null ? (choiceOk ? 'match' : 'no-match') : 'not-applicable';
  const schedule = state.schedules[ex.id];
  const prevSched = { intervalDays: schedule?.intervalDays ?? 0, ease: schedule?.ease ?? 2.5, reps: schedule?.reps ?? 0 };

  useEffect(() => inputRef.current?.focus(), [ex.id]);

  const canSubmit = isChoice ? !!choice : answer.trim().length > 0;
  const submit = () => canSubmit && setSubmitted(true);
  const tryAgain = () => {
    if (autoCheck === 'no-match') setMissedOnce(true);
    setSubmitted(false);
    setRevealed(false);
    setShowWhy(false);
    if (isChoice) setChoice(null);
    setTimeout(() => inputRef.current?.focus());
  };
  const rate = (rating: Rating) =>
    onDone({
      answer: isChoice ? [choice, answer.trim()].filter(Boolean).join(' — ') : answer,
      autoCheck: revealed && !submitted ? 'not-applicable' : autoCheck,
      revealedWithoutAnswer: revealed && !submitted,
      rating,
    });

  // Checked items rate themselves: right first time → good, right after a retry → hard,
  // wrong or revealed → again. Only open answers ask the writer.
  const skipped = revealed && !submitted;
  const selfRated = open && !skipped;
  const autoRating: Rating = skipped ? 'again' : isStylistic ? 'good' : autoCheck === 'match' ? (missedOnce ? 'hard' : 'good') : 'again';

  // Keyboard: Cmd/Ctrl+Enter submits; once feedback shows, Enter moves on (1/2 for open answers).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return; // the Enter that just checked the answer
      const t = e.target as HTMLInputElement;
      const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName) && !t.readOnly && t.type !== 'radio';
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !finished) {
        e.preventDefault();
        submit();
      } else if (finished && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const r = selfRated ? SELF_RATINGS.find((x) => x.key === e.key)?.id : e.key === 'Enter' ? autoRating : undefined;
        if (r) {
          e.preventDefault();
          rate(r);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // On a small screen, bring the "Did you have it?" / Next row into view once feedback shows.
  useEffect(() => {
    if (finished) decisionRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [finished]);

  const linkedEntry = ex.sourceEntryId ? state.notebook.find((e) => e.id === ex.sourceEntryId) : undefined;
  const saveToNotebook = () => {
    if (linkedEntry) {
      if (open && answer.trim()) {
        update((s) => upsertEntry(s, { ...linkedEntry, learnerSentence: answer.trim() }));
        setSavedNote('Your sentence was saved to the pattern.');
      } else setSavedNote('This construction is already in Common Patterns.');
      return;
    }
    update((s) => upsertEntry(s, entryFromExercise(ex, open ? answer : '')));
    setSavedNote('Saved to Common Patterns.');
  };

  const references = [ex.suggestedAnswer, ...ex.acceptableAlternatives];
  // One gap: type the missing word inside the sentence itself, not in a separate box.
  const gapParts = isClosed ? ex.original.split('___') : [];
  const inlineGap = gapParts.length === 2;
  const gapInput = (
    <input
      ref={inputRef}
      aria-label="The missing word"
      className="mx-1 inline-block rounded-none border-0 border-b-2 border-wine/60 bg-wine/5 px-1 py-0 not-italic text-wine outline-none focus:border-wine read-only:bg-transparent"
      style={{ width: `${Math.max(4, answer.length + 1.5)}ch` }}
      value={answer}
      readOnly={finished}
      autoComplete="off"
      autoCapitalize="off"
      autoCorrect="off"
      spellCheck={false}
      enterKeyHint="done"
      onChange={(e) => setAnswer(e.target.value)}
      onKeyDown={(e) => e.key === 'Enter' && !finished && (e.preventDefault(), submit())}
    />
  );
  const closest = open && answer.trim() ? closestReference(ex, answer) : null;

  // Right first time: Next comes straight after the verdict, above the reference, so it is on screen.
  const gotIt = closedOk === true || choiceOk === true;
  const decision = (
      <div ref={decisionRef}>
      {selfRated ? (
        <div>
          <p className="label">Did you have it?</p>
          <div className="grid grid-cols-2 gap-2 sm:max-w-md">
            {SELF_RATINGS.map((r) => (
              <button key={r.id} className={`btn flex-col gap-0 border bg-sheet py-2.5 ${r.tone}`} onClick={() => rate(r.id)}>
                <span>
                  {r.label} <kbd className="ml-1 text-[10px] opacity-60">{r.key}</kbd>
                </span>
                <span className="text-[11px] font-normal opacity-75">back in {fmtInterval(nextInterval(prevSched, r.id))}</span>
              </button>
            ))}
          </div>
          <p className="mt-2 hidden text-xs text-muted sm:block">“I had it” if yours says the same thing naturally, even in other words.</p>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <button className="btn-primary" onClick={() => rate(autoRating)}>
            Next <ArrowRight size={16} />
          </button>
          <span className="text-xs text-muted">Back in {fmtInterval(nextInterval(prevSched, autoRating))}<span className="max-sm:hidden"> · Enter</span></span>
        </div>
      )}
      </div>
  );

  return (
    <article className="card p-4 sm:p-8" aria-labelledby={`ex-${ex.id}`}>
      <div className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted sm:mb-4">
        <span className="eyebrow">{EXERCISE_TYPE_LABELS[ex.type]}</span>
        <span>·</span>
        <span>{categoryLabel(ex.category)}</span>
        <span>·</span>
        <span>{'●'.repeat(ex.difficulty)}{'○'.repeat(3 - ex.difficulty)}</span>
        {ex.isSample && <SampleBadge />}
      </div>
      <h2 id={`ex-${ex.id}`} className="font-sans text-base font-medium">
        {ex.prompt}
      </h2>
      <blockquote className="literary mt-3 border-l-2 border-gold/60 pl-3 text-base italic sm:mt-4 sm:pl-4 sm:text-lg">
        {inlineGap ? (
          <>
            {gapParts[0]}
            {gapInput}
            {gapParts[1]}
          </>
        ) : (
          ex.original
        )}
      </blockquote>

      {/* Answer area (hidden once revealed with nothing typed, to keep a phone screen free) */}
      <div className={`mt-4 sm:mt-6 ${(finished && open && !answer.trim()) || (isClosed && inlineGap) ? 'hidden' : ''}`}>
        {isChoice ? (
          <fieldset disabled={finished}>
            <legend className="sr-only">Options</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {ex.options?.map((o) => {
                const picked = choice === o.text;
                const right = finished && ex.correctOptions?.includes(o.text);
                const wrong = finished && picked && ex.correctOptions?.length && !ex.correctOptions.includes(o.text);
                return (
                  <label
                    key={o.text}
                    className={`flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2 transition-colors sm:px-4 sm:py-3 ${
                      right ? 'border-sage bg-sage/10' : wrong ? 'border-wine/60 bg-wine/5' : picked ? 'border-wine/50 bg-wine-soft/50' : 'border-rule hover:border-wine/30'
                    }`}
                  >
                    <input type="radio" name={`opt-${ex.id}`} className="mt-1.5 accent-[rgb(var(--wine))]" checked={picked} onChange={() => setChoice(o.text)} />
                    <span>
                      <span className="literary">{o.text}</span>
                      {finished && o.effect && <span className="mt-1 block text-sm text-muted">{o.effect}</span>}
                    </span>
                  </label>
                );
              })}
            </div>
            {isStylistic && (
              <label className="mt-4 block">
                <span className="label">What effect does your choice have? (optional, but it is the point)</span>
                <textarea ref={inputRef} rows={2} className="input" value={answer} onChange={(e) => setAnswer(e.target.value)} />
              </label>
            )}
          </fieldset>
        ) : isClosed && inlineGap ? null : isClosed ? (
          <label className="block max-w-sm">
            <span className="label">Your answer</span>
            <input
              ref={inputRef}
              className="input literary"
              value={answer}
              readOnly={finished}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              onChange={(e) => setAnswer(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !finished && (e.preventDefault(), submit())}
            />
          </label>
        ) : (
          <label className="block">
            <span className="label">Your version</span>
            <textarea ref={inputRef} rows={3} className="input literary max-sm:h-[4.5rem]" value={answer} readOnly={finished} onChange={(e) => setAnswer(e.target.value)} />
            <span className="mt-1 hidden text-xs text-muted sm:block">No single right answer here — you’ll compare with reference phrasings, then say whether you had it.</span>
          </label>
        )}
      </div>

      {!finished && (
        <div className="mt-3 flex flex-wrap gap-2 sm:mt-5">
          <button className="btn-primary" onClick={submit} disabled={!canSubmit}>
            <Check size={16} /> {open ? 'Compare' : 'Check'}
          </button>
          <button className="btn-ghost" onClick={() => setRevealed(true)}>
            <Eye size={16} /> Reveal<span className="hidden sm:inline"> without answering</span>
          </button>
          <span className="hidden self-center text-xs text-muted sm:inline">⌘/Ctrl + Enter</span>
        </div>
      )}

      {/* Feedback */}
      {finished && (
        <div className="fade-in mt-4 space-y-4 border-t border-rule pt-4 sm:mt-6 sm:space-y-5 sm:pt-6" aria-live="polite">
          {closedOk !== null && (
            <Verdict ok={closedOk} okText={`Yes — “${fillGap(ex.original, answer)}”`} noText="Not what the reference expects. Compare below, then try again or move on." />
          )}
          {choiceOk !== null && <Verdict ok={choiceOk} okText="That’s the natural choice." noText={`The idiomatic choice here is “${ex.correctOptions?.join('” / “')}”.`} />}
          {gotIt && decision}
          {isStylistic && submitted && <p className="text-sm text-muted">There is no wrong answer. Read each option’s effect and decide whether yours does what you wanted.</p>}

          {open && submitted && closest && (
            <div>
              <p className="label">Your version, compared with the closest reference</p>
              <p className="literary rounded-lg bg-paper/60 p-3 leading-loose">
                {wordDiff(answer, closest).map((p, i) => (
                  <span
                    key={i}
                    className={p.type === 'added' ? 'rounded bg-sage/15 px-0.5 text-sage' : p.type === 'removed' ? 'rounded bg-wine/10 px-0.5 text-wine line-through decoration-wine/40' : ''}
                  >
                    {p.text}{' '}
                  </span>
                ))}
              </p>
              <p className="mt-1 text-xs text-muted">
                <span className="text-wine line-through">struck</span> = only in yours · <span className="text-sage">green</span> = only in the reference. Differences are not mistakes in themselves.
              </p>
            </div>
          )}

          {!isStylistic && (
            <div>
              <p className="label">{references.length > 1 ? 'Reference answers (all valid)' : 'Reference answer'}</p>
              <ul className="space-y-1">
                {references.map((r) => (
                  <li key={r} className="literary">
                    {isClosed ? fillGap(ex.original, r) : r}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {!gotIt && decision}
          <div className="flex flex-wrap gap-1 sm:gap-2">
            <button className="btn-ghost max-sm:px-2" onClick={tryAgain}>
              <RotateCcw size={15} /> Try again
            </button>
            <button className="btn-ghost max-sm:px-2" onClick={() => setShowWhy((s) => !s)} aria-expanded={showWhy}>
              {showWhy ? 'Hide' : 'Show'} <span className="max-sm:hidden">explanation</span><span className="sm:hidden">why</span>
            </button>
            <button className="btn-ghost max-sm:px-2" onClick={saveToNotebook}>
              <BookmarkPlus size={15} /> Save<span className="max-sm:hidden"> to Common Patterns</span>
            </button>
          </div>
          {savedNote && <p className="text-sm text-sage">{savedNote}</p>}
          {showWhy && (
            <div className="fade-in rounded-lg border border-rule bg-paper/50 p-4">
              <div className="mb-2">
                <ClassBadge c={ex.classification} />
              </div>
              <p className="text-sm">{ex.explanation}</p>
              {linkedEntry && (
                <a className="mt-2 inline-block text-sm text-wine hover:underline" href={`#/notebook/${linkedEntry.id}`} target="_self">
                  Common Patterns: {linkedEntry.pattern}
                </a>
              )}
            </div>
          )}

        </div>
      )}
    </article>
  );
}

function Verdict({ ok, okText, noText }: { ok: boolean; okText: string; noText: string }) {
  return (
    <p className={`flex items-start gap-2 rounded-lg px-4 py-3 text-sm ${ok ? 'bg-sage/10 text-sage' : 'bg-wine/5 text-wine'}`}>
      {ok ? <Check size={17} className="mt-0.5 shrink-0" /> : <X size={17} className="mt-0.5 shrink-0" />}
      <span>{ok ? okText : noText}</span>
    </p>
  );
}
