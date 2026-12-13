/** Structured references in the engine: parsing, printing, evaluation, renames. */
import { describe, expect, test } from 'vitest';
import { parseFormula, printFormula } from '../../engine/formula';
import { Workbook } from '../workbook';

const S = 'Ventes';
const make = () => {
  const wb = new Workbook({ sheets: [S, 'Bilan'], locale: 'fr' });
  const rows: [string, number, number][] = [
    ['Stylo', 3, 1.5],
    ['Cahier', 2, 4],
    ['Sac', 1, 30],
  ];
  wb.setValue(S, 'A1', 'Article');
  wb.setValue(S, 'B1', 'Qté');
  wb.setValue(S, 'C1', 'Prix');
  wb.setValue(S, 'D1', 'Montant');
  rows.forEach(([a, q, p], i) => {
    wb.setValue(S, `A${i + 2}`, a);
    wb.setValue(S, `B${i + 2}`, q);
    wb.setValue(S, `C${i + 2}`, p);
  });
  wb.setTable({ name: 'Tableau1', sheet: S, area: { top: 0, left: 0, bottom: 3, right: 3 }, calc: [] });
  return wb;
};

describe('structured references', () => {
  test('parse and print in both languages', () => {
    for (const f of [
      '=SUM(Tableau1[Montant])',
      '=[@Qté]*[@Prix]',
      '=[@[Prix HT]]*2',
      '=Tableau1[@Prix]',
      '=SUM([Prix])',
    ]) {
      const r = parseFormula(f, 'en');
      expect(r.ok, f).toBe(true);
      if (r.ok) expect(printFormula(r.tokens, 'fr')).toBe(f.replace('SUM', 'SOMME').replace(/,/g, ';'));
    }
    expect(
      printFormula((parseFormula('=[[Prix HT]]', 'en') as unknown as { tokens: never }).tokens, 'en'),
    ).toBe('=[Prix HT]');
  });

  test('special items and column ranges are refused', () => {
    for (const f of ['=Tableau1[#Totaux]', '=Tableau1[[#Données];[Prix]]', '=Tableau1[[Qté]:[Prix]]', '=[@]'])
      expect(parseFormula(f, 'fr').ok, f).toBe(false);
  });

  test('evaluation: this row, a column, the whole table', () => {
    const wb = make();
    wb.setFormula(S, 'D2', '=[@Qté]*[@Prix]', 'fr');
    wb.setFormula(S, 'D3', '=[@Qté]*[@Prix]', 'fr');
    expect(wb.getValue(S, 'D2')).toBe(4.5);
    expect(wb.getValue(S, 'D3')).toBe(8);
    wb.setFormula('Bilan', 'A1', '=SOMME(Tableau1[Qté])', 'fr');
    wb.setFormula('Bilan', 'A2', '=NBVAL(Tableau1)', 'fr');
    expect(wb.getValue('Bilan', 'A1')).toBe(6);
    expect(wb.getValue('Bilan', 'A2')).toBe(11);
    // Recalculation follows the column
    wb.setValue(S, 'B4', 10);
    expect(wb.getValue('Bilan', 'A1')).toBe(15);
  });

  test('errors: unknown table or column, this row outside the table rows', () => {
    const wb = make();
    wb.setFormula('Bilan', 'A1', '=SOMME(Tableau2[Qté])', 'fr');
    wb.setFormula('Bilan', 'A2', '=SOMME(Tableau1[Poids])', 'fr');
    wb.setFormula(S, 'F9', '=Tableau1[@Prix]', 'fr');
    wb.setFormula(S, 'F3', '=Tableau1[@Prix]', 'fr');
    expect(wb.getValue('Bilan', 'A1')).toMatchObject({ code: 'REF' });
    expect(wb.getValue('Bilan', 'A2')).toMatchObject({ code: 'REF' });
    expect(wb.getValue(S, 'F9')).toMatchObject({ code: 'VALUE' });
    expect(wb.getValue(S, 'F3')).toBe(4);
  });

  test('names take the case of the table and of the column', () => {
    const wb = make();
    wb.setFormula('Bilan', 'A1', '=SOMME(tableau1[qté])', 'fr');
    expect(wb.getFormula('Bilan', 'A1', 'fr')).toBe('=SOMME(Tableau1[Qté])');
  });

  test('renaming the table or a column updates the formulas', () => {
    const wb = make();
    wb.setFormula(S, 'D2', '=[@Qté]*[@Prix]', 'fr');
    wb.setFormula('Bilan', 'A1', '=SOMME(Tableau1[Qté])', 'fr');
    wb.renameTable('Tableau1', 'Ventes');
    wb.renameTableColumn('Ventes', 1, 'Quantité');
    expect(wb.getFormula('Bilan', 'A1', 'fr')).toBe('=SOMME(Ventes[Quantité])');
    expect(wb.getFormula(S, 'D2', 'fr')).toBe('=[@Quantité]*[@Prix]');
    expect(wb.getValue(S, 'B1')).toBe('Quantité');
    expect(wb.getValue('Bilan', 'A1')).toBe(6);
  });
});
