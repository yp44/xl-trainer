/** Sort order shared by sorting and PivotTables. */
import { ExcelError, type Scalar } from '../engine/values';

/**
 * Sort order (docs/FONCTIONS.md §7.7): numbers, text without case, FALSE, TRUE, errors; blank
 * cells always last, also in descending order.
 */
export function compareSortValues(a: Scalar, b: Scalar, desc: boolean, collator: Intl.Collator): number {
  const rank = (v: Scalar): number =>
    typeof v === 'number'
      ? 0
      : typeof v === 'string'
        ? 1
        : typeof v === 'boolean'
          ? v
            ? 3
            : 2
          : v instanceof ExcelError
            ? 4
            : 5;
  const ra = rank(a);
  const rb = rank(b);
  if (ra === 5 || rb === 5) return ra === rb ? 0 : ra === 5 ? 1 : -1;
  let c = ra - rb;
  if (c === 0 && typeof a === 'number' && typeof b === 'number') c = a - b;
  else if (c === 0 && typeof a === 'string' && typeof b === 'string') c = collator.compare(a, b);
  return desc ? -c : c;
}
