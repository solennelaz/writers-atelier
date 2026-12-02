import { describe, expect, it } from 'vitest';
import { runPatterns } from '../lib/patternRun';
import { withLocalFallback, type StorageDriver } from '../lib/persistence';

const TEXT = 'She was interested by the talk all evening long.';
const reply = { items: [{ original: 'interested by the talk', correction: 'interested in the talk', pattern: 'interested in', explanation: 'Interested takes in.', category: 'prepositions-verb-patterns', classification: 'error' }] };
const fakeSample = { json: async () => reply };

describe('reading several texts', () => {
  it('collects patterns, skips known ones and marks each text done', async () => {
    const done: string[] = [];
    const r = await runPatterns({
      sample: fakeSample,
      sources: [{ id: 'a', title: 'A' }, { id: 'b', title: 'B' }],
      getText: async () => TEXT,
      done: (s) => void done.push(s.id),
      known: new Set(),
      signal: new AbortController().signal,
      progress: () => {},
    });
    expect(r.found).toHaveLength(1); // the same quote in B is skipped
    expect(r.found[0].entry.provenance).toEqual({ kind: 'user', work: 'A' });
    expect(done).toEqual(['a', 'b']);
  });

  it('stops at a read error and keeps what it found', async () => {
    const r = await runPatterns({
      sample: fakeSample,
      sources: [{ id: 'a', title: 'A' }, { id: 'b', title: 'B' }],
      getText: async (s) => {
        if (s.id === 'b') throw { code: 'tool_error' };
        return TEXT;
      },
      done: () => {},
      known: new Set(),
      signal: new AbortController().signal,
      progress: () => {},
    });
    expect(r.found).toHaveLength(1);
    expect(r.error).toEqual({ stage: 'read', code: 'tool_error' });
  });
});

describe('kit storage', () => {
  it('reaches the synced library through the local fallback wrapper', async () => {
    const forgotten: string[] = [];
    const cloud: StorageDriver = {
      kind: 'cloud',
      label: 'cloud',
      load: async () => null,
      save: async () => {},
      readLibrary: async () => [{ fileId: 'note-p1' }],
      readPiece: async () => 'text',
      forgetPiece: async (id) => void forgotten.push(id),
    };
    const d = withLocalFallback(cloud);
    expect(await d.readLibrary!()).toEqual([{ fileId: 'note-p1' }]);
    await d.forgetPiece!('note-p1', 1);
    expect(forgotten).toEqual(['note-p1']);
  });
});
