import { describe, expect, it } from 'vitest';
import { extractJson, parseImport } from '../lib/importChatbot';

const answer = `Here you go:
\`\`\`json
[
  {"pattern":"interested in, not by","category":"prepositions","explanation":"Interested takes in.","wrong":"I was interested by the talk.","quoted":true,"right":"I was interested in the talk.","seen":"often"},
  {"pattern":"explain something to someone","category":"verbs-tense","explanation":"No indirect object straight after explain.","wrong":"Can you explain me the rules?","quoted":false,"right":"Can you explain the rules to me?"},
  {"pattern":"broken","category":"other","wrong":"","right":"x"},
  {"pattern":"same","category":"other","wrong":"No change.","right":"No change."}
]
\`\`\``;

describe('chatbot import', () => {
  it('reads a fenced block and bare JSON', () => {
    expect(Array.isArray(extractJson(answer))).toBe(true);
    expect(extractJson('[{"a":1}]')).toEqual([{ a: 1 }]);
    expect(() => extractJson('no list here')).toThrow();
  });

  it('keeps complete items and drops broken ones', () => {
    const { found, dropped } = parseImport(answer, 'ChatGPT');
    expect(found).toHaveLength(2);
    expect(dropped).toBe(2);
    expect(found[0].entry.category).toBe('prepositions-verb-patterns');
    expect(found[0].entry.correction).toBe('I was interested in the talk.');
  });

  it('labels only quoted sentences as the writer’s own', () => {
    const { found } = parseImport(answer, 'ChatGPT');
    expect(found[0].entry.provenance).toEqual({ kind: 'user', work: 'Your writing, via ChatGPT' });
    expect(found[1].entry.provenance.kind).toBe('pattern');
  });
});

describe('import safety', () => {
  it('refuses oversized pastes and overlong fields', () => {
    expect(() => extractJson('x'.repeat(300_001))).toThrow();
    const long = JSON.stringify([{ pattern: 'p', category: 'other', wrong: 'a'.repeat(1001), right: 'b', quoted: false }]);
    expect(parseImport(long, 'ChatGPT').found).toHaveLength(0);
  });
  it('keeps markup as plain text (rendered escaped by React)', () => {
    const r = parseImport(JSON.stringify([{ pattern: '<img src=x onerror=alert(1)>', category: 'other', wrong: '<script>x</script>', right: 'fine', quoted: false }]), 'ChatGPT');
    expect(r.found[0].entry.pattern).toBe('<img src=x onerror=alert(1)>');
  });
});
