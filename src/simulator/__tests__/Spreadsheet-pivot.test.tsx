// @vitest-environment jsdom
/** Spreadsheet component: PivotTable dialog, fields, refresh, refused clicks. */
import { describe, expect, test } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { Spreadsheet } from '../Spreadsheet';
import { WorkbookStore } from '../../workbook/store';

function setup() {
  const store = new WorkbookStore({ rows: 8, cols: 7, language: 'fr', features: { pivot: true } });
  const rows = [
    ['Région', 'Montant'],
    ['Sud', '10'],
    ['Nord', '20'],
    ['Sud', '5'],
  ];
  rows.forEach((r, i) =>
    r.forEach((v, j) => {
      store.goTo(`${'AB'[j]}${i + 1}`);
      store.commit(v);
    }),
  );
  store.goTo('A2');
  const user = userEvent.setup();
  const utils = render(<Spreadsheet store={store} />);
  return { store, user, ...utils };
}
const cellEl = (a: string) => screen.getAllByRole('gridcell').find((c) => c.id.endsWith(`-${a}`))!;

describe('PivotTables', () => {
  test('create from the dialog, then change the fields and refresh', async () => {
    const { store, user, container } = setup();
    await user.click(screen.getByRole('button', { name: 'Tableau croisé dynamique…' }));
    const dialog = screen.getByRole('dialog', { name: 'Créer un tableau croisé dynamique' });
    expect(within(dialog).getByRole('textbox', { name: /Tableau\/Plage/ })).toHaveValue('=$A$1:$B$4');
    await user.type(within(dialog).getByRole('textbox', { name: /Emplacement/ }), 'D1');
    await user.selectOptions(within(dialog).getByRole('combobox', { name: 'Lignes :' }), 'Région');
    await user.selectOptions(within(dialog).getByRole('combobox', { name: 'Valeurs :' }), 'Montant');
    const results = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
    expect(results.violations.map((v) => v.id)).toEqual([]);
    await user.click(within(dialog).getByRole('button', { name: 'OK' }));
    expect(store.wb.getValue(store.sheet, 'E2')).toBe(20);
    expect(cellEl('D1')).toHaveClass('xl-pivot-header');
    expect(cellEl('D4')).toHaveClass('xl-pivot-total');
    expect(cellEl('E2')).toHaveAccessibleName(/tableau croisé dynamique/);
    // Fields of the PivotTable of the active cell
    store.goTo('E2');
    await user.click(await screen.findByRole('button', { name: 'Champs du tableau croisé…' }));
    const fields = screen.getByRole('dialog', { name: 'Champs de tableau croisé dynamique' });
    expect(within(fields).queryByRole('textbox')).toBeNull();
    await user.selectOptions(
      within(fields).getByRole('combobox', { name: 'Synthèse des valeurs par :' }),
      'count',
    );
    await user.click(within(fields).getByRole('button', { name: 'OK' }));
    expect(store.wb.getValue(store.sheet, 'E1')).toBe('Nombre de Montant');
    // Refresh after a change of the source
    store.goTo('A2');
    store.commit('Est');
    store.goTo('E2');
    await user.click(await screen.findByRole('button', { name: 'Actualiser' }));
    expect(store.wb.getValue(store.sheet, 'D2')).toBe('Est');
  });

  test('a missing field is reported in the dialog', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: 'Tableau croisé dynamique…' }));
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'OK' }));
    expect(within(dialog).getByRole('alert')).toHaveTextContent(/Choisis un champ/);
  });

  test('several fields, a report filter, then items and sort in « Filtres et tri »', async () => {
    const { store, user, container } = setup();
    store.goTo('C1');
    store.commit('Produit');
    ['Stylo', 'Cahier', 'Stylo'].forEach((v, i) => {
      store.goTo(`C${i + 2}`);
      store.commit(v);
    });
    store.goTo('A2');
    await user.click(screen.getByRole('button', { name: 'Tableau croisé dynamique…' }));
    const dialog = screen.getByRole('dialog', { name: 'Créer un tableau croisé dynamique' });
    await user.clear(within(dialog).getByRole('textbox', { name: /Tableau\/Plage/ }));
    await user.type(within(dialog).getByRole('textbox', { name: /Tableau\/Plage/ }), 'A1:C4');
    await user.type(within(dialog).getByRole('textbox', { name: /Emplacement/ }), 'E1');
    await user.selectOptions(within(dialog).getByRole('combobox', { name: 'Lignes :' }), 'Région');
    await user.selectOptions(within(dialog).getByRole('combobox', { name: 'Filtres :' }), 'Produit');
    await user.selectOptions(within(dialog).getByRole('combobox', { name: 'Valeurs :' }), 'Montant');
    await user.selectOptions(within(dialog).getByRole('combobox', { name: 'Valeur 2 :' }), 'Montant');
    await user.selectOptions(
      within(dialog).getByRole('combobox', { name: 'Synthèse de la valeur 2 par :' }),
      'average',
    );
    await user.click(within(dialog).getByRole('button', { name: 'OK' }));
    expect(store.wb.getValue(store.sheet, 'F1')).toBe('(Tous)');
    expect(store.wb.getValue(store.sheet, 'G3')).toBe('Moyenne de Montant');
    expect(store.wb.getValue(store.sheet, 'G5')).toBe(7.5);
    // Keep Stylo only (Sud alone remains), and sort the regions by the sum, descending
    store.goTo('E4');
    await user.click(await screen.findByRole('button', { name: 'Filtres et tri du tableau croisé…' }));
    const filters = screen.getByRole('dialog', { name: 'Filtres et tri du tableau croisé dynamique' });
    const results = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
    expect(results.violations.map((v) => v.id)).toEqual([]);
    const produit = within(filters).getByRole('group', { name: 'Produit (filtre du rapport)' });
    await user.click(within(produit).getByRole('checkbox', { name: 'Cahier' }));
    await user.selectOptions(
      within(filters).getByRole('combobox', { name: 'Trier Région :' }),
      'Décroissant par Somme de Montant',
    );
    await user.click(within(filters).getByRole('button', { name: 'OK' }));
    expect(store.wb.getValue(store.sheet, 'F1')).toBe('Stylo');
    expect(store.wb.getValue(store.sheet, 'E4')).toBe('Sud');
    expect(store.wb.getValue(store.sheet, 'F4')).toBe(15);
    expect(store.wb.pivots()[0]!.fields.sort).toEqual([{ field: 'Région', order: 'desc', by: 0 }]);
    // Nothing checked is refused in the dialog
    store.goTo('E4');
    await user.click(await screen.findByRole('button', { name: 'Filtres et tri du tableau croisé…' }));
    const again = screen.getByRole('dialog', { name: 'Filtres et tri du tableau croisé dynamique' });
    const region = within(again).getByRole('group', { name: 'Région' });
    await user.click(within(region).getByRole('checkbox', { name: '(Sélectionner tout)' }));
    await user.click(within(again).getByRole('button', { name: 'OK' }));
    expect(within(again).getByRole('alert')).toHaveTextContent(/au moins un élément de Région/);
  });
});
