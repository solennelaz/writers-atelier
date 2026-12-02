import { ArrowRight, Check, Square, StopCircle, Wand2 } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import ChatbotImport from '../components/ChatbotImport';
import DriveSync from '../components/DriveSync';
import NotesSync from '../components/NotesSync';
import { ClassBadge, Empty, PageHeader } from '../components/ui';
import { categoryLabel } from '../content/categories';
import { buildPatternPrompt, LANGUAGES, MAX_TEXT_CHARS, parsePatterns, type FoundPattern } from '../lib/findPatterns';
import { navigate } from '../state/router';
import { useStore } from '../state/store';

// Friends edition: a writer pastes one piece; Claude (on their own claude.ai
// account) finds their patterns; they choose which to keep. The text itself is
// never saved, only the patterns and exercises they keep.

type SampleJson = { json(input: string, opts?: { signal?: AbortSignal; modelTier?: string; cache?: boolean }): Promise<unknown> };

const ERRORS: Record<string, string> = {
  not_granted: 'Claude wasn’t allowed for this page. To use it, allow Claude in the artifact’s permissions, then try again.',
  rate_limited: 'Too many requests just now. Wait a minute and try again.',
  invalid_json: 'Claude’s answer couldn’t be read. Try again, or paste a shorter piece.',
};

