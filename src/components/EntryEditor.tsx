import { useState } from 'react';
import { CATEGORIES, CLASSIFICATIONS } from '../content/categories';
import type { CategoryId, Classification, NotebookEntry } from '../types';
import { Modal } from './ui';

const lines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean);

export default function EntryEditor({ entry, onSave, onClose, isNew }: { entry: NotebookEntry; onSave: (e: NotebookEntry) => void; onClose: () => void; isNew: boolean }) {
  const [e, setE] = useState(entry);
  const [alts, setAlts] = useState(entry.alternatives.join('\n'));
  const [tags, setTags] = useState(entry.tags.join(', '));
  const [noCorrection, setNoCorrection] = useState(entry.correction === null);
  const [sourceWork, setSourceWork] = useState('work' in entry.provenance ? entry.provenance.work ?? '' : '');
  const set = <K extends keyof NotebookEntry>(k: K, v: NotebookEntry[K]) => setE((x) => ({ ...x, [k]: v }));

  const save = () => {
    if (!e.original.trim()) return;
    let provenance = e.provenance;
    if (e.provenance.kind === 'user') provenance = { kind: 'user', work: sourceWork.trim() || undefined };
    else if ((e.provenance.kind === 'illustrative' || e.provenance.kind === 'pattern') && sourceWork.trim()) provenance = { kind: 'user', work: sourceWork.trim() };
    onSave({
      ...e,
      original: e.original.trim(),
      correction: noCorrection ? null : (e.correction ?? '').trim() || null,
      alternatives: lines(alts),
      tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
      provenance,
      learnerSentence: e.learnerSentence?.trim() || undefined,
      classificationNote: e.classificationNote?.trim() || undefined,
    });
  };

  return (
    <Modal open onClose={onClose} title={isNew ? 'New construction' : 'Edit construction'} wide>
      <form
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={(ev) => {
          ev.preventDefault();
          save();
        }}
      >
        <label className="sm:col-span-2">
          <span className="label">Original wording *</span>
          <textarea required rows={2} className="input literary" value={e.original} onChange={(ev) => set('original', ev.target.value)} />
        </label>
        <div className="sm:col-span-2">
          <label>
            <span className="label">Suggested correction</span>
            <textarea rows={2} disabled={noCorrection} className="input literary" value={noCorrection ? '' : e.correction ?? ''} onChange={(ev) => set('correction', ev.target.value)} />
          </label>
          <label className="mt-1.5 flex items-center gap-2 text-sm text-muted">
            <input type="checkbox" checked={noCorrection} onChange={(ev) => setNoCorrection(ev.target.checked)} /> No correction needed — keep as written
          </label>
        </div>
        <label className="sm:col-span-2">
          <span className="label">Alternative valid phrasings (one per line)</span>
          <textarea rows={2} className="input literary" value={alts} onChange={(ev) => setAlts(ev.target.value)} />
        </label>
        <label>
          <span className="label">Underlying pattern</span>
          <input className="input" value={e.pattern} onChange={(ev) => set('pattern', ev.target.value)} placeholder="e.g. reminisce about something" />
        </label>
        <label>
          <span className="label">Category</span>
          <select className="input" value={e.category} onChange={(ev) => set('category', ev.target.value as CategoryId)}>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="label">Classification</span>
          <select className="input" value={e.classification} onChange={(ev) => set('classification', ev.target.value as Classification)}>
            {CLASSIFICATIONS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label} — {c.blurb}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="label">Nuance (optional)</span>
          <input className="input" value={e.classificationNote ?? ''} onChange={(ev) => set('classificationNote', ev.target.value)} placeholder="e.g. run-on sentence" />
        </label>
        <label className="sm:col-span-2">
          <span className="label">Explanation</span>
          <textarea rows={3} className="input" value={e.explanation} onChange={(ev) => set('explanation', ev.target.value)} />
        </label>
        <label>
          <span className="label">Source work</span>
          {e.provenance.kind === 'verified-work' ? (
            <input className="input" value={e.provenance.work} disabled />
          ) : (
            <input
              className="input"
              value={sourceWork}
              onChange={(ev) => setSourceWork(ev.target.value)}
              placeholder={
                e.provenance.kind === 'illustrative'
                  ? 'Unverified — name the work to confirm it'
                  : e.provenance.kind === 'pattern'
                    ? 'Pattern practice — not from your writing'
                    : 'Optional: which piece is it from?'
              }
            />
          )}
        </label>
        <label>
          <span className="label">Tags (comma-separated)</span>
          <input className="input" value={tags} onChange={(ev) => setTags(ev.target.value)} />
        </label>
        <label className="sm:col-span-2">
          <span className="label">My own sentence with this construction</span>
          <textarea rows={2} className="input literary" value={e.learnerSentence ?? ''} onChange={(ev) => set('learnerSentence', ev.target.value)} placeholder="Write a new sentence of your own using the pattern." />
        </label>
        <div className="flex justify-end gap-2 sm:col-span-2">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary">
            Save
          </button>
        </div>
      </form>
    </Modal>
  );
}
