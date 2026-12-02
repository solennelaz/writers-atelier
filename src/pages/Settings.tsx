import { IS_FRIENDS } from '../edition';
import { Download, FileText, Moon, Monitor, Sun, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { Confirm, PageHeader } from '../components/ui';
import { GENRES } from '../content/categories';
import { saveFile } from '../lib/download';
import { freshState, restoreSamples } from '../lib/initialState';
import { notebookToMarkdown } from '../lib/markdown';
import { validateImport } from '../lib/schema';
import { useStore } from '../state/store';
import type { AppState, Genre, UserPreferences } from '../types';

export default function Settings() {
  const { state, update, replace, driver } = useStore();
  const prefs = state.preferences;
  const setPref = <K extends keyof UserPreferences>(k: K, v: UserPreferences[K]) => update((s) => ({ ...s, preferences: { ...s.preferences, [k]: v } }));
  const fileRef = useRef<HTMLInputElement>(null);
  const [pendingImport, setPendingImport] = useState<AppState | null>(null);
  const [importErrors, setImportErrors] = useState<string[] | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const stamp = new Date().toISOString().slice(0, 10);

  const exportJson = async () => {
    try {
      await saveFile(`writers-atelier-${stamp}.json`, JSON.stringify({ app: 'writers-atelier', exportedAt: new Date().toISOString(), atelier: state }, null, 2), 'application/json');
      setMessage('Export ready.');
    } catch {
      setMessage('The download was cancelled or blocked.');
    }
  };
  const exportMd = async () => {
    try {
      await saveFile(`construction-notebook-${stamp}.md`, notebookToMarkdown(state.notebook), 'text/markdown');
      setMessage('Common Patterns exported as Markdown.');
    } catch {
      setMessage('The download was cancelled or blocked.');
    }
  };
  const onFile = async (f: File | undefined) => {
    setImportErrors(null);
    if (!f) return;
    try {
      if (f.size > 20_000_000) {
        setImportErrors(['This file is larger than 20 MB, so it can’t be an Atelier export.']);
        return;
      }
      const result = validateImport(JSON.parse(await f.text()));
      if (result.ok) setPendingImport(result.state);
      else setImportErrors(result.errors);
    } catch {
      setImportErrors(['The file is not valid JSON.']);
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="max-w-3xl">
      <PageHeader eyebrow="Settings & data" title="Settings" />

      <Section title="Appearance">
        <div className="flex gap-1 rounded-lg border border-rule p-0.5 text-sm sm:w-fit" role="radiogroup" aria-label="Theme">
          {([
            ['light', 'Light', Sun],
            ['dark', 'Dark', Moon],
            ['system', 'System', Monitor],
          ] as const).map(([id, label, Icon]) => (
            <button key={id} role="radio" aria-checked={prefs.theme === id} onClick={() => setPref('theme', id)} className={`flex flex-1 items-center justify-center gap-2 rounded-md px-4 py-1.5 ${prefs.theme === id ? 'bg-wine-soft text-wine' : 'text-muted hover:text-ink'}`}>
              <Icon size={15} /> {label}
            </button>
          ))}
        </div>
      </Section>

      <Section title="Practice">
        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            <span className="label">Daily goal (answers)</span>
            <input type="number" min={1} max={200} className="input" value={prefs.dailyGoal} onChange={(e) => setPref('dailyGoal', clamp(+e.target.value, 1, 200))} />
          </label>
          <label>
            <span className="label">New exercises per day</span>
            <input type="number" min={0} max={100} className="input" value={prefs.newPerDay} onChange={(e) => setPref('newPerDay', clamp(+e.target.value, 0, 100))} />
          </label>
        </div>
        <fieldset className="mt-4">
          <legend className="label">Favour exercises for</legend>
          <div className="flex flex-wrap gap-2">
            {GENRES.map((g) => {
              const on = prefs.focusGenres.includes(g.id);
              return (
                <button
                  key={g.id}
                  aria-pressed={on}
                  onClick={() => setPref('focusGenres', on ? prefs.focusGenres.filter((x) => x !== g.id) : ([...prefs.focusGenres, g.id] as Genre[]))}
                  className={`rounded-full border px-3 py-1 text-sm ${on ? 'border-wine/50 bg-wine-soft text-wine' : 'border-rule text-muted hover:text-ink'}`}
                >
                  {g.label}
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-xs text-muted">Affects which new exercises come first. None selected = no preference.</p>
        </fieldset>
        {IS_FRIENDS && (
          <label className="mt-4 flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-1" checked={!!prefs.streakWidget} onChange={(e) => setPref('streakWidget', e.target.checked)} />
            <span>
              I use the streak widget on my iPhone
              <span className="block text-xs text-muted">Adds a “Light my widget” link after each practice session, so the widget counts today.</span>
            </span>
          </label>
        )}
      </Section>

      <Section title="Privacy">
        <p className="text-sm text-muted">
          Your data is stored in: <strong className="text-ink">{driver.label}</strong>.{' '}
          {driver.kind === 'cloud' ? 'It lives in a private area of this artifact that only you can read.' : 'Nothing leaves this browser.'}{' '}{IS_FRIENDS ? (driver.kind === 'local' ? 'Use Export below to keep a copy: clearing this browser’s site data deletes your practice.' : 'Texts you paste in Your Writing are sent to Claude under your own claude.ai account to find your patterns, and are not saved; only the patterns you keep are.') : 'The daily sync copies your Notes and Google Docs into that private area so you can read them here; nothing is published or shared.'}
        </p>
      </Section>

      <Section title="Your data">
        <div className="flex flex-wrap gap-2">
          <button className="btn-secondary" onClick={exportJson}>
            <Download size={15} /> Export everything (JSON)
          </button>
          <button className="btn-secondary" onClick={exportMd}>
            <FileText size={15} /> Export Common Patterns (Markdown)
          </button>
          <button className="btn-secondary" onClick={() => fileRef.current?.click()}>
            <Upload size={15} /> Import JSON…
          </button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
        </div>
        {message && <p className="mt-2 text-sm text-sage">{message}</p>}
        {importErrors && (
          <div role="alert" className="mt-3 rounded-lg border border-wine/30 bg-wine/5 p-3 text-sm text-wine">
            <p className="font-medium">That file can’t be imported. Nothing was changed.</p>
            <ul className="mt-1 list-inside list-disc text-xs">
              {importErrors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </div>
        )}
        <div className="mt-6 grid gap-3 border-t border-rule pt-5 text-sm sm:grid-cols-2">
          <div>
            <p className="font-medium">Sample patterns</p>
            <p className="text-muted">Re-add any sample entries you deleted. Your edits are kept.</p>
            <button
              className="btn-ghost mt-1 px-0"
              onClick={() => {
                update(restoreSamples);
                setMessage('Sample entries restored.');
              }}
            >
              Restore samples
            </button>
          </div>
          <div>
            <p className="font-medium text-wine">Clear all data</p>
            <p className="text-muted">Delete everything and start again with only the sample patterns.</p>
            <button className="btn-ghost mt-1 px-0 text-wine" onClick={() => setConfirmClear(true)}>
              Clear all data…
            </button>
          </div>
        </div>
        <p className="mt-6 text-xs text-muted">
          {state.notebook.length} notebook entries · {state.attempts.length} answers · {state.projects.length} pieces · {state.excerpts.length} excerpts · since {new Date(state.createdAt).toLocaleDateString('en-GB')}
        </p>
      </Section>

      <Confirm
        open={!!pendingImport}
        title="Replace your data with this file?"
        body={
          pendingImport && (
            <>
              The file contains {pendingImport.notebook.length} notebook entries, {pendingImport.attempts.length} answers, {pendingImport.projects.length} pieces and {pendingImport.excerpts.length} excerpts. It will
              replace everything currently in the atelier. Export first if you want to keep the current state.
            </>
          )
        }
        confirmLabel="Replace"
        onClose={() => setPendingImport(null)}
        onConfirm={() => {
          if (pendingImport) replace(pendingImport);
          setMessage('Import complete.');
        }}
      />
      <Confirm
        open={confirmClear}
        title="Clear all data?"
        body="Every pattern you edited, every answer, piece of writing, version and excerpt will be deleted. This cannot be undone."
        confirmLabel="Clear everything"
        requireText="DELETE"
        onClose={() => setConfirmClear(false)}
        onConfirm={() => {
          replace(freshState());
          setMessage('All data cleared.');
        }}
      />
    </div>
  );
}

const clamp = (n: number, lo: number, hi: number) => (Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.round(n))) : lo);

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-10">
      <h2 className="mb-4 border-b border-rule pb-2 text-2xl">{title}</h2>
      {children}
    </section>
  );
}
