import { ArrowLeft, CircleCheck, CircleDashed, ExternalLink } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Empty, PageHeader } from '../components/ui';
import { formatDate } from '../lib/dates';
import { navigate } from '../state/router';
import { useStore } from '../state/store';

// The Writing Studio is a read-only library of the writer's own texts:
// Apple Notes ("Writing" folder) and Google Docs (writing folder), synced
// once a day. Texts are read on demand; only the "done" marks are saved.

interface Piece {
  fileId: string;
  name: string;
  modifiedTime: string;
  kind: 'writing' | 'note';
  parts: number;
}

type Source = 'notes' | 'docs';
const SOURCE_LABEL: Record<Source, string> = { notes: 'Apple Notes', docs: 'Google Docs' };
const sourceOf = (p: Piece): Source => (p.kind === 'note' ? 'notes' : 'docs');
const docUrl = (p: Piece) => (p.kind === 'writing' && /^[A-Za-z0-9_-]+$/.test(p.fileId) ? `https://docs.google.com/document/d/${p.fileId}/edit` : null);

function SourceBadge({ p }: { p: Piece }) {
  const src = sourceOf(p);
  const tone = src === 'notes' ? 'border-gold/40 bg-gold/10 text-gold' : 'border-slate/40 bg-slate/10 text-slate';
  return <span className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${tone}`}>{SOURCE_LABEL[src]}</span>;
}

function useLibrary() {
  const { driver } = useStore();
  const [pieces, setPieces] = useState<Piece[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!driver.readLibrary) return;
    let cancelled = false;
    driver
      .readLibrary()
      .then((raw) => {
        if (cancelled) return;
        const list = (raw as Partial<Piece>[])
          .filter((r) => r.fileId && r.name !== undefined)
          .map((r) => ({ fileId: r.fileId!, name: r.name || 'Untitled', modifiedTime: r.modifiedTime ?? '', kind: r.kind === 'note' ? 'note' : 'writing', parts: Number(r.parts ?? 1) }) as Piece);
        setPieces(list.sort((a, b) => b.modifiedTime.localeCompare(a.modifiedTime)));
      })
      .catch(() => !cancelled && setError('Your library could not be loaded. Try again in a moment.'));
    return () => {
      cancelled = true;
    };
  }, [driver]);
  return { available: !!driver.readLibrary, pieces, error };
}

export default function Studio({ projectId }: { projectId: string | null }) {
  const lib = useLibrary();
  const header = (
    <PageHeader eyebrow="Your writing" title="Writing Studio">
      Your pieces from Apple Notes and Google Docs, to read and keep track of. Write and edit them where they live; the Atelier picks up changes once a day.
    </PageHeader>
  );
  if (!lib.available)
    return (
      <div>
        {header}
        <Empty title="Your library lives in the published Atelier">Open the Atelier from its claude.ai link to see your Notes and Google Docs here.</Empty>
      </div>
    );
  if (lib.error) return <div>{header}<Empty title="Couldn’t load your library">{lib.error}</Empty></div>;
  if (!lib.pieces) return <div>{header}<p className="text-muted">Loading your library…</p></div>;
  const piece = projectId ? lib.pieces.find((p) => p.fileId === projectId) : undefined;
  if (projectId && !piece)
    return <Empty title="This piece isn’t here" action={<a className="btn-secondary" href="#/studio">Back to the Writing Studio</a>}>It may have been removed from its folder.</Empty>;
  return piece ? <Reader piece={piece} /> : <Library pieces={lib.pieces} header={header} />;
}

function Library({ pieces, header }: { pieces: Piece[]; header: React.ReactNode }) {
  const { state } = useStore();
  const [view, setView] = useState<'draft' | 'done'>('draft');
  const [source, setSource] = useState<'all' | Source>('all');
  const isDone = (p: Piece) => state.pieceStatus?.[p.fileId] === 'done';
  const inView = (p: Piece, v: typeof view) => (v === 'done' ? isDone(p) : !isDone(p));
  const list = pieces.filter((p) => inView(p, view) && (source === 'all' || sourceOf(p) === source));

  return (
    <div>
      {header}
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="flex w-fit gap-1 rounded-lg border border-rule p-0.5 text-sm" role="tablist" aria-label="Status">
          {(['draft', 'done'] as const).map((v) => (
            <button key={v} role="tab" aria-selected={view === v} onClick={() => setView(v)} className={`rounded-md px-3 py-1 ${view === v ? 'bg-wine-soft text-wine' : 'text-muted hover:text-ink'}`}>
              {v === 'draft' ? 'Drafts' : 'Done'} <span className="tabular-nums opacity-70">({pieces.filter((p) => inView(p, v)).length})</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5 text-sm" role="radiogroup" aria-label="Source">
          {(['all', 'notes', 'docs'] as const).map((src) => (
            <button
              key={src}
              role="radio"
              aria-checked={source === src}
              onClick={() => setSource(src)}
              className={`rounded-full border px-3 py-1 ${source === src ? 'border-wine/50 bg-wine-soft text-wine' : 'border-rule text-muted hover:text-ink'}`}
            >
              {src === 'all' ? 'All' : SOURCE_LABEL[src]}{' '}
              <span className="tabular-nums opacity-70">({pieces.filter((p) => inView(p, view) && (src === 'all' || sourceOf(p) === src)).length})</span>
            </button>
          ))}
        </div>
      </div>
      {list.length === 0 ? (
        <Empty title={view === 'done' ? 'Nothing marked done yet' : 'No drafts here'}>
          {view === 'done' ? 'Open a piece and press “Mark as done” when it’s finished.' : 'Pieces appear after the daily sync.'}
        </Empty>
      ) : (
        <ul className="divide-y divide-rule/70 rounded-xl border border-rule/80 bg-sheet">
          {list.map((p) => (
            <li key={p.fileId}>
              <a href={`#/studio/${encodeURIComponent(p.fileId)}`} className="flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-wine-soft/30">
                <span className="min-w-0">
                  <span className="block truncate font-display text-xl">{p.name}</span>
                  <span className="text-xs text-muted">{p.modifiedTime ? `edited ${formatDate(p.modifiedTime)}` : ''}</span>
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  {isDone(p) && <span className="text-xs text-sage">Done</span>}
                  <SourceBadge p={p} />
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Reader({ piece: p }: { piece: Piece }) {
  const { state, update, driver } = useStore();
  const [text, setText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    driver.readPiece?.(p.fileId, p.parts).then(
      (t) => !cancelled && setText(t),
      (e) => !cancelled && setError(e instanceof Error ? e.message : 'This text could not be loaded.'),
    );
    return () => {
      cancelled = true;
    };
  }, [driver, p.fileId, p.parts]);
  const done = state.pieceStatus?.[p.fileId] === 'done';
  const toggleDone = () =>
    update((s) => {
      const next = { ...(s.pieceStatus ?? {}) };
      if (done) delete next[p.fileId];
      else next[p.fileId] = 'done';
      return { ...s, pieceStatus: next };
    });
  const words = useMemo(() => (text?.trim() ? text.trim().split(/\s+/).length : 0), [text]);
  const url = docUrl(p);

  return (
    <article>
      <button onClick={() => navigate('studio')} className="mb-5 inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
        <ArrowLeft size={15} /> All pieces
      </button>
      <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-4xl font-medium sm:text-5xl">{p.name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted">
            <SourceBadge p={p} />
            {p.modifiedTime && <span>edited {formatDate(p.modifiedTime)}</span>}
            {text !== null && <span>· {words} words</span>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {url ? (
            <a className="btn-secondary" href={url} target="_blank" rel="noreferrer">
              <ExternalLink size={15} /> Open in Google Docs
            </a>
          ) : (
            <span className="self-center text-sm text-muted">Edit it in Apple Notes</span>
          )}
          <button className={`btn-secondary ${done ? 'text-sage' : ''}`} onClick={toggleDone} title={done ? 'Move back to drafts' : 'Mark this piece as finished'}>
            {done ? <CircleCheck size={15} /> : <CircleDashed size={15} />} {done ? 'Done' : 'Mark as done'}
          </button>
        </div>
      </header>
      {error ? (
        <Empty title="Couldn’t load this text">{error}</Empty>
      ) : text === null ? (
        <p className="text-muted">Loading…</p>
      ) : (
        <div className="literary max-w-[68ch] whitespace-pre-wrap text-[1.08rem] leading-[1.85]">{text}</div>
      )}
    </article>
  );
}
