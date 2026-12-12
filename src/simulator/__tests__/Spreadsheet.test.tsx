// @vitest-environment jsdom
/**
 * Spreadsheet component: every interaction and shortcut of docs/UX.md §8–10, with Testing Library.
 */
import { describe, expect, test, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { Spreadsheet } from '../Spreadsheet';
import { WorkbookStore, type StoreEvent } from '../../workbook/store';
import type { FeatureFlags } from '../../workbook/features';
import type { Locale } from '../../engine/locale/locale';

const TODAY = 46096;

function setup(
  opts: {
    language?: Locale;
    features?: FeatureFlags;
    sheets?: string[];
    onEvent?: (e: StoreEvent) => void;
  } = {},
) {
  const store = new WorkbookStore({
    rows: 12,
    cols: 6,
    language: opts.language ?? 'en',
    today: TODAY,
    ...(opts.features ? { features: opts.features } : {}),
    ...(opts.sheets ? { sheets: opts.sheets } : {}),
  });
  const user = userEvent.setup();
  const utils = render(
    <div>
      <Spreadsheet store={store} {...(opts.onEvent ? { onEvent: opts.onEvent } : {})} />
      <button type="button">après</button>
    </div>,
  );
  return { store, user, ...utils };
}

const cell = (a: string) => screen.getByRole('gridcell', { name: new RegExp(`^${a.replace('$', '\\$')},`) });
const shown = (a: string) => cell(a).querySelector('[data-display]')?.textContent ?? '';
const nameBox = () => screen.getByRole('textbox', { name: 'Zone Nom' }) as HTMLInputElement;
const formulaBar = () => screen.getByRole('textbox', { name: 'Barre de formule' }) as HTMLInputElement;
const editor = () => screen.getByRole('textbox', { name: /^Modifier la cellule/ }) as HTMLInputElement;
const queryEditor = () => screen.queryByRole('textbox', { name: /^Modifier la cellule/ });

async function typeIn(user: ReturnType<typeof userEvent.setup>, a: string, text: string) {
  await user.click(cell(a));
  await user.keyboard(text);
}

describe('structure and accessibility', () => {
  test('ARIA grid with headers and cells', () => {
    setup();
    const grid = screen.getByRole('grid');
    expect(grid).toHaveAttribute('aria-rowcount', '13');
    expect(grid).toHaveAttribute('aria-colcount', '7');
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual([
      'Tout sélectionner',
      'A',
      'B',
      'C',
      'D',
      'E',
      'F',
    ]);
    expect(screen.getAllByRole('rowheader')).toHaveLength(12);
    expect(screen.getAllByRole('gridcell')).toHaveLength(72);
  });
  test('one tab stop: only the active cell is focusable', () => {
    setup();
    const focusable = screen.getAllByRole('gridcell').filter((c) => c.tabIndex === 0);
    expect(focusable).toHaveLength(1);
    expect(focusable[0]).toBe(cell('A1'));
  });
  test('cell labels give the address, the value and the formula', async () => {
    const { store } = setup({ language: 'fr' });
    act(() => {
      store.wb.setInput(store.sheet, 'A2', '100', 'fr');
      store.wb.setInput(store.sheet, 'B2', '=A2*1,2', 'fr');
    });
    expect(cell('B2')).toHaveAccessibleName('B2, 120, formule =A2*1,2');
    expect(cell('C2')).toHaveAccessibleName('C2, vide');
  });
  test('the grid explains how to leave it', () => {
    setup();
    expect(screen.getByRole('grid')).toHaveAccessibleDescription(/Échap puis Tab/);
  });
  test('no axe violations', async () => {
    const { container } = setup();
    const results = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
    expect(results.violations.map((v) => v.id)).toEqual([]);
  });
});

describe('selection', () => {
  test('click selects a cell and shows it in the name box and the formula bar', async () => {
    const { user, store } = setup();
    act(() => store.wb.setInput(store.sheet, 'C3', '=1+1', 'en'));
    await user.click(cell('C3'));
    expect(cell('C3')).toHaveAttribute('aria-selected', 'true');
    expect(cell('C3')).toHaveFocus();
    expect(nameBox().value).toBe('C3');
    expect(formulaBar().value).toBe('=1+1');
  });
  test('arrows and Shift+arrows', async () => {
    const { user } = setup();
    await user.click(cell('A1'));
    await user.keyboard('{ArrowDown}{ArrowRight}');
    expect(cell('B2')).toHaveFocus();
    await user.keyboard('{Shift>}{ArrowDown}{ArrowRight}{/Shift}');
    // As in Excel, the name box shows the active cell, not the range.
    expect(nameBox().value).toBe('B2');
    expect(cell('C3')).toHaveAttribute('aria-selected', 'true');
    expect(cell('B2')).toHaveFocus();
  });
  test('Ctrl+arrows and Ctrl+Home', async () => {
    const { user, store } = setup();
    act(() => {
      store.wb.setInput(store.sheet, 'A1', '1', 'en');
      store.wb.setInput(store.sheet, 'A2', '2', 'en');
    });
    await user.click(cell('A1'));
    await user.keyboard('{Control>}{ArrowDown}{/Control}');
    expect(nameBox().value).toBe('A2');
    await user.keyboard('{Control>}{ArrowRight}{/Control}');
    expect(nameBox().value).toBe('F2');
    await user.keyboard('{Control>}{Home}{/Control}');
    expect(nameBox().value).toBe('A1');
  });
  test('mouse drag selects a range', () => {
    setup();
    fireEvent.mouseDown(cell('A1'), { button: 0, buttons: 1 });
    fireEvent.mouseEnter(cell('C3'), { buttons: 1 });
    fireEvent.mouseUp(cell('C3'));
    expect(nameBox().value).toBe('A1');
    expect(cell('C3')).toHaveAttribute('aria-selected', 'true');
  });
  test('headers select a whole column or row', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('columnheader', { name: 'B' }));
    expect(nameBox().value).toBe('B1');
    expect(cell('B12')).toHaveAttribute('aria-selected', 'true');
    await user.click(screen.getByRole('rowheader', { name: '3' }));
    expect(nameBox().value).toBe('A3');
    expect(cell('F3')).toHaveAttribute('aria-selected', 'true');
  });
  test('the name box moves the selection', async () => {
    const { user } = setup();
    await user.clear(nameBox());
    await user.type(nameBox(), 'D4{Enter}');
    expect(cell('D4')).toHaveFocus();
    expect(nameBox().value).toBe('D4');
  });
  test('an invalid name box entry shows a message', async () => {
    const { user } = setup();
    await user.clear(nameBox());
    await user.type(nameBox(), 'Total{Enter}');
    expect(screen.getByRole('alert')).toHaveTextContent(/nom/i);
  });
  test('Escape then Tab leaves the grid', async () => {
    const { user } = setup();
    await user.click(cell('A1'));
    await user.keyboard('{Tab}');
    expect(cell('B1')).toHaveFocus(); // Tab moves right, like Excel
    await user.keyboard('{Escape}');
    await user.tab();
    expect(cell('B1')).not.toHaveFocus();
    expect(screen.getByRole('grid').contains(document.activeElement)).toBe(false);
  });
  test('selection events reach the exercise', async () => {
    const onEvent = vi.fn();
    const { user } = setup({ onEvent });
    await user.click(cell('B2'));
    expect(onEvent).toHaveBeenCalledWith({ type: 'selection', range: 'B2', active: 'B2' });
  });
});

