import { describe, expect, test } from 'vitest';
import { parseFormula, translateFormula, printFormula } from '../formula';

const fr = (f: string) => translateFormula(f, 'en', 'fr');
const en = (f: string) => translateFormula(f, 'fr', 'en');

describe('translation EN → FR', () => {
  test.each([
    ['=SUM(A1:A3)', '=SOMME(A1:A3)'],
    ['=SUM(A1,B1)', '=SOMME(A1;B1)'],
    ['=2.5*A1', '=2,5*A1'],
    ['=IF(A1>0,TRUE,FALSE)', '=SI(A1>0;VRAI;FAUX)'],
    ['=SUMIF(A2:A10,"Nord",D2:D10)', '=SOMME.SI(A2:A10;"Nord";D2:D10)'],
    ['=IFERROR(1/0,#N/A)', '=SIERREUR(1/0;#N/A)'],
    ['=IF(A1=#VALUE!,1,2)', '=SI(A1=#VALEUR!;1;2)'],
    ['=ISERROR(#NAME?)', '=ESTERREUR(#NOM?)'],
    ['=SUM( A1 , 2.5 )', '=SOMME( A1 ; 2,5 )'],
    ['="a,b;c"&A1', '="a,b;c"&A1'],
    ['=$A$1+A$2+$B3', '=$A$1+A$2+$B3'],
    ['=Sheet2!A1+\'My sheet\'!B2', '=Sheet2!A1+\'My sheet\'!B2'],
    ['=SUM(B:B)+SUM(2:3)', '=SOMME(B:B)+SOMME(2:3)'],
    ['=A1#', '=A1#'],
    ['=50%', '=50%'],
    ['=0.000001', '=0,000001'],
    ['=NETWORKDAYS(A1,B1)', '=NB.JOURS.OUVRES(A1;B1)'],
    ['=SUM(A1,,B1)', '=SOMME(A1;;B1)'],
  ])('%s → %s', (input, expected) => {
    expect(fr(input)).toBe(expected);
    expect(en(expected)).toBe(input);
  });

  test('numbers are normalized like Excel (=1.50 becomes =1.5)', () => {
    expect(translateFormula('=1.50', 'en', 'en')).toBe('=1.5');
    expect(translateFormula('=1,50', 'fr', 'fr')).toBe('=1,5');
  });

  test('function names are upper-cased', () => {
    expect(translateFormula('=sum(a1:b2)', 'en', 'en')).toBe('=SUM(A1:B2)');
    expect(translateFormula('=somme(a1)', 'fr', 'en')).toBe('=SUM(A1)');
  });
});

describe('parse errors and hints', () => {
  test('English function name in French mode gives a helpful hint', () => {
    const r = parseFormula('=SUM(A1:A3)', 'fr');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.hint).toContain('SOMME');
  });

  test('comma separator in French mode', () => {
    const r = parseFormula('=SOMME(A1,B1)', 'fr');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.hint).toMatch(/;/);
  });

  test('French function name in English mode', () => {
    const r = parseFormula('=SOMME(A1;B1)', 'en');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.hint).toContain('SUM');
  });

  test('semicolon in English mode', () => {
    const r = parseFormula('=MAX(A1;B1)', 'en');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.hint).toMatch(/,/);
  });

  test.each(['=SUM(A1', '=1+', '=)', '=SUM(A1))', '="abc', '=1 2', '=A1 B1', '={1,2}', '=(A1,B1)'])(
    'rejects %s',
    (f) => {
      expect(parseFormula(f, 'en').ok).toBe(false);
    },
  );

  test('unsupported but real Excel function is rejected with a clear message', () => {
    const r = parseFormula('=OFFSET(A1,1,1)', 'en');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.message).toMatch(/simulateur/);
  });

  test('unknown function is accepted (evaluates to #NAME?)', () => {
    expect(parseFormula('=SUMM(A1)', 'en').ok).toBe(true);
  });

  test('wrong argument count is rejected', () => {
    expect(parseFormula('=ROUND(1)', 'en').ok).toBe(false);
    expect(parseFormula('=TODAY(1)', 'en').ok).toBe(false);
  });
});

describe('AST', () => {
  test('stores canonical English function names', () => {
    const r = parseFormula('=SOMME.SI(A1:A3;">5")', 'fr');
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.ast.type).toBe('call');
      if (r.ast.type === 'call') expect(r.ast.name).toBe('SUMIF');
    }
  });

  test('unary minus binds tighter than ^', () => {
    const r = parseFormula('=-2^2', 'en');
    expect(r.ok && r.ast.type).toBe('binary');
  });

  test('printFormula round-trips tokens', () => {
    const r = parseFormula('=SUM( A1 ,  B$2 )', 'en');
    expect(r.ok).toBe(true);
    if (r.ok) expect(printFormula(r.tokens, 'fr')).toBe('=SOMME( A1 ;  B$2 )');
  });
});
