import { describe, expect, it } from 'vitest';
import { widgetUrl } from '../components/LightWidget';

describe('widgetUrl', () => {
  it('opens the Atelier Streak script with only the count and the day', () => {
    expect(widgetUrl(12, '2026-12-02')).toBe('https://open.scriptable.app/run/Atelier%20Streak?streak=12&day=2026-12-02');
  });
});

import { parse } from '../state/router';
describe('short links from outside claude.ai', () => {
  it('opens today’s practice from #today', () => {
    expect(parse('#today')).toEqual({ route: 'practice', param: 'today' });
  });
  it('opens a word list from #words-<id>', () => {
    expect(parse('#words-walking')).toEqual({ route: 'words', param: 'walking' });
  });
  it('still reads normal routes', () => {
    expect(parse('#/practice/mixed')).toEqual({ route: 'practice', param: 'mixed' });
  });
});
