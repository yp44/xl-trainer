/** SDK additions made while writing the phase 4 modules. */
import { describe, expect, test } from 'vitest';
import { parseArea } from '../../engine/address';
import { createSheetStore } from '../sheet';
import { validateFormula, validateChallengeTask } from '../exercises/validate';
import { plainText } from '../testing';
import type { ChallengeExercise } from '../exercises/types';

const typed = (spec: Parameters<typeof createSheetStore>[0], target: string, input: string) => {
  const s = createSheetStore(spec, { language: 'en' });
  s.selectArea(parseArea(target)!);
  s.commit(input, { all: true });
  return s;
};

describe('relative-should-be-absolute finds ranges and several references', () => {
  const lookup = {
    rows: 8,
    cols: 6,
    cells: { A2: 'a', A3: 'b', A4: 'c', B2: 1, B3: 2, B4: 3, D2: 'c', D3: 'a', D4: 'b' },
  };
  test('a lookup range that drifts', () => {
    const r = validateFormula(
      { target: 'E2:E4', expected: { formula: '=XLOOKUP(D2,$A$2:$A$4,$B$2:$B$4)' } },
      typed(lookup, 'E2:E4', '=XLOOKUP(D2,A2:A4,B2:B4)'),
    );
    expect(r.feedback[0]!.code).toBe('relative-should-be-absolute');
    expect(r.feedback[0]!.message).toContain('{cell:A2:A4}, {cell:B2:B4}');
    expect(r.feedback[0]!.message).toContain('Bloque-les');
  });
  test('several single cells', () => {
    const sheet = { rows: 8, cols: 3, cells: { B1: 10, B2: 1, B3: 2, A5: 5, A6: 20, A7: 12 } };
    const r = validateFormula(
      { target: 'C5:C7', expected: { formula: '=IF(A5>=$B$1,$B$3,$B$2)' } },
      typed(sheet, 'C5:C7', '=IF(A5>=B1,B3,B2)'),
    );
    expect(r.feedback[0]!.code).toBe('relative-should-be-absolute');
  });
});

describe('challenge answers', () => {
  const ex: ChallengeExercise = {
    type: 'challenge',
    id: 'c',
    title: 'C',
    context: '',
    hints: [],
    solution: { explanation: '' },
    sheet: { rows: 2, cols: 2, cells: {} },
    tasks: [{ kind: 'answer', question: '?', answer: 38.25, tolerance: 0.005 }],
  };
  test.each(['38,25', '38.25', ' 38,25 '])(
    '"%s" is read as a decimal in either function language',
    (text) => {
      for (const language of ['fr', 'en'] as const) {
        const store = createSheetStore(ex.sheet, { language });
        expect(validateChallengeTask(ex, 0, store, text).ok).toBe(true);
      }
    },
  );
});

describe('plainText', () => {
  test('renders rich text as the student reads it', () => {
    expect(plainText('{fn:SUMIF} {err:REF} {f:=SUM(A1,B1)} {bool:true} {num:2.5}')).toBe(
      'SOMME.SI #REF! =SOMME(A1;B1) VRAI 2,5',
    );
    expect(plainText('{fn:SUMIF} {f:=SUM(A1,B1)}', 'en')).toBe('SUMIF =SUM(A1,B1)');
  });
});
