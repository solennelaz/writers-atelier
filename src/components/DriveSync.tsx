import { Check, FolderOpen, RefreshCw, Square, StopCircle, Wand2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { buildPatternPrompt, parsePatterns, type FoundPattern } from '../lib/findPatterns';
import { DRIVE_SERVER, docsQuery, docText, driveErrorMessage, folderIdFromLink, MAX_DOCS_PER_RUN, parseFileList, pendingDocs, splitText, type DriveDoc } from '../lib/driveSync';
import { useStore } from '../state/store';

// "Your Google Docs" (friends edition): read drafts from one Drive folder with the
// writer's own Google Drive connector, then find patterns in the docs they tick.

type Mcp = { callTool(server: string, tool: string, input?: unknown, options?: { signal?: AbortSignal }): Promise<{ payload?: unknown }> };
type SampleJson = { json(input: string, opts?: { signal?: AbortSignal; modelTier?: string; cache?: boolean }): Promise<unknown> };

const DAY_MS = 20 * 60 * 60 * 1000;
const SAMPLE_ERRORS: Record<string, string> = {
  not_granted: 'Claude wasn’t allowed for this page. Allow Claude in the Atelier’s permissions, then try again.',
  rate_limited: 'Too many requests just now. Wait a minute and try again.',
  invalid_json: 'Claude’s answer couldn’t be read. Try again.',
};

export default function DriveSync({ onFound }: { onFound: (r: { found: FoundPattern[]; dropped: number; work: string }) => void }) {
  const { state, update, sample } = useStore();
  const [mcp, setMcp] = useState<Mcp | null>(null);
  const [link, setLink] = useState('');
  const [docs, setDocs] = useState<DriveDoc[] | null>(null);
  const [pick, setPick] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const ctl = useRef<AbortController | null>(null);
  const folder = state.preferences.driveFolder;
  const seen = state.preferences.driveSeen;

  useEffect(() => {
    const c = (window as unknown as { claude?: { use?: (n: string) => Promise<unknown> } }).claude;
    c?.use?.('mcp').then((m) => setMcp((m as Mcp) ?? null)).catch(() => setMcp(null));
  }, []);

  const setPrefs = (p: Partial<typeof state.preferences>) => update((s) => ({ ...s, preferences: { ...s.preferences, ...p } }));

  const list = useCallback(
    async (folderId: string) => {
      if (!mcp) return null;
      setBusy('Looking at your folder…');
      setError(null);
      try {
        const r = await mcp.callTool(DRIVE_SERVER, 'search_files', docsQuery(folderId));
        const all = parseFileList(r.payload);
        setDocs(all);
        return all;
      } catch (e) {
        setError(driveErrorMessage((e as { code?: string }).code));
        return null;
      } finally {
        setBusy(null);
      }
    },
    [mcp],
  );

  const pending = docs ? pendingDocs(docs, seen) : [];

  useEffect(() => {
    setPick(new Set(pending.slice(0, MAX_DOCS_PER_RUN).map((d) => d.id)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docs, seen]);

  // Once a day at most, look for new or changed docs when the page opens.
  useEffect(() => {
    if (!mcp || !folder || docs) return;
    const last = folder.checkedAt ? Date.parse(folder.checkedAt) : 0;
    if (Date.now() - last < DAY_MS) return;
    list(folder.id).then((all) => all && setPrefs({ driveFolder: { id: folder.id, checkedAt: new Date().toISOString() } }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mcp, folder?.id]);

  const connect = async () => {
    const id = folderIdFromLink(link);
    if (!id) return setError('This doesn’t look like a Google Drive folder link. Open the folder in Google Drive and copy the address from your browser.');
    const all = await list(id);
    if (all) {
      setPrefs({ driveFolder: { id, checkedAt: new Date().toISOString() }, driveSeen: {} });
      setLink('');
    }
  };

  const markSeen = (chosen: DriveDoc[]) =>
    update((s) => ({ ...s, preferences: { ...s.preferences, driveSeen: { ...s.preferences.driveSeen, ...Object.fromEntries(chosen.map((d) => [d.id, d.modifiedTime])) } } }));

  const read = async () => {
    if (!mcp || !sample) return;
    const chosen = pending.filter((d) => pick.has(d.id)).slice(0, MAX_DOCS_PER_RUN);
    if (!chosen.length) return;
    ctl.current = new AbortController();
    const signal = ctl.current.signal;
    const known = new Set(state.notebook.map((e) => e.original));
    const found: FoundPattern[] = [];
    let dropped = 0;
    setError(null);
    try {
      for (const [i, d] of chosen.entries()) {
        setBusy(`Reading ${i + 1} of ${chosen.length}: ${d.title}`);
        let text: string;
        try {
          text = docText((await mcp.callTool(DRIVE_SERVER, 'read_file_content', { fileId: d.id }, { signal })).payload);
        } catch (e) {
          const code = (e as { code?: string }).code;
          if (code !== 'cancelled') setError(driveErrorMessage(code));
          break;
        }
        for (const part of splitText(text)) {
          const raw = await (sample as SampleJson).json(buildPatternPrompt(part, state.preferences.nativeLanguage), { signal, modelTier: 'default', cache: false });
          const r = parsePatterns(raw, part, d.title);
          dropped += r.dropped;
          for (const f of r.found) {
            if (known.has(f.entry.original)) continue;
            known.add(f.entry.original);
            found.push(f);
          }
        }
        markSeen([d]);
      }
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code !== 'cancelled') setError((code && SAMPLE_ERRORS[code]) || 'Something went wrong while Claude was reading. Try again.');
    } finally {
      setBusy(null);
      ctl.current = null;
    }
    if (found.length || dropped) onFound({ found, dropped, work: chosen.length === 1 ? chosen[0].title : `${chosen.length} Google Docs` });
  };

  const toggle = (id: string) =>
    setPick((k) => {
      const n = new Set(k);
      if (n.has(id)) n.delete(id);
      else if (n.size < MAX_DOCS_PER_RUN) n.add(id);
      return n;
    });

  if (!mcp) return null;

  return (
    <section className="card space-y-4 p-6" aria-labelledby="drive-h">
      <div>
        <h2 id="drive-h" className="text-2xl">Your Google Docs</h2>
        <p className="mt-1 text-sm text-muted">
          Keep writing in Google Docs. The Atelier looks at one folder you choose and tells you which docs are new or changed. Claude reads only the ones you tick, through your own Google Drive connection. Your texts are not saved here, only the patterns you keep.
        </p>
      </div>

      {!folder ? (
        <div className="space-y-2">
          <label className="block">
            <span className="label">Link to your writing folder in Google Drive</span>
            <input className="input" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://drive.google.com/drive/folders/…" maxLength={300} />
          </label>
          <button className="btn-primary" disabled={!!busy || !link.trim()} onClick={connect}>
            <FolderOpen size={16} /> Use this folder
          </button>
          <p className="text-xs text-muted">Needs Google Drive connected to your Claude account (claude.ai → Settings → Connectors). Subfolders are included.</p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="text-muted">{docs ? `${docs.length} doc${docs.length === 1 ? '' : 's'} in your folder · ${pending.length} new or changed` : 'Folder connected.'}</span>
            <button className="btn-ghost" disabled={!!busy} onClick={() => list(folder.id).then((all) => all && setPrefs({ driveFolder: { id: folder.id, checkedAt: new Date().toISOString() } }))}>
              <RefreshCw size={14} /> Check now
            </button>
            <button className="btn-ghost" disabled={!!busy} onClick={() => { setPrefs({ driveFolder: undefined, driveSeen: undefined }); setDocs(null); }}>
              Use another folder
            </button>
          </div>

          {pending.length > 0 && (
            <>
              <p className="label">Tick up to {MAX_DOCS_PER_RUN} docs to read now</p>
              <ul className="max-h-72 space-y-1 overflow-y-auto">
                {pending.map((d) => {
                  const on = pick.has(d.id);
                  return (
                    <li key={d.id}>
                      <label className={`flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 ${on ? '' : 'opacity-60'}`}>
                        <input type="checkbox" className="sr-only" checked={on} onChange={() => toggle(d.id)} />
                        <span className="text-wine" aria-hidden>{on ? <Check size={16} /> : <Square size={16} />}</span>
                        <span className="literary min-w-0 flex-1 truncate">{d.title}</span>
                        <span className="text-xs text-muted">{seen?.[d.id] ? 'changed' : 'new'} · {new Date(d.modifiedTime).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
              <div className="flex flex-wrap items-center gap-3">
                <button className="btn-primary" disabled={!!busy || !pick.size || !sample} onClick={read}>
                  <Wand2 size={16} /> Find my patterns in {pick.size} doc{pick.size === 1 ? '' : 's'}
                </button>
                <button className="btn-ghost" disabled={!!busy || !pick.size} onClick={() => markSeen(pending.filter((d) => pick.has(d.id)))}>
                  Skip {pick.size === 1 ? 'it' : 'these'}
                </button>
                {busy && ctl.current && (
                  <button className="btn-ghost" onClick={() => ctl.current?.abort()}>
                    <StopCircle size={16} /> Stop
                  </button>
                )}
              </div>
            </>
          )}
          {docs && pending.length === 0 && <p className="text-sm text-muted">Nothing new since you last read your docs.</p>}
        </div>
      )}

      {busy && <p className="text-sm text-muted" aria-live="polite">{busy}</p>}
      {error && <p className="rounded-lg bg-wine/5 px-4 py-3 text-sm text-wine">{error}</p>}
    </section>
  );
}
