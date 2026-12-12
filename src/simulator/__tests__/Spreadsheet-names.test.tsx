// @vitest-environment jsdom
/** Spreadsheet component: naming from the Name Box and the Name Manager. */
import { describe, expect, test } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { Spreadsheet } from '../Spreadsheet';
import { WorkbookStore } from '../../workbook/store';
import { DISABLED_MESSAGE } from '../../workbook/features';

function setup(names = true) {
  const store = new WorkbookStore({ rows: 6, cols: 4, language: 'fr', features: { names } });
  store.wb.setValue(store.sheet, 'B1', 0.2);
  const user = userEvent.setup();
  const utils = render(<Spreadsheet store={store} />);
  return { store, user, ...utils };
}

describe('names', () => {
  test('typing a name in the Name Box names the selection', async () => {
    const { store, user } = setup();
    store.goTo('B1');
    const box = screen.getByRole('textbox', { name: 'Zone Nom' });
    await user.click(box);
    await user.keyboard('TauxTVA{Enter}');
    expect(store.wb.getName('TauxTVA')).toBeDefined();
    expect(box).toHaveValue('TauxTVA');
  });

  test('an invalid name shows the rules', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('textbox', { name: 'Zone Nom' }));
    await user.keyboard('Taux TVA{Enter}');
    expect(screen.getByRole('alert')).toHaveTextContent('espace');
  });

  test('the Name Manager lists, adds and deletes names', async () => {
    const { store, user, container } = setup();
    store.goTo('B1');
    await user.click(screen.getByRole('button', { name: 'Noms…' }));
    const dialog = screen.getByRole('dialog', { name: 'Gestionnaire de noms' });
    expect(within(dialog).getByText('Aucun nom défini.')).toBeInTheDocument();
    expect(within(dialog).getByRole('textbox', { name: 'Nom' })).toHaveFocus();
    expect(within(dialog).getByRole('textbox', { name: 'Fait référence à' })).toHaveValue('=Feuil1!$B$1');
    await user.type(within(dialog).getByRole('textbox', { name: 'Nom' }), 'TauxTVA');
    await user.click(within(dialog).getByRole('button', { name: 'Ajouter' }));
    expect(within(dialog).getByRole('cell', { name: 'TauxTVA' })).toBeInTheDocument();
    expect(within(dialog).getByRole('cell', { name: '=Feuil1!$B$1' })).toBeInTheDocument();
    const results = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
    expect(results.violations.map((v) => v.id)).toEqual([]);
    // Deleting asks for a confirmation first, as in Excel
    await user.click(within(dialog).getByRole('button', { name: 'Supprimer le nom TauxTVA' }));
    expect(store.wb.getName('TauxTVA')).toBeDefined();
    const confirm = within(dialog).getByRole('group', {
      name: 'Voulez-vous vraiment supprimer le nom TauxTVA ?',
    });
    await user.click(within(confirm).getByRole('button', { name: 'Annuler' }));
    expect(store.wb.getName('TauxTVA')).toBeDefined();
    await user.click(within(dialog).getByRole('button', { name: 'Supprimer le nom TauxTVA' }));
    expect(within(dialog).getByRole('button', { name: 'OK' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(store.wb.getName('TauxTVA')).toBeUndefined();
    // The focus stays in the dialog, so Escape still closes it
    expect(within(dialog).getByRole('textbox', { name: 'Nom' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  test('a duplicate name is refused in the dialog', async () => {
    const { store, user } = setup();
    store.defineName('TauxTVA', '$B$1');
    await user.click(screen.getByRole('button', { name: 'Noms…' }));
    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByRole('textbox', { name: 'Nom' }), 'tauxtva');
    await user.click(within(dialog).getByRole('button', { name: 'Ajouter' }));
    expect(within(dialog).getByRole('alert')).toHaveTextContent('existe déjà');
  });

  test('Ctrl+F3 opens the manager; disabled without the feature', async () => {
    const a = setup();
    a.store.goTo('A1');
    await a.user.click(screen.getAllByRole('gridcell')[0]!);
    await a.user.keyboard('{Control>}{F3}{/Control}');
    expect(screen.getByRole('dialog', { name: 'Gestionnaire de noms' })).toBeInTheDocument();
    a.unmount();
    setup(false);
    expect(screen.getByRole('button', { name: 'Noms…' })).toHaveAttribute('title', DISABLED_MESSAGE);
  });
});
