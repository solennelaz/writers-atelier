import { Check, Square, StopCircle, Wand2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { z } from 'zod';
import type { FoundPattern } from '../lib/findPatterns';
import { runPatterns, SAMPLE_ERRORS } from '../lib/patternRun';
import { useStore } from '../state/store';

// "Your Apple Notes" (kit, Mac): a daily task on the writer's Mac copies changed
// notes from one Notes folder into their private Atelier storage. Here they tick
// which ones Claude reads. Once a note is read or skipped, its text is removed
// from storage; a later change to the note brings it back.

const MAX_NOTES_PER_RUN = 5;
const noteSchema = z.object({
  fileId: z.string().regex(/^note-[A-Za-z0-9_\-.~:@+]{1,120}$/),
  name: z.string().max(300).catch('Untitled'),
  modifiedTime: z.string().max(40),
  kind: z.literal('note'),
  parts: z.number().int().min(1).max(20),
});
type Note = z.infer<typeof noteSchema> & { id: string; title: string };

export default function NotesSync({ onFound }: { onFound: (r: { found: FoundPattern[]; dropped: number; work: string }) => void }) {
  const { state, driver, sample } = useStore();
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [pick, setPick] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const ctl = useRef<AbortController | null>(null);

  const load = async () => {
    if (!driver.readLibrary) return;
    try {
      const raw = await driver.readLibrary();
      const list = raw
        .map((r) => noteSchema.safeParse(r))
        .flatMap((p) => (p.success ? [{ ...p.data, id: p.data.fileId, title: p.data.name.trim() || 'Untitled' }] : []))
        .sort((a, b) => b.modifiedTime.localeCompare(a.modifiedTime));
      setNotes(list);
      setPick(new Set(list.slice(0, MAX_NOTES_PER_RUN).map((n) => n.id)));
    } catch {
      setNotes([]);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [driver]);

  const forget = async (chosen: Note[]) => {
    for (const n of chosen) await driver.forgetPiece?.(n.fileId, n.parts).catch(() => undefined);
    setNotes((all) => all?.filter((n) => !chosen.some((c) => c.id === n.id)) ?? null);
  };

  const read = async () => {
    if (!sample || !notes || !driver.readPiece) return;
    const chosen = notes.filter((n) => pick.has(n.id)).slice(0, MAX_NOTES_PER_RUN);
    if (!chosen.length) return;
    ctl.current = new AbortController();
    setError(null);
    const r = await runPatterns({
      sample,
      sources: chosen,
      getText: (n) => driver.readPiece!(n.fileId, n.parts),
      done: (n) => forget([n]),
      known: new Set(state.notebook.map((e) => e.original)),
      nativeLanguage: state.preferences.nativeLanguage,
      signal: ctl.current.signal,
      progress: setBusy,
    });
    setBusy(null);
    ctl.current = null;
    if (r.error && r.error.code !== 'cancelled')
      setError(r.error.stage === 'read' ? 'A note couldn’t be opened. It will come back at the next daily sync.' : (r.error.code && SAMPLE_ERRORS[r.error.code]) || 'Something went wrong while Claude was reading. Try again.');
    if (r.found.length || r.dropped) onFound({ found: r.found, dropped: r.dropped, work: chosen.length === 1 ? chosen[0].title : `${chosen.length} notes` });
  };

  const toggle = (id: string) =>
    setPick((k) => {
      const n = new Set(k);
      if (n.has(id)) n.delete(id);
      else if (n.size < MAX_NOTES_PER_RUN) n.add(id);
      return n;
    });

  if (!notes?.length) return null;

  return (
    <section className="card space-y-4 p-6" aria-labelledby="notes-h">
      <div>
        <h2 id="notes-h" className="text-2xl">Your Apple Notes</h2>
        <p className="mt-1 text-sm text-muted">
          New or changed notes from your Mac, copied by your daily sync. Tick up to {MAX_NOTES_PER_RUN} for Claude to read. Once a note is read or skipped, its text is removed from the Atelier.
        </p>
      </div>
      <ul className="max-h-72 space-y-1 overflow-y-auto">
        {notes.map((n) => {
          const on = pick.has(n.id);
          return (
            <li key={n.id}>
              <label className={`flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 ${on ? '' : 'opacity-60'}`}>
                <input type="checkbox" className="sr-only" checked={on} onChange={() => toggle(n.id)} />
                <span className="text-wine" aria-hidden>{on ? <Check size={16} /> : <Square size={16} />}</span>
                <span className="literary min-w-0 flex-1 truncate">{n.title}</span>
                <span className="text-xs text-muted">{new Date(n.modifiedTime).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
              </label>
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap items-center gap-3">
        <button className="btn-primary" disabled={!!busy || !pick.size || !sample} onClick={read}>
          <Wand2 size={16} /> Find my patterns in {pick.size} note{pick.size === 1 ? '' : 's'}
        </button>
        <button className="btn-ghost" disabled={!!busy || !pick.size} onClick={() => forget(notes.filter((n) => pick.has(n.id)))}>
          Skip {pick.size === 1 ? 'it' : 'these'}
        </button>
        {busy && ctl.current && (
          <button className="btn-ghost" onClick={() => ctl.current?.abort()}>
            <StopCircle size={16} /> Stop
          </button>
        )}
      </div>
      {busy && <p className="text-sm text-muted" aria-live="polite">{busy}</p>}
      {error && <p className="rounded-lg bg-wine/5 px-4 py-3 text-sm text-wine">{error}</p>}
    </section>
  );
}
