import { z } from 'zod';
import type { Excerpt } from '../types';

// Highlights captured while reading (via Hypothesis) arrive in a private inbox
// collection, written by the hourly sync task on the Mac. The page turns them
// into Reading Highlights excerpts marked 'inbox'. This file holds the pure mapping
// logic, shared by the page and by scripts/hypothesis-pull.ts.

export interface InboxItem {
  id: string;
  text: string;
  note: string;
  url: string;
  title: string;
  author?: string;
  dietDay?: number;
  theme?: string;
  kind?: string;
  createdAt: string;
}

export const inboxItemSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  note: z.string().default(''),
  url: z.string().default(''),
  title: z.string().default(''),
  author: z.string().optional(),
  dietDay: z.number().int().optional(),
  theme: z.string().optional(),
  kind: z.string().optional(),
  createdAt: z.string(),
});

/** Compare URLs loosely: ignore protocol, www., trailing slash, query and fragment. */
export function normalizeUrl(u: string): string {
  try {
    const url = new URL(u);
    return (url.hostname.replace(/^www\./, '') + url.pathname.replace(/\/+$/, '')).toLowerCase();
  } catch {
    return u.trim().toLowerCase();
  }
}

export interface DietPiece {
  day: number;
  theme: string;
  kind: string;
  title: string;
  author: string;
  url: string;
}

type DietDay = { day: number; themes?: string[]; items?: Record<string, { title?: string; author?: string; url?: string; translation?: { url?: string } } | undefined> };

/** Flatten the reading diet's shared days.json into pieces with their URLs. */
export function dietPieces(days: DietDay[]): DietPiece[] {
  const out: DietPiece[] = [];
  for (const d of days) {
    for (const [kind, it] of Object.entries(d.items ?? {})) {
      if (!it) continue;
      const base = { day: d.day, theme: (d.themes ?? []).join(' / '), kind, title: it.title ?? '', author: it.author ?? '' };
      if (it.url) out.push({ ...base, url: it.url });
      if (it.translation?.url) out.push({ ...base, url: it.translation.url });
    }
  }
  return out;
}

export function matchDiet(url: string, pieces: DietPiece[]): DietPiece | undefined {
  const n = normalizeUrl(url);
  return pieces.find((p) => normalizeUrl(p.url) === n);
}

/** Shape of one Hypothesis search row (only the fields we read). */
export interface HypothesisRow {
  id: string;
  created: string;
  uri: string;
  text?: string;
  tags?: string[];
  document?: { title?: string[] };
  target?: { selector?: { type: string; exact?: string }[] }[];
}

/** Turn a Hypothesis annotation into an inbox item; null for page notes without a highlighted quote. */
export function rowToInboxItem(row: HypothesisRow, pieces: DietPiece[]): InboxItem | null {
  const exact = row.target?.[0]?.selector?.find((s) => s.type === 'TextQuoteSelector')?.exact?.trim();
  if (!exact) return null;
  const diet = matchDiet(row.uri, pieces);
  return {
    id: row.id,
    text: exact,
    note: (row.text ?? '').trim(),
    url: row.uri,
    title: diet?.title || row.document?.title?.[0]?.trim() || '',
    author: diet?.author || undefined,
    dietDay: diet?.day,
    theme: diet?.theme || undefined,
    kind: diet?.kind,
    createdAt: row.created,
  };
}

export function inboxItemToExcerpt(item: InboxItem, now = new Date()): Excerpt {
  let host = '';
  try {
    host = new URL(item.url).hostname.replace(/^www\./, '');
  } catch {
    /* not a URL */
  }
  const source = [item.author, item.title].filter(Boolean).join(', ') || host || 'Highlight';
  return {
    id: `hl-${item.id}`,
    text: item.text,
    source,
    isOwnWriting: false,
    construction: '',
    structureNote: '',
    imitations: [],
    createdAt: item.createdAt || now.toISOString(),
    updatedAt: now.toISOString(),
    status: 'inbox',
    url: item.url || undefined,
    dietDay: item.dietDay,
    theme: item.theme,
    highlightNote: item.note || undefined,
  };
}

/** Add new inbox items as excerpts; returns the ids that were imported or already present (safe to clear). */
export function mergeInbox(excerpts: Excerpt[], items: InboxItem[], now = new Date()): { excerpts: Excerpt[]; handled: string[]; added: number } {
  const have = new Set(excerpts.map((e) => e.id));
  const fresh = items.filter((i) => !have.has(`hl-${i.id}`)).map((i) => inboxItemToExcerpt(i, now));
  return { excerpts: [...fresh, ...excerpts], handled: items.map((i) => i.id), added: fresh.length };
}