describe('editing', () => {
  test('typing starts editing; Enter commits and moves down', async () => {
    const { user } = setup();
    await typeIn(user, 'A1', '12');
    expect(editor().value).toBe('12');
    expect(formulaBar().value).toBe('12');
    await user.keyboard('{Enter}');
    expect(queryEditor()).toBeNull();
    expect(shown('A1')).toBe('12');
    expect(cell('A2')).toHaveFocus();
  });
  test('Tab commits and moves right; Shift+Enter moves up', async () => {
    const { user } = setup();
    await typeIn(user, 'B2', 'a{Tab}');
    expect(cell('C2')).toHaveFocus();
    await user.keyboard('b{Shift>}{Enter}{/Shift}');
    expect(cell('C1')).toHaveFocus();
    expect(shown('C2')).toBe('b');
  });
  test('arrows commit in Enter mode', async () => {
    const { user } = setup();
    await typeIn(user, 'B2', '5{ArrowRight}');
    expect(shown('B2')).toBe('5');
    expect(cell('C2')).toHaveFocus();
  });
  test('Escape cancels', async () => {
    const { user, store } = setup();
    act(() => store.wb.setInput(store.sheet, 'A1', 'old', 'en'));
    await typeIn(user, 'A1', 'new{Escape}');
    expect(shown('A1')).toBe('old');
    expect(cell('A1')).toHaveFocus();
  });
  test('F2 edits the content; arrows then move the caret', async () => {
    const { user, store } = setup();
    act(() => store.wb.setInput(store.sheet, 'A1', 'abc', 'en'));
    await user.click(cell('A1'));
    await user.keyboard('{F2}');
    expect(editor().value).toBe('abc');
    await user.keyboard('{ArrowLeft}X{Enter}');
    expect(shown('A1')).toBe('abXc');
  });
  test('double-click edits', async () => {
    const { user, store } = setup();
    act(() => store.wb.setInput(store.sheet, 'A1', 'abc', 'en'));
    await user.dblClick(cell('A1'));
    expect(editor().value).toBe('abc');
  });
  test('Delete clears; Backspace clears and edits', async () => {
    const { user, store } = setup();
    act(() => {
      store.wb.setInput(store.sheet, 'A1', 'x', 'en');
      store.wb.setInput(store.sheet, 'A2', 'y', 'en');
    });
    await user.click(cell('A1'));
    await user.keyboard('{Delete}');
    expect(shown('A1')).toBe('');
    await user.click(cell('A2'));
    await user.keyboard('{Backspace}');
    expect(editor().value).toBe('');
    await user.keyboard('z{Enter}');
    expect(shown('A2')).toBe('z');
  });
  test('the formula bar edits the active cell', async () => {
    const { user } = setup();
    await user.click(cell('B2'));
    await user.click(formulaBar());
    await user.keyboard('=2*3{Enter}');
    expect(shown('B2')).toBe('6');
  });
  test('Ctrl+Enter fills the selection', async () => {
    const { user } = setup();
    await user.click(cell('A1'));
    await user.keyboard('{Shift>}{ArrowDown}{/Shift}7{Control>}{Enter}{/Control}');
    expect(shown('A1')).toBe('7');
    expect(shown('A2')).toBe('7');
  });
  test('an invalid formula keeps the editor open with a message', async () => {
    const { user } = setup();
    await typeIn(user, 'A1', '=SUM(1,{Enter}');
    expect(screen.getByRole('alert')).toHaveTextContent(/problème/i);
    expect(editor().value).toBe('=SUM(1,');
  });
  test('a formula in the other language: "Corriger pour moi"', async () => {
    const { user } = setup({ language: 'fr' });
    await typeIn(user, 'A1', '=SUM(1,2){Enter}');
    await user.click(screen.getByRole('button', { name: 'Corriger pour moi' }));
    expect(editor().value).toBe('=SOMME(1;2)');
    await user.keyboard('{Enter}');
    expect(shown('A1')).toBe('3');
  });
  test('editing disabled for the exercise', async () => {
    const { user } = setup({ features: { edit: false } });
    await typeIn(user, 'A1', '5');
    expect(queryEditor()).toBeNull();
    expect(screen.getByRole('status')).toHaveTextContent(/Désactivé pour cet exercice/);
  });
});

