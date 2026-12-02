import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createAnalysisService, type AnalysisService } from '../lib/analysis';
import { allExercises } from '../lib/exercises';
import { inboxItemSchema, mergeInbox } from '../lib/highlights';
import { freshState, liftMirroredPieces, upgradeContent } from '../lib/initialState';
import { backupCorrupt, detectRuntime, type StorageDriver } from '../lib/persistence';
import { exerciseSchema, notebookEntrySchema, salvageState } from '../lib/schema';
import type { AppState, Exercise } from '../types';

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

interface StoreValue {
  state: AppState;
  exercises: Exercise[];
  update: (fn: (s: AppState) => AppState) => void;
  replace: (s: AppState) => void;
  driver: StorageDriver;
  analysis: AnalysisService;
  /** The artifact's Claude (`sample`), or null when unavailable (local runs). */
  sample: unknown | null;
  saveStatus: SaveStatus;
  saveError: string | null;
  notices: string[];
  dismissNotice: (i: number) => void;
}

const StoreContext = createContext<StoreValue | null>(null);

export function useStore(): StoreValue {
  const v = useContext(StoreContext);
  if (!v) throw new Error('useStore outside provider');
  return v;
}

export function AtelierProvider({ children }: { children: ReactNode }) {
  const [boot, setBoot] = useState<{ driver: StorageDriver; sample: unknown | null; state: AppState; notices: string[] } | null>(null);
  const [bootError, setBootError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { driver, sample } = await detectRuntime();
      const notices: string[] = [];
      let state: AppState;
      try {
        const raw = await driver.load();
        if (raw === null) state = freshState();
        else {
          let parsed: unknown;
          try {
            parsed = JSON.parse(raw);
          } catch {
            if (driver.kind === 'local') backupCorrupt(raw);
            notices.push('Your saved data could not be read, so the atelier started fresh. A backup of the unreadable data was kept in this browser.');
            parsed = null;
          }
          const result = salvageState(parsed, () => freshState());
          state = liftMirroredPieces(upgradeContent(result.state));
          const added = state.notebook.length - result.state.notebook.length;
          if (added > 0) notices.push(`${added} new constructions from your own drafts were added to Common Patterns.`);
          if (result.dropped > 0) notices.push(`${result.dropped} damaged item(s) in your saved data were skipped; everything else was restored.`);
        }
      } catch (e) {
        if (!cancelled) setBootError(e instanceof Error ? e.message : String(e));
        return;
      }
      if (!cancelled) setBoot({ driver, sample, state, notices });
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (bootError)
    return (
      <div className="grid min-h-screen place-items-center p-6 text-center">
        <div className="max-w-md">
          <h1 className="font-display text-3xl">Your atelier could not be opened</h1>
          <p className="mt-3 text-muted">{bootError}</p>
          <p className="mt-2 text-sm text-muted">Nothing was overwritten. Reload the page to try again.</p>
        </div>
      </div>
    );
  if (!boot)
    return (
      <div className="grid min-h-screen place-items-center">
        <p className="font-display text-2xl italic text-muted animate-pulse">Opening the atelier…</p>
      </div>
    );
  return <LoadedStore {...boot}>{children}</LoadedStore>;
}

function LoadedStore({
  driver,
  sample,
  state: initial,
  notices: initialNotices,
  children,
}: {
  driver: StorageDriver;
  sample: unknown | null;
  state: AppState;
  notices: string[];
  children: ReactNode;
}) {
  const [state, setState] = useState(initial);
  const stateRef = useRef(initial);
  stateRef.current = state;
  const [notices, setNotices] = useState(initialNotices);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [saveError, setSaveError] = useState<string | null>(null);
  const lastSaved = useRef<string | null>(null);
  // Inbox ids imported into state; removed from the inbox only after a successful save.
  const inboxToClear = useRef<string[]>([]);
  const queuesToClear = useRef<{ entries: string[]; exercises: string[] }>({ entries: [], exercises: [] });
  const saving = useRef(false);
  const pending = useRef<string | null>(null);

  const flush = useCallback(async () => {
    if (saving.current) return;
    while (pending.current !== null) {
      const json = pending.current;
      pending.current = null;
      if (json === lastSaved.current) continue;
      saving.current = true;
      setSaveStatus('saving');
      try {
        await driver.save(json);
        lastSaved.current = json;
        setSaveStatus('saved');
        const q = queuesToClear.current;
        if ((q.entries.length || q.exercises.length) && driver.clearQueue) {
          queuesToClear.current = { entries: [], exercises: [] };
          void driver.clearQueue('entries', q.entries).then(() => driver.clearQueue!('exercises', q.exercises));
        }
        if (inboxToClear.current.length && driver.clearInbox) {
          const ids = inboxToClear.current;
          inboxToClear.current = [];
          void driver.clearInbox(ids);
        }
        setSaveError(null);
      } catch (e) {
        setSaveStatus('error');
        setSaveError(e instanceof Error ? e.message : String(e));
      } finally {
        saving.current = false;
      }
    }
  }, [driver]);

  // Debounced persistence on every change. Cloud saves are coalesced longer.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      lastSaved.current = null; // persist the initial (possibly seeded) state once
    }
    pending.current = JSON.stringify(state);
    const t = setTimeout(flush, driver.kind === 'cloud' ? 1500 : 300);
    return () => clearTimeout(t);
  }, [state, flush, driver.kind]);

  // Re-check for incoming material (notes, Docs, highlights, review items)
  // whenever the writer comes back to the tab, at most once a minute.
  const [checkTick, setCheckTick] = useState(0);
  useEffect(() => {
    let last = Date.now();
    const onBack = () => {
      if (document.visibilityState !== 'visible' || Date.now() - last < 60_000) return;
      last = Date.now();
      setCheckTick((t) => t + 1);
    };
    document.addEventListener('visibilitychange', onBack);
    window.addEventListener('focus', onBack);
    return () => {
      document.removeEventListener('visibilitychange', onBack);
      window.removeEventListener('focus', onBack);
    };
  }, []);

  // Pull highlights captured while reading (artifact version only).
  useEffect(() => {
    if (!driver.readInbox) return;
    let cancelled = false;
    driver
      .readInbox()
      .then((raw) => {
        if (cancelled) return;
        const items = raw.map((r) => inboxItemSchema.safeParse(r)).flatMap((p) => (p.success ? [p.data] : []));
        if (!items.length) return;
        const { added } = mergeInbox(stateRef.current.excerpts, items);
        if (added) {
          setState((s) => ({ ...s, excerpts: mergeInbox(s.excerpts, items).excerpts }));
          inboxToClear.current = items.map((i) => i.id); // cleared after the next successful save
          setNotices((n) => [...n, `${added} new highlight${added === 1 ? '' : 's'} waiting in Reading Highlights.`]);
        } else {
          void driver.clearInbox?.(items.map((i) => i.id)); // already imported earlier
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [driver, checkTick]);

  // New notebook entries and exercises from the daily review of the writer's drafts.
  useEffect(() => {
    if (!driver.readQueue) return;
    let cancelled = false;
    Promise.all([driver.readQueue('entries'), driver.readQueue('exercises')])
      .then(([rawE, rawX]) => {
        if (cancelled) return;
        const entries = rawE.map((r) => notebookEntrySchema.safeParse(r)).flatMap((p) => (p.success ? [{ ...p.data, isSample: false }] : []));
        const exercises = rawX.map((r) => exerciseSchema.safeParse(r)).flatMap((p) => (p.success ? [{ ...p.data, isSample: false }] : []));
        if (!entries.length && !exercises.length) return;
        const s0 = stateRef.current;
        const haveE = new Set(s0.notebook.map((e) => e.id));
        const haveX = new Set(s0.customExercises.map((x) => x.id));
        const newE = entries.filter((e) => !haveE.has(e.id));
        const newX = exercises.filter((x) => !haveX.has(x.id));
        queuesToClear.current = { entries: entries.map((e) => e.id), exercises: exercises.map((x) => x.id) };
        if (!newE.length && !newX.length) {
          // Already imported on an earlier visit: just empty the queue.
          const q = queuesToClear.current;
          queuesToClear.current = { entries: [], exercises: [] };
          void driver.clearQueue?.('entries', q.entries).then(() => driver.clearQueue?.('exercises', q.exercises));
          return;
        }
        setState((s) => ({
          ...s,
          notebook: [...newE.filter((e) => !s.notebook.some((n) => n.id === e.id)), ...s.notebook],
          customExercises: [...s.customExercises, ...newX.filter((x) => !s.customExercises.some((c) => c.id === x.id))],
        }));
        setNotices((n) => [...n, `From your drafts: ${newE.length} new construction${newE.length === 1 ? '' : 's'} in Common Patterns, ${newX.length} new exercise${newX.length === 1 ? '' : 's'}.`]);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [driver, checkTick]);

  // Best-effort flush when the tab is hidden.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') void flush();
    };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [flush]);

  // Theme.
  useEffect(() => {
    // "System" follows the Claude viewer's theme (data-theme on <html>) when present, else the OS.
    const root = document.documentElement;
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const t = state.preferences.theme;
      const host = root.getAttribute('data-theme');
      const systemDark = host === 'dark' || host === 'light' ? host === 'dark' : mq.matches;
      root.classList.toggle('dark', t === 'dark' || (t === 'system' && systemDark));
    };
    apply();
    mq.addEventListener('change', apply);
    const obs = new MutationObserver(apply);
    obs.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    return () => {
      mq.removeEventListener('change', apply);
      obs.disconnect();
    };
  }, [state.preferences.theme]);

  const update = useCallback((fn: (s: AppState) => AppState) => setState((s) => fn(s)), []);
  const replace = useCallback((s: AppState) => setState(s), []);
  const { notebook, customExercises } = state;
  const exercises = useMemo(() => allExercises({ notebook, customExercises }), [notebook, customExercises]);
  const analysis = useMemo(() => createAnalysisService(sample, state.preferences.aiConsent), [sample, state.preferences.aiConsent]);

  const value: StoreValue = {
    state,
    exercises,
    update,
    replace,
    driver,
    analysis,
    sample,
    saveStatus,
    saveError,
    notices,
    dismissNotice: (i) => setNotices((n) => n.filter((_, k) => k !== i)),
  };
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}
