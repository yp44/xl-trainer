/** Lookup and reference functions. Sources: Microsoft support pages for VLOOKUP, HLOOKUP, XLOOKUP, MATCH, XMATCH, INDEX, CHOOSE. */
import { describe } from 'vitest';
import { E, excelCases } from './helpers';

const table = {
  A1: 'R1',
  B1: 'Clavier',
  C1: 25,
  A2: 'R2',
  B2: 'Souris',
  C2: 15,
  A3: 'R3',
  B3: 'Écran',
  C3: 180,
  A4: 'R4',
  B4: 'Câble',
  C4: 8,
  // Discount scale (sorted ascending)
  E1: 0,
  F1: 0,
  E2: 100,
  F2: 0.05,
  E3: 500,
  F3: 0.1,
  E4: 1000,
  F4: 0.15,
  // Horizontal table
  H1: 'Jan',
  I1: 'Fév',
  J1: 'Mar',
  H2: 10,
  I2: 20,
  J2: 30,
  // Descending list
  L1: 300,
  L2: 200,
  L3: 100,
};

describe('VLOOKUP, HLOOKUP', () => {
  excelCases(table, [
    ['=VLOOKUP("R3",A1:C4,3,FALSE)', 180],
    ['=VLOOKUP("r3",A1:C4,2,FALSE)', 'Écran', 'case-insensitive'],
    ['=VLOOKUP("R9",A1:C4,3,FALSE)', E.NA],
    ['=VLOOKUP("R*",A1:C4,2,FALSE)', 'Clavier', 'wildcards in exact mode'],
    ['=VLOOKUP("R3",A1:C4,3,0)', 180],
    ['=VLOOKUP(650,E1:F4,2,TRUE)', 0.1, 'approximate: largest value <= lookup'],
    ['=VLOOKUP(650,E1:F4,2)', 0.1, 'range_lookup defaults to TRUE'],
    ['=VLOOKUP(1000,E1:F4,2)', 0.15],
    ['=VLOOKUP(5000,E1:F4,2)', 0.15],
    ['=VLOOKUP(-1,E1:F4,2)', E.NA, 'smaller than the first value'],
    ['=VLOOKUP("R3",A1:C4,0,FALSE)', E.VALUE],
    ['=VLOOKUP("R3",A1:C4,4,FALSE)', E.REF],
    ['=HLOOKUP("Fév",H1:J2,2,FALSE)', 20],
    ['=HLOOKUP("Avr",H1:J2,2,FALSE)', E.NA],
  ]);
});

describe('XLOOKUP', () => {
  excelCases(table, [
    ['=XLOOKUP("R2",A1:A4,C1:C4)', 15],
    ['=XLOOKUP("Écran",B1:B4,A1:A4)', 'R3', 'lookup to the left'],
    ['=XLOOKUP("R9",A1:A4,C1:C4)', E.NA],
    ['=XLOOKUP("R9",A1:A4,C1:C4,"Inconnu")', 'Inconnu'],
    ['=XLOOKUP("R*",A1:A4,C1:C4)', E.NA, 'no wildcards by default'],
    ['=XLOOKUP("R*",A1:A4,C1:C4,,2)', 25, 'match_mode 2: wildcards'],
    ['=XLOOKUP(650,E1:E4,F1:F4,,-1)', 0.1, 'exact or next smaller'],
    ['=XLOOKUP(650,E1:E4,F1:F4,,1)', 0.15, 'exact or next larger'],
    ['=XLOOKUP(5000,E1:E4,F1:F4,,1)', E.NA],
    ['=XLOOKUP(650,E1:E4,F1:F4)', E.NA, 'exact by default'],
    ['=XLOOKUP(500,E1:E4,F1:F4,,0,2)', 0.1, 'binary search ascending'],
    ['=XLOOKUP(200,L1:L3,L1:L3,,0,-2)', 200, 'binary search descending'],
    ['=XLOOKUP("R2",A1:A4,C1:C3)', E.VALUE, 'incompatible sizes'],
    ['=XLOOKUP("Mar",H1:J1,H2:J2)', 30, 'horizontal'],
  ]);
  excelCases({ A1: 'x', B1: 1, A2: 'y', B2: 2, A3: 'x', B3: 3 }, [
    ['=XLOOKUP("x",A1:A3,B1:B3)', 1, 'search first to last'],
    ['=XLOOKUP("x",A1:A3,B1:B3,,0,-1)', 3, 'search last to first'],
  ]);
});

describe('MATCH, XMATCH, INDEX', () => {
  excelCases(table, [
    ['=MATCH("R3",A1:A4,0)', 3],
    ['=MATCH("r*",A1:A4,0)', 1],
    ['=MATCH(650,E1:E4)', 3, 'match_type defaults to 1'],
    ['=MATCH(650,E1:E4,1)', 3],
    ['=MATCH(-5,E1:E4,1)', E.NA],
    ['=MATCH(150,L1:L3,-1)', 2, 'descending: smallest value >= lookup'],
    ['=MATCH("R9",A1:A4,0)', E.NA],
    ['=XMATCH("R4",A1:A4)', 4],
    ['=XMATCH(650,E1:E4,-1)', 3],
    ['=XMATCH(650,E1:E4,1)', 4],
    ['=INDEX(A1:C4,2,3)', 15],
    ['=INDEX(B1:B4,3)', 'Écran', 'single column: one index'],
    ['=INDEX(H2:J2,2)', 20, 'single row: one index'],
    ['=INDEX(A1:C4,5,1)', E.REF],
    ['=INDEX(A1:C4,1,4)', E.REF],
    ['=INDEX(C1:C4,MATCH("Écran",B1:B4,0))', 180, 'INDEX + MATCH'],
  ]);
});

describe('CHOOSE, ROWS, COLUMNS', () => {
  excelCases(table, [
    ['=CHOOSE(2,"a","b","c")', 'b'],
    ['=CHOOSE(4,"a","b","c")', E.VALUE],
    ['=CHOOSE(1,"a",1/0)', 'a', 'only the chosen value is evaluated'],
    ['=ROWS(A1:C4)', 4],
    ['=COLUMNS(A1:C4)', 3],
  ]);
});