describe('formulas: pointing, colours, F4, autocomplete', () => {
  test('arrows insert a reference after an operator', async () => {
    const { user } = setup();
    await typeIn(user, 'B3', '={ArrowUp}');
    expect(editor().value).toBe('=B2');
    await user.keyboard('{ArrowUp}');
    expect(editor().value).toBe('=B1');
    await user.keyboard('+{ArrowLeft}');
    expect(editor().value).toBe('=B1+A3');
    await user.keyboard('{Enter}');
    expect(screen.getByRole('gridcell', { name: /^B3, 0, formule =B1\+A3$/ })).toBeInTheDocument();
  });
  test('Shift+arrows point to a range', async () => {
    const { user } = setup();
    await typeIn(user, 'B4', '=SUM({ArrowUp}{Shift>}{ArrowUp}{ArrowUp}{/Shift})');
    expect(editor().value).toBe('=SUM(B1:B3)');
  });
  test('clicking a cell while typing a formula inserts its reference', async () => {
    const { user } = setup();
    await typeIn(user, 'C1', '=');
    fireEvent.mouseDown(cell('A1'), { button: 0, buttons: 1 });
    fireEvent.mouseUp(cell('A1'));
    expect(editor().value).toBe('=A1');
    await user.keyboard('*');
    fireEvent.mouseDown(cell('A2'), { button: 0, buttons: 1 });
    fireEvent.mouseEnter(cell('B3'), { buttons: 1 });
    fireEvent.mouseUp(cell('B3'));
    expect(editor().value).toBe('=A1*A2:B3');
  });
  test('clicking elsewhere when a reference cannot go there commits', async () => {
    const { user } = setup();
    await typeIn(user, 'C1', '=1+2');
    await user.click(cell('A5'));
    expect(shown('C1')).toBe('3');
    expect(nameBox().value).toBe('A5');
  });
  test('references are coloured in the grid while editing', async () => {
    const { user } = setup();
    await typeIn(user, 'C1', '=A1+B2:B3+A1');
    expect(cell('A1')).toHaveAttribute('data-ref', '0');
    expect(cell('B2')).toHaveAttribute('data-ref', '1');
    expect(cell('B3')).toHaveAttribute('data-ref', '1');
    expect(cell('A2')).not.toHaveAttribute('data-ref');
    await user.keyboard('{Escape}');
    expect(cell('A1')).not.toHaveAttribute('data-ref');
  });
  test('F4 cycles the reference type', async () => {
    const { user, store } = setup();
    await typeIn(user, 'C1', '=A1{F4}');
    expect(editor().value).toBe('=$A$1');
    await user.keyboard('{F4}');
    expect(editor().value).toBe('=A$1');
    expect(store.usedActions()).toContain('f4');
  });
  test('autocomplete lists functions in the chosen language; Tab accepts', async () => {
    const { user } = setup({ language: 'fr' });
    await typeIn(user, 'A1', '=som');
    const list = screen.getByRole('listbox', { name: 'Fonctions' });
    expect(within(list).getAllByRole('option')[0]).toHaveTextContent('SOMME');
    await user.keyboard('{ArrowDown}');
    expect(within(list).getAllByRole('option')[1]).toHaveAttribute('aria-selected', 'true');
    await user.keyboard('{ArrowUp}{Tab}');
    expect(editor().value).toBe('=SOMME(');
    expect(screen.queryByRole('listbox')).toBeNull();
  });
  test('autocomplete can be disabled', async () => {
    const { user } = setup({ language: 'fr', features: { autocomplete: false } });
    await typeIn(user, 'A1', '=som');
    expect(screen.queryByRole('listbox')).toBeNull();
  });
});

