// @vitest-environment jsdom
/**
 * Spreadsheet component: rows and columns menus, column resizing, hidden columns, sheet tabs.
 */
import { describe, expect, test } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { Spreadsheet } from '../Spreadsheet';
import { WorkbookStore } from '../../workbook/store';
import type { FeatureFlags } from '../../workbook/features';
import { DISABLED_MESSAGE } from '../../workbook/features';

function setup(features: FeatureFlags = { insertDelete: true, sheets: true }, sheets?: string[]) {
  const store = new WorkbookStore({
    rows: 8,
    cols: 5,
    language: 'fr',
    features,
    ...(sheets ? { sheets } : {}),
  });
  store.wb.setValue(store.sheet, 'A1', 'Stylo');
  store.wb.setValue(store.sheet, 'A2', 'Cahier');
  store.wb.setValue(store.sheet, 'A3', 'Règle');
  const user = userEvent.setup();
  const utils = render(<Spreadsheet store={store} />);
  return { store, user, ...utils };
}

const colHeader = (l: string) => screen.getByRole('columnheader', { name: new RegExp(`^${l}`) });
const rowHeader = (n: number) => screen.getByRole('rowheader', { name: String(n) });

describe('rows and columns menu', () => {
  test('disabled unless the exercise enables it', () => {
    setup({});
    const b = screen.getByRole('button', { name: /Lignes et colonnes/ });
    expect(b).toBeDisabled();
    expect(b).toHaveAttribute('title', DISABLED_MESSAGE);
  });

  test('right-click on a row header selects the row and offers to insert above', async () => {
    const { store, user } = setup();
    fireEvent.contextMenu(rowHeader(2), { clientX: 30, clientY: 80 });
    const menu = screen.getByRole('menu', { name: 'Lignes' });
    expect(store.rangeText()).toBe('A2:E2');
    expect(
      within(menu)
        .getAllByRole('menuitem')
        .map((m) => m.textContent),
    ).toEqual(['Insérer', 'Supprimer', 'Masquer', 'Afficher']);
    await user.click(within(menu).getByRole('menuitem', { name: 'Insérer' }));
    expect(screen.queryByRole('menu')).toBeNull();
    expect(store.wb.getValue(store.sheet, 'A3')).toBe('Cahier');
  });

  test('the toolbar menu hides a column; its header disappears and the next one is marked', async () => {
    const { store, user } = setup();
    act(() => {
      store.goTo('B:B');
    });
    await user.click(screen.getByRole('button', { name: /Lignes et colonnes/ }));
    await user.click(screen.getByRole('menuitem', { name: 'Masquer les colonnes' }));
    expect(screen.queryByRole('columnheader', { name: /^B/ })).toBeNull();
    expect(colHeader('C')).toHaveClass('xl-hidden-before');
  });

  test('the menu closes with Escape and arrows move between items', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: /Lignes et colonnes/ }));
    const items = screen.getAllByRole('menuitem');
    expect(items[0]).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(items[1]).toHaveFocus();
    await user.keyboard('{ArrowUp}{ArrowUp}');
    expect(items[items.length - 1]).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).toBeNull();
    expect(screen.getByRole('button', { name: /Lignes et colonnes/ })).toHaveFocus();
  });

  test('the toolbar button closes its own menu', async () => {
    const { user } = setup();
    const b = screen.getByRole('button', { name: /Lignes et colonnes/ });
    await user.click(b);
    expect(screen.getByRole('menu')).toBeInTheDocument();
    await user.click(b);
    expect(screen.queryByRole('menu')).toBeNull();
  });

  test('Escape in a header menu gives the focus back to the grid', async () => {
    const { user } = setup();
    fireEvent.contextMenu(rowHeader(2), { clientX: 30, clientY: 80 });
    await user.keyboard('{Escape}');
    expect(document.activeElement?.getAttribute('role')).toBe('gridcell');
  });

  test('no axe violations with the menu open', async () => {
    const { container, user } = setup();
    await user.click(screen.getByRole('button', { name: /Lignes et colonnes/ }));
    const results = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
    expect(results.violations.map((v) => v.id)).toEqual([]);
  });
});

