import { Archive, ArchiveRestore, Feather, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import EntryEditor from '../components/EntryEditor';
import { ClassBadge, Chip, Confirm, Empty, MasteryDots, Modal, PageHeader, SampleBadge } from '../components/ui';
import { CATEGORIES, CLASSIFICATIONS, categoryLabel } from '../content/categories';
import { blankEntry, upsertEntry } from '../lib/actions';
import { formatDate, relativeDue } from '../lib/dates';
import { exercisesForEntry } from '../lib/exercises';
import { provenanceLabel } from '../lib/markdown';
import { masteryLevel } from '../lib/scheduler';
import { navigate } from '../state/router';
import { useStore } from '../state/store';
import type { Exercise, NotebookEntry, ReviewSchedule } from '../types';

export function entryProgress(entry: NotebookEntry, exercises: Exercise[], schedules: Record<string, ReviewSchedule>) {
  const linked = exercisesForEntry(entry.id, exercises);
  const reviewed = linked.map((x) => schedules[x.id]).filter(Boolean);
  const level = reviewed.length ? Math.min(...reviewed.map((s) => masteryLevel(s))) : 0;
  const nextDue = reviewed.map((s) => s.dueAt).sort()[0] ?? null;
  return { linked, level, nextDue };
}

type Status = 'active' | 'archived' | 'all';

export default function Notebook({ focusId }: { focusId: string | null }) {
  const { state, update, exercises } = useStore();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [cls, setCls] = useState('');
  const [source, setSource] = useState('');
  const [tag, setTag] = useState('');
  const [status, setStatus] = useState<Status>('active');
  const [editing, setEditing] = useState<{ entry: NotebookEntry; isNew: boolean } | null>(null);
  const [viewing, setViewing] = useState<string | null>(focusId);
  const [deleting, setDeleting] = useState<NotebookEntry | null>(null);
  useEffect(() => setViewing(focusId), [focusId]);

  const sources = useMemo(() => [...new Set(state.notebook.map((e) => provenanceLabel(e.provenance)))].sort(), [state.notebook]);
  const tags = useMemo(() => [...new Set(state.notebook.flatMap((e) => e.tags))].sort(), [state.notebook]);

  const filtered = state.notebook.filter((e) => {
    if (status === 'active' && e.archived) return false;
    if (status === 'archived' && !e.archived) return false;
    if (cat && e.category !== cat) return false;
    if (cls && e.classification !== cls) return false;
    if (source && provenanceLabel(e.provenance) !== source) return false;
    if (tag && !e.tags.includes(tag)) return false;
    if (q) {
      const hay = [e.original, e.correction, e.pattern, e.explanation, e.learnerSentence, ...e.alternatives, ...e.tags].join(' ').toLowerCase();
      if (!q.toLowerCase().split(/\s+/).every((w) => hay.includes(w))) return false;
    }
    return true;
  });

  const save = (entry: NotebookEntry) => {
    update((s) => upsertEntry(s, entry));
    setEditing(null);
  };
  const toggleArchive = (e: NotebookEntry) => update((s) => upsertEntry(s, { ...e, archived: !e.archived }));
  const markIntentional = (e: NotebookEntry) =>
    update((s) => upsertEntry(s, { ...e, classification: 'intentional', correction: null, alternatives: e.correction ? [e.correction, ...e.alternatives] : e.alternatives }));
  const viewed = state.notebook.find((e) => e.id === viewing) ?? null;
  const anyFilter = q || cat || cls || source || tag || status !== 'active';

  return (
    <div>
      <PageHeader
        eyebrow="Your constructions, corrections and keepers"
        title="Common Patterns"
        actions={
          <button className="btn-primary" onClick={() => setEditing({ entry: blankEntry(), isNew: true })}>
            <Plus size={16} /> Add construction
          </button>
        }
      >
        Every correction, near-miss and deliberate choice, filed by the skill underneath it. Entries marked{' '}
        <SampleBadge /> came with the atelier; “illustrative” ones still need you to confirm their source; “pattern practice” ones extend a pattern you’re learning and don’t come from your writing.
      </PageHeader>

      <div className="card mb-6 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="relative sm:col-span-2 lg:col-span-4">
          <span className="sr-only">Search</span>
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input className="input pl-9" placeholder="Search wording, pattern, tags…" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <Select label="Category" value={cat} onChange={setCat} options={CATEGORIES.map((c) => [c.id, c.label])} />
        <Select label="Classification" value={cls} onChange={setCls} options={CLASSIFICATIONS.map((c) => [c.id, c.label])} />
        <Select label="Source" value={source} onChange={setSource} options={sources.map((s) => [s, s])} />
        <Select label="Tag" value={tag} onChange={setTag} options={tags.map((t) => [t, t])} />
        <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-2 lg:col-span-4">
          <div className="flex gap-1 rounded-lg border border-rule p-0.5 text-sm" role="radiogroup" aria-label="Status">
            {(['active', 'archived', 'all'] as Status[]).map((s) => (
              <button key={s} role="radio" aria-checked={status === s} onClick={() => setStatus(s)} className={`rounded-md px-3 py-1 capitalize ${status === s ? 'bg-wine-soft text-wine' : 'text-muted hover:text-ink'}`}>
                {s}
              </button>
            ))}
          </div>
          <span className="text-sm text-muted">
            {filtered.length} entr{filtered.length === 1 ? 'y' : 'ies'}
            {anyFilter && (
              <button
                className="ml-3 text-wine hover:underline"
                onClick={() => {
                  setQ('');
                  setCat('');
                  setCls('');
                  setSource('');
                  setTag('');
                  setStatus('active');
                }}
              >
                Clear filters
              </button>
            )}
          </span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <Empty title={state.notebook.length ? 'No entries match' : 'Your notebook is empty'}>
          {state.notebook.length ? 'Try clearing a filter.' : 'Add a construction, or restore the sample entries in Settings.'}
        </Empty>
      ) : (
        <ul className="space-y-3">
          {filtered.map((e) => {
            const { level, nextDue } = entryProgress(e, exercises, state.schedules);
            return (
              <li key={e.id} className={`card group p-5 transition-shadow hover:shadow-lg ${e.archived ? 'opacity-60' : ''}`}>
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <button className="min-w-0 flex-1 text-left" onClick={() => setViewing(e.id)}>
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <ClassBadge c={e.classification} note={e.classificationNote} />
                      <span className="text-xs text-muted">{categoryLabel(e.category)}</span>
                      {e.isSample && <SampleBadge />}
                      {e.provenance.kind === 'illustrative' && <Chip tone="gold">source unverified</Chip>}
                      {e.provenance.kind === 'pattern' && <Chip>pattern practice</Chip>}
                      {e.archived && <Chip>archived</Chip>}
                    </div>
                    <p className={`literary ${e.correction ? 'text-muted line-through decoration-wine/30' : ''}`}>{e.original}</p>
                    {e.correction && <p className="literary mt-1">{e.correction}</p>}
                    {e.pattern && <p className="mt-2 text-sm font-medium text-wine">{e.pattern}</p>}
                  </button>
                  <div className="flex shrink-0 flex-row items-center justify-between gap-3 md:flex-col md:items-end">
                    <MasteryDots level={level} />
                    <span className="text-xs text-muted">{nextDue ? `Review ${relativeDue(nextDue)}` : 'Not practised yet'}</span>
                    <div className="flex gap-1 opacity-100 md:opacity-0 md:transition-opacity md:group-focus-within:opacity-100 md:group-hover:opacity-100">
                      <IconBtn label="Edit" onClick={() => setEditing({ entry: e, isNew: false })}>
                        <Pencil size={15} />
                      </IconBtn>
                      <IconBtn label={e.archived ? 'Restore' : 'Archive'} onClick={() => toggleArchive(e)}>
                        {e.archived ? <ArchiveRestore size={15} /> : <Archive size={15} />}
                      </IconBtn>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {viewed && (
        <Modal open onClose={() => (setViewing(null), focusId && navigate('notebook'))} title={viewed.pattern || 'Construction'} wide>
          <EntryDetail
            entry={viewed}
            onEdit={() => (setEditing({ entry: viewed, isNew: false }), setViewing(null))}
            onArchive={() => toggleArchive(viewed)}
            onIntentional={() => markIntentional(viewed)}
            onDelete={() => setDeleting(viewed)}
          />
        </Modal>
      )}
      {editing && <EntryEditor entry={editing.entry} isNew={editing.isNew} onSave={save} onClose={() => setEditing(null)} />}
      <Confirm
        open={!!deleting}
        title="Delete this entry?"
        body="This removes the construction and its practice card from Common Patterns. Your past attempts stay in your progress history. Archiving is the gentler option."
        confirmLabel="Delete"
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && update((s) => ({ ...s, notebook: s.notebook.filter((e) => e.id !== deleting.id) }))}
      />
    </div>
  );
}

function EntryDetail({ entry: e, onEdit, onArchive, onIntentional, onDelete }: { entry: NotebookEntry; onEdit: () => void; onArchive: () => void; onIntentional: () => void; onDelete: () => void }) {
  const { state, exercises } = useStore();
  const { linked, level, nextDue } = entryProgress(e, exercises, state.schedules);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <ClassBadge c={e.classification} />
        {e.classificationNote && <span className="text-xs italic text-muted">{e.classificationNote}</span>}
        <span className="text-xs text-muted">· {categoryLabel(e.category)}</span>
        {e.isSample && <SampleBadge />}
      </div>
      <dl className="grid gap-4 sm:grid-cols-2">
        <Field label="Original">
          <p className="literary">{e.original}</p>
        </Field>
        <Field label={e.correction ? 'Suggested' : 'Correction'}>
          <p className="literary">{e.correction ?? <span className="text-sage">None needed — keep it.</span>}</p>
        </Field>
        {e.alternatives.length > 0 && (
          <Field label="Also valid" wide>
            <ul className="literary list-inside list-disc space-y-0.5">
              {e.alternatives.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </Field>
        )}
        <Field label="Why" wide>
          <p className="text-sm">{e.explanation || <span className="text-muted">No explanation yet.</span>}</p>
        </Field>
        <Field label="Source">
          <p className="text-sm">{provenanceLabel(e.provenance)}</p>
          {(e.provenance.kind === 'illustrative' || e.provenance.kind === 'pattern') && <p className="mt-0.5 text-xs text-muted">{e.provenance.note}</p>}
        </Field>
        <Field label="Mastery">
          <MasteryDots level={level} />
          <p className="mt-1 text-xs text-muted">
            {linked.length} practice card{linked.length === 1 ? '' : 's'} · {nextDue ? `next review ${formatDate(nextDue)}` : 'not practised yet'}
          </p>
        </Field>
        {e.tags.length > 0 && (
          <Field label="Tags" wide>
            <div className="flex flex-wrap gap-1.5">
              {e.tags.map((t) => (
                <Chip key={t}>{t}</Chip>
              ))}
            </div>
          </Field>
        )}
        <Field label="My sentence" wide>
          {e.learnerSentence ? <p className="literary">{e.learnerSentence}</p> : <p className="text-sm text-muted">Not written yet — edit the entry to add one of your own.</p>}
        </Field>
      </dl>
      <div className="flex flex-wrap gap-2 border-t border-rule pt-4">
        <button className="btn-primary" onClick={onEdit}>
          <Pencil size={15} /> Edit
        </button>
        {linked.length > 0 && (
          <a className="btn-secondary" href={`#/practice/entry:${e.id}`}>
            Practise this
          </a>
        )}
        {e.classification !== 'intentional' && (
          <button className="btn-secondary" onClick={onIntentional} title="Keep the original as a deliberate choice">
            <Feather size={15} /> Mark as intentional
          </button>
        )}
        <button className="btn-ghost" onClick={onArchive}>
          {e.archived ? <ArchiveRestore size={15} /> : <Archive size={15} />} {e.archived ? 'Restore' : 'Archive'}
        </button>
        <button className="btn-ghost text-wine" onClick={onDelete}>
          <Trash2 size={15} /> Delete
        </button>
      </div>
    </div>
  );
}

function Field({ label, children, wide }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? 'sm:col-span-2' : ''}>
      <dt className="label">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <label>
      <span className="sr-only">{label}</span>
      <select className="input" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">All {label === 'Category' ? 'categories' : label.toLowerCase() + 's'}</option>
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
}

function IconBtn({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button className="btn-ghost p-2" onClick={onClick} aria-label={label} title={label}>
      {children}
    </button>
  );
}
