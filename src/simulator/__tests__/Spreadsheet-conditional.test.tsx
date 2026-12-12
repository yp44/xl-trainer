// @vitest-environment jsdom
/** Spreadsheet component: conditional formatting menu, rule dialog, rules manager. */
import { describe, expect, test } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { Spreadsheet } from '../Spreadsheet';
import { WorkbookStore } from '../../workbook/store';
import { DISABLED_MESSAGE } from '../../workbook/features';

function setup(conditional = true) {
  const store = new WorkbookStore({ rows: 6, cols: 4, language: 'fr', features: { conditional } });
  [8, 12, 15].forEach((v, i) => store.wb.setValue(store.sheet, `B${i + 2}`, v));
  store.goTo('B2:B4');
  const user = userEvent.setup();
  const utils = render(<Spreadsheet store={store} />);
  return { store, user, ...utils };
}
const cell = (a: string) => screen.getAllByRole('gridcell').find((c) => c.id.endsWith(`-${a}`))!;

describe('conditional formatting', () => {
  test('« Supérieur à… » colours the cells and says so to screen readers', async () => {
    const { store, user, container } = setup();
    await user.click(screen.getByRole('button', { name: 'Mise en forme conditionnelle ▾' }));
    await user.click(screen.getByRole('menuitem', { name: 'Supérieur à…' }));
    const dialog = screen.getByRole('dialog', { name: 'Supérieur à (B2:B4)' });
    expect(within(dialog).getByRole('textbox', { name: 'Valeur' })).toHaveFocus();
    await user.keyboard('10');
    expect(within(dialog).getByRole('combobox')).toHaveDisplayValue(
      'Remplissage rouge clair avec texte rouge foncé',
    );
    const results = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
    expect(results.violations.map((v) => v.id)).toEqual([]);
    await user.click(within(dialog).getByRole('button', { name: 'OK' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(store.conditionalRules()).toHaveLength(1);
    expect(cell('B3').style.backgroundColor).toBe('rgb(255, 199, 206)');
    expect(cell('B3')).toHaveAccessibleName(
      /mise en forme conditionnelle : remplissage rouge clair, texte rouge foncé/,
    );
    // B3 is still selected: the selection shading stays visible over the fill
    expect(cell('B3').style.backgroundImage).toContain('linear-gradient');
    expect(cell('B2').style.backgroundColor).toBe('');
  });

  test('a wrong value shows the message and keeps the dialog open', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: 'Mise en forme conditionnelle ▾' }));
    await user.click(screen.getByRole('menuitem', { name: 'Nouvelle règle : utiliser une formule…' }));
    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByRole('textbox', { name: 'Formule' }), 'B2>10');
    await user.click(within(dialog).getByRole('button', { name: 'OK' }));
    expect(within(dialog).getByRole('alert')).toHaveTextContent('commencer par =');
    expect(within(dialog).getByRole('textbox', { name: 'Formule' })).toHaveAttribute('aria-invalid', 'true');
  });

  test('the rules manager lists, reorders and deletes', async () => {
    const { store, user } = setup();
    store.addConditionalRule({ kind: 'greaterThan', values: ['10'], style: 'vert' });
    store.addConditionalRule({ kind: 'between', values: ['11', '13'], style: 'jaune' });
    await user.click(screen.getByRole('button', { name: 'Mise en forme conditionnelle ▾' }));
    await user.click(screen.getByRole('menuitem', { name: 'Gérer les règles…' }));
    const dialog = screen.getByRole('dialog', {
      name: 'Gestionnaire des règles de mise en forme conditionnelle',
    });
    const rows = () =>
      within(dialog)
        .getAllByRole('row')
        .slice(1)
        .map((r) => r.textContent ?? '');
    expect(rows()[0]).toContain('Valeur de la cellule entre 11 et 13');
    expect(rows()[0]).toContain('=$B$2:$B$4');
    await user.click(within(dialog).getByRole('button', { name: 'Descendre la règle 1' }));
    expect(rows()[0]).toContain('Valeur de la cellule > 10');
    expect(within(dialog).getByRole('status')).toHaveTextContent('Règle déplacée en position 2 sur 2.');
    await waitFor(() =>
      expect(within(dialog).getByRole('button', { name: 'Monter la règle 2' })).toHaveFocus(),
    );
    expect(cell('B3').style.backgroundColor).toBe('rgb(198, 239, 206)');
    await user.click(within(dialog).getByRole('button', { name: 'Supprimer la règle 1' }));
    expect(store.conditionalRules()).toHaveLength(1);
    expect(within(dialog).getByRole('button', { name: 'Fermer' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  test('disabled unless the exercise enables it', () => {
    setup(false);
    const b = screen.getByRole('button', { name: 'Mise en forme conditionnelle ▾' });
    expect(b).toBeDisabled();
    expect(b).toHaveAttribute('title', DISABLED_MESSAGE);
  });
});
