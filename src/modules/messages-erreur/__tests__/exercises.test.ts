import { describe, expect, test } from 'vitest';
import { createSheetStore } from '@sdk/sheet';
import { testExercise, type SheetStore } from '@sdk/testing';
import {
  budgetErreurs,
  debordement,
  propagation,
  quelleErreur,
  reparerCirculaire,
  reparerDiv0,
  reparerNom,
  reparerRef,
  reparerValeur,
} from '../exercises';

const type = (cell: string, text: string) => (s: SheetStore) => {
  s.goTo(cell);
  s.commit(text);
};

describe('comprendre et corriger les erreurs', () => {
  test('the starting sheets show the errors the instructions announce', () => {
    const shown = (spec: Parameters<typeof createSheetStore>[0], a: string) => {
      const s = createSheetStore(spec, { language: 'fr' });
      return s.wb.getDisplay(s.sheet, a, 'fr');
    };
    expect(shown(reparerNom.type === 'formula' ? reparerNom.sheet : never(), 'B7')).toBe('#NOM?');
    expect(shown(reparerCirculaire.type === 'formula' ? reparerCirculaire.sheet : never(), 'B7')).toBe(
      '0,00\u202f€',
    );
    expect(shown(reparerDiv0.type === 'formula' ? reparerDiv0.sheet : never(), 'C2')).toBe('#DIV/0!');
    expect(shown(reparerValeur.type === 'manipulation' ? reparerValeur.sheet : never(), 'D4')).toBe(
      '#VALEUR!',
    );
    expect(shown(reparerRef.type === 'formula' ? reparerRef.sheet : never(), 'C2')).toBe('#REF!');
    expect(shown(debordement.type === 'quiz' ? debordement.sheet! : never(), 'A1')).toBe('#PROPAGATION!');
    expect(shown(propagation.type === 'quiz' ? propagation.sheet! : never(), 'D2')).toBe('#DIV/0!');
    const b = budgetErreurs.type === 'challenge' ? budgetErreurs.sheet : never();
    expect(['D3', 'B7', 'C7', 'D7', 'E2'].map((a) => shown(b, a))).toEqual([
      '#VALEUR!',
      '#NOM?',
      '0,00\u202f€',
      '#REF!',
      '#DIV/0!',
    ]);
  });
  test('QCM faute de frappe', () => {
    testExercise(quelleErreur, { accepts: [['a']], rejects: [{ input: ['b'], message: 'nom' }] });
  });
  test('réparer #NOM?', () => {
    testExercise(reparerNom, {
      accepts: ['=SUM(B2:B6)', { input: '=SOMME(B2:B6)', language: 'fr' }],
      rejects: [{ input: '=SUMM(B2:B6)' }, { input: '=1430' }],
    });
  });
  test('réparer la référence circulaire', () => {
    testExercise(reparerCirculaire, {
      accepts: ['=SUM(B2:B6)'],
      rejects: [{ input: '=SUM(B2:B7)' }, { input: '=SUM(B2:B5)' }],
    });
  });
  test('réparer #DIV/0!', () => {
    testExercise(reparerDiv0, {
      accepts: ['=B2/B7', '=B2/$B$7'],
      rejects: [{ input: '=B2/B8', message: 'cellule vide' }, { input: '=B2/1430' }],
    });
  });
  test('réparer #VALEUR!', () => {
    testExercise(reparerValeur, {
      accepts: [type('B4', '12')],
      rejects: [{ input: type('B4', "'12"), message: 'texte' }, { input: type('B4', '10') }],
    });
  });
  test('réparer #REF!', () => {
    testExercise(reparerRef, {
      accepts: ['=B2*F1', '=B2*$F$1'],
      rejects: [{ input: '=B2*0.2' }, { input: '=B2*E1' }],
    });
  });
  test('QCM propagation et débordement', () => {
    testExercise(propagation, { accepts: [['b']], rejects: [{ input: ['a'], message: 'transmet' }] });
    testExercise(debordement, { accepts: [['a']], rejects: [{ input: ['b'] }] });
  });
  test('défi : le budget aux cinq erreurs', () => {
    testExercise(budgetErreurs, {
      task: 0,
      accepts: [type('C3', '430')],
      rejects: [{ input: type('C3', 'quatre cent trente') }],
    });
    testExercise(budgetErreurs, { task: 1, accepts: ['=SUM(B2:B6)'], rejects: [{ input: '=SUMM(B2:B6)' }] });
    testExercise(budgetErreurs, { task: 2, accepts: ['=SUM(C2:C6)'], rejects: [{ input: '=SUM(C2:C7)' }] });
    testExercise(budgetErreurs, { task: 3, accepts: ['=C7-B7'], rejects: [{ input: '=B7-C7' }] });
    testExercise(budgetErreurs, { task: 4, accepts: ['=C2/C7', '=C2/$C$7'], rejects: [{ input: '=C2/C8' }] });
  });
});

function never(): never {
  throw new Error('type d’exercice inattendu');
}
