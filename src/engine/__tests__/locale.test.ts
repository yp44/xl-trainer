import { describe, expect, test } from 'vitest';
import { FUNCTIONS, frToEn, enToFr, UNSUPPORTED_FUNCTIONS } from '../locale/functions';
import { ERROR_NAMES, errorFromText, errorToText } from '../locale/errors';
import { listFunctions } from '../functions/registry';

describe('function mapping table', () => {
  test('is a bijection (no duplicate EN or FR name)', () => {
    const en = FUNCTIONS.map((f) => f.en);
    const fr = FUNCTIONS.map((f) => f.fr);
    expect(new Set(en).size).toBe(en.length);
    expect(new Set(fr).size).toBe(fr.length);
  });

  test('every registered function has a translation and vice versa', () => {
    const registered = new Set(listFunctions());
    for (const f of FUNCTIONS) expect(registered.has(f.en), `${f.en} is not implemented`).toBe(true);
    for (const name of registered) expect(enToFr(name), `${name} has no FR name`).toBeDefined();
  });

  test('unsupported functions do not overlap supported ones', () => {
    const supportedEn = new Set(FUNCTIONS.map((f) => f.en));
    const supportedFr = new Set(FUNCTIONS.map((f) => f.fr));
    for (const u of UNSUPPORTED_FUNCTIONS) {
      expect(supportedEn.has(u.en)).toBe(false);
      expect(supportedFr.has(u.fr)).toBe(false);
    }
  });

  test.each([
    ['SUM', 'SOMME'],
    ['AVERAGE', 'MOYENNE'],
    ['COUNT', 'NB'],
    ['COUNTA', 'NBVAL'],
    ['IF', 'SI'],
    ['AND', 'ET'],
    ['OR', 'OU'],
    ['IFERROR', 'SIERREUR'],
    ['IFS', 'SI.CONDITIONS'],
    ['COUNTIF', 'NB.SI'],
    ['COUNTIFS', 'NB.SI.ENS'],
    ['SUMIF', 'SOMME.SI'],
    ['SUMIFS', 'SOMME.SI.ENS'],
    ['AVERAGEIF', 'MOYENNE.SI'],
    ['VLOOKUP', 'RECHERCHEV'],
    ['XLOOKUP', 'RECHERCHEX'],
    ['MATCH', 'EQUIV'],
    ['INDEX', 'INDEX'],
    ['ROUND', 'ARRONDI'],
    ['ROUNDUP', 'ARRONDI.SUP'],
    ['ROUNDDOWN', 'ARRONDI.INF'],
    ['TEXTJOIN', 'JOINDRE.TEXTE'],
    ['LEFT', 'GAUCHE'],
    ['RIGHT', 'DROITE'],
    ['MID', 'STXT'],
    ['LEN', 'NBCAR'],
    ['TRIM', 'SUPPRESPACE'],
    ['TEXT', 'TEXTE'],
    ['TODAY', 'AUJOURDHUI'],
    ['YEAR', 'ANNEE'],
    ['NETWORKDAYS', 'NB.JOURS.OUVRES'],
    ['SUMPRODUCT', 'SOMMEPROD'],
    ['FILTER', 'FILTRE'],
    ['SORT', 'TRIER'],
    ['UNIQUE', 'UNIQUE'],
  ])('%s ↔ %s', (en, fr) => {
    expect(enToFr(en)).toBe(fr);
    expect(frToEn(fr)).toBe(en);
  });

  test('lookups are case-insensitive', () => {
    expect(frToEn('somme.si')).toBe('SUMIF');
    expect(enToFr('sumif')).toBe('SOMME.SI');
  });

  test('French names contain no accented letters (Excel writes ANNEE)', () => {
    for (const f of FUNCTIONS) expect(f.fr).toMatch(/^[A-Z0-9.]+$/);
  });
});

describe('error names', () => {
  test.each([
    ['DIV0', '#DIV/0!', '#DIV/0!'],
    ['NA', '#N/A', '#N/A'],
    ['NAME', '#NAME?', '#NOM?'],
    ['VALUE', '#VALUE!', '#VALEUR!'],
    ['REF', '#REF!', '#REF!'],
    ['NUM', '#NUM!', '#NOMBRE!'],
    ['NULL', '#NULL!', '#NUL!'],
    ['SPILL', '#SPILL!', '#PROPAGATION!'],
    ['CALC', '#CALC!', '#CALC!'],
  ] as const)('%s → %s / %s', (code, en, fr) => {
    expect(errorToText(code, 'en')).toBe(en);
    expect(errorToText(code, 'fr')).toBe(fr);
    expect(errorFromText(en, 'en')).toBe(code);
    expect(errorFromText(fr, 'fr')).toBe(code);
  });

  test('all codes are covered', () => {
    expect(Object.keys(ERROR_NAMES).sort()).toEqual(
      ['CALC', 'DIV0', 'NA', 'NAME', 'NULL', 'NUM', 'REF', 'SPILL', 'VALUE'].sort(),
    );
  });
});
