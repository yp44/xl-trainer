/** Defined names (Name Box, Name Manager) and references to other sheets. */
import { describe, expect, test } from 'vitest';
import { nameError } from '../names';
import { WorkbookStore } from '../store';
import { Workbook } from '../workbook';
import { quoteSheet } from '../../engine/address';
import { ExcelError } from '../../engine/values';
import { DISABLED_MESSAGE } from '../features';

const make = (features = { names: true, sheets: true }) => {
  const s = new WorkbookStore({ rows: 10, cols: 5, language: 'fr', features, sheets: ['Feuil1', 'Feuil2'] });
  s.wb.setValue('Feuil1', 'B1', 0.2);
  s.wb.setValue('Feuil1', 'B4', 100);
  return s;
};

describe('sheet names in formulas', () => {
  test.each([
    ['Janvier', 'Janvier'],
    ['Février', 'Février'],
    ['Ventes 2026', "'Ventes 2026'"],
    ['2026', "'2026'"],
    ['A1', "'A1'"],
    ['R1C1', "'R1C1'"],
    ["L'an", "'L''an'"],
    ['Bilan-T1', "'Bilan-T1'"],
  ])('%s → %s', (name, quoted) => {
    expect(quoteSheet(name)).toBe(quoted);
  });

  test('a reference to a sheet with an accent reads and prints back', () => {
    const wb = new Workbook({ sheets: ['Bilan', 'Février'] });
    wb.setValue('Février', 'B6', 12);
    expect(wb.setFormula('Bilan', 'A1', '=Février!B6*2', 'fr').ok).toBe(true);
    expect(wb.getFormula('Bilan', 'A1', 'fr')).toBe('=Février!B6*2');
    expect(wb.getValue('Bilan', 'A1')).toBe(24);
  });
});

describe('name rules', () => {
  test.each(['TauxTVA', '_total', 'Taux.2026', 'Prix_HT', 'tva', 'Lot1A'])('%s is valid', (n) => {
    expect(nameError(n)).toBeNull();
  });
  test.each([
    '',
    'Taux TVA',
    '2026Taux',
    'B1',
    'XFD10',
    'R1C1',
    'R',
    'L1C1',
    'l',
    'L3',
    'c',
    'R2',
    'Taux-TVA',
    'VRAI',
    'a'.repeat(256),
  ])('%s is refused', (n) => {
    expect(nameError(n)).not.toBeNull();
  });
});

describe('Name Box', () => {
  test('a new valid name names the selection; the Name Box then shows it', () => {
    const s = make();
    s.goTo('B1');
    expect(s.nameBoxEnter('TauxTVA')).toEqual({ ok: true });
    expect(s.wb.getName('tauxtva')).toEqual({
      sheet: 'Feuil1',
      area: { top: 0, left: 1, bottom: 0, right: 1 },
    });
    expect(s.nameBoxText()).toBe('TauxTVA');
    s.goTo('B2');
    expect(s.nameBoxText()).toBe('B2');
    expect(s.usedActions()).toContain('name');
  });

  test('an existing name selects its cells, from another sheet too', () => {
    const s = make();
    s.goTo('B1:B4');
    s.nameBoxEnter('Montants');
    s.setSheet('Feuil2');
    s.goTo('A1');
    expect(s.nameBoxEnter('montants')).toEqual({ ok: true });
    expect(s.sheet).toBe('Feuil1');
    expect(s.rangeText()).toBe('B1:B4');
  });

  test('an invalid name is refused with the rules', () => {
    const s = make();
    expect(s.nameBoxEnter('Taux TVA')).toEqual({ ok: false, message: expect.stringContaining('espace') });
  });

  test('without the feature, the Name Box only goes to references', () => {
    const s = make({ names: false, sheets: false });
    expect(s.nameBoxEnter('TauxTVA').ok).toBe(false);
    expect(s.wb.getName('TauxTVA')).toBeUndefined();
  });
});

describe('names in formulas', () => {
  test('a name works from every sheet and takes the case of its definition', () => {
    const s = make();
    s.defineName('TauxTVA', '=Feuil1!$B$1');
    s.setSheet('Feuil2');
    s.goTo('A1');
    expect(s.commit('=100*(1+tauxtva)')).toEqual({ ok: true });
    expect(s.wb.getFormula('Feuil2', 'A1', 'fr')).toBe('=100*(1+TauxTVA)');
    expect(s.wb.getValue('Feuil2', 'A1')).toBe(120);
  });

  test('an unknown name gives #NAME?; defining it fixes the formula', () => {
    const s = make();
    s.goTo('C4');
    s.commit('=B4*Remise');
    expect(s.wb.getValue('Feuil1', 'C4')).toEqual(new ExcelError('NAME'));
    s.defineName('Remise', '$B$1');
    expect(s.wb.getValue('Feuil1', 'C4')).toBe(20);
  });

  test('deleting a name: the formulas that use it show #NAME?', () => {
    const s = make();
    s.defineName('TauxTVA', '=Feuil1!$B$1');
    s.goTo('C4');
    s.commit('=B4*TauxTVA');
    expect(s.deleteName('TAUXTVA')).toEqual({ ok: true });
    expect(s.wb.getValue('Feuil1', 'C4')).toEqual(new ExcelError('NAME'));
    expect(s.definedNames()).toEqual([]);
  });

  test('Name Manager: list with references, duplicates and bad references refused', () => {
    const s = make();
    s.defineName('TauxTVA', '=Feuil1!$B$1');
    s.defineName('Ventes', "='Feuil2'!B2:B9");
    expect(s.definedNames().map((n) => [n.name, n.refersTo])).toEqual([
      ['TauxTVA', '=Feuil1!$B$1'],
      ['Ventes', '=Feuil2!$B$2:$B$9'],
    ]);
    expect(s.defineName('tauxtva', '$B$2').ok).toBe(false);
    expect(s.defineName('Autre', '=Feuil9!B1').ok).toBe(false);
    expect(s.defineName('Autre', '=0,2').ok).toBe(false);
    expect(s.deleteName('Nope').ok).toBe(false);
  });

  test('names follow a renamed sheet', () => {
    const s = make();
    s.defineName('TauxTVA', '=Feuil1!$B$1');
    s.renameSheet('Feuil1', 'Paramètres');
    expect(s.definedNames()[0]!.refersTo).toBe('=Paramètres!$B$1');
  });

  test('disabled unless the exercise enables names', () => {
    const s = make({ names: false, sheets: true });
    expect(s.defineName('X', '$B$1')).toEqual({ ok: false, message: DISABLED_MESSAGE });
  });
});
