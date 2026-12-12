/**
 * Decimal helpers. Excel works on IEEE 754 doubles but only ever shows 15 significant digits,
 * and its rounding functions behave as if they rounded that 15-digit decimal representation
 * (so ROUND(1.005,2) gives 1.01 although 1.005 is stored as 1.00499999…). UNVERIFIED #19.
 */

/** Digits and exponent of |x| with 15 significant digits: x = 0.d1d2…d15 × 10^pointPos. */
function decimalParts(x: number): { digits: number[]; pointPos: number } {
  const [mant, exp] = Math.abs(x).toExponential(14).split('e');
  const digits = mant!.replace('.', '').split('').map(Number);
  return { digits, pointPos: Number(exp) + 1 };
}

function fromParts(digits: number[], pointPos: number, negative: boolean): number {
  const s = `${negative ? '-' : ''}0.${digits.join('')}e${pointPos}`;
  return Number(s);
}

/** Rounds half away from zero to `places` decimals (negative places round left of the point). */
export function roundHalfAway(x: number, places: number): number {
  if (!Number.isFinite(x) || x === 0) return x;
  const { digits, pointPos } = decimalParts(x);
  const keep = pointPos + places;
  if (keep >= digits.length) return x;
  if (keep < 0) return 0;
  const roundUp = digits[keep]! >= 5;
  const kept = digits.slice(0, keep);
  if (roundUp) {
    let k = kept.length - 1;
    while (k >= 0 && kept[k] === 9) {
      kept[k] = 0;
      k--;
    }
    if (k < 0) {
      kept.unshift(1);
      return fromParts(kept, pointPos + 1, x < 0) || 0;
    }
    kept[k]! += 1;
  }
  if (kept.length === 0) return 0;
  return fromParts(kept, pointPos, x < 0) || 0;
}

/** Rounds toward zero (ROUNDDOWN) or away from zero (ROUNDUP) on the 15-digit representation. */
export function roundDirected(x: number, places: number, away: boolean): number {
  if (!Number.isFinite(x) || x === 0) return x;
  const { digits, pointPos } = decimalParts(x);
  const keep = pointPos + places;
  if (keep >= digits.length) return x;
  const dropped = digits.slice(Math.max(keep, 0)).some((d) => d !== 0);
  const kept = keep > 0 ? digits.slice(0, keep) : [];
  if (away && dropped) {
    if (keep <= 0) return (x < 0 ? -1 : 1) * Math.pow(10, -places);
    let k = kept.length - 1;
    while (k >= 0 && kept[k] === 9) {
      kept[k] = 0;
      k--;
    }
    if (k < 0) {
      kept.unshift(1);
      return fromParts(kept, pointPos + 1, x < 0);
    }
    kept[k]! += 1;
  }
  if (kept.length === 0) return 0;
  return fromParts(kept, pointPos, x < 0) || 0;
}

/** Number of significant digits of x (15 at most). */
export function significantDigits(x: number): number {
  if (x === 0) return 1;
  const { digits } = decimalParts(x);
  let n = digits.length;
  while (n > 1 && digits[n - 1] === 0) n--;
  return n;
}

/** Plain decimal string (no exponent) of |x| from its 15-significant-digit representation. */
export function plain15(x: number): string {
  const v = Math.abs(x);
  if (v === 0) return '0';
  const [m, e] = v.toExponential(14).split('e');
  const d = m!.replace('.', '').replace(/0+$/, '') || '0';
  const exp = Number(e);
  if (exp >= 0) {
    if (d.length <= exp + 1) return d + '0'.repeat(exp + 1 - d.length);
    return `${d.slice(0, exp + 1)}.${d.slice(exp + 1)}`;
  }
  return `0.${'0'.repeat(-exp - 1)}${d}`;
}

/** Plain decimal string of |x| rounded to at most `maxDecimals` decimals, trailing zeros removed. */
export function toPlainString(x: number, maxDecimals: number): string {
  return plain15(roundHalfAway(x, maxDecimals));
}

/** Excel-style exponent: 1E+11, 1.5E-07. */
export function toExcelExponential(x: number, decimals: number): string {
  const parts = Math.abs(x).toExponential(decimals).split('e');
  let m = parts[0]!;
  const e = parts[1];
  if (m.includes('.')) m = m.replace(/0+$/, '').replace(/\.$/, '');
  const exp = Number(e);
  const sign = exp < 0 ? '-' : '+';
  return `${m}E${sign}${String(Math.abs(exp)).padStart(2, '0')}`;
}
