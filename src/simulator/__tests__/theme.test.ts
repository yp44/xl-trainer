/** WCAG AA contrast of the simulator colours (docs/UX.md §10–11). */
import { describe, expect, test } from 'vitest';
import { contrastRatio, THEME, TEXT_PAIRS, UI_PAIRS } from '../theme';

describe('contrast', () => {
  test('ratio formula', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrastRatio('#ffffff', '#ffffff')).toBeCloseTo(1, 5);
  });
  test.each(TEXT_PAIRS)('text %s on %s ≥ 4.5', (fg, bg) => {
    expect(contrastRatio(THEME[fg], THEME[bg])).toBeGreaterThanOrEqual(4.5);
  });
  test.each(UI_PAIRS)('UI %s on %s ≥ 3', (fg, bg) => {
    expect(contrastRatio(THEME[fg], THEME[bg])).toBeGreaterThanOrEqual(3);
  });
});
