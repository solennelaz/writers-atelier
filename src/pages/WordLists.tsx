import { ArrowLeft, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { MasteryDots, PageHeader } from '../components/ui';
import { categoryLabel } from '../content/categories';
import { WORD_LISTS, type WordList } from '../content/wordLists';
import { masteryLevel } from '../lib/scheduler';
import { wordCardId } from '../lib/wordCards';
import { navigate } from '../state/router';
import { useStore } from '../state/store';

export default function WordLists({ listId }: { listId: string | null }) {
  const list = WORD_LISTS.find((l) => l.id === listId);
  return list ? <ListView list={list} /> : <Index />;
}

function useListProgress() {
  const { state } = useStore();
  return (list: WordList) => {
    const levels = list.words.map((w) => masteryLevel(state.schedules[wordCardId(list.id, w.word)]));
    return { practised: levels.filter((l) => l > 0).length, levels };
  };
}

function Index() {
  const progress = useListProgress();
  return (
    <div>
      <PageHeader eyebrow="Vocabulary" title="Word Lists">
        Words by topic, each with what it adds and an example. Read a list, then practise it: once you have seen a word, its reviews come back in Today’s practice.
      </PageHeader>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {WORD_LISTS.map((l) => {
          const { practised } = progress(l);
          return (
            <li key={l.id}>
              <a href={`#/words/${l.id}`} className="card block h-full p-5 transition-all hover:-translate-y-0.5 hover:border-wine/30">
                <span className="font-display text-xl">{l.title}</span>
                <span className="mt-1 block text-sm text-muted">{l.blurb}</span>
                <span className="literary mt-3 block truncate text-sm italic text-muted">{l.words.slice(0, 5).map((w) => w.word).join(' · ')}…</span>
                <span className="mt-3 block text-xs text-muted">
                  {l.words.length} words · {practised} practised
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function ListView({ list }: { list: WordList }) {
  const progress = useListProgress();
  const { levels, practised } = progress(list);
  // Self-test: hide the words and read the meanings, or the other way round.
  const [hide, setHide] = useState<'none' | 'words' | 'meanings'>('none');
  const [shown, setShown] = useState<Set<string>>(new Set());
  const reveal = (w: string) => setShown((s) => new Set(s).add(w));
  const setMode = (m: typeof hide) => {
    setHide(m);
    setShown(new Set());
  };

  return (
    <div>
      <a href="#/words" className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-wine">
        <ArrowLeft size={14} /> All word lists
      </a>
      <PageHeader
        eyebrow={categoryLabel(list.category)}
        title={list.title}
        actions={
          <button className="btn-primary" onClick={() => navigate('practice', `words:${list.id}`)}>
            Practise this list <ArrowRight size={16} />
          </button>
        }
      >
        {list.blurb} {practised} of {list.words.length} practised.
      </PageHeader>

      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm" role="group" aria-label="Self-test">
        <span className="text-muted">Test yourself:</span>
        {(
          [
            ['none', 'Show all', Eye],
            ['words', 'Hide the words', EyeOff],
            ['meanings', 'Hide the meanings', EyeOff],
          ] as const
        ).map(([id, label, Icon]) => (
          <button key={id} className={hide === id ? 'btn-secondary border-wine/40 text-wine' : 'btn-ghost'} aria-pressed={hide === id} onClick={() => setMode(id)}>
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      <ul className="card divide-y divide-rule">
        {list.words.map((w, i) => {
          const open = hide === 'none' || shown.has(w.word);
          const hidden = (part: 'words' | 'meanings') => hide === part && !open;
          return (
            <li key={w.word} className="grid gap-1 px-5 py-4 sm:grid-cols-[11rem_1fr] sm:gap-6">
              <div className="flex items-start justify-between gap-3 sm:flex-col sm:justify-start">
                {hidden('words') ? (
                  <button className="font-display text-xl text-muted underline decoration-dotted underline-offset-4 hover:text-wine" onClick={() => reveal(w.word)}>
                    Reveal
                  </button>
                ) : (
                  <span className="font-display text-xl">{w.word}</span>
                )}
                <MasteryDots level={levels[i]} />
              </div>
              {hidden('meanings') ? (
                <button className="self-start text-left text-sm text-muted underline decoration-dotted underline-offset-4 hover:text-wine" onClick={() => reveal(w.word)}>
                  What does it add? Reveal
                </button>
              ) : (
                <div>
                  <p className="text-sm">{w.sense}</p>
                  {(() => {
                    const ex = hidden('words') ? blankWord(w.example, w.word) : w.example;
                    return ex && <p className="literary mt-1 italic text-muted">“{ex}”</p>;
                  })()}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** The example with the word (in any form: strode, knelt…) replaced by a gap; null if it can't be found. */
export function blankWord(example: string, word: string): string | null {
  const re = new RegExp(`\\b${word.split(' ')[0].slice(0, 3)}\\w*`, 'i');
  return re.test(example) ? example.replace(re, '___') : null;
}
