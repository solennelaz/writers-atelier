import { z } from 'zod';
import { MAX_TEXT_CHARS } from './findPatterns';

// Google Docs sync (friends edition). The page calls the viewer's own Google
// Drive connector through the artifact `mcp` capability: it lists the Docs in one
// folder they chose, then reads the ones that are new or changed when they ask.
// Everything coming back from Drive is data: validated here, never rendered as
// markup, never followed as instructions. Texts are not saved, only the patterns
// the writer keeps.

export const DRIVE_SERVER = 'Google Drive';
export const DRIVE_TOOLS = ['search_files', 'read_file_content'] as const;
/** Docs read per run: keeps a run under a few minutes and within the writer's usage. */
export const MAX_DOCS_PER_RUN = 5;
/** Parts of one long doc analysed per run (each up to MAX_TEXT_CHARS). */
export const MAX_PARTS_PER_DOC = 3;

const ID = /^[A-Za-z0-9_-]{10,100}$/;

/** Accepts a Drive folder link (…/folders/<id>…) or a bare folder id. */
export function folderIdFromLink(input: string): string | null {
  const s = input.trim();
  const m = s.match(/\/folders\/([A-Za-z0-9_-]+)/) ?? s.match(/[?&]id=([A-Za-z0-9_-]+)/);
  const id = m ? m[1] : s;
  return ID.test(id) ? id : null;
}

/** Docs anywhere under the folder (subfolders included), newest first. */
export function docsQuery(folderId: string) {
  if (!ID.test(folderId)) throw new Error('Not a folder id');
  return {
    query: `'${folderId}' in ancestors and mimeType = 'application/vnd.google-apps.document' and trashed = false`,
    orderBy: 'modifiedTime desc',
    pageSize: 50,
    excludeContentSnippets: true,
  };
}

const fileSchema = z.object({
  id: z.string().regex(ID),
  title: z.string().max(300).default('Untitled'),
  modifiedTime: z.string().max(40),
});
export type DriveDoc = z.infer<typeof fileSchema>;

/** The connector's file list, keeping only well-formed entries. */
export function parseFileList(payload: unknown): DriveDoc[] {
  const files = (payload as { files?: unknown })?.files;
  if (!Array.isArray(files)) return [];
  const out: DriveDoc[] = [];
  for (const f of files.slice(0, 200)) {
    const p = fileSchema.safeParse(f);
    if (p.success) out.push({ ...p.data, title: p.data.title.trim() || 'Untitled' });
  }
  return out;
}

/** Docs never read, or changed since they were read or skipped. */
export function pendingDocs(docs: DriveDoc[], seen: Record<string, string> | undefined): DriveDoc[] {
  return docs.filter((d) => !seen?.[d.id] || seen[d.id] < d.modifiedTime);
}

/** The text of a read_file_content answer, whatever its exact shape. */
export function docText(payload: unknown): string {
  if (typeof payload === 'string') return payload;
  if (payload && typeof payload === 'object') {
    const o = payload as Record<string, unknown>;
    for (const k of ['content', 'text', 'body', 'markdown']) if (typeof o[k] === 'string') return o[k] as string;
    const strings = Object.values(o).filter((v): v is string => typeof v === 'string');
    if (strings.length) return strings.reduce((a, b) => (b.length > a.length ? b : a));
  }
  return '';
}

/** Splits a long text at paragraph breaks into parts Claude can read in one go. */
export function splitText(text: string, max = MAX_TEXT_CHARS, limit = MAX_PARTS_PER_DOC): string[] {
  const clean = text.replace(/\r\n/g, '\n').trim();
  if (!clean) return [];
  const parts: string[] = [];
  let cur = '';
  for (const para of clean.split(/\n{2,}/)) {
    const p = para.length > max ? para.slice(0, max) : para;
    if (cur && cur.length + p.length + 2 > max) {
      parts.push(cur);
      cur = '';
      if (parts.length === limit) return parts;
    }
    cur = cur ? `${cur}\n\n${p}` : p;
  }
  if (cur && parts.length < limit) parts.push(cur);
  return parts;
}

/** Plain-language messages for the connector's error codes. */
export function driveErrorMessage(code: string | undefined): string {
  switch (code) {
    case 'server_not_connected':
    case 'server_not_found':
      return 'Google Drive isn’t connected to your Claude account. Add it in claude.ai → Settings → Connectors, then try again.';
    case 'needs_reauth':
      return 'Your Google Drive connection has expired. Reconnect it in claude.ai → Settings → Connectors, then try again.';
    case 'selection_required':
      return 'You have more than one Google Drive connection. Choose one when Claude asks, then try again.';
    case 'not_in_manifest':
    case 'not_granted':
    case 'consent_required':
      return 'Google Drive isn’t allowed for this page. Allow it in the Atelier’s permissions, then try again.';
    case 'approval_required':
      return 'Claude needs your approval to read from Google Drive. Press the button again and choose Allow.';
    case 'blocked_by_policy':
      return 'Your organisation doesn’t allow Google Drive here.';
    case 'tool_error':
      return 'Google Drive couldn’t open this. Check the folder link and that the folder is yours or shared with you.';
    case 'server_unavailable':
    case 'rate_limited':
      return 'Google Drive didn’t answer just now. Try again in a minute.';
    default:
      return 'Something went wrong while reading Google Drive. Try again in a minute.';
  }
}
