import { categoryLabel, classificationLabel } from '../content/categories';
import type { NotebookEntry, Provenance } from '../types';

export function provenanceLabel(p: Provenance): string {
  if (p.kind === 'verified-work') return p.work;
  if (p.kind === 'illustrative') return 'Illustrative (source unverified)';
  if (p.kind === 'pattern') return 'Pattern practice (not from your writing)';
  return p.work ? p.work : 'Added by you';
}

export function notebookToMarkdown(entries: NotebookEntry[], now = new Date()): string {
  const lines = [`# Common Patterns`, ``, `_Exported from The Writer's Atelier on ${now.toLocaleDateString('en-GB')}._`, ``];
  const active = entries.filter((e) => !e.archived);
  const groups = new Map<string, NotebookEntry[]>();
  for (const e of active) groups.set(e.category, [...(groups.get(e.category) ?? []), e]);
  for (const [cat, list] of groups) {
    lines.push(`## ${categoryLabel(list[0].category)}`, '');
    for (const e of list) {
      lines.push(`### ${e.pattern || e.original}`, '');
      lines.push(`- **Original:** ${e.original}`);
      if (e.correction) lines.push(`- **Suggested:** ${e.correction}`);
      for (const alt of e.alternatives) lines.push(`- **Alternative:** ${alt}`);
      lines.push(`- **Classification:** ${classificationLabel(e.classification)}${e.classificationNote ? ` (${e.classificationNote})` : ''}`);
      lines.push(`- **Source:** ${provenanceLabel(e.provenance)}${e.isSample ? ' · sample entry' : ''}`);
      if (e.tags.length) lines.push(`- **Tags:** ${e.tags.join(', ')}`);
      if (e.learnerSentence) lines.push(`- **My sentence:** ${e.learnerSentence}`);
      if (e.explanation) lines.push('', e.explanation);
      lines.push('');
    }
    void cat;
  }
  return lines.join('\n');
}
