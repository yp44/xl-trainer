/** Information functions (Microsoft, "IS functions"). */
import type { FunctionDef } from './registry';
import { ExcelError, err, isEmpty, type Value } from '../values';

const is = (name: string, test: (v: Value) => boolean): FunctionDef => ({
  name,
  minArgs: 1,
  maxArgs: 1,
  lift: 'all',
  impl: (args) => test(args[0]!),
});

export const INFO: FunctionDef[] = [
  is('ISBLANK', (v) => isEmpty(v)),
  is('ISNUMBER', (v) => typeof v === 'number'),
  is('ISTEXT', (v) => typeof v === 'string'),
  is('ISERROR', (v) => v instanceof ExcelError),
  is('ISNA', (v) => v instanceof ExcelError && v.code === 'NA'),
  { name: 'NA', minArgs: 0, maxArgs: 0, impl: () => err('NA') },
];
