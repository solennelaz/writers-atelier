import { safeUrl } from '../lib/safeUrl';
import { BookmarkPlus, ExternalLink, Highlighter, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { Chip, Confirm, Empty, Modal, PageHeader } from '../components/ui';
import { blankEntry, upsertEntry } from '../lib/actions';
import { formatDate } from '../lib/dates';
import { newId } from '../lib/ids';
import { useStore } from '../state/store';
import type { Excerpt } from '../types';

const blank = (): Excerpt => {
  const now = new Date().toISOString();
  return { id: newId('exc'), text: '', source: '', isOwnWriting: false, construction: '', structureNote: '', imitations: [], createdAt: now, updatedAt: now };
};

function Highlighted({ text, phrase }: { text: string; phrase: string }) {
  const i = phrase ? text.toLowerCase().indexOf(phrase.toLowerCase()) : -1;
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded bg-gold/25 px-0.5 text-ink">{text.slice(i, i + phrase.length)}</mark>
      {text.slice(i + phrase.length)}
    </>
  );
}

export default function ReadingLab() {
  const { state, update } = useStore();
  const [editing, setEditing] = useState<Excerpt | null>(null);
  const [deleting, setDeleting] = useState<Excerpt | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  const save = (x: Excerpt) => {
    update((s) => {
      const exists = s.excerpts.some((e) => e.id === x.id);
      // Saving a highlight from the inbox means it has been studied.
      const stamped: Excerpt = { ...x, status: x.status === 'inbox' ? 'studied' : x.status, updatedAt: new Date().toISOString() };
      return { ...s, excerpts: exists ? s.excerpts.map((e) => (e.id === x.id ? stamped : e)) : [stamped, ...s.excerpts] };
    });
    setEditing(null);
  };
  const inbox = state.excerpts.filter((x) => x.status === 'inbox');
  const studied = state.excerpts.filter((x) => x.status !== 'inbox');
  const setExcerpt = (id: string, fn: (x: Excerpt) => Excerpt) => update((s) => ({ ...s, excerpts: s.excerpts.map((e) => (e.id === id ? fn(e) : e)) }));

  return (
    <div>
      <PageHeader
        eyebrow="Highlights & imitations"
        title="Reading Highlights"
        actions={
          <button className="btn-primary" onClick={() => setEditing(blank())}>
            <Plus size={16} /> Save an excerpt
          </button>
        }
      >
        Keep a short passage you admire — from a book or from your own work — name the construction that makes it work, then write your own sentences on the same frame.
      </PageHeader>

      {inbox.length > 0 && (
        <section className="mb-10" aria-labelledby="inbox-h">
          <h2 id="inbox-h" className="mb-1 flex items-center gap-2 text-2xl">
            <Highlighter size={20} className="text-gold" /> To study <span className="font-sans text-sm text-muted">({inbox.length})</span>
          </h2>
          <p className="mb-4 text-sm text-muted">Sentences you highlighted while reading. Name what makes each one work, then write your own on the same frame.</p>
          <ul className="grid gap-3 md:grid-cols-2">
            {inbox.map((x) => (
              <li key={x.id} className="card flex flex-col p-5">
                <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-muted">
                  {x.dietDay !== undefined && <Chip tone="gold">Day {x.dietDay}{x.theme ? ` · ${x.theme}` : ''}</Chip>}
                  <span>{x.source}</span>
                </div>
                <blockquote className="literary flex-1 border-l-2 border-gold/60 pl-4 italic">{x.text}</blockquote>
                {x.highlightNote && <p className="mt-2 text-sm text-muted">Your note: {x.highlightNote}</p>}
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button className="btn-primary py-1.5" onClick={() => setEditing(x)}>
                    Study it
                  </button>
                  {safeUrl(x.url) && (
                    <a className="btn-ghost py-1.5" href={safeUrl(x.url)} target="_blank" rel="noreferrer">
                      <ExternalLink size={14} /> Source
                    </a>
                  )}
                  <button className="btn-ghost ml-auto py-1.5" aria-label="Dismiss highlight" onClick={() => setDeleting(x)}>
                    <X size={14} /> Dismiss
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {studied.length === 0 && inbox.length === 0 ? (
        <Empty title="No excerpts yet" action={<button className="btn-primary" onClick={() => setEditing(blank())}>Save your first excerpt</button>}>
          The lab ships empty on purpose: quotations are yours to choose. Keep them short (a sentence or two); they stay in your private storage. In the published version, sentences you highlight with Hypothesis while reading arrive here automatically.
        </Empty>
      ) : (
        <ul className="space-y-6">
          {studied.map((x) => (
            <li key={x.id} className="card p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Chip tone={x.isOwnWriting ? 'wine' : 'gold'}>{x.isOwnWriting ? 'My writing' : 'Reading'}</Chip>
                  {x.dietDay !== undefined && <Chip tone="gold">Day {x.dietDay}{x.theme ? ` · ${x.theme}` : ''}</Chip>}
                  {safeUrl(x.url) ? (
                    <a className="text-sm text-muted underline decoration-rule underline-offset-2 hover:text-ink" href={safeUrl(x.url)} target="_blank" rel="noreferrer">
                      {x.source || 'Source'}
                    </a>
                  ) : (
                    <span className="text-sm text-muted">{x.source || 'Source not noted'}</span>
                  )}
                  <span className="text-xs text-muted">· {formatDate(x.createdAt)}</span>
                </div>
                <div className="flex gap-1">
                  <button className="btn-ghost p-2" aria-label="Edit excerpt" onClick={() => setEditing(x)}>
                    <Pencil size={15} />
                  </button>
                  <button className="btn-ghost p-2 text-wine" aria-label="Delete excerpt" onClick={() => setDeleting(x)}>
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
              <blockquote className="literary mt-4 border-l-2 border-gold/60 pl-5 text-lg italic leading-relaxed">
                <Highlighted text={x.text} phrase={x.construction} />
              </blockquote>
              {(x.construction || x.structureNote) && (
                <div className="mt-4 grid gap-1 text-sm">
                  {x.construction && (
                    <p>
                      <span className="label inline">Construction · </span>
                      <span className="font-medium text-wine">{x.construction}</span>
                    </p>
                  )}
                  {x.structureNote && <p className="text-muted">{x.structureNote}</p>}
                </div>
              )}
              <div className="mt-5 border-t border-rule pt-5">
                <h3 className="font-display text-xl">My imitations</h3>
                {x.imitations.length === 0 && <p className="mt-1 text-sm text-muted">None yet. Write a sentence of your own on the same frame — new subject, same grammar.</p>}
                <ol className="mt-2 space-y-2">
                  {x.imitations.map((im) => (
                    <li key={im.id} className="group flex items-start justify-between gap-3">
                      <p className="literary">{im.text}</p>
                      <button
                        className="text-muted opacity-0 transition-opacity hover:text-wine focus:opacity-100 group-hover:opacity-100"
                        aria-label="Remove imitation"
                        onClick={() => setExcerpt(x.id, (e) => ({ ...e, imitations: e.imitations.filter((i) => i.id !== im.id) }))}
                      >
                        <Trash2 size={14} />
                      </button>
                    </li>
                  ))}
                </ol>
                <ImitationForm onAdd={(text) => setExcerpt(x.id, (e) => ({ ...e, imitations: [...e.imitations, { id: newId('imi'), text, createdAt: new Date().toISOString() }], updatedAt: new Date().toISOString() }))} />
                {x.construction && (
                  <button
                    className="btn-ghost mt-3 text-sm"
                    onClick={() => {
                      update((s) =>
                        upsertEntry(s, {
                          ...blankEntry(),
                          original: x.text,
                          correction: null,
                          classification: 'intentional',
                          pattern: x.construction,
                          explanation: x.structureNote,
                          category: 'rhythm-emphasis',
                          provenance: x.isOwnWriting ? { kind: 'user', work: x.source || undefined } : { kind: 'user', work: x.source ? `Reading: ${x.source}` : 'Reading' },
                          learnerSentence: x.imitations[x.imitations.length - 1]?.text,
                          tags: ['reading highlights'],
                        }),
                      );
                      setSaved(x.id);
                    }}
                  >
                    <BookmarkPlus size={15} /> Add this construction to Common Patterns
                  </button>
                )}
                {saved === x.id && <p className="mt-1 text-sm text-sage">Added. Adjust its category in Common Patterns.</p>}
              </div>
            </li>
          ))}
        </ul>
      )}
      {editing && <ExcerptEditor excerpt={editing} onSave={save} onClose={() => setEditing(null)} />}
      <Confirm
        open={!!deleting}
        title={deleting?.status === 'inbox' ? 'Dismiss this highlight?' : 'Delete this excerpt?'}
        body={deleting?.status === 'inbox' ? 'It will be removed from the atelier. The highlight itself stays in Hypothesis.' : 'The excerpt and your imitations will be removed.'}
        confirmLabel={deleting?.status === 'inbox' ? 'Dismiss' : 'Delete'}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && update((s) => ({ ...s, excerpts: s.excerpts.filter((e) => e.id !== deleting.id) }))}
      />
    </div>
  );
}

function ImitationForm({ onAdd }: { onAdd: (t: string) => void }) {
  const [t, setT] = useState('');
  return (
    <form
      className="mt-3 flex flex-col gap-2 sm:flex-row"
      onSubmit={(e) => {
        e.preventDefault();
        if (t.trim()) onAdd(t.trim());
        setT('');
      }}
    >
      <label className="flex-1">
        <span className="sr-only">New imitation</span>
        <textarea rows={2} className="input literary" placeholder="Your sentence, same structure…" value={t} onChange={(e) => setT(e.target.value)} />
      </label>
      <button className="btn-secondary self-start" disabled={!t.trim()}>
        <Plus size={15} /> Add
      </button>
    </form>
  );
}

function ExcerptEditor({ excerpt, onSave, onClose }: { excerpt: Excerpt; onSave: (x: Excerpt) => void; onClose: () => void }) {
  const [x, setX] = useState(excerpt);
  const set = <K extends keyof Excerpt>(k: K, v: Excerpt[K]) => setX((e) => ({ ...e, [k]: v }));
  return (
    <Modal open onClose={onClose} title={excerpt.text ? 'Edit excerpt' : 'Save an excerpt'} wide>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (x.text.trim()) onSave({ ...x, text: x.text.trim() });
        }}
      >
        <label className="block">
          <span className="label">Excerpt *</span>
          <textarea required rows={4} className="input literary" value={x.text} onChange={(e) => set('text', e.target.value)} />
          <span className="mt-1 block text-xs text-muted">Keep quotations short — a sentence or two is enough to study a construction.</span>
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="label">Source</span>
            <input className="input" value={x.source} onChange={(e) => set('source', e.target.value)} placeholder="Author, title" />
          </label>
          <label className="flex items-center gap-2 self-end pb-2 text-sm">
            <input type="checkbox" checked={x.isOwnWriting} onChange={(e) => set('isOwnWriting', e.target.checked)} /> This is my own writing
          </label>
        </div>
        <label className="block">
          <span className="label">The construction (exact phrase, highlighted in the excerpt)</span>
          <input className="input" value={x.construction} onChange={(e) => set('construction', e.target.value)} placeholder="e.g. not that…, but that…" />
        </label>
        <label className="block">
          <span className="label">How the structure works</span>
          <textarea rows={2} className="input" value={x.structureNote} onChange={(e) => set('structureNote', e.target.value)} placeholder="e.g. negation, then correction; the second clause carries the stress" />
        </label>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn-primary">Save</button>
        </div>
      </form>
    </Modal>
  );
}
