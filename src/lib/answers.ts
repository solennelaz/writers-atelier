import type { Exercise } from '../types';

// Answer handling. Closed exercises (a blank, an irregular form, a single
// choice) are checked against every accepted answer after normalisation.
// Open-ended answers are NEVER graded: we only compare them with reference
// phrasings to show the learner what differs, and they self-assess.

export const CLOSED_TYPES = new Set<Exercise['type']>(['fill-blank', 'irregular-verb']);
export const CHOICE_TYPES = new Set<Exercise['type']>(['collocation-choice', 'error-vs-style', 'stylistic-choice']);
export const OPEN_TYPES = new Set<Exercise['type']>(['rewrite', 'precise-verb', 'transfer', 'recall']);

export function normalizeClosed(s: string): string {
  return s
    .toLowerCase()
    .replace(/[‘’ʼ]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[.,;:!?/"()\[\]—–-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function checkClosed(ex: Exercise, answer: string): boolean {
  const a = normalizeClosed(answer);
  if (!a) return false;
  return [ex.suggestedAnswer, ...ex.acceptableAlternatives].some((ref) => normalizeClosed(ref) === a);
}

/** For choice exercises: null means "no single right answer" (stylistic choices). */
export function checkChoice(ex: Exercise, choice: string): boolean | null {
  if (!ex.correctOptions || ex.correctOptions.length === 0) return null;
  return ex.correctOptions.includes(choice);
}

export function tokenize(s: string): string[] {
  return s
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .match(/[\p{L}\p{N}']+|[^\s\p{L}\p{N}']/gu) ?? [];
}

export type DiffPart = { type: 'same' | 'added' | 'removed'; text: string };

/** Word-level diff (LCS), comparing case-insensitively. `added` = only in b. */
export function wordDiff(a: string, b: string): DiffPart[] {
  const A = tokenize(a);
  const B = tokenize(b);
  const n = A.length;
  const m = B.length;
  const lcs: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      lcs[i][j] = A[i].toLowerCase() === B[j].toLowerCase() ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
  const out: DiffPart[] = [];
  const push = (type: DiffPart['type'], text: string) => {
    const last = out[out.length - 1];
    if (last && last.type === type) last.text += ' ' + text;
    else out.push({ type, text });
  };
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (A[i].toLowerCase() === B[j].toLowerCase()) {
      push('same', B[j]);
      i++;
      j++;
    } else if (lcs[i + 1][j] >= lcs[i][j + 1]) push('removed', A[i++]);
    else push('added', B[j++]);
  }
  while (i < n) push('removed', A[i++]);
  while (j < m) push('added', B[j++]);
  return out;
}

/** Share of tokens two texts have in common (0–1), order-aware via LCS. */
export function similarity(a: string, b: string): number {
  const parts = wordDiff(a, b);
  const count = (t: DiffPart['type']) =>
    parts.filter((p) => p.type === t).reduce((n, p) => n + p.text.split(' ').length, 0);
  const same = count('same');
  const total = same + count('added') + count('removed');
  return total === 0 ? 1 : same / total;
}

/** The reference phrasing closest to the learner's answer, for side-by-side comparison. */
export function closestReference(ex: Exercise, answer: string): string {
  const refs = [ex.suggestedAnswer, ...ex.acceptableAlternatives];
  if (!answer.trim()) return refs[0];
  return refs.reduce((best, r) => (similarity(answer, r) > similarity(answer, best) ? r : best), refs[0]);
}

/** Display a fill-in sentence with the answer in the gap. */
export function fillGap(original: string, answer: string): string {
  const gaps = (original.match(/___/g) ?? []).length;
  const parts = gaps > 1 ? answer.split(/\s*[,/]\s*/) : [answer];
  let k = 0;
  return original.replace(/___/g, () => parts[Math.min(k++, parts.length - 1)] ?? '___').replace(/\s*\([^)]*\)/, '').replace(/\s+,/g, ',');
}
