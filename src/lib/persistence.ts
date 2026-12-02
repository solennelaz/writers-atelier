// Where the atelier keeps its data.
//
// - LocalDriver: this browser's localStorage (running locally with `vite`).
// - CloudDriver: when the app is opened as a published Claude artifact, the
//   artifact's database under the viewer's PRIVATE path data/users/<id>/ —
//   readable only by that viewer. Documents are capped at 256 KiB, so the
//   state JSON is split into chunks; a manifest names the live generation and
//   is written last, so an interrupted save never corrupts the previous one.
//
// Neither driver sends writing anywhere else.

import { IS_FRIENDS } from '../edition';

export const STORAGE_KEY = 'writers-atelier:v1';

export interface StorageDriver {
  kind: 'local' | 'cloud';
  label: string;
  load(): Promise<string | null>;
  save(json: string): Promise<void>;
  /** Highlights waiting in the private inbox (cloud only). */
  readInbox?(): Promise<unknown[]>;
  clearInbox?(ids: string[]): Promise<void>;
  /** The writer's library (Notes + Google Docs), synced daily (cloud only). Metadata only. */
  readLibrary?(): Promise<unknown[]>;
  /** Full text of one library piece, read on demand. */
  readPiece?(fileId: string, parts: number): Promise<string>;
  /** Removes a library piece and its text from storage (kit: synced notes, once read or skipped). */
  forgetPiece?(fileId: string, parts: number): Promise<void>;
  /** New notebook entries / exercises found in the writer's drafts by the daily review (cloud only). */
  readQueue?(name: 'entries' | 'exercises'): Promise<unknown[]>;
  clearQueue?(name: 'entries' | 'exercises', ids: string[]): Promise<void>;
}

export function localDriver(storage: Storage | undefined = safeLocalStorage()): StorageDriver {
  return {
    kind: 'local',
    label: 'This browser only',
    async load() {
      try {
        return storage?.getItem(STORAGE_KEY) ?? null;
      } catch {
        return null;
      }
    },
    async save(json) {
      if (!storage) throw new Error('Browser storage is unavailable.');
      storage.setItem(STORAGE_KEY, json);
    },
  };
}

function safeLocalStorage(): Storage | undefined {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : undefined;
  } catch {
    return undefined;
  }
}

/** Keep a backup of unreadable data before replacing it. */
export function backupCorrupt(raw: string) {
  try {
    localStorage.setItem(`${STORAGE_KEY}:corrupt-${Date.now()}`, raw);
  } catch {
    /* storage full or blocked: nothing more we can do */
  }
}

// ---- Cloud (artifact database) -------------------------------------------

// Minimal structural types for the parts of the artifact runtime we use.
interface DocSnap { exists: boolean; data(): Record<string, unknown> | undefined }
interface DocRef { get(): Promise<DocSnap>; set(d: Record<string, unknown>): Promise<void>; delete(): Promise<void> }
interface QuerySnap { docs: { id: string; data(): Record<string, unknown> | undefined }[] }
interface CollRef { doc(id: string): DocRef; get?(): Promise<QuerySnap> }
export interface ArtifactDb { collection(path: string): CollRef }

/** 60k UTF-16 chars stays under 256 KiB even if every char takes 3 UTF-8 bytes. */
export const CHUNK_CHARS = 60_000;

export function chunk(json: string, size = CHUNK_CHARS): string[] {
  const out: string[] = [];
  for (let i = 0; i < json.length; i += size) out.push(json.slice(i, i + size));
  return out.length ? out : [''];
}

