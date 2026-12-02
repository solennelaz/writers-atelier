import { describe, expect, it } from 'vitest';
import { docsQuery, docText, driveErrorMessage, folderIdFromLink, parseFileList, pendingDocs, splitText } from '../lib/driveSync';

const ID = '1AbCdEfGhIjKlMnOpQrStUv';

describe('Google Docs sync', () => {
  it('reads a folder id from a link or a bare id, and refuses anything else', () => {
    expect(folderIdFromLink(`https://drive.google.com/drive/u/0/folders/${ID}?usp=sharing`)).toBe(ID);
    expect(folderIdFromLink(`https://drive.google.com/open?id=${ID}`)).toBe(ID);
    expect(folderIdFromLink(` ${ID} `)).toBe(ID);
    expect(folderIdFromLink("x' or title contains 'a")).toBeNull();
    expect(folderIdFromLink('https://example.com')).toBeNull();
  });

  it('builds a query only from a valid id', () => {
    expect(docsQuery(ID).query).toContain(`'${ID}' in ancestors`);
    expect(() => docsQuery("a' or trashed = true or '")).toThrow();
  });

  it('keeps well-formed files only', () => {
    const files = parseFileList({ files: [{ id: ID, title: 'Scene', modifiedTime: '2026-12-01T10:00:00Z', extra: 1 }, { id: '../etc', title: 'x', modifiedTime: 'y' }, { title: 'no id' }] });
    expect(files).toEqual([{ id: ID, title: 'Scene', modifiedTime: '2026-12-01T10:00:00Z' }]);
    expect(parseFileList(null)).toEqual([]);
  });

  it('lists new and changed docs, not the ones already read', () => {
    const a = { id: ID, title: 'A', modifiedTime: '2026-12-02T10:00:00Z' };
    const b = { id: ID + 'b', title: 'B', modifiedTime: '2026-12-01T10:00:00Z' };
    expect(pendingDocs([a, b], { [b.id]: b.modifiedTime })).toEqual([a]);
    expect(pendingDocs([a, b], { [a.id]: '2026-12-01T00:00:00Z', [b.id]: b.modifiedTime })).toEqual([a]);
  });

  it('finds the text in different answer shapes', () => {
    expect(docText('plain')).toBe('plain');
    expect(docText({ content: 'body text' })).toBe('body text');
    expect(docText({ id: 'x', other: 'the longest string here' })).toBe('the longest string here');
    expect(docText(42)).toBe('');
  });

  it('splits long texts at paragraph breaks, with a cap', () => {
    const para = 'word '.repeat(100).trim();
    const parts = splitText(Array(10).fill(para).join('\n\n'), 1200, 3);
    expect(parts.length).toBe(3);
    expect(parts.every((p) => p.length <= 1200)).toBe(true);
    expect(splitText('   ')).toEqual([]);
  });

  it('gives a fix for each connector error', () => {
    expect(driveErrorMessage('server_not_connected')).toMatch(/Connectors/);
    expect(driveErrorMessage('needs_reauth')).toMatch(/Reconnect/);
    expect(driveErrorMessage('weird_new_code')).toMatch(/Try again/);
  });
});
