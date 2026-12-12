/**
 * Simulator colours. Text pairs meet WCAG AA (4.5:1), borders and focus indicators 3:1
 * (checked in theme.test.ts). The same values are exposed as CSS variables.
 */
export const THEME = {
  text: '#1f2328',
  textMuted: '#57606a',
  background: '#ffffff',
  headerBg: '#f1f3f5',
  headerSelectedBg: '#d7eadb',
  selectionBg: '#e8f3ea',
  gridLine: '#d0d7de',
  activeBorder: '#1a7f37',
  focusRing: '#0b5cad',
  spillBorder: '#0b5cad',
  clipboardBorder: '#1a7f37',
  fillPreview: '#57606a',
  error: '#a40e26',
  warningBg: '#fff4ce',
  warningText: '#5c3c00',
  wrongBorder: '#b35900',
  ref0: '#0b5cad',
  ref1: '#a40e26',
  ref2: '#6639ba',
  ref3: '#1a7f37',
  ref4: '#9a4b00',
  ref5: '#0e7470',
  ref6: '#a3215b',
  ref7: '#5a6a00',
} as const;

export type ThemeColor = keyof typeof THEME;

export const REF_COLORS: ThemeColor[] = ['ref0', 'ref1', 'ref2', 'ref3', 'ref4', 'ref5', 'ref6', 'ref7'];

export const TEXT_PAIRS: readonly (readonly [ThemeColor, ThemeColor])[] = [
  ['text', 'background'],
  ['text', 'headerBg'],
  ['text', 'headerSelectedBg'],
  ['text', 'selectionBg'],
  ['textMuted', 'background'],
  ['textMuted', 'headerBg'],
  ['error', 'background'],
  ['warningText', 'warningBg'],
  ...REF_COLORS.map((c) => [c, 'background'] as const),
];

export const UI_PAIRS: readonly (readonly [ThemeColor, ThemeColor])[] = [
  ['activeBorder', 'background'],
  ['activeBorder', 'selectionBg'],
  ['focusRing', 'background'],
  ['spillBorder', 'background'],
  ['clipboardBorder', 'background'],
  ['fillPreview', 'background'],
  ['wrongBorder', 'background'],
];

function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const channel = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}

export function contrastRatio(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

export function themeCssVariables(): Record<string, string> {
  return Object.fromEntries(Object.entries(THEME).map(([k, v]) => [`--xl-${k}`, v]));
}