export function cloudDriver(db: ArtifactDb, userId: string): StorageDriver {
  const coll = db.collection(`data/users/${userId}`);
  // Highlights inbox: data/users/<id>/inbox/items, written by the sync task.
  const inbox = db.collection(`data/users/${userId}/inbox/items`);
  // Drive mirror: …/drive/docs/<fileId> {fileId,name,modifiedTime,kind,parts}
  // and …/drive/parts/<fileId>-<i> {text}, written by the daily sync task.
  const driveDocs = db.collection(`data/users/${userId}/drive/docs`);
  const driveParts = db.collection(`data/users/${userId}/drive/parts`);
  let liveGen: string | null = null;
  let liveCount = 0;
  return {
    kind: 'cloud',
    label: 'Your private artifact storage',
    async load() {
      const manifest = await coll.doc('manifest').get();
      if (!manifest.exists) return null;
      const m = manifest.data() as { gen: string; count: number };
      const parts: string[] = [];
      for (let i = 0; i < m.count; i++) {
        const snap = await coll.doc(`c-${m.gen}-${i}`).get();
        if (!snap.exists) throw new Error('Saved data is incomplete (a chunk is missing).');
        parts.push(String((snap.data() as { data: string }).data));
      }
      liveGen = m.gen;
      liveCount = m.count;
      return parts.join('');
    },
    async save(json) {
      const parts = chunk(json);
      const gen = Date.now().toString(36);
      for (let i = 0; i < parts.length; i++) await coll.doc(`c-${gen}-${i}`).set({ data: parts[i] });
      await coll.doc('manifest').set({ gen, count: parts.length, savedAt: new Date().toISOString() });
      const [oldGen, oldCount] = [liveGen, liveCount];
      liveGen = gen;
      liveCount = parts.length;
      if (oldGen && oldGen !== gen) {
        for (let i = 0; i < oldCount; i++) await coll.doc(`c-${oldGen}-${i}`).delete().catch(() => undefined);
      }
    },
    async readInbox() {
      if (!inbox.get) return [];
      const snap = await inbox.get();
      return snap.docs.map((d) => ({ id: d.id, ...(d.data() ?? {}) }));
    },
    async readLibrary() {
      if (!driveDocs.get) return [];
      const snap = await driveDocs.get();
      return snap.docs.map((d) => ({ ...(d.data() ?? {}), fileId: (d.data() ?? {}).fileId ?? d.id }));
    },
    async readPiece(fileId, parts) {
      const out: string[] = [];
      for (let i = 0; i < parts; i++) {
        const p = await driveParts.doc(`${fileId}-${i}`).get();
        if (!p.exists) throw new Error('Part of this text is missing; it will be fixed at the next daily sync.');
        out.push(String((p.data() as { text?: string }).text ?? ''));
      }
      return out.join('');
    },
    async forgetPiece(fileId, parts) {
      for (let i = 0; i < parts; i++) await driveParts.doc(`${fileId}-${i}`).delete().catch(() => undefined);
      await driveDocs.doc(fileId).delete();
    },
    async readQueue(name) {
      const c = db.collection(`data/users/${userId}/inbox/${name}`);
      if (!c.get) return [];
      const snap = await c.get();
      return snap.docs.map((d) => ({ id: d.id, ...(d.data() ?? {}) }));
    },
    async clearQueue(name, ids) {
      const c = db.collection(`data/users/${userId}/inbox/${name}`);
      for (const id of ids) await c.doc(id).delete().catch(() => undefined);
    },
    async clearInbox(ids) {
      for (const id of ids) await inbox.doc(id).delete().catch(() => undefined);
    },
  };
}

type ClaudeRuntime = { use(name: string): Promise<unknown> };

export interface Runtime {
  driver: StorageDriver;
  /** The artifact's `sample` capability (ask Claude), when available. */
  sample: unknown | null;
}

/**
 * Friends edition: try the private cloud area first; if claude.ai refuses to
 * save there (e.g. a viewer shared the page without edit rights), keep saving
 * in this browser instead of losing work. The label tells the writer which.
 */
export function withLocalFallback(cloud: StorageDriver, local: StorageDriver = localDriver()): StorageDriver {
  let active = cloud;
  return {
    get kind() {
      return active.kind;
    },
    get label() {
      return active === cloud ? cloud.label : 'This browser only (claude.ai didn’t allow saving to your account)';
    },
    async load() {
      const fromCloud = await cloud.load().catch(() => null);
      return fromCloud ?? (await local.load());
    },
    async save(json) {
      if (active === cloud) {
        try {
          await cloud.save(json);
          return;
        } catch {
          active = local;
        }
      }
      await local.save(json);
    },
    // The synced library (kit: Apple Notes) lives in the cloud area only.
    readLibrary: cloud.readLibrary && (() => cloud.readLibrary!()),
    readPiece: cloud.readPiece && ((id, n) => cloud.readPiece!(id, n)),
    forgetPiece: cloud.forgetPiece && ((id, n) => cloud.forgetPiece!(id, n)),
  };
}

/** Pick the cloud driver inside a Claude artifact viewer, local storage otherwise. */
export async function detectRuntime(): Promise<Runtime> {
  const claude = (window as unknown as { claude?: ClaudeRuntime }).claude;
  if (!claude?.use) return { driver: localDriver(), sample: null };
  const [db, user, sample] = await Promise.all([
    claude.use('db').catch(() => null),
    claude.use('user').catch(() => null),
    claude.use('sample').catch(() => null),
  ]);
  const id = user ? await (user as { id(): Promise<string | null> }).id().catch(() => null) : null;
  if (db && id) return { driver: IS_FRIENDS ? withLocalFallback(cloudDriver(db as ArtifactDb, id)) : cloudDriver(db as ArtifactDb, id), sample };
  return { driver: localDriver(), sample };
}
