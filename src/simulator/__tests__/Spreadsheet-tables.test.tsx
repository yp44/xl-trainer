// @vitest-environment jsdom
/** Spreadsheet component: creating a table, its name, clicks that write structured references. */
import { describe, expect, test } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { Spreadsheet } from '../Spreadsheet';
import { WorkbookStore } from '../../workbook/store';
import { DISABLED_MESSAGE } from '../../workbook/features';

function setup(tables = true) {
  const store = new WorkbookStore({ rows: 6, cols: 5, language: 'fr', features: { tables } });
  const rows = [
    ['Article', 'Qté', 'Prix'],
    ['Stylo', '3', '2'],
    ['Sac', '1', '30'],
  ];
  rows.forEach((r, i) =>
    r.forEach((v, j) => {
      store.goTo(`${'ABC'[j]}${i + 1}`);
      store.commit(v);
    }),
  );
  store.goTo('B2');
  const user = userEvent.setup();
  const utils = render(<Spreadsheet store={store} />);
  return { store, user, ...utils };
}
const cellEl = (a: string) => screen.getAllByRole('gridcell').find((c) => c.id.endsWith(`-${a}`))!;

describe('tables', () => {
  test('the dialog proposes the current region; the table gets its style and its name field', async () => {
    const { store, user, container } = setup();
    await user.click(screen.getByRole('button', { name: 'Mettre sous forme de tableau…' }));
    const dialog = screen.getByRole('dialog', { name: 'Créer un tableau' });
    expect(within(dialog).getByRole('textbox', { name: /Où se trouvent/ })).toHaveValue('=$A$1:$C$3');
    expect(within(dialog).getByRole('checkbox', { name: /en-têtes/ })).toBeChecked();
    const results = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
    expect(results.violations.map((v) => v.id)).toEqual([]);
    await user.click(within(dialog).getByRole('button', { name: 'OK' }));
    expect(store.wb.tables()).toHaveLength(1);
    expect(cellEl('A1')).toHaveClass('xl-table-header');
    expect(cellEl('A1')).toHaveAccessibleName(/en-tête du tableau Tableau1/);
    const name = screen.getByRole('textbox', { name: 'Nom du tableau :' });
    expect(name).toHaveValue('Tableau1');
    await user.clear(name);
    await user.type(name, 'Ventes{Enter}');
    expect(store.wb.tables()[0]!.name).toBe('Ventes');
  });

  test('without headers the dialog explains the refusal', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: 'Mettre sous forme de tableau…' }));
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('checkbox', { name: /en-têtes/ }));
    await user.click(within(dialog).getByRole('button', { name: 'OK' }));
    expect(within(dialog).getByRole('alert')).toHaveTextContent('en-têtes');
  });

  test('a click on a cell of the same row writes [@Colonne]', async () => {
    const { store, user } = setup();
    store.createTable({ range: 'A1:C3', headers: true });
    store.goTo('D1');
    store.commit('Montant');
    store.goTo('D2');
    cellEl('D2').focus();
    await user.keyboard('=');
    await user.pointer({ keys: '[MouseLeft]', target: cellEl('B2') });
    await user.keyboard('*');
    await user.pointer({ keys: '[MouseLeft]', target: cellEl('C2') });
    await user.keyboard('{Enter}');
    expect(store.wb.getFormula(store.sheet, 'D2', 'fr')).toBe('=[@Qté]*[@Prix]');
    expect(store.wb.getValue(store.sheet, 'D3')).toBe(30);
  });

  test('disabled unless the exercise enables it', () => {
    setup(false);
    const b = screen.getByRole('button', { name: 'Mettre sous forme de tableau…' });
    expect(b).toBeDisabled();
    expect(b).toHaveAttribute('title', DISABLED_MESSAGE);
  });
});
