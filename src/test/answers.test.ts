import { describe, expect, it } from 'vitest';
import { EXERCISE_SEED } from '../content/exercisesSeed';
import { checkChoice, checkClosed, closestReference, fillGap, normalizeClosed, similarity, wordDiff } from '../lib/answers';
import type { Exercise } from '../types';

const byId = (id: string) => {
  const ex = EXERCISE_SEED.find((x) => x.id === id);
  if (!ex) throw new Error(`No starter exercise ${id}`);
  return ex;
};

describe('closed answers', () => {
  it('normalises case, curly quotes and punctuation', () => {
    expect(normalizeClosed('  Spread. ')).toBe('spread');
    expect(normalizeClosed('Put,  sat')).toBe('put sat');
    expect(normalizeClosed('Guests’')).toBe("guests'");
  });
  it('accepts the reference and listed alternatives only', () => {
    const ex = byId('kx-as-if-as-though-1');
    expect(checkClosed(ex, 'as if')).toBe(true);
    expect(checkClosed(ex, 'As though')).toBe(true);
    expect(checkClosed(ex, 'like')).toBe(true);
    expect(checkClosed(ex, 'as')).toBe(false);
    expect(checkClosed(ex, '')).toBe(false);
  });
  it('rejects the original error', () => {
    expect(checkClosed(byId('kx-unchanging-past-forms-1'), 'spreaded')).toBe(false);
    expect(checkClosed(byId('kx-ught-past-forms-1'), 'teached')).toBe(false);
    expect(checkClosed(byId('kx-lie-lay-1'), 'laid')).toBe(false);
  });
  it('fills gaps for display', () => {
    expect(fillGap(byId('kx-unchanging-past-forms-1').original, 'spread')).toBe('The news spread through the village in less than an hour.');
    expect(fillGap(byId('kx-into-onto-movement-1').original, 'onto')).toBe('The cat jumped onto the windowsill.');
    expect(fillGap('He ___ the book on the shelf and ___ down.', 'put, sat')).toBe('He put the book on the shelf and sat down.');
    expect(fillGap('He waited ___.', ', patient')).toBe('He waited, patient.');
  });
});

describe('choice answers', () => {
  it('checks idiomatic choices', () => {
    const ex = byId('kx-to-the-rhythm-of-2');
    expect(checkChoice(ex, 'Half the market stalls rattled to the rhythm of a passing brass band.')).toBe(true);
    expect(checkChoice(ex, 'Half the market stalls rattled at the rhythm of a passing brass band.')).toBe(false);
  });
  it('treats stylistic choices as having no single right answer', () => {
    const stylistic: Exercise = {
      ...byId('kx-to-the-rhythm-of-2'),
      type: 'stylistic-choice',
      options: [{ text: 'She strolled into the kitchen.' }, { text: 'She wandered into the kitchen.' }],
      correctOptions: [],
    };
    expect(checkChoice(stylistic, 'She strolled into the kitchen.')).toBeNull();
    expect(checkChoice({ ...stylistic, correctOptions: undefined }, 'She wandered into the kitchen.')).toBeNull();
  });
});

describe('open answers are compared, not graded', () => {
  it('finds the closest of several valid references', () => {
    const ex = byId('kx-avoid-ing-2');
    expect(closestReference(ex, 'He suggested that we took the earlier train.')).toBe('He suggested that we take the earlier train.');
    expect(closestReference(ex, '')).toBe(ex.suggestedAnswer);
  });
  it('produces a word diff that reconstructs both texts', () => {
    const a = 'The cat jumped onto the old wooden fence.';
    const b = 'The dog leapt onto the wooden gate.';
    const parts = wordDiff(a, b);
    const rebuild = (skip: string) => parts.filter((p) => p.type !== skip).map((p) => p.text).join(' ');
    expect(rebuild('added').replace(/ \./g, '.')).toBe(a);
    expect(rebuild('removed').replace(/ \./g, '.')).toBe(b);
  });
  it('scores similarity between 0 and 1', () => {
    expect(similarity('a b c', 'a b c')).toBe(1);
    expect(similarity('a b c', 'x y z')).toBe(0);
  });
});
