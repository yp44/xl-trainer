/** Text functions. Sources: Microsoft support pages of each function. */
import { describe } from 'vitest';
import { E, excelCases } from './helpers';

describe('concatenation functions', () => {
  excelCases({ A1: 'Jean', A2: null, A3: 'Dupont', B1: 1.5 }, [
    ['=CONCAT(A1," ",A3)', 'Jean Dupont'],
    ['=CONCAT(A1:A3)', 'JeanDupont', 'accepts ranges, empty cells ignored'],
    ['=CONCATENATE(A1," ",A3)', 'Jean Dupont'],
    ['=TEXTJOIN(" ",TRUE,A1:A3)', 'Jean Dupont', 'ignore empty'],
    ['=TEXTJOIN("-",FALSE,A1:A3)', 'Jean--Dupont'],
    ['=TEXTJOIN(", ",TRUE,"a","","b")', 'a, b'],
    ['=CONCAT("Prix : ",B1)', { en: 'Prix : 1.5', fr: 'Prix : 1,5' }],
    ['=CONCAT(TRUE,1)', { en: 'TRUE1', fr: 'VRAI1' }, 'UNVERIFIED #5'],
  ]);
});

describe('LEFT, RIGHT, MID, LEN', () => {
  excelCases({ A1: 'Bonjour', A2: 1234.5 }, [
    ['=LEFT(A1,3)', 'Bon'],
    ['=LEFT(A1)', 'B', 'num_chars defaults to 1'],
    ['=RIGHT(A1,4)', 'jour'],
    ['=RIGHT(A1)', 'r'],
    ['=LEFT(A1,20)', 'Bonjour'],
    ['=LEFT(A1,0)', ''],
    ['=LEFT(A1,-1)', E.VALUE],
    ['=MID(A1,4,4)', 'jour'],
    ['=MID(A1,10,2)', '', 'start beyond the length'],
    ['=MID(A1,0,2)', E.VALUE],
    ['=MID(A1,2,-1)', E.VALUE],
    ['=LEN(A1)', 7],
    ['=LEN("")', 0],
    ['=LEN(A2)', 6, 'number converted with General format'],
    ['=LEFT(A2,2)', '12'],
    ['=LEN(TRUE)', 4],
  ]);
});

describe('TRIM, UPPER, LOWER, PROPER', () => {
  excelCases({}, [
    ['=TRIM("  Jean   Dupont  ")', 'Jean Dupont'],
    ['=LEN(TRIM(" abc "))', 3],
    ['=UPPER("éLève")', 'ÉLÈVE'],
    ['=LOWER("ÉLÈVE")', 'élève'],
    ['=PROPER("jean dupont")', 'Jean Dupont'],
    ['=PROPER("JEAN-PIERRE")', 'Jean-Pierre'],
    ['=PROPER("2-way street")', '2-Way Street'],
    ['=PROPER("l\'arbre")', "L'Arbre"],
  ]);
});

describe('FIND, SEARCH, SUBSTITUTE, REPLACE', () => {
  excelCases({ A1: 'Bonjour Bob' }, [
    ['=FIND("o",A1)', 2],
    ['=FIND("o",A1,3)', 5],
    ['=FIND("B",A1,2)', 9, 'case-sensitive'],
    ['=FIND("z",A1)', E.VALUE],
    ['=FIND("",A1)', 1],
    ['=FIND("",A1,4)', 4],
    ['=SEARCH("b",A1,2)', 9, 'case-insensitive'],
    ['=SEARCH("j*r",A1)', 4, 'wildcards'],
    ['=SEARCH("?o",A1)', 1],
    ['=SEARCH("z",A1)', E.VALUE],
    ['=SUBSTITUTE(A1,"o","0")', 'B0nj0ur B0b'],
    ['=SUBSTITUTE(A1,"o","0",2)', 'Bonj0ur Bob'],
    ['=SUBSTITUTE(A1,"B","b")', 'bonjour bob'],
    ['=REPLACE(A1,1,7,"Salut")', 'Salut Bob'],
    ['=REPLACE("abc",2,0,"X")', 'aXbc'],
  ]);
});

describe('VALUE', () => {
  excelCases({}, [
    ['=VALUE("123")', 123],
    ['=VALUE("abc")', E.VALUE],
    ['=VALUE("50%")', 0.5],
  ]);
});
