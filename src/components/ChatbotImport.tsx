import { ArrowRight, Check, ClipboardCopy, Square } from 'lucide-react';
import { useState } from 'react';
import { categoryLabel } from '../content/categories';
import { CHATBOT_PROMPT, CHATBOTS, MAX_PASTE_CHARS, parseImport, type ImportedPattern } from '../lib/importChatbot';
import { navigate } from '../state/router';
import { useStore } from '../state/store';

// Step 1: copy the prompt into the chatbot that has been correcting you.
// Step 2: paste its answer. Parsing happens here, in the page; nothing is sent anywhere.
export default function ChatbotImport() {
  const { update } = useStore();
  const [chatbot, setChatbot] = useState<string>(CHATBOTS[0]);
  const [copied, setCopied] = useState(false);
  const [pasted, setPasted] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<{ found: ImportedPattern[]; dropped: number } | null>(null);
  const [keep, setKeep] = useState<Set<string>>(new Set());
  const [added, setAdded] = useState<number | null>(null);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(CHATBOT_PROMPT);
      setCopied(true);
    } catch {
      const el = document.getElementById('chatbot-prompt') as HTMLTextAreaElement | null;
      el?.focus();
      el?.select();
    }
  };

  const read = () => {
    setError(null);
    setAdded(null);
    try {
      const who = chatbot === 'Another chatbot' ? 'a chatbot' : chatbot;
      const r = parseImport(pasted, who);
      setResults(r);
      setKeep(new Set(r.found.map((f) => f.entry.id)));
    } catch (e) {
      setResults(null);
      setError(e instanceof Error ? e.message : 'This couldn’t be read. Paste the whole code block again.');
    }
  };

  const add = () => {
    if (!results) return;
    const chosen = results.found.filter((f) => keep.has(f.entry.id)).map((f) => f.entry);
    update((s) => ({ ...s, notebook: [...s.notebook, ...chosen] }));
    setAdded(chosen.length);
    setResults(null);
    setPasted('');
  };

  const toggle = (id: string) =>
    setKeep((k) => {
      const n = new Set(k);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <section className="card space-y-5 p-6" aria-labelledby="import-h">
      <div>
        <h2 id="import-h" className="text-2xl">Import from a chatbot</h2>
        <p className="mt-1 text-sm text-muted">If ChatGPT, Claude or Gemini has been correcting your English, it already knows your habits. Ask it for the list once and bring it here.</p>
      </div>

      <div className="space-y-2">
        <p className="label">1 · Copy this prompt into that chatbot</p>
        <textarea id="chatbot-prompt" className="input h-32 text-sm" readOnly value={CHATBOT_PROMPT} aria-label="Prompt for the chatbot" />
        <button className="btn-secondary" onClick={copy}>
          {copied ? <Check size={16} /> : <ClipboardCopy size={16} />} {copied ? 'Copied' : 'Copy the prompt'}
        </button>
      </div>

      <div className="space-y-2">
        <p className="label">2 · Paste its answer</p>
        <div className="grid gap-3 sm:grid-cols-[12rem_1fr]">
          <label className="block">
            <span className="sr-only">Which chatbot</span>
            <select className="input" value={chatbot} onChange={(e) => setChatbot(e.target.value)}>
              {CHATBOTS.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <textarea className="input min-h-[8rem] font-mono text-xs" value={pasted} maxLength={MAX_PASTE_CHARS} onChange={(e) => setPasted(e.target.value)} placeholder="Paste the whole code block here" aria-label="The chatbot’s answer" />
        </div>
        <p className="text-xs text-muted">Read here, in this page. Nothing you paste is sent anywhere.</p>
        <button className="btn-primary" disabled={!pasted.trim()} onClick={read}>
          Read the list
        </button>
        {error && <p className="rounded-lg bg-wine/5 px-4 py-3 text-sm text-wine">{error}</p>}
      </div>

      {added !== null && (
        <div className="fade-in flex flex-wrap items-center justify-between gap-4 rounded-lg bg-gold/10 px-4 py-3">
          <p className="text-sm">{added === 0 ? 'Nothing added.' : `${added} pattern${added === 1 ? '' : 's'} added to Common Patterns. Each one becomes an exercise in your practice.`}</p>
          {added > 0 && (
            <button className="btn-secondary" onClick={() => navigate('practice', 'today')}>
              Practise now <ArrowRight size={16} />
            </button>
          )}
        </div>
      )}

      {results && (
        <div>
          <h3 className="text-xl">{results.found.length ? `${results.found.length} pattern${results.found.length === 1 ? '' : 's'} found` : 'No patterns found'}</h3>
          <p className="mt-1 text-sm text-muted">
            Untick anything you disagree with, then add the rest.
            {results.dropped > 0 && ` ${results.dropped} item${results.dropped === 1 ? ' was' : 's were'} left out (incomplete or repeated).`}
          </p>
          <ul className="mt-3 space-y-3">
            {results.found.map(({ entry: e, quoted, seen }) => {
              const on = keep.has(e.id);
              return (
                <li key={e.id} className={`rounded-lg border border-rule p-4 transition-opacity ${on ? '' : 'opacity-50'}`}>
                  <label className="flex cursor-pointer items-start gap-3">
                    <input type="checkbox" className="sr-only" checked={on} onChange={() => toggle(e.id)} />
                    <span className="mt-1 text-wine" aria-hidden>
                      {on ? <Check size={18} /> : <Square size={18} />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-baseline gap-x-2">
                        <span className="font-display text-lg">{e.pattern}</span>
                        <span className="text-xs text-muted">
                          {categoryLabel(e.category)}
                          {seen ? ` · seen ${seen}` : ''}
                        </span>
                      </span>
                      <span className="mt-1 block text-xs uppercase tracking-wider text-muted">{quoted ? 'From your writing' : 'Example'}</span>
                      <span className="literary block text-muted line-through decoration-wine/40">{e.original}</span>
                      <span className="literary block">{e.correction}</span>
                      {e.explanation && <span className="mt-1 block text-sm text-muted">{e.explanation}</span>}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
          {results.found.length > 0 && (
            <button className="btn-primary mt-4" disabled={!keep.size} onClick={add}>
              Add {keep.size} to Common Patterns
            </button>
          )}
        </div>
      )}
    </section>
  );
}
