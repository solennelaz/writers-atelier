import { z } from 'zod';
import type { WritingProject } from '../types';
import { newId } from './ids';
import { snapshot } from './studio';

// Google Docs from the writer's Drive folders are mirrored, once a day, into
// the artifact's private storage (data/users/<id>/drive/…) by a scheduled task.
// The page turns each one into a Writing Studio piece. Drive stays the master:
// when a Doc changes, the Atelier keeps the previous text as a version first.

export const driveDocSchema = z.object({
  fileId: z.string().min(1),
  name: z.string(),
  modifiedTime: z.string(),
  kind: z.enum(['writing', 'note']),
  text: z.string(),
});
export type DriveDoc = z.infer<typeof driveDocSchema>;

/** Documents are capped at 256 KiB, so long texts are stored in parts. */
export const DRIVE_PART_CHARS = 60_000;

export function mergeDriveDocs(projects: WritingProject[], docs: DriveDoc[], now = new Date()): { projects: WritingProject[]; added: number; updated: number } {
  let added = 0;
  let updated = 0;
  const byFile = new Map(projects.filter((p) => p.driveFileId).map((p) => [p.driveFileId!, p]));
  const fresh: WritingProject[] = [];
  const changed = new Map<string, WritingProject>();
  for (const d of docs) {
    const existing = byFile.get(d.fileId);
    if (!existing) {
      const iso = now.toISOString();
      fresh.push({
        id: newId('proj'),
        title: d.name,
        genre: 'other',
        tags: d.kind === 'note' ? ['note', 'google drive'] : ['google drive'],
        text: d.text,
        // No initial version: the text is identical, and long pieces would double in size.
        versions: [],
        suggestions: [],
        archived: false,
        createdAt: iso,
        updatedAt: iso,
        driveFileId: d.fileId,
        driveModifiedTime: d.modifiedTime,
        driveKind: d.kind,
      });
      added++;
    } else if (d.modifiedTime > (existing.driveModifiedTime ?? '') && d.text !== existing.text) {
      changed.set(existing.id, {
        ...existing,
        title: existing.title || d.name,
        text: d.text,
        versions: [...existing.versions, snapshot(existing.text, 'Before Google Drive update', 'before-restore', now)],
        driveModifiedTime: d.modifiedTime,
        updatedAt: now.toISOString(),
      });
      updated++;
    } else if (d.modifiedTime > (existing.driveModifiedTime ?? '')) {
      changed.set(existing.id, { ...existing, driveModifiedTime: d.modifiedTime });
    }
  }
  return { projects: [...fresh, ...projects.map((p) => changed.get(p.id) ?? p)], added, updated };
}
