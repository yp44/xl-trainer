// @vitest-environment jsdom
/** Component fixes from the phase 2 code review. */
import { describe, expect, test } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Spreadsheet } from '../Spreadsheet';
import { WorkbookStore } from '../../workbook/store';
import type { FeatureFlags } from '../../workbook/features';

function setup(features: FeatureFlags = {}) {
  const store = new WorkbookStore({ rows: 12, cols: 6, language: 'en', today: 46096, features });
  const user = userEvent.setup();
  render(<Spreadsheet store={store} />);
  return { store, user };
}
const cell = (a: string) => screen.getByRole('gridcell', { name: new RegExp(`^${a},`) });
const nameBox = () => screen.getByRole('textbox', { name: 'Zone Nom' }) as HTMLInputElement;
const editor = () => screen.getByRole('textbox', { name: /^Modifier la cellule/ }) as HTMLInputElement;

describe('header clicks keep the keyboard working', () => {
  test('column header then arrow', async () => {
    const { user } = setup();
    await user.click(cell('A1'));
    await user.click(screen.getByRole('columnheader', { name: 'C' }));
    await user.keyboard('{ArrowDown}');
    expect(nameBox().value).toBe('C2');
  });
  test('row header then typing', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('rowheader', { name: '2' }));
    await user.keyboard('x');
    expect(editor().value).toBe('x');
  });
});

describe('pointing with Ctrl+Shift+arrow', () => {
  test('extends to the end of the data', async () => {
    const { user, store } = setup();
    act(() => {
      for (const a of ['A2', 'A3', 'A4', 'A5', 'A6']) store.wb.setInput(store.sheet, a, '1', 'en');
    });
    await user.click(cell('B1'));
    await user.keyboard('=SUM({ArrowLeft}{ArrowDown}{Control>}{Shift>}{ArrowDown}{/Shift}{/Control}');
    expect(editor().value).toBe('=SUM(A2:A6');
  });
});

describe('autosum with a range selected', () => {
  test('shows a message instead of editing the wrong cell', async () => {
    const { user, store } = setup();
    act(() => {
      store.wb.setInput(store.sheet, 'A1', '1', 'en');
      store.wb.setInput(store.sheet, 'A2', '2', 'en');
    });
    await user.click(cell('A1'));
    await user.keyboard('{Shift>}{ArrowDown}{/Shift}{Alt>}={/Alt}');
    expect(screen.queryByRole('textbox', { name: /^Modifier la cellule/ })).toBeNull();
    expect(screen.getByRole('status').textContent).not.toBe('');
  });
});

describe('filter dropdown from the keyboard', () => {
  test('Alt+Down on a header cell opens it', async () => {
    const { user, store } = setup({ filter: true });
    act(() => {
      store.wb.setInput(store.sheet, 'A1', 'Ville', 'en');
      store.wb.setInput(store.sheet, 'A2', 'Lyon', 'en');
    });
    await user.click(cell('A1'));
    await user.keyboard('{Control>}{Shift>}L{/Shift}{/Control}');
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
    const dialog = screen.getByRole('dialog', { name: /Filtre/ });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
  });
});

describe('AltGr characters start an entry', () => {
  test('Ctrl+Alt+# (AltGr on AZERTY) types #', () => {
    setup();
    fireEvent.mouseDown(cell('A1'), { button: 0 });
    fireEvent.keyDown(cell('A1'), { key: '#', ctrlKey: true, altKey: true });
    expect(editor().value).toBe('#');
  });
});

describe('sorting part of a table', () => {
  test('a one-column selection inside a table is refused with a message', async () => {
    const { user, store } = setup({ sort: true });
    act(() => {
      store.wb.setInput(store.sheet, 'A1', 'b', 'en');
      store.wb.setInput(store.sheet, 'B1', '1', 'en');
      store.wb.setInput(store.sheet, 'A2', 'a', 'en');
      store.wb.setInput(store.sheet, 'B2', '2', 'en');
    });
    await user.click(cell('A1'));
    await user.keyboard('{Shift>}{ArrowDown}{/Shift}');
    await user.click(screen.getByRole('button', { name: 'Trier…' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('status')).toHaveTextContent(/tableau/);
  });
});

describe('toolbar while editing', () => {
  test('undo, redo and autosum are unavailable', async () => {
    const { user } = setup();
    await user.click(cell('A1'));
    await user.keyboard('1{Enter}');
    await user.keyboard('2');
    expect(screen.getByRole('button', { name: 'Annuler' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Somme automatique' })).toBeDisabled();
  });
});