describe('column width', () => {
  test('dragging the border of a header resizes the column', () => {
    const { store, container } = setup();
    const sep = container.querySelector<HTMLElement>('[data-resize="A"]')!;
    fireEvent.mouseDown(sep, { button: 0, clientX: 100 });
    fireEvent.mouseMove(window, { clientX: 160 });
    fireEvent.mouseUp(window, { clientX: 160 });
    expect(store.columnWidth(0)).toBe(170);
    const grid = container.querySelector<HTMLElement>('.xl-grid')!;
    expect(grid.style.gridTemplateColumns).toBe('44px 170px 110px 110px 110px 110px');
  });

  test('« Largeur de colonne… » sets an exact width for the selected columns', async () => {
    const { store, user } = setup();
    act(() => {
      store.goTo('B:C');
    });
    await user.click(screen.getByRole('button', { name: /Lignes et colonnes/ }));
    await user.click(screen.getByRole('menuitem', { name: 'Largeur de colonne…' }));
    const dialog = screen.getByRole('dialog', { name: 'Largeur de colonne : B:C' });
    const input = within(dialog).getByRole('spinbutton');
    await user.clear(input);
    await user.type(input, '200');
    await user.click(within(dialog).getByRole('button', { name: 'OK' }));
    expect([store.columnWidth(1), store.columnWidth(2)]).toEqual([200, 200]);
  });

  test('no resize handle when the exercise does not enable it', () => {
    setup({});
    expect(document.querySelector('[data-resize]')).toBeNull();
  });
});

describe('sheet tabs', () => {
  test('double-click renames a tab; Enter confirms', async () => {
    const { store, user } = setup();
    await user.dblClick(screen.getByRole('tab', { name: 'Feuil1' }));
    const input = screen.getByRole('textbox', { name: 'Nouveau nom de la feuille Feuil1' });
    expect(input).toHaveFocus();
    await user.clear(input);
    await user.type(input, 'Janvier{Enter}');
    expect(screen.getByRole('tab', { name: 'Janvier' })).toBeInTheDocument();
    expect(store.sheet).toBe('Janvier');
  });

  test('an invalid name is refused with a message and the tab stays in edition', async () => {
    const { user } = setup();
    await user.dblClick(screen.getByRole('tab', { name: 'Feuil1' }));
    const input = screen.getByRole('textbox', { name: /Nouveau nom/ });
    await user.clear(input);
    await user.type(input, 'Jan/Fév{Enter}');
    expect(screen.getByRole('status')).toHaveTextContent('caractères');
    expect(screen.getByRole('textbox', { name: /Nouveau nom/ })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.getByRole('tab', { name: 'Feuil1' })).toBeInTheDocument();
  });

  test('Escape cancels the rename and the focus goes back to the grid', async () => {
    const { user } = setup();
    await user.dblClick(screen.getByRole('tab', { name: 'Feuil1' }));
    await user.keyboard('Autre{Escape}');
    expect(screen.getByRole('tab', { name: 'Feuil1' })).toBeInTheDocument();
    expect(document.activeElement?.getAttribute('role')).toBe('gridcell');
  });

  test('Maj+F10 on a tab opens its menu', async () => {
    const { user } = setup();
    screen.getByRole('tab', { name: 'Feuil1' }).focus();
    await user.keyboard('{Shift>}{F10}{/Shift}');
    expect(screen.getByRole('menu', { name: 'Feuille Feuil1' })).toBeInTheDocument();
  });

  test('right-click on a tab, « Déplacer… », moves the sheet', async () => {
    const { store, user } = setup({ sheets: true }, ['Feuil1', 'Feuil2', 'Feuil3']);
    fireEvent.contextMenu(screen.getByRole('tab', { name: 'Feuil1' }), { clientX: 10, clientY: 300 });
    await user.click(screen.getByRole('menuitem', { name: 'Déplacer…' }));
    const dialog = screen.getByRole('dialog', { name: 'Déplacer la feuille Feuil1' });
    await user.selectOptions(within(dialog).getByRole('combobox'), '(en dernier)');
    await user.click(within(dialog).getByRole('button', { name: 'OK' }));
    expect(store.wb.sheetNames()).toEqual(['Feuil2', 'Feuil3', 'Feuil1']);
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual(['Feuil2', 'Feuil3', 'Feuil1']);
  });
});
