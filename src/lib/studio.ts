import type { Suggestion, WritingProject, WritingVersion } from '../types';
import { newId } from './ids';

export function snapshot(text: string, label: string, reason: WritingVersion['reason'], now = new Date()): WritingVersion {
  return { id: newId('ver'), text, label, reason, createdAt: now.toISOString() };
}

export type ApplyResult = { ok: true; text: string } | { ok: false; reason: string };

/** Replace the first exact occurrence of the suggestion's original passage. */
export function applySuggestion(text: string, s: Pick<Suggestion, 'original' | 'revised'>): ApplyResult {
  if (!s.original) return { ok: false, reason: 'The suggestion has no original passage.' };
  const idx = text.indexOf(s.original);
  if (idx === -1) return { ok: false, reason: 'The original passage is no longer in the text (it may have been edited).' };
  return { ok: true, text: text.slice(0, idx) + s.revised + text.slice(idx + s.original.length) };
}

/**
 * Accept a suggestion: snapshot the current text first (never silently
 * overwrite), then apply the change.
 */
export function acceptSuggestion(p: WritingProject, suggestionId: string, now = new Date()): { project: WritingProject; error?: string } {
  const s = p.suggestions.find((x) => x.id === suggestionId);
  if (!s) return { project: p, error: 'Suggestion not found.' };
  const res = applySuggestion(p.text, s);
  if (!res.ok) return { project: p, error: res.reason };
  return {
    project: {
      ...p,
      text: res.text,
      versions: [...p.versions, snapshot(p.text, `Before accepting: “${truncate(s.original, 40)}”`, 'before-accept', now)],
      suggestions: p.suggestions.map((x) => (x.id === s.id ? { ...x, status: 'accepted' } : x)),
      updatedAt: now.toISOString(),
    },
  };
}

export function restoreVersion(p: WritingProject, versionId: string, now = new Date()): WritingProject {
  const v = p.versions.find((x) => x.id === versionId);
  if (!v) return p;
  return {
    ...p,
    text: v.text,
    versions: [...p.versions, snapshot(p.text, `Before restoring “${v.label}”`, 'before-restore', now)],
    updatedAt: now.toISOString(),
  };
}

export const truncate = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

export const wordCount = (s: string) => (s.trim() ? s.trim().split(/\s+/).length : 0);