describe('clipboard, fill and history', () => {
  test('Ctrl+C / Ctrl+V with a marquee; Escape removes it', async () => {
    const { user, store } = setup();
    act(() => {
      store.wb.setInput(store.sheet, 'A1', '1', 'en');
      store.wb.setInput(store.sheet, 'B1', '=A1*2', 'en');
    });
    await user.click(cell('B1'));
    await user.keyboard('{Control>}c{/Control}');
    expect(cell('B1')).toHaveAttribute('data-clipboard', 'copy');
    await user.click(cell('B2'));
    await user.keyboard('{Control>}v{/Control}');
    expect(cell('B2')).toHaveAccessibleName('B2, 0, formule =A2*2');
    await user.keyboard('{Escape}');
    expect(cell('B1')).not.toHaveAttribute('data-clipboard');
  });
  test('Ctrl+X / Ctrl+V moves', async () => {
    const { user, store } = setup();
    act(() => store.wb.setInput(store.sheet, 'A1', 'x', 'en'));
    await user.click(cell('A1'));
    await user.keyboard('{Control>}x{/Control}');
    await user.click(cell('C3'));
    await user.keyboard('{Control>}v{/Control}');
    expect(shown('C3')).toBe('x');
    expect(shown('A1')).toBe('');
  });
  test('Ctrl+Z and Ctrl+Y', async () => {
    const { user } = setup();
    await typeIn(user, 'A1', '1{Enter}');
    await user.keyboard('{Control>}z{/Control}');
    expect(shown('A1')).toBe('');
    await user.keyboard('{Control>}y{/Control}');
    expect(shown('A1')).toBe('1');
  });
  test('Ctrl+D', async () => {
    const { user } = setup();
    await typeIn(user, 'A1', '5{Enter}');
    await user.click(cell('A1'));
    await user.keyboard('{Shift>}{ArrowDown}{ArrowDown}{/Shift}{Control>}d{/Control}');
    expect(shown('A3')).toBe('5');
  });
  test('Alt+= proposes a sum', async () => {
    const { user, store } = setup();
    act(() => {
      store.wb.setInput(store.sheet, 'A1', '1', 'en');
      store.wb.setInput(store.sheet, 'A2', '2', 'en');
    });
    await user.click(cell('A3'));
    await user.keyboard('{Alt>}={/Alt}');
    expect(editor().value).toBe('=SUM(A1:A2)');
    await user.keyboard('{Enter}');
    expect(shown('A3')).toBe('3');
    expect(store.usedActions()).toContain('autosum');
  });
  test('dragging the fill handle', async () => {
    const { user, store } = setup();
    act(() => {
      store.wb.setInput(store.sheet, 'A1', '1', 'en');
      store.wb.setInput(store.sheet, 'A2', '2', 'en');
    });
    await user.click(cell('A1'));
    await user.keyboard('{Shift>}{ArrowDown}{/Shift}');
    const handle = screen.getByLabelText('Poignée de recopie');
    fireEvent.mouseDown(handle, { button: 0, buttons: 1 });
    fireEvent.mouseEnter(cell('A5'), { buttons: 1 });
    expect(cell('A5')).toHaveAttribute('data-fill-preview', 'true');
    fireEvent.mouseUp(cell('A5'));
    expect(shown('A5')).toBe('5');
    expect(store.usedActions()).toContain('fillHandle');
  });
  test('a refused fill shows why', async () => {
    const { user, store } = setup();
    act(() => {
      store.wb.setInput(store.sheet, 'A1', '1', 'en');
      store.wb.setInput(store.sheet, 'A2', '2', 'en');
      store.wb.setInput(store.sheet, 'A3', '4', 'en');
    });
    await user.click(cell('A1'));
    await user.keyboard('{Shift>}{ArrowDown}{ArrowDown}{/Shift}');
    const handle = screen.getByLabelText('Poignée de recopie');
    fireEvent.mouseDown(handle, { button: 0, buttons: 1 });
    fireEvent.mouseEnter(cell('A6'), { buttons: 1 });
    fireEvent.mouseUp(cell('A6'));
    expect(screen.getByRole('status')).toHaveTextContent(/tendance/);
  });
  test('double-clicking the fill handle', async () => {
    const { user, store } = setup();
    act(() => {
      store.wb.setInput(store.sheet, 'A1', '1', 'en');
      store.wb.setInput(store.sheet, 'A2', '2', 'en');
      store.wb.setInput(store.sheet, 'B1', '=A1*10', 'en');
    });
    await user.click(cell('B1'));
    await user.dblClick(screen.getByLabelText('Poignée de recopie'));
    expect(shown('B2')).toBe('20');
  });
  test('no fill handle when disabled', async () => {
    const { user } = setup({ features: { fillHandle: false } });
    await user.click(cell('A1'));
    expect(screen.queryByLabelText('Poignée de recopie')).toBeNull();
  });
  test('toolbar undo and redo', async () => {
    const { user } = setup();
    expect(screen.getByRole('button', { name: 'Annuler' })).toBeDisabled();
    await typeIn(user, 'A1', '1{Enter}');
    await user.click(screen.getByRole('button', { name: 'Annuler' }));
    expect(shown('A1')).toBe('');
    await user.click(screen.getByRole('button', { name: 'Rétablir' }));
    expect(shown('A1')).toBe('1');
  });
});

