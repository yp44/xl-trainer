/** Fields of the PivotTable dialogs: kept filters, sorts following their value field. */
import { describe, expect, test } from 'vitest';
import { pivotFieldsFromDialog } from '../pivotForms';
import { emptyValueSlot } from '../Dialogs';
import type { PivotFields } from '../../workbook/pivot';

const old: PivotFields = {
  rows: ['Région'],
  cols: [],
  values: [
    { field: 'Montant', agg: 'sum' },
    { field: 'Montant', agg: 'average' },
  ],
  hidden: [{ field: 'Région', items: ['Est'] }],
  sort: [{ field: 'Région', order: 'desc', by: 1 }],
};

describe('pivotFieldsFromDialog', () => {
  test('a sort by a value field follows it, and goes with it', () => {
    const moved = pivotFieldsFromDialog(
      {
        source: '',
        dest: '',
        rows: ['Région', ''],
        cols: '',
        filter: '',
        values: [emptyValueSlot(), { field: 'Montant', agg: 'average', show: '' }, emptyValueSlot()],
      },
      old,
    );
    expect(moved).toMatchObject({ sort: [{ field: 'Région', order: 'desc', by: 0 }], hidden: old.hidden });
    expect(typeof moved !== 'string' && moved.values).toEqual([{ field: 'Montant', agg: 'average' }]);
    const gone = pivotFieldsFromDialog(
      {
        source: '',
        dest: '',
        rows: ['Région', ''],
        cols: '',
        filter: '',
        values: [{ field: 'Montant', agg: 'sum', show: '' }, emptyValueSlot(), emptyValueSlot()],
      },
      old,
    );
    expect(typeof gone !== 'string' && gone.sort).toBeUndefined();
  });
});
