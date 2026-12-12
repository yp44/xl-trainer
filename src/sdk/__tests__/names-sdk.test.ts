/** SDK support for defined names and other sheets: requireNames, definedName, perturb on a sheet. */
import { describe, expect, test } from 'vitest';
import type { FormulaExercise, ManipulationExercise } from '../exercises/types';
import { validateFormula, validateManipulation } from '../exercises';
import { createSheetStore, type SheetSpec } from '../sheet';
import { testExercise } from '../testing';
import { validateModuleDefinition } from '../validateModule';

const SHEET: SheetSpec = {
  name: 'Synthèse',
  rows: 6,
  cols: 4,
  cells: { A1: 0.1, B2: 100, B3: 50 },
  extraSheets: [{ name: 'Données', rows: 4, cols: 2, cells: { A1: 5, A2: 5 } }],
  locked: ['A1:B3'],
};

const lire: FormulaExercise = {
  type: 'formula',
  id: 'lire',
  title: 'Lire',
  instructions: 'Lis Données!A1.',
  sheet: SHEET,
  target: 'D1',
  expected: { formula: '=Données!A1' },
  rules: { perturb: [{ sheet: 'Données', set: { A1: 9 } }] },
  hints: ['.'],
  solution: { explanation: '.', apply: [{ set: { D1: '=Données!A1' } }] },
};

const remise: FormulaExercise = {
  type: 'formula',
  id: 'remise',
  title: 'Remise',
  instructions: 'Utilise le nom Remise.',
  sheet: { ...SHEET, names: { Remise: '$A$1' } },
  target: 'C2:C3',
  expected: { formula: '=B2*(1-Remise)' },
  rules: { requireNames: ['Remise'] },
  hints: ['.'],
  solution: { explanation: '.', apply: [{ set: { C2: '=B2*(1-Remise)', C3: '=B3*(1-Remise)' } }] },
};

const nommer: ManipulationExercise = {
  type: 'manipulation',
  id: 'nommer',
  title: 'Nommer',
  instructions: 'Nomme Données!A2.',
  sheet: SHEET,
  features: { names: true },
  checks: [{ kind: 'definedName', name: 'Seuil', range: 'A2', sheet: 'Données' }],
  hints: ['.'],
  solution: { explanation: '.', apply: [{ defineName: 'Seuil', refersTo: 'Données!$A$2' }] },
};

describe('perturbations on another sheet', () => {
  test('a cell of the other sheet with the same value is caught', () => {
    testExercise(lire, { accepts: ['=Données!A1', '=données!a1'], rejects: [{ input: '=Données!A2' }] });
  });
  test('values are read on the main sheet even when another sheet is active', () => {
    const s = createSheetStore(SHEET, { language: 'fr' });
    s.goTo('D1');
    s.commit('=Données!A1');
    s.setSheet('Données');
    expect(s.mainSheet).toBe('Synthèse');
    expect(validateFormula(lire, s, { spec: SHEET }).ok).toBe(true);
  });
});

describe('requireNames', () => {
  test('the name must appear in every target formula, in any case', () => {
    testExercise(remise, {
      accepts: ['=B2*(1-Remise)', '=B2-B2*remise'],
      rejects: [{ input: '=B2*(1-$A$1)', message: 'Remise' }, { input: '=B2*0.9' }],
    });
  });
});

describe('definedName check', () => {
  test('the name must point at the range on the given sheet', () => {
    testExercise(nommer, {
      accepts: [(s) => expect(s.defineName('Seuil', '=Données!$A$2').ok).toBe(true)],
      rejects: [
        { input: (s) => expect(s.defineName('Seuil', '=Données!$A$1').ok).toBe(true) },
        { input: (s) => expect(s.defineName('Seuil', '=Synthèse!$A$2').ok).toBe(true) },
        { input: () => undefined },
      ],
    });
    const s = createSheetStore(SHEET, { language: 'fr', features: { names: true } });
    expect(validateManipulation(nommer, s).ok).toBe(false);
  });
  test('defineName needs the names feature', () => {
    const errors = validateModuleDefinition(
      { steps: [{ kind: 'exercise', id: 'nommer', exercise: { ...nommer, features: {} } }] },
      'x',
    ).join('\n');
    expect(errors).toMatch(/names: true/);
  });
});