describe('formats, sort, filter', () => {
  test('format menu disabled by default with an explanation', () => {
    setup();
    const select = screen.getByRole('combobox', { name: 'Format de nombre' });
    expect(select).toBeDisabled();
    expect(select).toHaveAttribute('title', 'Désactivé pour cet exercice');
  });
  test('choosing a number format', async () => {
    const { user } = setup({ features: { formats: true } });
    await typeIn(user, 'A1', '0.25{Enter}');
    await user.click(cell('A1'));
    await user.selectOptions(screen.getByRole('combobox', { name: 'Format de nombre' }), 'percent0');
    expect(shown('A1')).toBe('25%');
    expect(cell('A1')).toHaveFocus();
  });
  test('filter dropdown hides rows', async () => {
    const { user, store } = setup({ features: { filter: true } });
    act(() => {
      store.wb.setInput(store.sheet, 'A1', 'Ville', 'en');
      store.wb.setInput(store.sheet, 'A2', 'Lyon', 'en');
      store.wb.setInput(store.sheet, 'A3', 'Paris', 'en');
      store.wb.setInput(store.sheet, 'A4', 'Lyon', 'en');
    });
    await user.click(cell('A2'));
    await user.click(screen.getByRole('button', { name: 'Filtrer' }));
    await user.click(screen.getByRole('button', { name: 'Filtrer la colonne A' }));
    const dialog = screen.getByRole('dialog', { name: /Filtre/ });
    await user.click(within(dialog).getByRole('checkbox', { name: 'Paris' }));
    await user.click(within(dialog).getByRole('button', { name: 'OK' }));
    expect(screen.queryByRole('rowheader', { name: '3' })).toBeNull();
    expect(screen.getByRole('rowheader', { name: '4' })).toBeInTheDocument();
  });
  test('Ctrl+Shift+L toggles the filter', async () => {
    const { user, store } = setup({ features: { filter: true } });
    act(() => store.wb.setInput(store.sheet, 'A1', 'Ville', 'en'));
    await user.click(cell('A1'));
    await user.keyboard('{Control>}{Shift>}L{/Shift}{/Control}');
    expect(screen.getByRole('button', { name: 'Filtrer la colonne A' })).toBeInTheDocument();
  });
  test('sort dialog', async () => {
    const { user, store } = setup({ features: { sort: true } });
    act(() => {
      store.wb.setInput(store.sheet, 'A1', 'Nom', 'en');
      store.wb.setInput(store.sheet, 'B1', 'Âge', 'en');
      store.wb.setInput(store.sheet, 'A2', 'b', 'en');
      store.wb.setInput(store.sheet, 'B2', '30', 'en');
      store.wb.setInput(store.sheet, 'A3', 'a', 'en');
      store.wb.setInput(store.sheet, 'B3', '20', 'en');
    });
    await user.click(cell('A2'));
    await user.click(screen.getByRole('button', { name: 'Trier…' }));
    const dialog = screen.getByRole('dialog', { name: 'Trier' });
    expect(within(dialog).getByRole('checkbox', { name: 'Ma plage a des en-têtes' })).toBeChecked();
    await user.click(within(dialog).getByRole('button', { name: 'OK' }));
    expect(shown('A2')).toBe('a');
    expect(shown('A1')).toBe('Nom');
  });
  test('sort dialog: a second level breaks ties, as Excel’s “Add Level”', async () => {
    const { user, store } = setup({ features: { sort: true } });
    act(() => {
      const rows = [
        ['Région', 'Vendeur'],
        ['Sud', 'Lucas'],
        ['Nord', 'Léa'],
        ['Sud', 'Emma'],
        ['Nord', 'Alice'],
      ];
      rows.forEach((r, i) =>
        r.forEach((v, j) => store.wb.setInput(store.sheet, `${'AB'[j]}${i + 1}`, v, 'en')),
      );
    });
    await user.click(cell('A2'));
    await user.click(screen.getByRole('button', { name: 'Trier…' }));
    const dialog = screen.getByRole('dialog', { name: 'Trier' });
    expect(within(dialog).queryByRole('combobox', { name: 'Puis par' })).toBeNull();
    // Both columns hold text: the header is not guessed, the student ticks the box.
    await user.click(within(dialog).getByRole('checkbox', { name: 'Ma plage a des en-têtes' }));
    await user.click(within(dialog).getByRole('button', { name: 'Ajouter un niveau' }));
    await user.selectOptions(within(dialog).getByRole('combobox', { name: 'Puis par' }), 'Vendeur');
    await user.click(within(dialog).getByRole('button', { name: 'OK' }));
    expect(['A2', 'B2', 'A3', 'B3', 'A4', 'B4', 'A5', 'B5'].map(shown)).toEqual([
      'Nord',
      'Alice',
      'Nord',
      'Léa',
      'Sud',
      'Emma',
      'Sud',
      'Lucas',
    ]);
    expect(store.usedActions()).toContain('sort');
  });
  test('sort dialog: a new level starts on an unused column, and a column sorted twice is refused', async () => {
    const { user, store } = setup({ features: { sort: true } });
    act(() => {
      ['a', 'b', 'c'].forEach((v, j) => store.wb.setInput(store.sheet, `${'ABC'[j]}1`, v, 'en'));
      ['1', '2', '3'].forEach((v, j) => store.wb.setInput(store.sheet, `${'ABC'[j]}2`, v, 'en'));
    });
    await user.click(cell('A1'));
    await user.click(screen.getByRole('button', { name: 'Trier…' }));
    const dialog = screen.getByRole('dialog', { name: 'Trier' });
    await user.selectOptions(within(dialog).getByRole('combobox', { name: 'Trier par' }), '1');
    await user.click(within(dialog).getByRole('button', { name: 'Ajouter un niveau' }));
    const then = within(dialog).getByRole('combobox', { name: 'Puis par' });
    expect(then).toHaveValue('0');
    await user.selectOptions(then, '1');
    await user.click(within(dialog).getByRole('button', { name: 'OK' }));
    expect(within(dialog).getByRole('alert')).toHaveTextContent(/plusieurs fois/);
    expect(store.usedActions()).not.toContain('sort');
  });
  test('sort dialog: a level can be removed', async () => {
    const { user, store } = setup({ features: { sort: true } });
    act(() => {
      store.wb.setInput(store.sheet, 'A1', 'b', 'en');
      store.wb.setInput(store.sheet, 'A2', 'a', 'en');
      store.wb.setInput(store.sheet, 'B1', '1', 'en');
    });
    await user.click(cell('A1'));
    await user.click(screen.getByRole('button', { name: 'Trier…' }));
    const dialog = screen.getByRole('dialog', { name: 'Trier' });
    await user.click(within(dialog).getByRole('button', { name: 'Ajouter un niveau' }));
    await user.click(within(dialog).getByRole('button', { name: 'Supprimer un niveau' }));
    expect(within(dialog).queryByRole('combobox', { name: 'Puis par' })).toBeNull();
  });
  test('sort and filter buttons are disabled by default', () => {
    setup();
    expect(screen.getByRole('button', { name: 'Trier…' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Filtrer' })).toBeDisabled();
  });
});

describe('spills, errors, circular references, sheets', () => {
  test('spill range outline and ghost formula', async () => {
    const { user, store } = setup();
    act(() => store.wb.setInput(store.sheet, 'A1', '=SEQUENCE(3)', 'en'));
    await user.click(cell('A2'));
    expect(cell('A3')).toHaveAttribute('data-spill', 'true');
    expect(formulaBar().value).toBe('=SEQUENCE(3)');
    expect(formulaBar()).toHaveAttribute('data-ghost', 'true');
    expect(formulaBar()).toHaveAttribute('readonly');
  });
  test('error indicator explains the error of the active cell', async () => {
    const { user, store } = setup();
    act(() => store.wb.setInput(store.sheet, 'A1', '=1/0', 'en'));
    await user.click(cell('A1'));
    expect(screen.getByRole('note')).toHaveTextContent(/zéro/);
  });
  test('circular reference banner', () => {
    const { store } = setup();
    act(() => store.wb.setInput(store.sheet, 'B2', '=B2+1', 'en'));
    expect(screen.getByText('Référence circulaire : B2')).toBeInTheDocument();
  });
  test('sheet tabs when allowed', async () => {
    const { user } = setup({ features: { sheets: true }, language: 'fr', sheets: ['Feuil1'] });
    const tabs = screen.getByRole('tablist', { name: 'Feuilles' });
    expect(within(tabs).getByRole('tab', { name: 'Feuil1' })).toHaveAttribute('aria-selected', 'true');
    await user.click(screen.getByRole('button', { name: 'Nouvelle feuille' }));
    expect(within(tabs).getByRole('tab', { name: 'Feuil2' })).toHaveAttribute('aria-selected', 'true');
  });
  test('no tabs by default', () => {
    setup();
    expect(screen.queryByRole('tablist')).toBeNull();
  });
});
