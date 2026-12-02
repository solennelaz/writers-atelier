import { useEffect, useState } from 'react';
import { IS_FRIENDS } from '../edition';

export type Route = 'desk' | 'notebook' | 'words' | 'practice' | 'studio' | 'reading' | 'progress' | 'settings';
// Menu order follows the writer's day. Ids stay stable so links keep working.
// The friends edition has no Reading Highlights, and "studio" is where a writer
// brings a text to analyse rather than a synced library.
const ALL_ROUTES: { id: Route; label: string }[] = [
  { id: 'desk', label: 'Today' },
  { id: 'practice', label: 'Practice' },
  { id: 'notebook', label: 'Common Patterns' },
  { id: 'words', label: 'Word Lists' },
  { id: 'studio', label: IS_FRIENDS ? 'Your Writing' : 'Writing Studio' },
  { id: 'reading', label: 'Reading Highlights' },
  { id: 'progress', label: 'Progress' },
  { id: 'settings', label: 'Settings' },
];
export const ROUTES = IS_FRIENDS ? ALL_ROUTES.filter((r) => r.id !== 'reading') : ALL_ROUTES;

// claude.ai passes only a plain #name (letters, digits, hyphens) into the artifact, never #/path or ?query.
// So links from outside use short names: #today opens today's practice, #words-<list> a word list.
export function shortLink(hash: string): string {
  const h = hash.replace(/^#/, '');
  if (h === 'today') return '#/practice/today';
  if (h.startsWith('words-')) return `#/words/${h.slice(6)}`;
  return hash;
}

export function initialHash(): string {
  const list = new URLSearchParams(window.location.search).get('list');
  return !window.location.hash && list ? `#/words/${list}` : shortLink(window.location.hash);
}

export function parse(hash: string): { route: Route; param: string | null } {
  const [, r, p] = shortLink(hash).replace(/^#/, '').split('/');
  const route = ROUTES.some((x) => x.id === r) ? (r as Route) : 'desk';
  return { route, param: p ? decodeURIComponent(p) : null };
}

export function useRoute() {
  const [loc, setLoc] = useState(() => parse(initialHash()));
  useEffect(() => {
    const on = () => {
      setLoc(parse(window.location.hash));
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return loc;
}

export function navigate(route: Route, param?: string) {
  window.location.hash = `/${route}${param ? '/' + encodeURIComponent(param) : ''}`;
}
