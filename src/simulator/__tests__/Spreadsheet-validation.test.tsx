// @vitest-environment jsdom
/** Spreadsheet component: data validation dialog, refused entries, dropdown, input message. */
import { describe, expect, test } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { Spreadsheet } from '../Spreadsheet';
import { WorkbookStore } from '../../workbook/store';
import { DISABLED_MESSAGE } from '../../workbook/features';

function setup(validation = true) {
  const store = new WorkbookStore({ rows: 6, cols: 4, language: 'fr', features: { validation } });
  store.goTo('B2:B4');
  const user = userEvent.setup();
  const utils = render(<Spreadsheet store={store} />);
  return { store, user, ...utils };
}

describe('data validation', () => {
  test('a list from the dialog, then the in-cell dropdown', async () => {
    const { store, user, container } = setup();
    await user.click(screen.getByRole('button', { name: 'Validation des données…' }));
    const dialog = screen.getByRole('dialog', { name: 'Validation des données (B2:B4)' });
    await user.selectOptions(within(dialog).getByRole('combobox', { name: 'Autoriser' }), 'Liste');
    await user.type(within(dialog).getByRole('textbox', { name: 'Source' }), 'Oui;Non');
    const results = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
    expect(results.violations.map((v) => v.id)).toEqual([]);
    await user.click(within(dialog).getByRole('button', { name: 'OK' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(store.listChoices()).toEqual(['Oui', 'Non']);
    await user.click(screen.getByRole('button', { name: 'Afficher la liste de B2 (Alt+Bas)' }));
    const list = screen.getByRole('listbox', { name: 'Liste de validation de B2' });
    await user.keyboard('{ArrowDown}{Enter}');
    expect(store.wb.getValue(store.sheet, 'B2')).toBe('Non');
    expect(screen.queryByRole('listbox')).toBeNull();
    void list;
  });

  test('Alt+Down opens the list from the keyboard', async () => {
    const { store, user } = setup();
    store.setValidation({ kind: 'list', source: 'A;B' });
    store.goTo('B3');
    screen
      .getAllByRole('gridcell')
      .find((c) => c.id.endsWith('-B3'))!
      .focus();
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
    expect(screen.getByRole('listbox')).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  test('a refused entry shows the error message; the input message describes the cell', async () => {
    const { store, user } = setup();
    store.setValidation({
      kind: 'decimal',
      operator: 'between',
      values: ['0', '20'],
      input: { title: 'Note', text: 'Entre 0 et 20' },
      error: { title: 'Note invalide', text: 'Tape une note entre 0 et 20.' },
    });
    store.goTo('B2');
    const note = await screen.findByRole('note');
    expect(note).toHaveTextContent('NoteEntre 0 et 20');
    const cell = screen.getAllByRole('gridcell').find((c) => c.id.endsWith('-B2'))!;
    expect(cell).toHaveAccessibleDescription('Note Entre 0 et 20');
    cell.focus();
    await user.keyboard('25{Enter}');
    expect(screen.getByRole('alert')).toHaveTextContent('Note invalide : Tape une note entre 0 et 20.');
    expect(store.wb.getValue(store.sheet, 'B2')).not.toBe(25);
  });

  test('the dialog shows the rule of the active cell; « Effacer tout » then OK removes it', async () => {
    const { store, user } = setup();
    store.setValidation({ kind: 'whole', operator: 'lessThan', values: ['100'] });
    await user.click(screen.getByRole('button', { name: 'Validation des données…' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('combobox', { name: 'Autoriser' })).toHaveDisplayValue('Nombre entier');
    expect(within(dialog).getByRole('combobox', { name: 'Données' })).toHaveDisplayValue('inférieure à');
    expect(within(dialog).getByRole('textbox', { name: 'Valeur' })).toHaveValue('100');
    // « Effacer tout » only resets the fields: Annuler keeps the rule
    await user.click(within(dialog).getByRole('button', { name: 'Effacer tout' }));
    expect(within(dialog).getByRole('combobox', { name: 'Autoriser' })).toHaveDisplayValue('Tout');
    expect(store.validationAt({ row: 1, col: 1 })).toBeDefined();
    await user.click(within(dialog).getByRole('button', { name: 'Annuler' }));
    expect(store.validationAt({ row: 1, col: 1 })).toBeDefined();
    await user.click(screen.getByRole('button', { name: 'Validation des données…' }));
    const again = screen.getByRole('dialog');
    await user.click(within(again).getByRole('button', { name: 'Effacer tout' }));
    await user.click(within(again).getByRole('button', { name: 'OK' }));
    expect(store.validationAt({ row: 1, col: 1 })).toBeUndefined();
  });

  test('a selection with cells without a rule: the dialog says the rule will be extended', async () => {
    const { store, user } = setup();
    store.setValidation({ kind: 'whole', operator: 'lessThan', values: ['100'] });
    store.goTo('B4:B5');
    await user.click(screen.getByRole('button', { name: 'Validation des données…' }));
    expect(screen.getByRole('dialog')).toHaveTextContent('cellules sans validation');
    expect(within(screen.getByRole('dialog')).getByRole('textbox', { name: 'Valeur' })).toHaveValue('100');
  });

  test('disabled unless the exercise enables it', () => {
    setup(false);
    const b = screen.getByRole('button', { name: 'Validation des données…' });
    expect(b).toBeDisabled();
    expect(b).toHaveAttribute('title', DISABLED_MESSAGE);
  });
});