export default function YourWriting() {
  const { state, update, sample } = useStore();
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<{ found: FoundPattern[]; dropped: number; work: string } | null>(null);
  const [keep, setKeep] = useState<Set<string>>(new Set());
  const [added, setAdded] = useState<number | null>(null);
  const ctl = useRef<AbortController | null>(null);
  const lang = state.preferences.nativeLanguage ?? '';

  const works = useMemo(() => {
    const m = new Map<string, number>();
    for (const e of state.notebook) if (e.provenance.kind === 'user' && e.tags.includes('your writing')) m.set(e.provenance.work ?? 'Untitled', (m.get(e.provenance.work ?? 'Untitled') ?? 0) + 1);
    return [...m];
  }, [state.notebook]);

  const setLang = (v: string) => update((s) => ({ ...s, preferences: { ...s.preferences, nativeLanguage: v || undefined } }));

  const analyse = async () => {
    if (!sample || !text.trim()) return;
    const work = title.trim() || `Piece of ${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`;
    setBusy(true);
    setError(null);
    setResults(null);
    setAdded(null);
    ctl.current = new AbortController();
    try {
      const raw = await (sample as SampleJson).json(buildPatternPrompt(text, lang || undefined), { signal: ctl.current.signal, modelTier: 'default', cache: false });
      const r = parsePatterns(raw, text, work);
      setResults({ ...r, work });
      setKeep(new Set(r.found.map((f) => f.entry.id)));
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code !== 'cancelled') setError((code && ERRORS[code]) || (e instanceof Error ? e.message : 'Something went wrong. Try again.'));
    } finally {
      setBusy(false);
    }
  };

  const addKept = () => {
    if (!results) return;
    const chosen = results.found.filter((f) => keep.has(f.entry.id));
    update((s) => ({
      ...s,
      notebook: [...s.notebook, ...chosen.map((f) => f.entry)],
      customExercises: [...s.customExercises, ...chosen.flatMap((f) => (f.exercise ? [f.exercise] : []))],
    }));
    setAdded(chosen.length);
    setResults(null);
    setText('');
    setTitle('');
  };

  const showFound = (r: { found: FoundPattern[]; dropped: number; work: string }) => {
    setAdded(null);
    setResults(r);
    setKeep(new Set(r.found.map((f) => f.entry.id)));
    requestAnimationFrame(() => document.getElementById('found-h')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const toggle = (id: string) =>
    setKeep((k) => {
      const n = new Set(k);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <div>
      <PageHeader eyebrow="Bring your writing" title="Your Writing">
        {sample
          ? 'Paste a piece you wrote in English. Claude finds your recurring patterns, tells real errors apart from deliberate choices, and writes an exercise for each one you keep.'
          : 'Bring in the patterns a chatbot has noticed in your English. Each one you keep becomes an exercise.'}
      </PageHeader>

      <div className="mb-6 space-y-6 empty:hidden">
        <DriveSync onFound={showFound} />
        <NotesSync onFound={showFound} />
      </div>

      {!sample ? (
        <Empty title="Reading a pasted text needs Claude">
          In this browser version, use <b>Import from a chatbot</b> below: ChatGPT, Claude or Gemini can list your patterns for you. To have Claude read any text you paste, <a className="underline decoration-wine/40 underline-offset-2" href="https://solennelaz.github.io/writers-atelier/" target="_blank" rel="noopener">set up your own Atelier in Claude</a>.
        </Empty>
      ) : (
        <section className="card space-y-4 p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="label">Title (optional)</span>
              <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Opening scene" />
            </label>
            <label className="block">
              <span className="label">Your first language</span>
              <select className="input" value={lang} onChange={(e) => setLang(e.target.value)}>
                <option value="">Not set</option>
                {LANGUAGES.map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </select>
            </label>
          </div>
          <label className="block">
            <span className="label">Your text</span>
            <textarea className="input literary min-h-[14rem]" value={text} maxLength={MAX_TEXT_CHARS} onChange={(e) => setText(e.target.value)} placeholder="Paste a poem, a scene, a monologue…" />
            <span className="mt-1 block text-xs text-muted">
              {text.length.toLocaleString('en-GB')} / {MAX_TEXT_CHARS.toLocaleString('en-GB')} characters. Your text is sent to Claude under your own claude.ai account when you press the button, and is not saved here.
            </span>
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <button className="btn-primary" disabled={busy || !text.trim()} onClick={analyse}>
              <Wand2 size={16} /> {busy ? 'Reading your text…' : 'Find my patterns'}
            </button>
            {busy && (
              <button className="btn-ghost" onClick={() => ctl.current?.abort()}>
                <StopCircle size={16} /> Stop
              </button>
            )}
            {busy && <span className="text-sm text-muted">This usually takes under a minute.</span>}
          </div>
          {error && <p className="rounded-lg bg-wine/5 px-4 py-3 text-sm text-wine">{error}</p>}
        </section>
      )}

      {added !== null && (
        <section className="card fade-in mt-6 flex flex-wrap items-center justify-between gap-4 p-6">
          <p>
            {added === 0 ? 'Nothing added.' : `${added} pattern${added === 1 ? '' : 's'} added to Common Patterns, with their exercises. New ones from your writing come first in Today’s practice.`}
          </p>
          {added > 0 && (
            <button className="btn-secondary" onClick={() => navigate('practice', 'today')}>
              Practise now <ArrowRight size={16} />
            </button>
          )}
        </section>
      )}

      {results && (
        <section className="mt-8" aria-labelledby="found-h">
          <h2 id="found-h" className="text-2xl">
            {results.found.length ? `${results.found.length} pattern${results.found.length === 1 ? '' : 's'} in “${results.work}”` : 'No patterns found'}
          </h2>
          <p className="mt-1 text-sm text-muted">
            Untick anything you disagree with, then add the rest.
            {results.dropped > 0 && ` ${results.dropped} suggestion${results.dropped === 1 ? ' was' : 's were'} left out because ${results.dropped === 1 ? 'it' : 'they'} didn’t pass the checks (for example, a quote that isn’t in your text).`}
          </p>
          <ul className="mt-4 space-y-3">
            {results.found.map(({ entry: e, exercise: x }) => {
              const on = keep.has(e.id);
              return (
                <li key={e.id} className={`card p-5 transition-opacity ${on ? '' : 'opacity-50'}`}>
                  <label className="flex cursor-pointer items-start gap-3">
                    <input type="checkbox" className="sr-only" checked={on} onChange={() => toggle(e.id)} />
                    <span className="mt-1 text-wine" aria-hidden>
                      {on ? <Check size={18} /> : <Square size={18} />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-xl">{e.pattern}</span>
                        <ClassBadge c={e.classification} />
                        <span className="text-xs text-muted">{categoryLabel(e.category)}</span>
                      </span>
                      <span className={`literary mt-2 block ${e.correction ? 'text-muted line-through decoration-wine/40' : ''}`}>{e.original}</span>
                      {e.correction && <span className="literary block">{e.correction}</span>}
                      <span className="mt-2 block text-sm text-muted">{e.explanation}</span>
                      {x && <span className="mt-2 block text-xs text-muted">Exercise: {x.original}</span>}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
          {results.found.length > 0 && (
            <button className="btn-primary mt-5" disabled={!keep.size} onClick={addKept}>
              Add {keep.size} to Common Patterns
            </button>
          )}
        </section>
      )}

      <div className="mt-8">
        <ChatbotImport />
      </div>

      {works.length > 0 && (
        <section className="mt-10">
          <h2 className="text-2xl">Pieces you’ve brought</h2>
          <ul className="mt-3 divide-y divide-rule">
            {works.map(([w, n]) => (
              <li key={w} className="flex justify-between py-2 text-sm">
                <span className="literary">{w}</span>
                <span className="text-muted">
                  {n} pattern{n === 1 ? '' : 's'}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
